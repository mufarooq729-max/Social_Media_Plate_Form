"""
Comment management endpoints.
Handles comment creation, retrieval, and sentiment analysis.
"""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import text
from typing import List
from database import get_db
from models import Comment, Post, User
from schemas import CommentCreate, CommentResponse
from auth import get_current_user

router = APIRouter(prefix="", tags=["comments"])


# Add a comment to a post
@router.post("/{post_id}", response_model=CommentResponse)
async def add_comment(
    post_id: int,
    body: CommentCreate,
    current_user_id: int = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Add a comment to a post.
    Protected route requiring authentication.
    """
    # Check post exists
    post = db.query(Post).filter(Post.post_id == post_id).first()
    if not post:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Post not found"
        )
    
    # Get next comment_id from sequence
    result = db.execute(text("SELECT seq_comments.NEXTVAL FROM dual"))
    comment_id = result.scalar()
    
    # Create comment
    comment = Comment(
        comment_id=comment_id,
        post_id=post_id,
        user_id=current_user_id,
        content=body.content,
        sentiment='neutral'
    )
    db.add(comment)
    db.commit()
    db.refresh(comment)
    
    # Fetch user for response
    user = db.query(User).filter(User.user_id == current_user_id).first()
    
    return CommentResponse(
        comment_id=comment.comment_id,
        content=comment.content,
        sentiment=comment.sentiment,
        created_at=comment.created_at,
        user_id=comment.user_id,
        username=user.username
    )


# Get all comments for a post
@router.get("/{post_id}", response_model=List[CommentResponse])
async def get_comments(post_id: int, db: Session = Depends(get_db)):
    """
    Get all comments for a post.
    Public route - no authentication required.
    """
    result = db.execute(text("""
        SELECT c.comment_id, c.content, c.sentiment, c.created_at,
               c.user_id, u.username
        FROM comments c
        JOIN users u ON c.user_id = u.user_id
        WHERE c.post_id = :post_id
        ORDER BY c.created_at ASC
    """), {"post_id": post_id})
    
    rows = result.mappings().all()
    
    return [
        CommentResponse(
            comment_id=row['comment_id'],
            content=row['content'],
            sentiment=row['sentiment'],
            created_at=row['created_at'],
            user_id=row['user_id'],
            username=row['username']
        )
        for row in rows
    ]


# Delete a comment
@router.delete("/{post_id}/{comment_id}")
async def delete_comment(
    post_id: int,
    comment_id: int,
    current_user_id: int = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Delete a comment. Only the comment owner can delete their own comments.
    Protected route requiring authentication.
    """
    # Check comment exists and belongs to current user
    comment = db.query(Comment).filter(
        Comment.comment_id == comment_id,
        Comment.post_id == post_id
    ).first()
    
    if not comment:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Comment not found"
        )
    
    if comment.user_id != current_user_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not authorized to delete this comment"
        )
    
    db.delete(comment)
    db.commit()
    
    return {"message": "Comment deleted"}
