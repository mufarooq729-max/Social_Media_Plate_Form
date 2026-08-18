"""
Follow relationship endpoints.
Handles following and unfollowing users.
"""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import text
from database import get_db
from models import Follow, User
from schemas import FollowResponse, UserResponse
from auth import get_current_user
from typing import List

router = APIRouter(prefix="", tags=["follows"])


# Follow a user
@router.post("/{user_id}", response_model=FollowResponse)
async def follow_user(
    user_id: int,
    current_user_id: int = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Follow a user.
    Protected route requiring authentication.
    """
    # Cannot follow yourself
    if user_id == current_user_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot follow yourself"
        )
    
    # Check target user exists
    target_user = db.query(User).filter(User.user_id == user_id).first()
    if not target_user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    
    # Call Oracle stored procedure
    db.execute(text("""
        BEGIN sp_follow_user(:follower, :followee); END;
    """), {"follower": current_user_id, "followee": user_id})
    db.commit()
    
    return FollowResponse(
        message="Followed successfully",
        follower_id=current_user_id,
        followee_id=user_id
    )


# Unfollow a user
@router.delete("/{user_id}")
async def unfollow_user(
    user_id: int,
    current_user_id: int = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Unfollow a user.
    Protected route requiring authentication.
    """
    # Call Oracle stored procedure
    db.execute(text("""
        BEGIN sp_unfollow_user(:follower, :followee); END;
    """), {"follower": current_user_id, "followee": user_id})
    db.commit()
    
    return {"message": "Unfollowed successfully"}


# Get all followers of a user
@router.get("/{user_id}/followers", response_model=List[UserResponse])
async def get_followers(user_id: int, db: Session = Depends(get_db)):
    """
    Get all followers of a user.
    Public route - no authentication required.
    """
    result = db.execute(text("""
        SELECT u.user_id, u.username, u.email, u.bio, u.avatar_url,
               u.follower_count, u.following_count, u.post_count, u.created_at
        FROM users u
        JOIN follows f ON u.user_id = f.follower_id
        WHERE f.followee_id = :user_id
    """), {"user_id": user_id})
    
    rows = result.mappings().all()
    
    return [UserResponse(**dict(row)) for row in rows]


# Get all users that this user follows
@router.get("/{user_id}/following", response_model=List[UserResponse])
async def get_following(user_id: int, db: Session = Depends(get_db)):
    """
    Get all users that this user follows.
    Public route - no authentication required.
    """
    result = db.execute(text("""
        SELECT u.user_id, u.username, u.email, u.bio, u.avatar_url,
               u.follower_count, u.following_count, u.post_count, u.created_at
        FROM users u
        JOIN follows f ON u.user_id = f.followee_id
        WHERE f.follower_id = :user_id
    """), {"user_id": user_id})
    
    rows = result.mappings().all()
    
    return [UserResponse(**dict(row)) for row in rows]


# Check if current user follows a specific user
@router.get("/check/{user_id}")
async def check_follow(
    user_id: int,
    current_user_id: int = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Check if current user follows a specific user.
    Protected route requiring authentication.
    """
    result = db.execute(text("""
        SELECT COUNT(*) as count
        FROM follows
        WHERE follower_id = :current_user_id AND followee_id = :user_id
    """), {"current_user_id": current_user_id, "user_id": user_id})
    
    count = result.scalar()
    
    return {"is_following": count > 0}
