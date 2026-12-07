-- Named queries over the progress-tracking database.
-- Run each block with psql after progress.sql and progress_seed.sql.

-- name: cycle-progress-now
SELECT slots, closed, checklist, percent FROM cycle_progress;

-- name: application-checklist
SELECT i.id, i.status, i.scope, i.title, i.item_id, i.closed_on, i.commit_sha
FROM improvements AS i
WHERE i.application_slot = 1 AND i.status <> 'dropped'
ORDER BY i.id;

-- name: open-by-requirement-kind
SELECT r.kind, count(*) AS not_closed
FROM improvements AS i
JOIN job_requirements AS r ON r.id = i.requirement_id AND r.application_slot = i.application_slot
WHERE i.status NOT IN ('closed', 'dropped')
GROUP BY r.kind
ORDER BY r.kind;

-- name: baseline-versus-now
SELECT s.label, s.taken_on, s.closed, s.total,
       round(100.0 * s.closed / s.total / 12, 1) AS cycle_percent_if_only_application_1
FROM progress_snapshots AS s
ORDER BY s.taken_on, s.label;

-- name: certificates-by-day
SELECT earned_on, slug
FROM fcc_certs
WHERE earned
ORDER BY earned_on DESC, slug
LIMIT 10;

-- name: sections-done-share
SELECT slug, challenges_done, challenges_total,
       round(100.0 * challenges_done / challenges_total, 1) AS done_percent
FROM fcc_sections
ORDER BY done_percent DESC, slug;

-- name: busiest-months
SELECT to_char(month, 'YYYY-MM') AS month, sum(completed) AS completed
FROM fcc_activity
GROUP BY month
ORDER BY sum(completed) DESC, month
LIMIT 5;

-- name: items-without-improvements
SELECT s.kind, count(*) AS items
FROM showcase_items AS s
LEFT JOIN improvements AS i ON i.item_id = s.id
WHERE i.id IS NULL
GROUP BY s.kind
ORDER BY s.kind;
