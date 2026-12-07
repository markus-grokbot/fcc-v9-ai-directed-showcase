-- Mirrors the freeCodeCamp World Cup project.
-- Demonstrates joins and aggregates over the job log: lines, units per job, jobs with no materials, and shared materials.

-- name: job-material-lines
SELECT j.name AS job_name, m.name AS material_name, jm.units
FROM jobs AS j
JOIN job_materials AS jm ON jm.job_id = j.id
JOIN materials AS m ON m.id = jm.material_id
ORDER BY j.name, m.name;

-- name: units-per-job
SELECT j.name AS job_name, COALESCE(SUM(jm.units), 0)::integer AS units
FROM jobs AS j
LEFT JOIN job_materials AS jm ON jm.job_id = j.id
GROUP BY j.name
ORDER BY j.name;

-- name: jobs-without-materials
SELECT j.name AS job_name
FROM jobs AS j
LEFT JOIN job_materials AS jm ON jm.job_id = j.id
WHERE jm.job_id IS NULL
ORDER BY j.name;

-- name: materials-on-many-jobs
SELECT m.name AS material_name, COUNT(DISTINCT jm.job_id)::integer AS job_count
FROM materials AS m
JOIN job_materials AS jm ON jm.material_id = m.id
GROUP BY m.name
HAVING COUNT(DISTINCT jm.job_id) > 1
ORDER BY m.name;
