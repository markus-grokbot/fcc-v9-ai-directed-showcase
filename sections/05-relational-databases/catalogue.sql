-- Mirrors the freeCodeCamp Celestial Bodies project.
-- Demonstrates the workshop catalogue: columns from information_schema, row counts, and foreign keys.
-- Constraint names are unique across this schema (they are named in workshop.sql), so joining the foreign-key listing on the name is safe here.

-- name: table-columns
SELECT c.table_name, c.column_name, c.data_type
FROM information_schema.columns AS c
WHERE c.table_schema = 'public'
  AND c.table_name IN (
    'benches', 'bookings', 'crew', 'games', 'guesses',
    'job_materials', 'jobs', 'materials', 'tools'
  )
ORDER BY c.table_name, c.ordinal_position;

-- name: row-counts
SELECT table_name, row_count
FROM (
  SELECT 'benches'::text AS table_name, COUNT(*)::integer AS row_count FROM benches
  UNION ALL
  SELECT 'bookings', COUNT(*)::integer FROM bookings
  UNION ALL
  SELECT 'crew', COUNT(*)::integer FROM crew
  UNION ALL
  SELECT 'games', COUNT(*)::integer FROM games
  UNION ALL
  SELECT 'guesses', COUNT(*)::integer FROM guesses
  UNION ALL
  SELECT 'job_materials', COUNT(*)::integer FROM job_materials
  UNION ALL
  SELECT 'jobs', COUNT(*)::integer FROM jobs
  UNION ALL
  SELECT 'materials', COUNT(*)::integer FROM materials
  UNION ALL
  SELECT 'tools', COUNT(*)::integer FROM tools
) AS counts
ORDER BY table_name;

-- name: foreign-keys
SELECT tc.constraint_name, tc.table_name, kcu.column_name, ccu.table_name AS foreign_table
FROM information_schema.table_constraints AS tc
JOIN information_schema.key_column_usage AS kcu
  ON kcu.constraint_name = tc.constraint_name
 AND kcu.table_schema = tc.table_schema
 AND kcu.table_name = tc.table_name
JOIN information_schema.constraint_column_usage AS ccu
  ON ccu.constraint_name = tc.constraint_name
 AND ccu.constraint_schema = tc.constraint_schema
WHERE tc.constraint_type = 'FOREIGN KEY'
  AND tc.table_schema = 'public'
ORDER BY tc.constraint_name, kcu.ordinal_position;
