"""
Database configuration and session management for Oracle connection.
Uses SQLAlchemy ORM with oracledb in thin mode (no Oracle Client needed).
"""

import os
from dotenv import load_dotenv
from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker, declarative_base
from sqlalchemy.pool import QueuePool
import oracledb

# Load environment variables from .env file
load_dotenv()

# Oracle connection parameters
ORACLE_USER = os.getenv("ORACLE_USER")
ORACLE_PASSWORD = os.getenv("ORACLE_PASSWORD")
ORACLE_HOST = os.getenv("ORACLE_HOST")
ORACLE_PORT = os.getenv("ORACLE_PORT")
ORACLE_SERVICE = os.getenv("ORACLE_SERVICE")

# Construct Oracle connection string for SQLAlchemy
# Using thin mode (no Oracle Client installation required)
CONNECTION_STRING = (
    f"oracle+oracledb://{ORACLE_USER}:{ORACLE_PASSWORD}"
    f"@{ORACLE_HOST}:{ORACLE_PORT}/?service_name={ORACLE_SERVICE}"
)

# Create SQLAlchemy engine with connection pooling
engine = create_engine(
    CONNECTION_STRING,
    pool_size=10,
    max_overflow=20,
    pool_timeout=30,
    pool_recycle=3600,
    poolclass=QueuePool,
    echo=False  # Set to True for SQL query logging during development
)

# Create SessionLocal for database sessions
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# Create Base class for ORM models
Base = declarative_base()


def get_db():
    """
    Dependency function to get database session.
    Yields a session and ensures it is closed after use.
    """
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def test_connection():
    """
    Test the Oracle database connection.
    Prints success message or error details.
    """
    try:
        # Test connection using SQLAlchemy engine
        with engine.connect() as connection:
            connection.execute(text("SELECT 1 FROM dual"))
        print("✓ Oracle database connection successful")
        return True
    except Exception as e:
        print(f"✗ Oracle database connection failed: {e}")
        return False


if __name__ == "__main__":
    # Test connection when run directly
    test_connection()
