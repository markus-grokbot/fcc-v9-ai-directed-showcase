-- Mirrors the freeCodeCamp Periodic Table project.
-- Demonstrates cleaning messy units with UPDATE, CASE, trim, and lower, inside one transaction.

-- name: begin-cleanup
BEGIN;

-- name: create-import
CREATE TABLE materials_import (
  name text NOT NULL,
  unit text NOT NULL
);

-- name: comment-import
COMMENT ON TABLE materials_import IS 'Staging rows whose units still need spaces, capitals, and metres folded into the shop units.';

-- name: load-messy
INSERT INTO materials_import (name, unit) VALUES
  ('Pine board', ' Metre '),
  ('Birch ply', 'SHEET'),
  ('Oak strip', 'metres'),
  ('Brass screw', ' Box '),
  ('Linseed oil', 'LITRE');

-- name: fix-units
UPDATE materials_import
SET unit = CASE lower(trim(unit))
  WHEN 'metres' THEN 'metre'
  WHEN 'meters' THEN 'metre'
  ELSE lower(trim(unit))
END;

-- name: verify-units
SELECT name, unit
FROM materials_import
ORDER BY name;

-- name: commit-cleanup
COMMIT;
