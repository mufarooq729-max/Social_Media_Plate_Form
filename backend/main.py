"""
Main FastAPI application entry point.
Configures the app, includes routers, and sets up middleware.
"""

from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
import os
from database import test_connection
from routers import (
    users,
    posts,
    comments,
    follows,
    notifications,
    search,
    trending,
    agents,
    chat
)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """
    Lifespan context manager for startup and shutdown events.
    Tests database connection when application starts.
    """
    test_connection()
    yield


# Create FastAPI application
app = FastAPI(
    title="Social Media API",
    description="Social Media Clone with AI Agents",
    version="1.0.0",
    lifespan=lifespan
)

# Create uploads directory and mount static files
os.makedirs("uploads/videos", exist_ok=True)
app.mount("/uploads", StaticFiles(directory="uploads"), name="uploads")

# Add CORS middleware for development
# Allows all origins - restrict this in production
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include all routers with their prefixes
app.include_router(users.router, prefix="/api/users", tags=["users"])
app.include_router(posts.router, prefix="/api/posts", tags=["posts"])
app.include_router(comments.router, prefix="/api/comments", tags=["comments"])
app.include_router(follows.router, prefix="/api/follows", tags=["follows"])
app.include_router(notifications.router, prefix="/api/notifications", tags=["notifications"])
app.include_router(search.router, prefix="/api/search", tags=["search"])
app.include_router(trending.router, prefix="/api/trending", tags=["trending"])
app.include_router(agents.router, prefix="/api/agents", tags=["agents"])
app.include_router(chat.router)


@app.get("/")
async def root():
    """
    Root endpoint for health check.
    Returns API status message.
    """
    return {
        "status": "running",
        "message": "Social Media API is live"
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
