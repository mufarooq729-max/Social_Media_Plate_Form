"""
Notification management endpoints.
Handles notification retrieval and read status updates.
"""

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import text
from typing import List
from database import get_db
from schemas import NotificationResponse
from auth import get_current_user

router = APIRouter(prefix="", tags=["notifications"])


# Get all notifications for current user
@router.get("/", response_model=List[NotificationResponse])
async def get_notifications(
    current_user_id: int = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Get all notifications for current user.
    Protected route requiring authentication.
    """
    result = db.execute(text("""
        SELECT notif_id, user_id, type, ref_id, message, is_read, created_at
        FROM notifications
        WHERE user_id = :user_id
        ORDER BY created_at DESC
        FETCH FIRST 50 ROWS ONLY
    """), {"user_id": current_user_id})
    
    rows = result.mappings().all()
    
    return [NotificationResponse(**dict(row)) for row in rows]


# Get count of unread notifications
@router.get("/unread-count")
async def get_unread_count(
    current_user_id: int = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Get count of unread notifications.
    Protected route requiring authentication.
    """
    result = db.execute(text("""
        SELECT COUNT(*) as count
        FROM notifications
        WHERE user_id = :user_id AND is_read = 0
    """), {"user_id": current_user_id})
    
    count = result.scalar()
    
    return {"unread_count": count}


# Mark all notifications as read
@router.put("/mark-read")
async def mark_all_read(
    current_user_id: int = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Mark all notifications as read.
    Protected route requiring authentication.
    """
    db.execute(text("""
        UPDATE notifications
        SET is_read = 1
        WHERE user_id = :user_id AND is_read = 0
    """), {"user_id": current_user_id})
    db.commit()
    
    return {"message": "All notifications marked as read"}
