-- check if manager account already exist
-- if yes -> no more manager accounts being able to be created
-- if no -> can create 1 manager account

SELECT COUNT(*) AS count
FROM accounts
WHERE role = 'manager'