-- ============================================================================
-- Materialized Views
-- ============================================================================
-- This file contains materialized views for:
-- - Pre-computed trending posts for fast queries
-- - User engagement statistics to avoid expensive aggregations
-- - Hashtag usage counts for trending suggestions
-- Oracle Scheduler jobs for automatic refresh of materialized views
-- ============================================================================

-- ============================================================================
-- DROP MATERIALIZED VIEWS (safe drop using BEGIN/EXCEPTION/END pattern)
-- ============================================================================
BEGIN EXECUTE IMMEDIATE 'DROP MATERIALIZED VIEW mv_trending_posts'; EXCEPTION WHEN OTHERS THEN NULL; END;
/
BEGIN EXECUTE IMMEDIATE 'DROP MATERIALIZED VIEW mv_user_stats'; EXCEPTION WHEN OTHERS THEN NULL; END;
/
BEGIN EXECUTE IMMEDIATE 'DROP MATERIALIZED VIEW mv_hashtag_counts'; EXCEPTION WHEN OTHERS THEN NULL; END;
/

-- ============================================================================
-- DROP SCHEDULER JOBS (safe drop using BEGIN/EXCEPTION/END pattern)
-- ============================================================================
BEGIN DBMS_SCHEDULER.DROP_JOB('JOB_REFRESH_TRENDING'); EXCEPTION WHEN OTHERS THEN NULL; END;
/
BEGIN DBMS_SCHEDULER.DROP_JOB('JOB_REFRESH_USER_STATS'); EXCEPTION WHEN OTHERS THEN NULL; END;
/
BEGIN DBMS_SCHEDULER.DROP_JOB('JOB_REFRESH_HASHTAGS'); EXCEPTION WHEN OTHERS THEN NULL; END;
/

-- ============================================================================
-- CREATE MATERIALIZED VIEWS
-- ============================================================================

-- ----------------------------------------------------------------------------
-- MATERIALIZED VIEW: mv_trending_posts
-- Purpose: Pre-computes the most liked posts in the last 24 hours
-- for fast trending page queries
-- ----------------------------------------------------------------------------
CREATE MATERIALIZED VIEW mv_trending_posts
BUILD IMMEDIATE
REFRESH COMPLETE ON DEMAND
AS
SELECT 
    p.post_id,
    p.content,
    p.like_count,
    p.comment_count,
    p.created_at,
    u.user_id,
    u.username,
    u.avatar_url,
    COUNT(l.user_id) AS likes_last_24h
FROM posts p
JOIN users u ON p.user_id = u.user_id
LEFT JOIN likes l ON p.post_id = l.post_id
    AND l.created_at > SYSTIMESTAMP - INTERVAL '24' HOUR
WHERE p.moderation_status = 'approved'
GROUP BY p.post_id, p.content, p.like_count, p.comment_count,
         p.created_at, u.user_id, u.username, u.avatar_url
ORDER BY likes_last_24h DESC;

-- ----------------------------------------------------------------------------
-- MATERIALIZED VIEW: mv_user_stats
-- Purpose: Pre-computes user engagement statistics to avoid
-- expensive joins and aggregations on every profile request
-- ----------------------------------------------------------------------------
CREATE MATERIALIZED VIEW mv_user_stats
BUILD IMMEDIATE
REFRESH COMPLETE ON DEMAND
AS
SELECT
    u.user_id,
    u.username,
    u.follower_count,
    u.following_count,
    COUNT(DISTINCT p.post_id) AS total_posts,
    COALESCE(SUM(p.like_count), 0) AS total_likes_received,
    COALESCE(SUM(p.comment_count), 0) AS total_comments_received,
    ROUND(COALESCE(AVG(p.like_count), 0), 2) AS avg_likes_per_post
FROM users u
LEFT JOIN posts p ON u.user_id = p.user_id
    AND p.moderation_status = 'approved'
GROUP BY u.user_id, u.username, u.follower_count, u.following_count;

-- ----------------------------------------------------------------------------
-- MATERIALIZED VIEW: mv_hashtag_counts
-- Purpose: Pre-computes hashtag usage counts for trending 
-- hashtag suggestions and explore page
-- ----------------------------------------------------------------------------
CREATE MATERIALIZED VIEW mv_hashtag_counts
BUILD IMMEDIATE
REFRESH COMPLETE ON DEMAND
AS
SELECT
    h.hashtag_id,
    h.tag,
    COUNT(ph.post_id) AS usage_count,
    MAX(p.created_at) AS last_used_at
FROM hashtags h
LEFT JOIN post_hashtags ph ON h.hashtag_id = ph.hashtag_id
LEFT JOIN posts p ON ph.post_id = p.post_id
    AND p.moderation_status = 'approved'
GROUP BY h.hashtag_id, h.tag
ORDER BY usage_count DESC;

-- ============================================================================
-- CREATE ORACLE SCHEDULER JOBS FOR AUTO-REFRESH
-- ============================================================================

-- ----------------------------------------------------------------------------
-- SCHEDULER JOB: JOB_REFRESH_TRENDING
-- Purpose: Refreshes mv_trending_posts every 30 minutes
-- ----------------------------------------------------------------------------
BEGIN
  DBMS_SCHEDULER.CREATE_JOB(
    job_name        => 'JOB_REFRESH_TRENDING',
    job_type        => 'PLSQL_BLOCK',
    job_action      => 'BEGIN DBMS_MVIEW.REFRESH(''MV_TRENDING_POSTS'', ''C''); END;',
    start_date      => SYSTIMESTAMP,
    repeat_interval => 'FREQ=MINUTELY;INTERVAL=30',
    enabled         => TRUE,
    comments        => 'Refreshes trending posts every 30 minutes'
  );
END;
/

-- ----------------------------------------------------------------------------
-- SCHEDULER JOB: JOB_REFRESH_USER_STATS
-- Purpose: Refreshes mv_user_stats every 60 minutes
-- ----------------------------------------------------------------------------
BEGIN
  DBMS_SCHEDULER.CREATE_JOB(
    job_name        => 'JOB_REFRESH_USER_STATS',
    job_type        => 'PLSQL_BLOCK',
    job_action      => 'BEGIN DBMS_MVIEW.REFRESH(''MV_USER_STATS'', ''C''); END;',
    start_date      => SYSTIMESTAMP,
    repeat_interval => 'FREQ=MINUTELY;INTERVAL=60',
    enabled         => TRUE,
    comments        => 'Refreshes user stats every 60 minutes'
  );
END;
/

-- ----------------------------------------------------------------------------
-- SCHEDULER JOB: JOB_REFRESH_HASHTAGS
-- Purpose: Refreshes mv_hashtag_counts every 60 minutes
-- ----------------------------------------------------------------------------
BEGIN
  DBMS_SCHEDULER.CREATE_JOB(
    job_name        => 'JOB_REFRESH_HASHTAGS',
    job_type        => 'PLSQL_BLOCK',
    job_action      => 'BEGIN DBMS_MVIEW.REFRESH(''MV_HASHTAG_COUNTS'', ''C''); END;',
    start_date      => SYSTIMESTAMP,
    repeat_interval => 'FREQ=MINUTELY;INTERVAL=60',
    enabled         => TRUE,
    comments        => 'Refreshes hashtag counts every 60 minutes'
  );
END;
/

-- ============================================================================
-- CREATE INDEXES ON MATERIALIZED VIEWS
-- ============================================================================

-- Index for fast querying of trending posts by likes
CREATE INDEX idx_mv_trending_likes ON mv_trending_posts(likes_last_24h DESC);

-- Index for fast user stats lookup by user_id
CREATE INDEX idx_mv_user_stats_user ON mv_user_stats(user_id);

-- Index for fast hashtag queries by usage count
CREATE INDEX idx_mv_hashtag_count ON mv_hashtag_counts(usage_count DESC);

-- ============================================================================
-- COMMIT TRANSACTION
-- ============================================================================
COMMIT;


SELECT user_id, username, email, follower_count, 
       following_count, post_count, created_at 
FROM users;

SELECT * FROM user_preferences;

-- Check post was created
SELECT post_id, user_id, content, like_count, 
       moderation_status, created_at 
FROM posts;

-- Check hashtags were created
SELECT * FROM hashtags;

-- Check post_hashtags links
SELECT * FROM post_hashtags;

-- Check like was saved
SELECT * FROM likes;

-- Check notifications were created by triggers
SELECT * FROM notifications;


-- Check comments
SELECT c.comment_id, c.content, c.sentiment, 
       c.user_id, c.post_id, c.created_at 
FROM comments c;

-- Check follows
SELECT * FROM follows;

-- Check notifications created by follow trigger
SELECT * FROM notifications;

-- Check both users exist
SELECT user_id, username, follower_count, 
       following_count FROM users;


ALTER TABLE users MODIFY avatar_url CLOB;



-- Step 1: Add a new CLOB column
ALTER TABLE users ADD avatar_url_clob CLOB;

-- Step 2: Copy existing data
UPDATE users SET avatar_url_clob = avatar_url;
COMMIT;

-- Step 3: Drop old column
ALTER TABLE users DROP COLUMN avatar_url;

-- Step 4: Rename new column
ALTER TABLE users RENAME COLUMN avatar_url_clob TO avatar_url;

COMMIT;

ALTER TABLE posts ADD media_url CLOB;
COMMIT;


-- Drop old materialized view
DROP MATERIALIZED VIEW mv_trending_posts;

-- Recreate without CLOB columns
CREATE MATERIALIZED VIEW mv_trending_posts
BUILD IMMEDIATE
REFRESH COMPLETE ON DEMAND
AS
SELECT 
    p.post_id,
    CAST(SUBSTR(p.content, 1, 500) AS VARCHAR2(500)) AS content,
    p.like_count,
    p.comment_count,
    p.created_at,
    u.user_id,
    u.username,
    CAST(SUBSTR(u.avatar_url, 1, 500) AS VARCHAR2(500)) AS avatar_url,
    COUNT(l.user_id) AS likes_last_24h
FROM posts p
JOIN users u ON p.user_id = u.user_id
LEFT JOIN likes l ON p.post_id = l.post_id
    AND l.created_at > SYSTIMESTAMP - INTERVAL '24' HOUR
WHERE p.moderation_status = 'approved'
GROUP BY p.post_id, 
         CAST(SUBSTR(p.content, 1, 500) AS VARCHAR2(500)),
         p.like_count, p.comment_count, p.created_at,
         u.user_id, u.username,
         CAST(SUBSTR(u.avatar_url, 1, 500) AS VARCHAR2(500))
ORDER BY likes_last_24h DESC;

-- Recreate index on it
CREATE INDEX idx_mv_trending_likes ON mv_trending_posts(likes_last_24h DESC);

COMMIT;

ALTER TABLE posts ADD media_url CLOB;

SELECT column_name, data_type, data_length, char_used 
FROM user_tab_columns 
WHERE table_name = 'POSTS' 
AND column_name = 'MEDIA_URL';


SELECT post_id, content, media_url 
FROM posts 
ORDER BY created_at DESC 
FETCH FIRST 5 ROWS ONLY;
















DROP MATERIALIZED VIEW mv_trending_posts;
DROP MATERIALIZED VIEW mv_user_stats;
DROP MATERIALIZED VIEW mv_hashtag_counts;

CREATE MATERIALIZED VIEW mv_trending_posts
BUILD IMMEDIATE
REFRESH COMPLETE ON DEMAND
AS
SELECT 
    p.post_id,
    CAST(SUBSTR(p.content, 1, 500) AS VARCHAR2(500)) AS content,
    p.like_count,
    p.comment_count,
    p.created_at,
    u.user_id,
    u.username,
    COUNT(l.user_id) AS likes_last_24h,
    'approved' AS moderation_status
FROM posts p
JOIN users u ON p.user_id = u.user_id
LEFT JOIN likes l ON p.post_id = l.post_id
    AND l.created_at > SYSTIMESTAMP - INTERVAL '24' HOUR
WHERE p.moderation_status = 'approved'
GROUP BY p.post_id, 
    CAST(SUBSTR(p.content, 1, 500) AS VARCHAR2(500)),
    p.like_count, p.comment_count, 
    p.created_at, u.user_id, u.username
ORDER BY likes_last_24h DESC;

CREATE MATERIALIZED VIEW mv_user_stats
BUILD IMMEDIATE
REFRESH COMPLETE ON DEMAND
AS
SELECT
    u.user_id,
    u.username,
    u.follower_count,
    u.following_count,
    COUNT(DISTINCT p.post_id) AS total_posts,
    COALESCE(SUM(p.like_count), 0) AS total_likes_received,
    COALESCE(SUM(p.comment_count), 0) AS total_comments_received,
    ROUND(COALESCE(AVG(p.like_count), 0), 2) AS avg_likes_per_post
FROM users u
LEFT JOIN posts p ON u.user_id = p.user_id
    AND p.moderation_status = 'approved'
GROUP BY u.user_id, u.username, 
    u.follower_count, u.following_count;

CREATE MATERIALIZED VIEW mv_hashtag_counts
BUILD IMMEDIATE
REFRESH COMPLETE ON DEMAND
AS
SELECT
    h.hashtag_id,
    h.tag,
    COUNT(ph.post_id) AS usage_count,
    MAX(p.created_at) AS last_used_at
FROM hashtags h
LEFT JOIN post_hashtags ph ON h.hashtag_id = ph.hashtag_id
LEFT JOIN posts p ON ph.post_id = p.post_id
    AND p.moderation_status = 'approved'
GROUP BY h.hashtag_id, h.tag
ORDER BY usage_count DESC;

CREATE INDEX idx_mv_trending_likes ON mv_trending_posts(likes_last_24h DESC);
CREATE INDEX idx_mv_user_stats_user ON mv_user_stats(user_id);
CREATE INDEX idx_mv_hashtag_count ON mv_hashtag_counts(usage_count DESC);

COMMIT;


-- Check if mv_trending_posts exists
SELECT mview_name FROM user_mviews;

ALTER TABLE posts ADD video_url VARCHAR2(500);
COMMIT;






-- Sequences for chat
CREATE SEQUENCE seq_conversations START WITH 1 INCREMENT BY 1 NOCACHE NOCYCLE;
CREATE SEQUENCE seq_messages START WITH 1 INCREMENT BY 1 NOCACHE NOCYCLE;

-- Conversations table
CREATE TABLE conversations (
    conv_id NUMBER DEFAULT seq_conversations.NEXTVAL PRIMARY KEY,
    user1_id NUMBER NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    user2_id NUMBER NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    last_message_at TIMESTAMP DEFAULT SYSTIMESTAMP,
    created_at TIMESTAMP DEFAULT SYSTIMESTAMP,
    CONSTRAINT chk_conv_users CHECK (user1_id < user2_id),
    CONSTRAINT uq_conversation UNIQUE (user1_id, user2_id)
);

-- Messages table
CREATE TABLE messages (
    message_id NUMBER DEFAULT seq_messages.NEXTVAL PRIMARY KEY,
    conv_id NUMBER NOT NULL REFERENCES conversations(conv_id) ON DELETE CASCADE,
    sender_id NUMBER NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    content VARCHAR2(2000),
    media_url CLOB,
    is_read NUMBER(1) DEFAULT 0,
    created_at TIMESTAMP DEFAULT SYSTIMESTAMP
);

-- Indexes for fast lookup
CREATE INDEX idx_conv_user1 ON conversations(user1_id);
CREATE INDEX idx_conv_user2 ON conversations(user2_id);
CREATE INDEX idx_conv_last_msg ON conversations(last_message_at DESC);
CREATE INDEX idx_messages_conv ON messages(conv_id, created_at ASC);
CREATE INDEX idx_messages_sender ON messages(sender_id);

COMMIT;


































