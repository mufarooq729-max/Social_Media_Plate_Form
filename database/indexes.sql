-- ============================================================================
-- Indexes
-- ============================================================================
-- This file contains performance optimization indexes for:
-- - Posts feed queries and trending posts
-- - Follow relationship lookups
-- - Like and comment retrieval
-- - Notification filtering
-- - Feed scoring and personalization
-- - AI chat history queries
-- - Moderation log filtering
-- - Archive queries
-- - User authentication lookups
-- ============================================================================

-- ============================================================================
-- DROP INDEXES (safe drop using BEGIN/EXCEPTION/END pattern)
-- ============================================================================
BEGIN EXECUTE IMMEDIATE 'DROP INDEX idx_posts_user_date'; EXCEPTION WHEN OTHERS THEN NULL; END;
/
BEGIN EXECUTE IMMEDIATE 'DROP INDEX idx_posts_moderation'; EXCEPTION WHEN OTHERS THEN NULL; END;
/
BEGIN EXECUTE IMMEDIATE 'DROP INDEX idx_posts_like_count'; EXCEPTION WHEN OTHERS THEN NULL; END;
/
BEGIN EXECUTE IMMEDIATE 'DROP INDEX idx_follows_followee'; EXCEPTION WHEN OTHERS THEN NULL; END;
/
BEGIN EXECUTE IMMEDIATE 'DROP INDEX idx_follows_follower'; EXCEPTION WHEN OTHERS THEN NULL; END;
/
BEGIN EXECUTE IMMEDIATE 'DROP INDEX idx_likes_post'; EXCEPTION WHEN OTHERS THEN NULL; END;
/
BEGIN EXECUTE IMMEDIATE 'DROP INDEX idx_likes_user'; EXCEPTION WHEN OTHERS THEN NULL; END;
/
BEGIN EXECUTE IMMEDIATE 'DROP INDEX idx_comments_post'; EXCEPTION WHEN OTHERS THEN NULL; END;
/
BEGIN EXECUTE IMMEDIATE 'DROP INDEX idx_comments_sentiment'; EXCEPTION WHEN OTHERS THEN NULL; END;
/
BEGIN EXECUTE IMMEDIATE 'DROP INDEX idx_notifications_user_read'; EXCEPTION WHEN OTHERS THEN NULL; END;
/
BEGIN EXECUTE IMMEDIATE 'DROP INDEX idx_feed_scores_user'; EXCEPTION WHEN OTHERS THEN NULL; END;
/
BEGIN EXECUTE IMMEDIATE 'DROP INDEX idx_ai_chat_user_agent'; EXCEPTION WHEN OTHERS THEN NULL; END;
/
BEGIN EXECUTE IMMEDIATE 'DROP INDEX idx_modlog_user'; EXCEPTION WHEN OTHERS THEN NULL; END;
/
BEGIN EXECUTE IMMEDIATE 'DROP INDEX idx_modlog_action'; EXCEPTION WHEN OTHERS THEN NULL; END;
/
BEGIN EXECUTE IMMEDIATE 'DROP INDEX idx_posts_archive_user'; EXCEPTION WHEN OTHERS THEN NULL; END;
/
BEGIN EXECUTE IMMEDIATE 'DROP INDEX idx_users_username'; EXCEPTION WHEN OTHERS THEN NULL; END;
/
BEGIN EXECUTE IMMEDIATE 'DROP INDEX idx_users_email'; EXCEPTION WHEN OTHERS THEN NULL; END;
/

-- ============================================================================
-- CREATE INDEXES
-- ============================================================================

-- ----------------------------------------------------------------------------
-- GROUP 1: Posts indexes
-- ----------------------------------------------------------------------------

-- Index for feed query - get posts by a specific user ordered by date
CREATE INDEX idx_posts_user_date ON posts(user_id, created_at DESC);

-- Index to filter approved posts for feed
CREATE INDEX idx_posts_moderation ON posts(moderation_status, created_at DESC);

-- Index for trending posts query
CREATE INDEX idx_posts_like_count ON posts(like_count DESC);

-- ----------------------------------------------------------------------------
-- GROUP 2: Follows indexes
-- ----------------------------------------------------------------------------

-- Index to find all followers of a user
CREATE INDEX idx_follows_followee ON follows(followee_id);

-- Index to find all users that a user follows
CREATE INDEX idx_follows_follower ON follows(follower_id);

-- ----------------------------------------------------------------------------
-- GROUP 3: Likes indexes
-- ----------------------------------------------------------------------------

-- Index to get all likes for a post
CREATE INDEX idx_likes_post ON likes(post_id, created_at DESC);

-- Index to get all posts liked by a user
CREATE INDEX idx_likes_user ON likes(user_id);

-- ----------------------------------------------------------------------------
-- GROUP 4: Comments indexes
-- ----------------------------------------------------------------------------

-- Index to get all comments on a post ordered by date
CREATE INDEX idx_comments_post ON comments(post_id, created_at DESC);

-- Index for sentiment analysis queries per post
CREATE INDEX idx_comments_sentiment ON comments(post_id, sentiment);

-- ----------------------------------------------------------------------------
-- GROUP 5: Notifications indexes
-- ----------------------------------------------------------------------------

-- Index to get unread notifications for a user fast
CREATE INDEX idx_notifications_user_read ON notifications(user_id, is_read, created_at DESC);

-- ----------------------------------------------------------------------------
-- GROUP 6: Feed scores indexes
-- ----------------------------------------------------------------------------

-- Index to get ranked feed for a specific user
CREATE INDEX idx_feed_scores_user ON feed_scores(user_id, score DESC);

-- ----------------------------------------------------------------------------
-- GROUP 7: AI chat history indexes
-- ----------------------------------------------------------------------------

-- Index to get chat history for a user with a specific agent
CREATE INDEX idx_ai_chat_user_agent ON ai_chat_history(user_id, agent_type, created_at DESC);

-- ----------------------------------------------------------------------------
-- GROUP 8: Moderation indexes
-- ----------------------------------------------------------------------------

-- Index to get moderation history for a specific user
CREATE INDEX idx_modlog_user ON moderation_log(user_id, checked_at DESC);

-- Index to filter moderation logs by action taken
CREATE INDEX idx_modlog_action ON moderation_log(action_taken, checked_at DESC);

-- ----------------------------------------------------------------------------
-- GROUP 9: Posts archive indexes
-- ----------------------------------------------------------------------------

-- Index to query archived posts by user
CREATE INDEX idx_posts_archive_user ON posts_archive(user_id, original_created_at DESC);

-- ----------------------------------------------------------------------------
-- GROUP 10: Username and email search
-- ----------------------------------------------------------------------------

-- Index for username search and login lookup
CREATE INDEX idx_users_username ON users(username);

-- Index for email lookup during login
CREATE INDEX idx_users_email ON users(email);

-- ============================================================================
-- COMMIT TRANSACTION
-- ============================================================================
COMMIT;
