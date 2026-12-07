-- Mirrors the freeCodeCamp Salon Appointment Scheduler project.
-- Demonstrates the one-booking-per-bench-day-slot rule: a conflict check and the free slots for a bench and day.

-- name: booking-conflicts
SELECT b.bench_id, b.day, b.slot, COUNT(*)::integer AS hits
FROM bookings AS b
GROUP BY b.bench_id, b.day, b.slot
HAVING COUNT(*) > 1
ORDER BY b.bench_id, b.day, b.slot;

-- name: slot-is-taken
SELECT EXISTS (
  SELECT 1
  FROM bookings AS b
  WHERE b.bench_id = 1
    AND b.day = DATE '2026-03-02'
    AND b.slot = 1
) AS slot_taken;

-- name: taken-slot-job
SELECT j.name AS job_name
FROM bookings AS b
JOIN jobs AS j ON j.id = b.job_id
WHERE b.bench_id = 1
  AND b.day = DATE '2026-03-02'
  AND b.slot = 1
ORDER BY j.name;

-- name: free-slots
SELECT gs.slot
FROM generate_series(1, 8) AS gs(slot)
WHERE NOT EXISTS (
  SELECT 1
  FROM bookings AS b
  WHERE b.bench_id = 1
    AND b.day = DATE '2026-03-02'
    AND b.slot = gs.slot
)
ORDER BY gs.slot;
