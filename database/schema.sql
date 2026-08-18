-- ============================================================================
-- Social Media Clone Database Schema
-- Oracle SQL
-- ============================================================================
-- Connection Details:
--   Username: system
--   Password: system123
--   Host: localhost
--   Port: 1521
--   Service Name: orclpdb
-- ============================================================================

-- ============================================================================
-- DROP TABLES (in correct order to respect foreign key dependencies)
-- ============================================================================
BEGIN EXECUTE IMMEDIATE 'DROP TABLE post_hashtags CASCADE CONSTRAINTS'; EXCEPTION WHEN OTHERS THEN NULL; END;
/
BEGIN EXECUTE IMMEDIATE 'DROP TABLE hashtags CASCADE CONSTRAINTS'; EXCEPTION WHEN OTHERS THEN NULL; END;
/
BEGIN EXECUTE IMMEDIATE 'DROP TABLE feed_scores CASCADE CONSTRAINTS'; EXCEPTION WHEN OTHERS THEN NULL; END;
/
BEGIN EXECUTE IMMEDIATE 'DROP TABLE user_preferences CASCADE CONSTRAINTS'; EXCEPTION WHEN OTHERS THEN NULL; END;
/
BEGIN EXECUTE IMMEDIATE 'DROP TABLE ai_chat_history CASCADE CONSTRAINTS'; EXCEPTION WHEN OTHERS THEN NULL; END;
/
BEGIN EXECUTE IMMEDIATE 'DROP TABLE moderation_log CASCADE CONSTRAINTS'; EXCEPTION WHEN OTHERS THEN NULL; END;
/
BEGIN EXECUTE IMMEDIATE 'DROP TABLE comments CASCADE CONSTRAINTS'; EXCEPTION WHEN OTHERS THEN NULL; END;
/
BEGIN EXECUTE IMMEDIATE 'DROP TABLE likes CASCADE CONSTRAINTS'; EXCEPTION WHEN OTHERS THEN NULL; END;
/
BEGIN EXECUTE IMMEDIATE 'DROP TABLE follows CASCADE CONSTRAINTS'; EXCEPTION WHEN OTHERS THEN NULL; END;
/
BEGIN EXECUTE IMMEDIATE 'DROP TABLE posts_archive CASCADE CONSTRAINTS'; EXCEPTION WHEN OTHERS THEN NULL; END;
/
BEGIN EXECUTE IMMEDIATE 'DROP TABLE posts CASCADE CONSTRAINTS'; EXCEPTION WHEN OTHERS THEN NULL; END;
/
BEGIN EXECUTE IMMEDIATE 'DROP TABLE notifications CASCADE CONSTRAINTS'; EXCEPTION WHEN OTHERS THEN NULL; END;
/
BEGIN EXECUTE IMMEDIATE 'DROP TABLE users CASCADE CONSTRAINTS'; EXCEPTION WHEN OTHERS THEN NULL; END;
/

-- ============================================================================
-- DROP SEQUENCES
-- ============================================================================
BEGIN EXECUTE IMMEDIATE 'DROP SEQUENCE seq_users'; EXCEPTION WHEN OTHERS THEN NULL; END;
/
BEGIN EXECUTE IMMEDIATE 'DROP SEQUENCE seq_posts'; EXCEPTION WHEN OTHERS THEN NULL; END;
/
BEGIN EXECUTE IMMEDIATE 'DROP SEQUENCE seq_comments'; EXCEPTION WHEN OTHERS THEN NULL; END;
/
BEGIN EXECUTE IMMEDIATE 'DROP SEQUENCE seq_notifications'; EXCEPTION WHEN OTHERS THEN NULL; END;
/
BEGIN EXECUTE IMMEDIATE 'DROP SEQUENCE seq_hashtags'; EXCEPTION WHEN OTHERS THEN NULL; END;
/
BEGIN EXECUTE IMMEDIATE 'DROP SEQUENCE seq_moderation_log'; EXCEPTION WHEN OTHERS THEN NULL; END;
/
BEGIN EXECUTE IMMEDIATE 'DROP SEQUENCE seq_ai_chat_history'; EXCEPTION WHEN OTHERS THEN NULL; END;
/
BEGIN EXECUTE IMMEDIATE 'DROP SEQUENCE seq_feed_scores'; EXCEPTION WHEN OTHERS THEN NULL; END;
/
BEGIN EXECUTE IMMEDIATE 'DROP SEQUENCE seq_user_preferences'; EXCEPTION WHEN OTHERS THEN NULL; END;
/
BEGIN EXECUTE IMMEDIATE 'DROP SEQUENCE seq_posts_archive'; EXCEPTION WHEN OTHERS THEN NULL; END;
/

-- ============================================================================
-- CREATE SEQUENCES
-- ============================================================================
CREATE SEQUENCE seq_users START WITH 1 INCREMENT BY 1 NOCACHE NOCYCLE;
CREATE SEQUENCE seq_posts START WITH 1 INCREMENT BY 1 NOCACHE NOCYCLE;
CREATE SEQUENCE seq_comments START WITH 1 INCREMENT BY 1 NOCACHE NOCYCLE;
CREATE SEQUENCE seq_notifications START WITH 1 INCREMENT BY 1 NOCACHE NOCYCLE;
CREATE SEQUENCE seq_hashtags START WITH 1 INCREMENT BY 1 NOCACHE NOCYCLE;
CREATE SEQUENCE seq_moderation_log START WITH 1 INCREMENT BY 1 NOCACHE NOCYCLE;
CREATE SEQUENCE seq_ai_chat_history START WITH 1 INCREMENT BY 1 NOCACHE NOCYCLE;
CREATE SEQUENCE seq_feed_scores START WITH 1 INCREMENT BY 1 NOCACHE NOCYCLE;
CREATE SEQUENCE seq_user_preferences START WITH 1 INCREMENT BY 1 NOCACHE NOCYCLE;
CREATE SEQUENCE seq_posts_archive START WITH 1 INCREMENT BY 1 NOCACHE NOCYCLE;

-- ============================================================================
-- CREATE TABLES
-- ============================================================================

-- ----------------------------------------------------------------------------
-- TABLE: users
-- Stores user account information including profile details and statistics
-- ----------------------------------------------------------------------------
CREATE TABLE users (
    user_id NUMBER DEFAULT seq_users.NEXTVAL PRIMARY KEY,
    username VARCHAR2(50) UNIQUE NOT NULL,
    email VARCHAR2(100) UNIQUE NOT NULL,
    password_hash VARCHAR2(255) NOT NULL,
    bio VARCHAR2(300),
    avatar_url VARCHAR2(500),
    follower_count NUMBER DEFAULT 0,
    following_count NUMBER DEFAULT 0,
    post_count NUMBER DEFAULT 0,
    created_at TIMESTAMP DEFAULT SYSTIMESTAMP,
    updated_at TIMESTAMP DEFAULT SYSTIMESTAMP
);

COMMENT ON TABLE users IS 'Stores user account information including profile details and statistics';

-- ----------------------------------------------------------------------------
-- TABLE: posts
-- Stores user posts with content, engagement metrics, and moderation status
-- Normal table with proper PRIMARY KEY to allow foreign key references
-- ----------------------------------------------------------------------------
CREATE TABLE posts (
    post_id NUMBER DEFAULT seq_posts.NEXTVAL PRIMARY KEY,
    user_id NUMBER NOT NULL,
    content VARCHAR2(2000) NOT NULL,
    like_count NUMBER DEFAULT 0,
    comment_count NUMBER DEFAULT 0,
    moderation_status VARCHAR2(20) DEFAULT 'pending',
    created_at TIMESTAMP DEFAULT SYSTIMESTAMP,
    updated_at TIMESTAMP DEFAULT SYSTIMESTAMP,
    CONSTRAINT fk_posts_user FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
    CONSTRAINT chk_moderation_status CHECK (moderation_status IN ('pending','approved','rejected'))
);

COMMENT ON TABLE posts IS 'Stores user posts with content, engagement metrics, and moderation status';

-- ----------------------------------------------------------------------------
-- TABLE: posts_archive
-- Stores archived posts for ADBMS partitioning demonstration
-- Range partitioned by original_created_at for efficient time-based queries
-- ----------------------------------------------------------------------------
CREATE TABLE posts_archive (
    archive_id NUMBER DEFAULT seq_posts_archive.NEXTVAL PRIMARY KEY,
    post_id NUMBER,
    user_id NUMBER,
    content VARCHAR2(2000),
    like_count NUMBER DEFAULT 0,
    moderation_status VARCHAR2(20),
    archived_at TIMESTAMP DEFAULT SYSTIMESTAMP,
    original_created_at TIMESTAMP
)
PARTITION BY RANGE (original_created_at) (
    PARTITION p2024 VALUES LESS THAN (TIMESTAMP '2025-01-01 00:00:00'),
    PARTITION p2025 VALUES LESS THAN (TIMESTAMP '2026-01-01 00:00:00'),
    PARTITION p2026 VALUES LESS THAN (TIMESTAMP '2027-01-01 00:00:00'),
    PARTITION p_future VALUES LESS THAN (MAXVALUE)
)
ENABLE ROW MOVEMENT;

COMMENT ON TABLE posts_archive IS 'Stores archived posts for ADBMS partitioning demonstration';

-- ----------------------------------------------------------------------------
-- TABLE: follows
-- Stores follower/followee relationships between users
-- ----------------------------------------------------------------------------
CREATE TABLE follows (
    follower_id NUMBER NOT NULL,
    followee_id NUMBER NOT NULL,
    created_at TIMESTAMP DEFAULT SYSTIMESTAMP,
    CONSTRAINT pk_follows PRIMARY KEY (follower_id, followee_id),
    CONSTRAINT fk_follows_follower FOREIGN KEY (follower_id) REFERENCES users(user_id) ON DELETE CASCADE,
    CONSTRAINT fk_follows_followee FOREIGN KEY (followee_id) REFERENCES users(user_id) ON DELETE CASCADE,
    CONSTRAINT chk_no_self_follow CHECK (follower_id <> followee_id)
);

COMMENT ON TABLE follows IS 'Stores follower/followee relationships between users';

-- ----------------------------------------------------------------------------
-- TABLE: likes
-- Stores like relationships between users and posts
-- ----------------------------------------------------------------------------
CREATE TABLE likes (
    user_id NUMBER NOT NULL,
    post_id NUMBER NOT NULL,
    created_at TIMESTAMP DEFAULT SYSTIMESTAMP,
    CONSTRAINT pk_likes PRIMARY KEY (user_id, post_id),
    CONSTRAINT fk_likes_user FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
    CONSTRAINT fk_likes_post FOREIGN KEY (post_id) REFERENCES posts(post_id) ON DELETE CASCADE
);

COMMENT ON TABLE likes IS 'Stores like relationships between users and posts';

-- ----------------------------------------------------------------------------
-- TABLE: comments
-- Stores comments on posts with sentiment analysis
-- ----------------------------------------------------------------------------
CREATE TABLE comments (
    comment_id NUMBER DEFAULT seq_comments.NEXTVAL PRIMARY KEY,
    post_id NUMBER NOT NULL,
    user_id NUMBER NOT NULL,
    content VARCHAR2(1000) NOT NULL,
    sentiment VARCHAR2(10) DEFAULT 'neutral',
    created_at TIMESTAMP DEFAULT SYSTIMESTAMP,
    CONSTRAINT fk_comments_post FOREIGN KEY (post_id) REFERENCES posts(post_id) ON DELETE CASCADE,
    CONSTRAINT fk_comments_user FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
    CONSTRAINT chk_sentiment CHECK (sentiment IN ('positive','negative','neutral'))
);

COMMENT ON TABLE comments IS 'Stores comments on posts with sentiment analysis';

-- ----------------------------------------------------------------------------
-- TABLE: notifications
-- Stores notifications for users about various activities
-- Hash partitioned by user_id for even distribution and efficient user-specific queries
-- Uses global unique index instead of primary key constraint
-- ----------------------------------------------------------------------------
CREATE TABLE notifications (
    notif_id NUMBER DEFAULT seq_notifications.NEXTVAL,
    user_id NUMBER NOT NULL,
    type VARCHAR2(20) NOT NULL,
    ref_id NUMBER,
    message VARCHAR2(255),
    is_read NUMBER(1) DEFAULT 0,
    created_at TIMESTAMP DEFAULT SYSTIMESTAMP,
    CONSTRAINT chk_notif_type CHECK (type IN ('like','comment','follow','new_post')),
    CONSTRAINT chk_is_read CHECK (is_read IN (0,1))
)
PARTITION BY HASH (user_id) PARTITIONS 4;

CREATE UNIQUE INDEX idx_notif_id_global ON notifications(notif_id);

COMMENT ON TABLE notifications IS 'Stores notifications for users about various activities';

-- ----------------------------------------------------------------------------
-- TABLE: hashtags
-- Stores hashtag definitions for content categorization
-- ----------------------------------------------------------------------------
CREATE TABLE hashtags (
    hashtag_id NUMBER DEFAULT seq_hashtags.NEXTVAL PRIMARY KEY,
    tag VARCHAR2(100) UNIQUE NOT NULL,
    created_at TIMESTAMP DEFAULT SYSTIMESTAMP
);

COMMENT ON TABLE hashtags IS 'Stores hashtag definitions for content categorization';

-- ----------------------------------------------------------------------------
-- TABLE: post_hashtags
-- Stores many-to-many relationship between posts and hashtags
-- ----------------------------------------------------------------------------
CREATE TABLE post_hashtags (
    post_id NUMBER NOT NULL,
    hashtag_id NUMBER NOT NULL,
    CONSTRAINT pk_post_hashtags PRIMARY KEY (post_id, hashtag_id),
    CONSTRAINT fk_ph_post FOREIGN KEY (post_id) REFERENCES posts(post_id) ON DELETE CASCADE,
    CONSTRAINT fk_ph_hashtag FOREIGN KEY (hashtag_id) REFERENCES hashtags(hashtag_id) ON DELETE CASCADE
);

COMMENT ON TABLE post_hashtags IS 'Stores many-to-many relationship between posts and hashtags';

-- ----------------------------------------------------------------------------
-- TABLE: moderation_log
-- Stores content moderation history and AI analysis results
-- ----------------------------------------------------------------------------
CREATE TABLE moderation_log (
    log_id NUMBER DEFAULT seq_moderation_log.NEXTVAL PRIMARY KEY,
    post_id NUMBER,
    user_id NUMBER NOT NULL,
    content_checked VARCHAR2(2000),
    toxicity_score NUMBER(5,2),
    flags VARCHAR2(500),
    action_taken VARCHAR2(20),
    checked_at TIMESTAMP DEFAULT SYSTIMESTAMP,
    CONSTRAINT fk_modlog_post FOREIGN KEY (post_id) REFERENCES posts(post_id) ON DELETE SET NULL,
    CONSTRAINT fk_modlog_user FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
    CONSTRAINT chk_action CHECK (action_taken IN ('allowed','rejected','flagged'))
);

COMMENT ON TABLE moderation_log IS 'Stores content moderation history and AI analysis results';

-- ----------------------------------------------------------------------------
-- TABLE: ai_chat_history
-- Stores conversation history with AI agents
-- ----------------------------------------------------------------------------
CREATE TABLE ai_chat_history (
    chat_id NUMBER DEFAULT seq_ai_chat_history.NEXTVAL PRIMARY KEY,
    user_id NUMBER NOT NULL,
    agent_type VARCHAR2(30) NOT NULL,
    conversation CLOB,
    created_at TIMESTAMP DEFAULT SYSTIMESTAMP,
    updated_at TIMESTAMP DEFAULT SYSTIMESTAMP,
    CONSTRAINT fk_chat_user FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
    CONSTRAINT chk_agent_type CHECK (agent_type IN ('moderation','recommendation','engagement','analytics'))
);

COMMENT ON TABLE ai_chat_history IS 'Stores conversation history with AI agents';

-- ----------------------------------------------------------------------------
-- TABLE: feed_scores
-- Stores AI-generated relevance scores for personalized feeds
-- ----------------------------------------------------------------------------
CREATE TABLE feed_scores (
    score_id NUMBER DEFAULT seq_feed_scores.NEXTVAL PRIMARY KEY,
    user_id NUMBER NOT NULL,
    post_id NUMBER NOT NULL,
    score NUMBER(10,4) DEFAULT 0,
    scored_at TIMESTAMP DEFAULT SYSTIMESTAMP,
    CONSTRAINT uq_feed_scores UNIQUE (user_id, post_id),
    CONSTRAINT fk_fs_user FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
    CONSTRAINT fk_fs_post FOREIGN KEY (post_id) REFERENCES posts(post_id) ON DELETE CASCADE
);

COMMENT ON TABLE feed_scores IS 'Stores AI-generated relevance scores for personalized feeds';

-- ----------------------------------------------------------------------------
-- TABLE: user_preferences
-- Stores user preferences for content personalization
-- ----------------------------------------------------------------------------
CREATE TABLE user_preferences (
    pref_id NUMBER DEFAULT seq_user_preferences.NEXTVAL PRIMARY KEY,
    user_id NUMBER UNIQUE NOT NULL,
    interests VARCHAR2(1000),
    preferred_posting_time VARCHAR2(50),
    content_type_preference VARCHAR2(100),
    updated_at TIMESTAMP DEFAULT SYSTIMESTAMP,
    CONSTRAINT fk_pref_user FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
);

COMMENT ON TABLE user_preferences IS 'Stores user preferences for content personalization';

-- ============================================================================
-- COMMIT TRANSACTION
-- ============================================================================
COMMIT;


SELECT table_name 
FROM user_tables 
ORDER BY table_name;

SELECT sequence_name 
FROM user_sequences 
ORDER BY sequence_name;