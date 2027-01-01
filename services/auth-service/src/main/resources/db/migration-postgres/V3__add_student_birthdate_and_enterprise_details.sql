-- PostgreSQL migration V3: student birth_date + enterprise contact details

ALTER TABLE students ADD COLUMN IF NOT EXISTS birth_date DATE;

ALTER TABLE enterprises ADD COLUMN IF NOT EXISTS contact_name VARCHAR(150);
ALTER TABLE enterprises ADD COLUMN IF NOT EXISTS phone VARCHAR(40);
ALTER TABLE enterprises ADD COLUMN IF NOT EXISTS city VARCHAR(100);
ALTER TABLE enterprises ADD COLUMN IF NOT EXISTS website VARCHAR(255);
