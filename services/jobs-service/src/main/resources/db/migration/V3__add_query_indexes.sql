-- ============================================================================
-- V3__add_query_indexes.sql
-- Additive performance indexes for jobs, applications, and alerts.
-- ============================================================================

CREATE INDEX idx_jobs_city ON jobs (city);
CREATE INDEX idx_jobs_sector ON jobs (sector);
CREATE INDEX idx_jobs_status ON jobs (status);
CREATE INDEX idx_applications_job_id ON applications (job_id);
CREATE INDEX idx_alerts_email ON alerts (email);
