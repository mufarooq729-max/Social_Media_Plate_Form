"""
AI agent endpoints.
Handles AI-powered content moderation, recommendations, and analytics.
"""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import text
from pydantic import BaseModel
from typing import List, Optional
from database import get_db
from auth import get_current_user
from ai import (moderate_content, analyze_sentiment, 
                generate_caption, suggest_hashtags,
                chat_engagement_assistant, analyze_user_performance,
                chat_analytics_assistant, get_user_recommendations)

router = APIRouter(prefix="", tags=["agents"])

# Pydantic models for agent requests
class ModerationRequest(BaseModel):
    content: str

class CaptionRequest(BaseModel):
    idea: str
    tone: str = "casual"

class HashtagRequest(BaseModel):
    content: str

class ChatMessage(BaseModel):
    message: str
    conversation_history: Optional[List[dict]] = []

class SentimentRequest(BaseModel):
    text: str


# Content moderation agent
@router.post("/moderate")
async def moderate(
    body: ModerationRequest,
    current_user_id: int = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Content moderation agent using Groq.
    Protected route requiring authentication.
    """
    try:
        result = moderate_content(body.content)
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# Sentiment analysis
@router.post("/sentiment")
async def sentiment(
    body: SentimentRequest,
    current_user_id: int = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Sentiment analysis using Groq.
    Protected route requiring authentication.
    """
    try:
        result = analyze_sentiment(body.text)
        return {"sentiment": result, "text": body.text}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# Generate captions
@router.post("/caption")
async def caption(
    body: CaptionRequest,
    current_user_id: int = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Generate captions using Gemini.
    Protected route requiring authentication.
    """
    try:
        result = generate_caption(body.idea, body.tone)
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# Suggest hashtags
@router.post("/hashtags")
async def hashtags(
    body: HashtagRequest,
    current_user_id: int = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Suggest hashtags using Gemini.
    Protected route requiring authentication.
    """
    try:
        result = suggest_hashtags(body.content)
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# Engagement assistant chat
@router.post("/engagement/chat")
async def engagement_chat(
    body: ChatMessage,
    current_user_id: int = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Engagement assistant chat using Gemini.
    Protected route requiring authentication.
    """
    try:
        response = chat_engagement_assistant(body.message, body.conversation_history)
        
        # Save conversation to ai_chat_history table
        result = db.execute(text(
            "SELECT seq_ai_chat_history.NEXTVAL FROM dual"))
        chat_id = result.scalar()
        db.execute(text("""
            INSERT INTO ai_chat_history 
            (chat_id, user_id, agent_type, conversation)
            VALUES (:chat_id, :user_id, 'engagement', :conv)
        """), {
            "chat_id": chat_id,
            "user_id": current_user_id,
            "conv": body.message + " -> " + response
        })
        db.commit()
        
        return {"response": response, "agent": "engagement"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# Analytics assistant chat
@router.post("/analytics/chat")
async def analytics_chat(
    body: ChatMessage,
    current_user_id: int = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Analytics assistant chat using Gemini.
    Protected route requiring authentication.
    """
    try:
        # Fetch user stats from mv_user_stats
        result = db.execute(text("""
            SELECT * FROM mv_user_stats 
            WHERE user_id = :uid
        """), {"uid": current_user_id})
        row = result.mappings().first()
        user_data = dict(row) if row else {}
        
        # Fetch recent posts
        posts_result = db.execute(text("""
            SELECT post_id, content, like_count, comment_count
            FROM posts WHERE user_id = :uid
            ORDER BY created_at DESC
            FETCH FIRST 5 ROWS ONLY
        """), {"uid": current_user_id})
        recent_posts = [dict(r) for r in posts_result.mappings().all()]
        user_data["recent_posts"] = recent_posts
        
        response = chat_analytics_assistant(body.message, user_data, body.conversation_history)
        
        # Save conversation to ai_chat_history table
        result = db.execute(text(
            "SELECT seq_ai_chat_history.NEXTVAL FROM dual"))
        chat_id = result.scalar()
        db.execute(text("""
            INSERT INTO ai_chat_history 
            (chat_id, user_id, agent_type, conversation)
            VALUES (:chat_id, :user_id, 'analytics', :conv)
        """), {
            "chat_id": chat_id,
            "user_id": current_user_id,
            "conv": body.message + " -> " + response
        })
        db.commit()
        
        return {"response": response, "agent": "analytics"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# Get full analytics insights
@router.get("/analytics/insights")
async def analytics_insights(
    current_user_id: int = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Get full analytics insights using Gemini.
    Protected route requiring authentication.
    """
    try:
        # Fetch user stats from mv_user_stats
        result = db.execute(text("""
            SELECT * FROM mv_user_stats 
            WHERE user_id = :uid
        """), {"uid": current_user_id})
        row = result.mappings().first()
        user_data = dict(row) if row else {}
        
        # Fetch recent posts
        posts_result = db.execute(text("""
            SELECT post_id, content, like_count, comment_count
            FROM posts WHERE user_id = :uid
            ORDER BY created_at DESC
            FETCH FIRST 5 ROWS ONLY
        """), {"uid": current_user_id})
        recent_posts = [dict(r) for r in posts_result.mappings().all()]
        user_data["recent_posts"] = recent_posts
        
        result = analyze_user_performance(user_data)
        
        return {"insights": result, "user_data": user_data}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# Get recommendations for current user
@router.get("/recommendations")
async def recommendations(
    current_user_id: int = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Get recommendations using Gemini.
    Protected route requiring authentication.
    """
    try:
        # Fetch current user preferences
        result = db.execute(text("""
            SELECT interests FROM user_preferences
            WHERE user_id = :uid
        """), {"uid": current_user_id})
        row = result.mappings().first()
        user_data = {"interests": row.interests if row else "general",
                     "follower_count": 0}
        
        # Fetch users not followed by current user
        result = db.execute(text("""
            SELECT user_id, username, follower_count
            FROM users
            WHERE user_id != :uid
            AND user_id NOT IN (
              SELECT followee_id FROM follows 
              WHERE follower_id = :uid
            )
            FETCH FIRST 10 ROWS ONLY
        """), {"uid": current_user_id})
        available_users = [dict(r) for r in result.mappings().all()]
        
        # Fetch recent posts
        result = db.execute(text("""
            SELECT p.post_id, p.content, p.like_count, u.username
            FROM posts p JOIN users u ON p.user_id = u.user_id
            WHERE p.moderation_status = 'approved'
            AND p.user_id != :uid
            ORDER BY p.created_at DESC
            FETCH FIRST 10 ROWS ONLY
        """), {"uid": current_user_id})
        recent_posts = [dict(r) for r in result.mappings().all()]
        
        result = get_user_recommendations(user_data, available_users, recent_posts)
        
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
