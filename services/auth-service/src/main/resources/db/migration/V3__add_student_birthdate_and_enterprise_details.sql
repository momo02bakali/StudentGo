-- ============================================================================
-- V3__add_student_birthdate_and_enterprise_details.sql
-- Adds student birth_date and essential enterprise contact details
-- (MariaDB / MySQL / H2 MariaDB-mode compatible).
-- ============================================================================

ALTER TABLE students ADD COLUMN birth_date DATE;

ALTER TABLE enterprises ADD COLUMN contact_name VARCHAR(150);
ALTER TABLE enterprises ADD COLUMN phone VARCHAR(40);
ALTER TABLE enterprises ADD COLUMN city VARCHAR(100);
ALTER TABLE enterprises ADD COLUMN website VARCHAR(255);
