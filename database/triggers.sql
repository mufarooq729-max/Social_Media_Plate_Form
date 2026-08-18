-- ============================================================================
-- Triggers
-- ============================================================================
-- This file contains database triggers for:
-- - Auto-updating denormalized counts (follower_count, following_count, post_count, like_count, comment_count)
-- - Generating notifications for user interactions
-- ============================================================================

-- ============================================================================
-- DROP TRIGGERS (safe drop using BEGIN/EXCEPTION/END pattern)
-- ============================================================================
BEGIN EXECUTE IMMEDIATE 'DROP TRIGGER trg_like_insert'; EXCEPTION WHEN OTHERS THEN NULL; END;
/
BEGIN EXECUTE IMMEDIATE 'DROP TRIGGER trg_like_delete'; EXCEPTION WHEN OTHERS THEN NULL; END;
/
BEGIN EXECUTE IMMEDIATE 'DROP TRIGGER trg_comment_insert'; EXCEPTION WHEN OTHERS THEN NULL; END;
/
BEGIN EXECUTE IMMEDIATE 'DROP TRIGGER trg_comment_delete'; EXCEPTION WHEN OTHERS THEN NULL; END;
/
BEGIN EXECUTE IMMEDIATE 'DROP TRIGGER trg_follow_insert'; EXCEPTION WHEN OTHERS THEN NULL; END;
/
BEGIN EXECUTE IMMEDIATE 'DROP TRIGGER trg_follow_delete'; EXCEPTION WHEN OTHERS THEN NULL; END;
/
BEGIN EXECUTE IMMEDIATE 'DROP TRIGGER trg_post_insert'; EXCEPTION WHEN OTHERS THEN NULL; END;
/
BEGIN EXECUTE IMMEDIATE 'DROP TRIGGER trg_post_delete'; EXCEPTION WHEN OTHERS THEN NULL; END;
/

-- ============================================================================
-- CREATE TRIGGERS
-- ============================================================================

-- ----------------------------------------------------------------------------
-- TRIGGER: trg_like_insert
-- Increments like_count on posts when a like is added
-- Creates a notification for the post owner if they did not like their own post
-- ----------------------------------------------------------------------------
CREATE OR REPLACE TRIGGER trg_like_insert
AFTER INSERT ON likes
FOR EACH ROW
DECLARE
    v_post_owner NUMBER;
BEGIN
    UPDATE posts
    SET like_count = like_count + 1
    WHERE post_id = :NEW.post_id;
    
    SELECT user_id INTO v_post_owner
    FROM posts
    WHERE post_id = :NEW.post_id;
    
    IF v_post_owner != :NEW.user_id THEN
        INSERT INTO notifications (notif_id, user_id, type, ref_id, message, created_at)
        VALUES (seq_notifications.NEXTVAL, v_post_owner, 'like', :NEW.post_id, 'Someone liked your post', SYSTIMESTAMP);
    END IF;
END;
/

-- ----------------------------------------------------------------------------
-- TRIGGER: trg_like_delete
-- Decrements like_count on posts when a like is removed
-- Ensures like_count never goes below 0 using GREATEST function
-- ----------------------------------------------------------------------------
CREATE OR REPLACE TRIGGER trg_like_delete
AFTER DELETE ON likes
FOR EACH ROW
BEGIN
    UPDATE posts
    SET like_count = GREATEST(like_count - 1, 0)
    WHERE post_id = :OLD.post_id;
END;
/

-- ----------------------------------------------------------------------------
-- TRIGGER: trg_comment_insert
-- Increments comment_count on posts when a comment is added
-- Creates a notification for the post owner if they did not comment on their own post
-- ----------------------------------------------------------------------------
CREATE OR REPLACE TRIGGER trg_comment_insert
AFTER INSERT ON comments
FOR EACH ROW
DECLARE
    v_post_owner NUMBER;
BEGIN
    UPDATE posts
    SET comment_count = comment_count + 1
    WHERE post_id = :NEW.post_id;
    
    SELECT user_id INTO v_post_owner
    FROM posts
    WHERE post_id = :NEW.post_id;
    
    IF v_post_owner != :NEW.user_id THEN
        INSERT INTO notifications (notif_id, user_id, type, ref_id, message, created_at)
        VALUES (seq_notifications.NEXTVAL, v_post_owner, 'comment', :NEW.comment_id, 'Someone commented on your post', SYSTIMESTAMP);
    END IF;
END;
/

-- ----------------------------------------------------------------------------
-- TRIGGER: trg_comment_delete
-- Decrements comment_count on posts when a comment is removed
-- Ensures comment_count never goes below 0 using GREATEST function
-- ----------------------------------------------------------------------------
CREATE OR REPLACE TRIGGER trg_comment_delete
AFTER DELETE ON comments
FOR EACH ROW
BEGIN
    UPDATE posts
    SET comment_count = GREATEST(comment_count - 1, 0)
    WHERE post_id = :OLD.post_id;
END;
/

-- ----------------------------------------------------------------------------
-- TRIGGER: trg_follow_insert
-- Increments following_count on the follower and follower_count on the followee
-- Creates a notification for the followee about the new follower
-- ----------------------------------------------------------------------------
CREATE OR REPLACE TRIGGER trg_follow_insert
AFTER INSERT ON follows
FOR EACH ROW
BEGIN
    UPDATE users
    SET following_count = following_count + 1
    WHERE user_id = :NEW.follower_id;
    
    UPDATE users
    SET follower_count = follower_count + 1
    WHERE user_id = :NEW.followee_id;
    
    INSERT INTO notifications (notif_id, user_id, type, ref_id, message, created_at)
    VALUES (seq_notifications.NEXTVAL, :NEW.followee_id, 'follow', :NEW.follower_id, 'Someone started following you', SYSTIMESTAMP);
END;
/

-- ----------------------------------------------------------------------------
-- TRIGGER: trg_follow_delete
-- Decrements following_count on the follower and follower_count on the followee
-- Ensures counts never go below 0 using GREATEST function
-- ----------------------------------------------------------------------------
CREATE OR REPLACE TRIGGER trg_follow_delete
AFTER DELETE ON follows
FOR EACH ROW
BEGIN
    UPDATE users
    SET following_count = GREATEST(following_count - 1, 0)
    WHERE user_id = :OLD.follower_id;
    
    UPDATE users
    SET follower_count = GREATEST(follower_count - 1, 0)
    WHERE user_id = :OLD.followee_id;
END;
/

-- ----------------------------------------------------------------------------
-- TRIGGER: trg_post_insert
-- Increments post_count on the user who created the post
-- Creates notifications for all followers of the post author about the new post
-- ----------------------------------------------------------------------------
CREATE OR REPLACE TRIGGER trg_post_insert
AFTER INSERT ON posts
FOR EACH ROW
BEGIN
    UPDATE users
    SET post_count = post_count + 1
    WHERE user_id = :NEW.user_id;
    
    INSERT INTO notifications (notif_id, user_id, type, ref_id, message, created_at)
    SELECT seq_notifications.NEXTVAL, follower_id, 'new_post', :NEW.post_id, 'Someone you follow posted something new', SYSTIMESTAMP
    FROM follows
    WHERE followee_id = :NEW.user_id;
END;
/

-- ----------------------------------------------------------------------------
-- TRIGGER: trg_post_delete
-- Decrements post_count on the user who created the post
-- Ensures post_count never goes below 0 using GREATEST function
-- ----------------------------------------------------------------------------
CREATE OR REPLACE TRIGGER trg_post_delete
AFTER DELETE ON posts
FOR EACH ROW
BEGIN
    UPDATE users
    SET post_count = GREATEST(post_count - 1, 0)
    WHERE user_id = :OLD.user_id;
END;
/

-- ============================================================================
-- COMMIT TRANSACTION
-- ============================================================================
COMMIT;
