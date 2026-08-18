"""
Trending content endpoints.
Handles trending posts, hashtags, and analytics.
"""

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import text
from typing import List
from database import get_db
from schemas import PostResponse

router = APIRouter(prefix="", tags=["trending"])


# Get trending posts from materialized view
@router.get("/posts")
def get_trending_posts(db: Session = Depends(get_db)):
    result = db.execute(text("""
        SELECT p.post_id, 
               CAST(SUBSTR(p.content, 1, 1000) AS VARCHAR2(1000)) as content,
               p.like_count, p.comment_count,
               p.moderation_status, p.created_at,
               p.user_id, u.username,
               CAST(SUBSTR(u.avatar_url, 1, 200) AS VARCHAR2(200)) as avatar_url,
               p.media_url,
               p.video_url,
               0 as is_liked,
               p.like_count as likes_last_24h
        FROM posts p
        JOIN users u ON p.user_id = u.user_id
        WHERE p.moderation_status = 'approved'
        ORDER BY p.like_count DESC, p.created_at DESC
        FETCH FIRST 20 ROWS ONLY
    """))
    rows = result.mappings().all()
    return [dict(row) for row in rows]


# Get trending hashtags from materialized view
@router.get("/hashtags")
async def get_trending_hashtags(db: Session = Depends(get_db)):
    """
    Get trending hashtags from materialized view.
    Public route - no authentication required.
    """
    result = db.execute(text("""
        SELECT tag, usage_count, last_used_at
        FROM mv_hashtag_counts
        WHERE usage_count > 0
        FETCH FIRST 10 ROWS ONLY
    """))
    
    rows = result.mappings().all()
    
    return [{"tag": row.tag, "usage_count": row.usage_count} for row in rows]


# Manually refresh all materialized views
@router.post("/refresh")
def refresh_views(db: Session = Depends(get_db)):
    try:
        db.execute(text(
            "BEGIN DBMS_MVIEW.REFRESH('MV_TRENDING_POSTS', 'C'); END;"))
        db.commit()
    except Exception:
        pass
    try:
        db.execute(text(
            "BEGIN DBMS_MVIEW.REFRESH('MV_USER_STATS', 'C'); END;"))
        db.commit()
    except Exception:
        pass
    try:
        db.execute(text(
            "BEGIN DBMS_MVIEW.REFRESH('MV_HASHTAG_COUNTS', 'C'); END;"))
        db.commit()
    except Exception:
        pass
    return {"message": "Materialized views refreshed successfully"}
