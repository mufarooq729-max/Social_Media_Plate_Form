-- ============================================================================
-- Stored Procedures
-- ============================================================================
-- This file contains stored procedures for:
-- - User follow and unfollow operations
-- - Feed generation with pagination and relevance scoring
-- - Notification retrieval and management
-- - User profile retrieval with preferences
-- ============================================================================

-- ============================================================================
-- DROP PROCEDURES (safe drop using BEGIN/EXCEPTION/END pattern)
-- ============================================================================
BEGIN EXECUTE IMMEDIATE 'DROP PROCEDURE sp_follow_user'; EXCEPTION WHEN OTHERS THEN NULL; END;
/
BEGIN EXECUTE IMMEDIATE 'DROP PROCEDURE sp_unfollow_user'; EXCEPTION WHEN OTHERS THEN NULL; END;
/
BEGIN EXECUTE IMMEDIATE 'DROP PROCEDURE sp_get_feed'; EXCEPTION WHEN OTHERS THEN NULL; END;
/
BEGIN EXECUTE IMMEDIATE 'DROP PROCEDURE sp_get_notifications'; EXCEPTION WHEN OTHERS THEN NULL; END;
/
BEGIN EXECUTE IMMEDIATE 'DROP PROCEDURE sp_mark_notifications_read'; EXCEPTION WHEN OTHERS THEN NULL; END;
/
BEGIN EXECUTE IMMEDIATE 'DROP PROCEDURE sp_get_user_profile'; EXCEPTION WHEN OTHERS THEN NULL; END;
/

-- ============================================================================
-- CREATE PROCEDURES
-- ============================================================================

-- ----------------------------------------------------------------------------
-- PROCEDURE: sp_follow_user
-- Creates a follow relationship between two users
-- Raises error if already following
-- ----------------------------------------------------------------------------
CREATE OR REPLACE PROCEDURE sp_follow_user (
    p_follower_id IN NUMBER,
    p_followee_id IN NUMBER
)
AS
    v_count NUMBER;
BEGIN
    SELECT COUNT(*) INTO v_count
    FROM follows
    WHERE follower_id = p_follower_id
    AND followee_id = p_followee_id;
    
    IF v_count > 0 THEN
        RAISE_APPLICATION_ERROR(-20001, 'Already following');
    END IF;
    
    INSERT INTO follows (follower_id, followee_id)
    VALUES (p_follower_id, p_followee_id);
    
    COMMIT;
EXCEPTION
    WHEN OTHERS THEN
        ROLLBACK;
        RAISE;
END;
/

-- ----------------------------------------------------------------------------
-- PROCEDURE: sp_unfollow_user
-- Removes a follow relationship between two users
-- Raises error if not following
-- ----------------------------------------------------------------------------
CREATE OR REPLACE PROCEDURE sp_unfollow_user (
    p_follower_id IN NUMBER,
    p_followee_id IN NUMBER
)
AS
BEGIN
    DELETE FROM follows
    WHERE follower_id = p_follower_id
    AND followee_id = p_followee_id;
    
    IF SQL%ROWCOUNT = 0 THEN
        RAISE_APPLICATION_ERROR(-20002, 'Not following this user');
    END IF;
    
    COMMIT;
EXCEPTION
    WHEN OTHERS THEN
        ROLLBACK;
        RAISE;
END;


-- ----------------------------------------------------------------------------
-- PROCEDURE: sp_get_feed
-- Retrieves paginated feed of posts from followed users
-- Includes relevance scores from feed_scores table
-- Filters by approved moderation status
-- ----------------------------------------------------------------------------
CREATE OR REPLACE PROCEDURE sp_get_feed (
    p_user_id IN NUMBER,
    p_page IN NUMBER,
    p_page_size IN NUMBER,
    p_cursor OUT SYS_REFCURSOR
)
AS
BEGIN
    OPEN p_cursor FOR
    SELECT p.post_id, p.content, p.like_count, p.comment_count,
           p.moderation_status, p.created_at,
           u.user_id, u.username, u.avatar_url,
           COALESCE(fs.score, 0) as relevance_score
    FROM posts p
    JOIN users u ON p.user_id = u.user_id
    LEFT JOIN feed_scores fs ON fs.post_id = p.post_id 
      AND fs.user_id = p_user_id
    WHERE p.user_id IN (
        SELECT followee_id FROM follows WHERE follower_id = p_user_id
    )
    AND p.moderation_status = 'approved'
    ORDER BY COALESCE(fs.score, 0) DESC, p.created_at DESC
    OFFSET (p_page - 1) * p_page_size ROWS
    FETCH NEXT p_page_size ROWS ONLY;
END;
/

-- ----------------------------------------------------------------------------
-- PROCEDURE: sp_get_notifications
-- Retrieves recent notifications for a user
-- Returns up to 50 most recent notifications
-- ----------------------------------------------------------------------------
CREATE OR REPLACE PROCEDURE sp_get_notifications (
    p_user_id IN NUMBER,
    p_cursor OUT SYS_REFCURSOR
)
AS
BEGIN
    OPEN p_cursor FOR
    SELECT notif_id, user_id, type, ref_id, message, is_read, created_at
    FROM notifications
    WHERE user_id = p_user_id
    ORDER BY created_at DESC
    FETCH FIRST 50 ROWS ONLY;
END;
/

-- ----------------------------------------------------------------------------
-- PROCEDURE: sp_mark_notifications_read
-- Marks all unread notifications for a user as read
-- Updates is_read flag to 1 for unread notifications
-- ----------------------------------------------------------------------------
CREATE OR REPLACE PROCEDURE sp_mark_notifications_read (
    p_user_id IN NUMBER
)
AS
BEGIN
    UPDATE notifications
    SET is_read = 1
    WHERE user_id = p_user_id
    AND is_read = 0;
    
    COMMIT;
END;
/

-- ----------------------------------------------------------------------------
-- PROCEDURE: sp_get_user_profile
-- Retrieves user profile information including preferences
-- Joins users table with user_preferences table
-- ----------------------------------------------------------------------------
CREATE OR REPLACE PROCEDURE sp_get_user_profile (
    p_user_id IN NUMBER,
    p_cursor OUT SYS_REFCURSOR
)
AS
BEGIN
    OPEN p_cursor FOR
    SELECT u.user_id, u.username, u.email, u.bio, u.avatar_url,
           u.follower_count, u.following_count, u.post_count, u.created_at,
           up.interests, up.preferred_posting_time, up.content_type_preference
    FROM users u
    LEFT JOIN user_preferences up ON u.user_id = up.user_id
    WHERE u.user_id = p_user_id;
END;
/

-- ============================================================================
-- COMMIT TRANSACTION
-- ============================================================================
COMMIT;
