-- ============================================================================
-- V4__add_contact_messages.sql
-- Persists Contact page messages in jobs-service SQL database (ANSI SQL)
-- ============================================================================

CREATE TABLE IF NOT EXISTS contact_messages (
    id VARCHAR(36) NOT NULL,
    sender_name VARCHAR(255) NOT NULL,
    sender_email VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'new',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id)
);

CREATE INDEX idx_contact_messages_created_at ON contact_messages (created_at);
