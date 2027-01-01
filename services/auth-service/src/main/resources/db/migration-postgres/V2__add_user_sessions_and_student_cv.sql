-- PostgreSQL migration V2: student saved CV filename + SHA-256 user Bearer sessions

ALTER TABLE students ADD COLUMN IF NOT EXISTS cv_filename VARCHAR(255);

CREATE TABLE IF NOT EXISTS user_sessions (
    token_hash CHAR(64) PRIMARY KEY,
    account_type VARCHAR(20) NOT NULL,
    account_id BIGINT NOT NULL,
    expires_at TIMESTAMP NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_user_sessions_expires ON user_sessions (expires_at);
CREATE INDEX IF NOT EXISTS idx_user_sessions_account ON user_sessions (account_type, account_id);
