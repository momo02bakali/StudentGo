-- Creates the two isolated microservice databases and grants privileges to the app user.
-- Flyway inside each Spring Boot microservice creates and migrates its own tables on startup.

CREATE DATABASE IF NOT EXISTS studentgo_auth CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE IF NOT EXISTS studentgo_jobs CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

GRANT ALL PRIVILEGES ON studentgo_auth.* TO 'studentgo'@'%';
GRANT ALL PRIVILEGES ON studentgo_jobs.* TO 'studentgo'@'%';
FLUSH PRIVILEGES;
