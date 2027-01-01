-- ============================================================================
-- V2__add_user_sessions_and_student_cv.sql
-- Adds student default CV filename storage and SHA-256 hashed user Bearer sessions
-- for Student and Enterprise self-service account settings (MariaDB / H2).
-- ============================================================================

ALTER TABLE students ADD COLUMN cv_filename VARCHAR(255);

CREATE TABLE IF NOT EXISTS user_sessions (
    token_hash CHAR(64) NOT NULL,
    account_type VARCHAR(20) NOT NULL,
    account_id BIGINT NOT NULL,
    expires_at TIMESTAMP NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (token_hash)
);

CREATE INDEX idx_user_sessions_expires ON user_sessions (expires_at);
CREATE INDEX idx_user_sessions_account ON user_sessions (account_type, account_id);
