from fastapi import APIRouter, Depends, HTTPException, WebSocket, WebSocketDisconnect
from sqlalchemy.orm import Session
from sqlalchemy import text
from typing import List, Dict
import json
from database import get_db
from models import Conversation, Message, User
from schemas import MessageCreate, MessageResponse, ConversationResponse
from auth import get_current_user

router = APIRouter(prefix="/api/chat", tags=["chat"])

# WebSocket connection manager
class ConnectionManager:
    def __init__(self):
        # Store connections: {user_id: websocket}
        self.active_connections: Dict[int, WebSocket] = {}
    
    async def connect(self, websocket: WebSocket, user_id: int):
        await websocket.accept()
        self.active_connections[user_id] = websocket
    
    def disconnect(self, user_id: int):
        if user_id in self.active_connections:
            del self.active_connections[user_id]
    
    async def send_to_user(self, user_id: int, message: dict):
        if user_id in self.active_connections:
            try:
                await self.active_connections[user_id].send_text(
                    json.dumps(message))
            except Exception:
                self.disconnect(user_id)
    
    def is_online(self, user_id: int) -> bool:
        return user_id in self.active_connections

manager = ConnectionManager()

# WebSocket endpoint
@router.websocket("/ws/{user_id}")
async def websocket_endpoint(
    websocket: WebSocket, 
    user_id: int,
    token: str = None
):
    await manager.connect(websocket, user_id)
    try:
        while True:
            data = await websocket.receive_text()
            # Keep connection alive, actual messages sent via REST
            await websocket.send_text(json.dumps({"type": "ping"}))
    except WebSocketDisconnect:
        manager.disconnect(user_id)

# Get or create conversation between two users
@router.post("/conversation/{other_user_id}")
def get_or_create_conversation(
    other_user_id: int,
    current_user_id: int = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if current_user_id == other_user_id:
        raise HTTPException(400, detail="Cannot chat with yourself")
    
    # Ensure user1_id < user2_id for unique constraint
    user1 = min(current_user_id, other_user_id)
    user2 = max(current_user_id, other_user_id)
    
    try:
        # Check if conversation exists
        result = db.execute(text("""
            SELECT conv_id FROM conversations
            WHERE user1_id = :u1 AND user2_id = :u2
        """), {"u1": user1, "u2": user2})
        row = result.fetchone()
        
        if row:
            conv_id = row[0]
        else:
            # Get next sequence value
            result2 = db.execute(
                text("SELECT seq_conversations.NEXTVAL FROM dual"))
            conv_id = result2.scalar()
            
            # Insert new conversation
            db.execute(text("""
                INSERT INTO conversations 
                (conv_id, user1_id, user2_id, 
                 last_message_at, created_at)
                VALUES (:conv_id, :u1, :u2, 
                        SYSTIMESTAMP, SYSTIMESTAMP)
            """), {"conv_id": conv_id, "u1": user1, "u2": user2})
            db.commit()
        
        # Get other user info
        other_user = db.query(User).filter(
            User.user_id == other_user_id).first()
        
        if not other_user:
            raise HTTPException(404, detail="User not found")
        
        return {
            "conv_id": int(conv_id),
            "other_user_id": other_user_id,
            "other_username": other_user.username,
            "other_avatar": other_user.avatar_url,
            "is_online": manager.is_online(other_user_id)
        }
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(500, detail=str(e))

# Get all conversations for current user
@router.get("/conversations")
def get_conversations(
    current_user_id: int = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    result = db.execute(text("""
        SELECT 
            c.conv_id,
            CASE WHEN c.user1_id = :uid THEN c.user2_id 
                 ELSE c.user1_id END as other_user_id,
            u.username as other_username,
            u.avatar_url as other_avatar,
            c.last_message_at,
            (SELECT CAST(SUBSTR(m.content, 1, 100) AS VARCHAR2(100))
             FROM messages m 
             WHERE m.conv_id = c.conv_id 
             ORDER BY m.created_at DESC
             FETCH FIRST 1 ROWS ONLY) as last_message,
            (SELECT COUNT(*) FROM messages m
             WHERE m.conv_id = c.conv_id 
             AND m.sender_id != :uid
             AND m.is_read = 0) as unread_count
        FROM conversations c
        JOIN users u ON u.user_id = CASE 
            WHEN c.user1_id = :uid THEN c.user2_id 
            ELSE c.user1_id END
        WHERE c.user1_id = :uid OR c.user2_id = :uid
        ORDER BY c.last_message_at DESC
    """), {"uid": current_user_id})
    rows = result.mappings().all()
    return [dict(row) for row in rows]

# Get messages in a conversation
@router.get("/messages/{conv_id}")
def get_messages(
    conv_id: int,
    current_user_id: int = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    # Verify user is part of this conversation
    result = db.execute(text("""
        SELECT conv_id FROM conversations
        WHERE conv_id = :conv_id
        AND (user1_id = :uid OR user2_id = :uid)
    """), {"conv_id": conv_id, "uid": current_user_id})
    if not result.fetchone():
        raise HTTPException(403, detail="Not authorized")
    
    # Mark messages as read
    db.execute(text("""
        UPDATE messages SET is_read = 1
        WHERE conv_id = :conv_id
        AND sender_id != :uid
        AND is_read = 0
    """), {"conv_id": conv_id, "uid": current_user_id})
    db.commit()
    
    # Get messages with sender username
    result = db.execute(text("""
        SELECT m.message_id, m.conv_id, m.sender_id,
               m.content, m.media_url, m.is_read, m.created_at,
               u.username as sender_username
        FROM messages m
        JOIN users u ON m.sender_id = u.user_id
        WHERE m.conv_id = :conv_id
        ORDER BY m.created_at ASC
        FETCH FIRST 100 ROWS ONLY
    """), {"conv_id": conv_id})
    rows = result.mappings().all()
    return [dict(row) for row in rows]

# Send a message
@router.post("/messages/{conv_id}")
async def send_message(
    conv_id: int,
    body: MessageCreate,
    current_user_id: int = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    # Verify user is part of conversation
    result = db.execute(text("""
        SELECT user1_id, user2_id FROM conversations
        WHERE conv_id = :conv_id
        AND (user1_id = :uid OR user2_id = :uid)
    """), {"conv_id": conv_id, "uid": current_user_id})
    conv = result.fetchone()
    if not conv:
        raise HTTPException(403, detail="Not authorized")
    
    # Get other user id
    other_user_id = conv[1] if conv[0] == current_user_id else conv[0]
    
    # Get next message id
    result2 = db.execute(text(
        "SELECT seq_messages.NEXTVAL FROM dual"))
    message_id = result2.scalar()
    
    # Insert message
    db.execute(text("""
        INSERT INTO messages 
        (message_id, conv_id, sender_id, content, media_url, is_read)
        VALUES (:msg_id, :conv_id, :sender_id, :content, :media_url, 0)
    """), {
        "msg_id": message_id,
        "conv_id": conv_id,
        "sender_id": current_user_id,
        "content": body.content,
        "media_url": body.media_url
    })
    
    # Update conversation last_message_at
    db.execute(text("""
        UPDATE conversations 
        SET last_message_at = SYSTIMESTAMP
        WHERE conv_id = :conv_id
    """), {"conv_id": conv_id})
    db.commit()
    
    # Get sender username
    sender = db.query(User).filter(
        User.user_id == current_user_id).first()
    
    # Send real time notification to other user via WebSocket
    message_data = {
        "type": "new_message",
        "message_id": message_id,
        "conv_id": conv_id,
        "sender_id": current_user_id,
        "sender_username": sender.username if sender else "Unknown",
        "content": body.content,
        "media_url": body.media_url,
        "is_read": 0
    }
    await manager.send_to_user(other_user_id, message_data)
    
    return message_data

# Check if user is online
@router.get("/online/{user_id}")
def check_online(user_id: int):
    return {"user_id": user_id, "is_online": manager.is_online(user_id)}
