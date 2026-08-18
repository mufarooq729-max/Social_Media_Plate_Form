"""
User management endpoints.
Handles user registration, profile management, and authentication.
"""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from database import get_db
from models import User, UserPreference, Follow
from schemas import UserCreate, UserResponse, UserLogin, Token, UserUpdate
from auth import hash_password, verify_password, create_access_token, get_current_user
from sqlalchemy import text

router = APIRouter(prefix="", tags=["users"])


# Register a new user
@router.post("/register", response_model=UserResponse)
async def register(body: UserCreate, db: Session = Depends(get_db)):
    """
    Register a new user account.
    Checks for duplicate username/email, creates user with hashed password,
    and initializes user preferences.
    """
    # Check if username already exists
    existing = db.query(User).filter(User.username == body.username).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Username already taken"
        )
    
    # Check if email already exists
    existing = db.query(User).filter(User.email == body.email).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered"
        )
    
    # Get next user_id from sequence
    result = db.execute(text("SELECT seq_users.NEXTVAL FROM dual"))
    user_id = result.scalar()
    
    # Create new user
    user = User(
        user_id=user_id,
        username=body.username,
        email=body.email,
        password_hash=hash_password(body.password)
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    
    # Create user preferences
    result2 = db.execute(text("SELECT seq_user_preferences.NEXTVAL FROM dual"))
    pref_id = result2.scalar()
    pref = UserPreference(pref_id=pref_id, user_id=user_id)
    db.add(pref)
    db.commit()
    
    return UserResponse.model_validate(user)


# Login user and get JWT token
@router.post("/login", response_model=Token)
async def login(body: UserLogin, db: Session = Depends(get_db)):
    """
    Authenticate user with email and password.
    Returns JWT access token and user information.
    """
    # Find user by email
    user = db.query(User).filter(User.email == body.email).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password"
        )
    
    # Verify password
    if not verify_password(body.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password"
        )
    
    # Create access token
    token = create_access_token({"sub": str(user.user_id)})
    
    return Token(
        access_token=token,
        token_type="bearer",
        user=UserResponse.model_validate(user)
    )


# Get current user profile
@router.get("/me", response_model=UserResponse)
async def get_me(current_user_id: int = Depends(get_current_user), db: Session = Depends(get_db)):
    """
    Get the current authenticated user's profile.
    """
    user = db.query(User).filter(User.user_id == current_user_id).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    return UserResponse.model_validate(user)


# Update current user profile
@router.put("/me", response_model=UserResponse)
async def update_me(
    body: UserUpdate,
    current_user_id: int = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Update the current authenticated user's profile (bio and/or avatar_url).
    """
    # Alter avatar_url column to CLOB to support large base64 strings
    try:
        db.execute(text("""
            BEGIN
                EXECUTE IMMEDIATE 'ALTER TABLE users MODIFY avatar_url CLOB';
            EXCEPTION WHEN OTHERS THEN NULL;
            END;
        """))
        db.commit()
    except Exception as e:
        pass
    
    user = db.query(User).filter(User.user_id == current_user_id).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    
    # Update fields if provided
    if body.bio is not None:
        user.bio = body.bio
    if body.avatar_url is not None:
        user.avatar_url = body.avatar_url
    
    db.commit()
    db.refresh(user)
    
    return UserResponse.model_validate(user)


# Get user profile by user_id
@router.get("/{user_id}", response_model=UserResponse)
async def get_user(user_id: int, db: Session = Depends(get_db)):
    """
    Get a user's profile by their user_id.
    """
    user = db.query(User).filter(User.user_id == user_id).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    return UserResponse.model_validate(user)


# Get list of followers for a user
@router.get("/{user_id}/followers", response_model=List[UserResponse])
async def get_followers(user_id: int, db: Session = Depends(get_db)):
    """
    Get all users who follow the specified user.
    Query: SELECT u.* FROM users u JOIN follows f ON u.user_id = f.follower_id WHERE f.followee_id = user_id
    """
    followers = db.query(User).join(
        Follow, User.user_id == Follow.follower_id
    ).filter(
        Follow.followee_id == user_id
    ).all()
    
    return [UserResponse.model_validate(f) for f in followers]


# Get list of users that a user follows
@router.get("/{user_id}/following", response_model=List[UserResponse])
async def get_following(user_id: int, db: Session = Depends(get_db)):
    """
    Get all users that the specified user follows.
    Query: SELECT u.* FROM users u JOIN follows f ON u.user_id = f.followee_id WHERE f.follower_id = user_id
    """
    following = db.query(User).join(
        Follow, User.user_id == Follow.followee_id
    ).filter(
        Follow.follower_id == user_id
    ).all()
    
    return [UserResponse.model_validate(f) for f in following]
