CREATE DATABASE IF NOT EXISTS carlog;

-- count the number of manager accounts created
-- if more than 1 throw error 
SELECT COUNT(*) as count 
FROM accounts
WHERE role = 'manager';