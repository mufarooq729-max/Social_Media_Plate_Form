"""
Post management endpoints.
Handles post creation, retrieval, likes, and comments.
"""

from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File
from sqlalchemy.orm import Session
from sqlalchemy import text
from typing import List
from database import get_db
from models import Post, Like, Hashtag, PostHashtag, User
from schemas import PostCreate, PostResponse
from auth import get_current_user
from datetime import datetime
import os
import uuid

router = APIRouter(prefix="", tags=["posts"])


# Create a new post
@router.post("/", response_model=PostResponse)
async def create_post(
    body: PostCreate,
    current_user_id: int = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Create a new post with optional hashtags.
    Protected route requiring authentication.
    """
    # Get next post_id from sequence
    result = db.execute(text("SELECT seq_posts.NEXTVAL FROM dual"))
    post_id = result.scalar()
    
    # Create post object
    post = Post(
        post_id=post_id,
        user_id=current_user_id,
        content=body.content,
        moderation_status='approved',
        like_count=0,
        comment_count=0,
        media_url=body.media_url if body.media_url else None,
        video_url=body.video_url if body.video_url else None
    )
    db.add(post)
    db.flush()
    
    # Handle hashtags if provided
    if body.hashtags:
        for tag in body.hashtags:
            # Clean the tag
            tag = tag.strip().lower().replace('#', '')
            if not tag:
                continue
            
            # Check if hashtag exists
            existing_hashtag = db.query(Hashtag).filter(Hashtag.tag == tag).first()
            
            if not existing_hashtag:
                # Create new hashtag
                result = db.execute(text("SELECT seq_hashtags.NEXTVAL FROM dual"))
                hashtag_id = result.scalar()
                new_hashtag = Hashtag(hashtag_id=hashtag_id, tag=tag)
                db.add(new_hashtag)
                db.flush()
                use_hashtag_id = hashtag_id
            else:
                use_hashtag_id = existing_hashtag.hashtag_id
            
            # Create post-hashtag link
            ph = PostHashtag(post_id=post_id, hashtag_id=use_hashtag_id)
            db.add(ph)
    
    db.commit()
    db.refresh(post)
    
    # Fetch user for response
    user = db.query(User).filter(User.user_id == current_user_id).first()
    
    return PostResponse(
        post_id=post.post_id,
        content=post.content,
        like_count=post.like_count,
        comment_count=post.comment_count,
        moderation_status=post.moderation_status,
        created_at=post.created_at,
        user_id=post.user_id,
        username=user.username,
        avatar_url=user.avatar_url,
        is_liked=False,
        media_url=post.media_url,
        video_url=post.video_url
    )


# Get personalized feed for current user
@router.get("/feed", response_model=List[PostResponse])
async def get_feed(
    page: int = 1,
    page_size: int = 10,
    current_user_id: int = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Get personalized feed of posts from users that current user follows.
    Protected route requiring authentication.
    """
    offset = (page - 1) * page_size
    
    # Use raw SQL for complex query with joins and pagination
    result = db.execute(text("""
        SELECT p.post_id, p.content, p.like_count, p.comment_count,
               p.moderation_status, p.created_at, p.user_id,
               p.media_url, p.video_url,
               u.username, u.avatar_url,
               CASE WHEN l.user_id IS NOT NULL THEN 1 ELSE 0 END as is_liked
        FROM posts p
        JOIN users u ON p.user_id = u.user_id
        LEFT JOIN likes l ON p.post_id = l.post_id 
          AND l.user_id = :current_user_id
        WHERE p.user_id IN (
          SELECT followee_id FROM follows 
          WHERE follower_id = :current_user_id
        )
        AND p.moderation_status = 'approved'
        ORDER BY p.created_at DESC
        OFFSET :offset ROWS FETCH NEXT :page_size ROWS ONLY
    """), {
        "current_user_id": current_user_id,
        "offset": offset,
        "page_size": page_size
    })
    
    rows = result.mappings().all()
    
    return [
        PostResponse(
            post_id=row['post_id'],
            content=row['content'],
            like_count=row['like_count'],
            comment_count=row['comment_count'],
            moderation_status=row['moderation_status'],
            created_at=row['created_at'],
            user_id=row['user_id'],
            username=row['username'],
            avatar_url=row['avatar_url'],
            is_liked=bool(row['is_liked']),
            media_url=row['media_url'],
            video_url=row['video_url']
        )
        for row in rows
    ]


# Get explore feed (all approved posts)
@router.get("/explore", response_model=List[PostResponse])
async def get_explore(
    page: int = 1,
    page_size: int = 10,
    db: Session = Depends(get_db)
):
    """
    Get all recent approved posts for explore page.
    Public route - no authentication required.
    """
    offset = (page - 1) * page_size
    
    # Use raw SQL for complex query with joins and pagination
    result = db.execute(text("""
        SELECT p.post_id, p.content, p.like_count, p.comment_count,
               p.moderation_status, p.created_at, p.user_id,
               p.media_url, p.video_url,
               u.username, u.avatar_url,
               0 as is_liked
        FROM posts p
        JOIN users u ON p.user_id = u.user_id
        WHERE p.moderation_status = 'approved'
        ORDER BY p.created_at DESC
        OFFSET :offset ROWS FETCH NEXT :page_size ROWS ONLY
    """), {
        "offset": offset,
        "page_size": page_size
    })
    
    rows = result.mappings().all()
    
    return [
        PostResponse(
            post_id=row['post_id'],
            content=row['content'],
            like_count=row['like_count'],
            comment_count=row['comment_count'],
            moderation_status=row['moderation_status'],
            created_at=row['created_at'],
            user_id=row['user_id'],
            username=row['username'],
            avatar_url=row['avatar_url'],
            is_liked=False,
            media_url=row['media_url'],
            video_url=row['video_url']
        )
        for row in rows
    ]


# Upload video/audio file
@router.post("/upload-video")
async def upload_video(
    file: UploadFile = File(...),
    current_user_id: int = Depends(get_current_user)
):
    allowed_types = [
        'video/mp4', 'video/webm', 'video/ogg',
        'audio/mp3', 'audio/mpeg', 'audio/wav',
        'audio/ogg', 'audio/webm'
    ]
    if file.content_type not in allowed_types:
        raise HTTPException(
            status_code=400,
            detail="Only video and audio files allowed"
        )
    
    contents = await file.read()
    if len(contents) > 50 * 1024 * 1024:
        raise HTTPException(
            status_code=400,
            detail="File too large. Maximum 50MB allowed"
        )
    
    ext = file.filename.split('.')[-1]
    filename = str(uuid.uuid4()) + '.' + ext
    filepath = f"uploads/videos/{filename}"
    
    os.makedirs("uploads/videos", exist_ok=True)
    with open(filepath, "wb") as f:
        f.write(contents)
    
    video_url = f"/uploads/videos/{filename}"
    return {"video_url": video_url, "filename": filename}


# Get a single post by ID
@router.get("/{post_id}", response_model=PostResponse)
async def get_post(post_id: int, db: Session = Depends(get_db)):
    """
    Get a single post by its ID.
    Public route - no authentication required.
    """
    # Use raw SQL to join post with user
    result = db.execute(text("""
        SELECT p.post_id, p.content, p.like_count, p.comment_count,
               p.moderation_status, p.created_at, p.user_id,
               p.media_url, p.video_url,
               u.username, u.avatar_url,
               0 as is_liked
        FROM posts p
        JOIN users u ON p.user_id = u.user_id
        WHERE p.post_id = :post_id
    """), {"post_id": post_id})
    
    row = result.mappings().first()
    
    if not row:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Post not found"
        )
    
    return PostResponse(
        post_id=row['post_id'],
        content=row['content'],
        like_count=row['like_count'],
        comment_count=row['comment_count'],
        moderation_status=row['moderation_status'],
        created_at=row['created_at'],
        user_id=row['user_id'],
        username=row['username'],
        avatar_url=row['avatar_url'],
        is_liked=False,
        media_url=row['media_url'],
        video_url=row['video_url']
    )


# Delete a post
@router.delete("/{post_id}")
async def delete_post(
    post_id: int,
    current_user_id: int = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Delete a post. Only the post owner can delete their own posts.
    Protected route requiring authentication.
    """
    # Fetch post
    post = db.query(Post).filter(Post.post_id == post_id).first()
    
    if not post:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Post not found"
        )
    
    # Check if user is the owner
    if post.user_id != current_user_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not authorized to delete this post"
        )
    
    db.delete(post)
    db.commit()
    
    return {"message": "Post deleted successfully"}


# Like a post
@router.post("/{post_id}/like")
async def like_post(
    post_id: int,
    current_user_id: int = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Like a post. Users cannot like the same post twice.
    Protected route requiring authentication.
    """
    # Check if already liked
    existing = db.query(Like).filter(
        Like.user_id == current_user_id,
        Like.post_id == post_id
    ).first()
    
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Already liked this post"
        )
    
    # Create like (composite PK, no sequence needed)
    like = Like(user_id=current_user_id, post_id=post_id)
    db.add(like)
    db.commit()
    
    try:
        liker = db.query(User).filter(
            User.user_id == current_user_id).first()
        if liker:
            db.execute(text("""
                UPDATE notifications 
                SET message = :msg
                WHERE type = 'like'
                AND ref_id = :post_id
                AND created_at > SYSTIMESTAMP - INTERVAL '10' SECOND
            """), {
                "msg": liker.username + " liked your post",
                "post_id": post_id
            })
            db.commit()
    except Exception:
        pass
    
    return {"message": "Post liked", "post_id": post_id}


# Unlike a post
@router.delete("/{post_id}/like")
async def unlike_post(
    post_id: int,
    current_user_id: int = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Unlike a post. Users can only unlike posts they have previously liked.
    Protected route requiring authentication.
    """
    # Find the like
    like = db.query(Like).filter(
        Like.user_id == current_user_id,
        Like.post_id == post_id
    ).first()
    
    if not like:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Like not found"
        )
    
    db.delete(like)
    db.commit()
    
    return {"message": "Post unliked", "post_id": post_id}


# Get like count for a post
@router.get("/{post_id}/likes")
async def get_post_likes(post_id: int, db: Session = Depends(get_db)):
    """
    Get the number of likes for a specific post.
    Public route - no authentication required.
    """
    post = db.query(Post).filter(Post.post_id == post_id).first()
    
    if not post:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Post not found"
        )
    
    return {"post_id": post_id, "like_count": post.like_count}
