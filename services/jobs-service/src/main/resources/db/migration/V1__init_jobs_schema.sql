-- ============================================================================
-- V1__init_jobs_schema.sql
-- Jobs Service schema (MariaDB / MySQL / PostgreSQL / H2 compatible ANSI SQL)
-- ============================================================================

CREATE TABLE IF NOT EXISTS jobs (
    id VARCHAR(36) NOT NULL,
    title VARCHAR(255) NOT NULL,
    employer VARCHAR(255) NOT NULL,
    city VARCHAR(100) NOT NULL,
    postal_code VARCHAR(10),
    campus_proximity VARCHAR(255),
    sector VARCHAR(100) NOT NULL,
    contract_type VARCHAR(50) NOT NULL DEFAULT 'Dimona 650h',
    wage DECIMAL(6, 2) NOT NULL,
    commute_minutes INT NOT NULL DEFAULT 15,
    bilingual_required BOOLEAN NOT NULL DEFAULT FALSE,
    languages_json TEXT,
    description TEXT NOT NULL,
    requirements_json TEXT,
    source VARCHAR(100) NOT NULL DEFAULT 'Direct Employer',
    source_url TEXT,
    dedup_hash VARCHAR(64),
    verified BOOLEAN NOT NULL DEFAULT TRUE,
    scam_score INT NOT NULL DEFAULT 0,
    status VARCHAR(50) NOT NULL DEFAULT 'approved',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    CONSTRAINT chk_jobs_wage CHECK (wage >= 10.00),
    CONSTRAINT uk_jobs_dedup UNIQUE (dedup_hash)
);

CREATE TABLE IF NOT EXISTS applications (
    id VARCHAR(36) NOT NULL,
    job_id VARCHAR(36) NOT NULL,
    candidate_name VARCHAR(255) NOT NULL,
    candidate_email VARCHAR(255) NOT NULL,
    phone VARCHAR(50),
    message TEXT,
    cv_filename VARCHAR(255),
    status VARCHAR(50) NOT NULL DEFAULT 'submitted',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    CONSTRAINT fk_applications_job FOREIGN KEY (job_id) REFERENCES jobs (id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS alerts (
    id VARCHAR(36) NOT NULL,
    email VARCHAR(255) NOT NULL,
    filters_json TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id)
);
