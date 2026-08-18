"""
Router package for API endpoints.
Imports all router modules for easy inclusion in main app.
"""

from . import users, posts, comments, follows, notifications, search, trending, agents

__all__ = ["users", "posts", "comments", "follows", "notifications", "search", "trending", "agents"]
