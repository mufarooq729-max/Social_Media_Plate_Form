"""
Pydantic schemas for request and response validation.
Defines the data models for API endpoints.
"""

from pydantic import BaseModel, EmailStr
from typing import Optional, List
from datetime import datetime


class UserCreate(BaseModel):
    username: str
    email: str
    password: str


class UserResponse(BaseModel):
    user_id: int
    username: str
    email: str
    bio: Optional[str] = None
    avatar_url: Optional[str] = None
    follower_count: int = 0
    following_count: int = 0
    post_count: int = 0
    created_at: datetime
    model_config = {"from_attributes": True}


class UserLogin(BaseModel):
    email: str
    password: str


class Token(BaseModel):
    access_token: str
    token_type: str
    user: UserResponse


class UserUpdate(BaseModel):
    bio: Optional[str] = None
    avatar_url: Optional[str] = None


class PostCreate(BaseModel):
    content: str
    hashtags: Optional[List[str]] = []
    media_url: Optional[str] = None
    video_url: Optional[str] = None


class PostResponse(BaseModel):
    post_id: int
    content: str
    like_count: int = 0
    comment_count: int = 0
    moderation_status: str
    created_at: datetime
    user_id: int
    username: str
    avatar_url: Optional[str] = None
    is_liked: Optional[bool] = False
    media_url: Optional[str] = None
    video_url: Optional[str] = None
    model_config = {"from_attributes": True}


class CommentCreate(BaseModel):
    content: str


class CommentResponse(BaseModel):
    comment_id: int
    content: str
    sentiment: str
    created_at: datetime
    user_id: int
    username: str
    model_config = {"from_attributes": True}

class NotificationResponse(BaseModel):
    notif_id: int
    type: str
    ref_id: Optional[int] = None
    message: Optional[str] = None
    is_read: int
    created_at: datetime
    model_config = {"from_attributes": True}

class FollowResponse(BaseModel):
    message: str
    follower_id: int
    followee_id: int


class MessageCreate(BaseModel):
    content: Optional[str] = None
    media_url: Optional[str] = None


class MessageResponse(BaseModel):
    message_id: int
    conv_id: int
    sender_id: int
    content: Optional[str] = None
    media_url: Optional[str] = None
    is_read: int
    created_at: datetime
    sender_username: Optional[str] = None
    model_config = {"from_attributes": True}


class ConversationResponse(BaseModel):
    conv_id: int
    other_user_id: int
    other_username: str
    other_avatar: Optional[str] = None
    last_message: Optional[str] = None
    last_message_at: Optional[datetime] = None
    unread_count: int = 0
    model_config = {"from_attributes": True}
