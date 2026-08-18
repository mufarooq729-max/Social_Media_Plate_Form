"""
Search endpoints.
Handles user search, post search, and hashtag search.
"""

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from sqlalchemy import text
from typing import List
from database import get_db
from schemas import UserResponse, PostResponse
from auth import get_current_user

router = APIRouter(prefix="", tags=["search"])


# Search users by username
@router.get("/users", response_model=List[UserResponse])
async def search_users(
    q: str = Query(min_length=1),
    db: Session = Depends(get_db)
):
    """
    Search users by username.
    Public route - no authentication required.
    """
    query = '%' + q + '%'
    
    result = db.execute(text("""
        SELECT user_id, username, email, bio, avatar_url,
               follower_count, following_count, post_count, created_at
        FROM users
        WHERE LOWER(username) LIKE LOWER(:query)
        ORDER BY follower_count DESC
        FETCH FIRST 20 ROWS ONLY
    """), {"query": query})
    
    rows = result.mappings().all()
    
    return [UserResponse(**dict(row)) for row in rows]


# Search posts by content
@router.get("/posts", response_model=List[PostResponse])
async def search_posts(
    q: str = Query(min_length=1),
    db: Session = Depends(get_db)
):
    """
    Search posts by content.
    Public route - no authentication required.
    """
    query = '%' + q + '%'
    
    result = db.execute(text("""
        SELECT p.post_id, p.content, p.like_count, p.comment_count,
               p.moderation_status, p.created_at, p.user_id,
               u.username, u.avatar_url,
               0 as is_liked
        FROM posts p
        JOIN users u ON p.user_id = u.user_id
        WHERE LOWER(p.content) LIKE LOWER(:query)
        AND p.moderation_status = 'approved'
        ORDER BY p.like_count DESC
        FETCH FIRST 20 ROWS ONLY
    """), {"query": query})
    
    rows = result.mappings().all()
    
    return [PostResponse(**dict(row)) for row in rows]


# Search posts by hashtag
@router.get("/hashtags/{tag}", response_model=List[PostResponse])
async def search_by_hashtag(
    tag: str,
    db: Session = Depends(get_db)
):
    """
    Search posts by hashtag.
    Public route - no authentication required.
    """
    result = db.execute(text("""
        SELECT p.post_id, p.content, p.like_count, p.comment_count,
               p.moderation_status, p.created_at, p.user_id,
               u.username, u.avatar_url,
               0 as is_liked
        FROM posts p
        JOIN users u ON p.user_id = u.user_id
        JOIN post_hashtags ph ON p.post_id = ph.post_id
        JOIN hashtags h ON ph.hashtag_id = h.hashtag_id
        WHERE LOWER(h.tag) = LOWER(:tag)
        AND p.moderation_status = 'approved'
        ORDER BY p.created_at DESC
        FETCH FIRST 20 ROWS ONLY
    """), {"tag": tag})
    
    rows = result.mappings().all()
    
    return [PostResponse(**dict(row)) for row in rows]
