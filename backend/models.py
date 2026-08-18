"""
SQLAlchemy ORM models for all database tables.
Matches the Oracle schema exactly.
"""

from sqlalchemy import Column, Integer, String, Text, DateTime, Float, Numeric, LargeBinary, ForeignKey
from datetime import datetime
from sqlalchemy.sql import func
from database import Base


class User(Base):
    """
    User account information including profile details and statistics.
    """
    __tablename__ = "users"
    
    user_id = Column(Integer, primary_key=True, name="user_id")
    username = Column(String(50), unique=True, nullable=False)
    email = Column(String(100), unique=True, nullable=False)
    password_hash = Column(String(255), nullable=False)
    bio = Column(String(300))
    avatar_url = Column(Text, nullable=True)
    follower_count = Column(Integer, default=0)
    following_count = Column(Integer, default=0)
    post_count = Column(Integer, default=0)
    created_at = Column(DateTime, server_default=func.current_timestamp(), name="created_at")
    updated_at = Column(DateTime, server_default=func.current_timestamp(), name="updated_at")


class Post(Base):
    """
    User posts with content, engagement metrics, and moderation status.
    """
    __tablename__ = "posts"
    
    post_id = Column(Integer, primary_key=True, name="post_id")
    user_id = Column(Integer, nullable=False, name="user_id")
    content = Column(String(2000), nullable=False)
    media_url = Column(Text, nullable=True)
    video_url = Column(String(500), nullable=True)
    like_count = Column(Integer, default=0)
    comment_count = Column(Integer, default=0)
    moderation_status = Column(String(20), default="pending")
    created_at = Column(DateTime, server_default=func.current_timestamp(), name="created_at")
    updated_at = Column(DateTime, server_default=func.current_timestamp(), name="updated_at")


class PostsArchive(Base):
    """
    Archived posts for ADBMS partitioning demonstration.
    """
    __tablename__ = "posts_archive"
    
    archive_id = Column(Integer, primary_key=True, name="archive_id")
    post_id = Column(Integer, name="post_id")
    user_id = Column(Integer, name="user_id")
    content = Column(String(2000))
    like_count = Column(Integer, default=0)
    moderation_status = Column(String(20))
    archived_at = Column(DateTime, server_default=func.current_timestamp(), name="archived_at")
    original_created_at = Column(DateTime, name="original_created_at")


class Follow(Base):
    """
    Follower/followee relationships between users.
    """
    __tablename__ = "follows"
    
    follower_id = Column(Integer, primary_key=True, name="follower_id")
    followee_id = Column(Integer, primary_key=True, name="followee_id")
    created_at = Column(DateTime, server_default=func.current_timestamp(), name="created_at")


class Like(Base):
    """
    Like relationships between users and posts.
    """
    __tablename__ = "likes"
    
    user_id = Column(Integer, primary_key=True, name="user_id")
    post_id = Column(Integer, primary_key=True, name="post_id")
    created_at = Column(DateTime, server_default=func.current_timestamp(), name="created_at")


class Comment(Base):
    """
    Comments on posts with sentiment analysis.
    """
    __tablename__ = "comments"
    
    comment_id = Column(Integer, primary_key=True, name="comment_id")
    post_id = Column(Integer, nullable=False, name="post_id")
    user_id = Column(Integer, nullable=False, name="user_id")
    content = Column(String(1000), nullable=False)
    sentiment = Column(String(10), default="neutral")
    created_at = Column(DateTime, server_default=func.current_timestamp(), name="created_at")


class Notification(Base):
    """
    Notifications for users about various activities.
    """
    __tablename__ = "notifications"
    
    notif_id = Column(Integer, primary_key=True, name="notif_id")
    user_id = Column(Integer, nullable=False, name="user_id")
    type = Column(String(20), nullable=False)
    ref_id = Column(Integer)
    message = Column(String(255))
    is_read = Column(Integer, default=0)
    created_at = Column(DateTime, server_default=func.current_timestamp(), name="created_at")


class Hashtag(Base):
    """
    Hashtag definitions for content categorization.
    """
    __tablename__ = "hashtags"
    
    hashtag_id = Column(Integer, primary_key=True, name="hashtag_id")
    tag = Column(String(100), unique=True, nullable=False)
    created_at = Column(DateTime, server_default=func.current_timestamp(), name="created_at")


class PostHashtag(Base):
    """
    Many-to-many relationship between posts and hashtags.
    """
    __tablename__ = "post_hashtags"
    
    post_id = Column(Integer, primary_key=True, name="post_id")
    hashtag_id = Column(Integer, primary_key=True, name="hashtag_id")


class ModerationLog(Base):
    """
    Content moderation history and AI analysis results.
    """
    __tablename__ = "moderation_log"
    
    log_id = Column(Integer, primary_key=True, name="log_id")
    post_id = Column(Integer, name="post_id")
    user_id = Column(Integer, nullable=False, name="user_id")
    content_checked = Column(String(2000))
    toxicity_score = Column(Numeric(5, 2))
    flags = Column(String(500))
    action_taken = Column(String(20))
    checked_at = Column(DateTime, server_default=func.current_timestamp(), name="checked_at")


class AiChatHistory(Base):
    """
    Conversation history with AI agents.
    """
    __tablename__ = "ai_chat_history"
    
    chat_id = Column(Integer, primary_key=True, name="chat_id")
    user_id = Column(Integer, nullable=False, name="user_id")
    agent_type = Column(String(30), nullable=False)
    conversation = Column(Text)
    created_at = Column(DateTime, server_default=func.current_timestamp(), name="created_at")
    updated_at = Column(DateTime, server_default=func.current_timestamp(), name="updated_at")


class FeedScore(Base):
    """
    AI-generated relevance scores for personalized feeds.
    """
    __tablename__ = "feed_scores"
    
    score_id = Column(Integer, primary_key=True, name="score_id")
    user_id = Column(Integer, nullable=False, name="user_id")
    post_id = Column(Integer, nullable=False, name="post_id")
    score = Column(Numeric(10, 4), default=0)
    scored_at = Column(DateTime, server_default=func.current_timestamp(), name="scored_at")


class UserPreference(Base):
    """
    User preferences for content personalization.
    """
    __tablename__ = "user_preferences"
    
    pref_id = Column(Integer, primary_key=True, name="pref_id")
    user_id = Column(Integer, unique=True, nullable=False, name="user_id")
    interests = Column(String(1000))
    preferred_posting_time = Column(String(50))
    content_type_preference = Column(String(100))
    updated_at = Column(DateTime, server_default=func.current_timestamp(), name="updated_at")


class Conversation(Base):
    __tablename__ = 'conversations'
    conv_id = Column(Integer, primary_key=True)
    user1_id = Column(Integer, ForeignKey('users.user_id'), nullable=False)
    user2_id = Column(Integer, ForeignKey('users.user_id'), nullable=False)
    last_message_at = Column(DateTime, default=datetime.utcnow)
    created_at = Column(DateTime, default=datetime.utcnow)


class Message(Base):
    __tablename__ = 'messages'
    message_id = Column(Integer, primary_key=True)
    conv_id = Column(Integer, ForeignKey('conversations.conv_id'), nullable=False)
    sender_id = Column(Integer, ForeignKey('users.user_id'), nullable=False)
    content = Column(String(2000), nullable=True)
    media_url = Column(Text, nullable=True)
    is_read = Column(Integer, default=0)
    created_at = Column(DateTime, default=datetime.utcnow)
