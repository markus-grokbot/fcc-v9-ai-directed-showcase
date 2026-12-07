-- Progress-tracking database for the showcase development cycle.
-- Load after workshop.sql (separate tables, same database): psql -f progress.sql -f progress_seed.sql
-- Mirrors the freeCodeCamp Relational Databases projects in spirit: named constraints, foreign keys,
-- checks that encode the rules, and views that answer the questions.

CREATE TABLE focus_tags (
  tag text,
  label text NOT NULL,
  CONSTRAINT focus_tags_pkey PRIMARY KEY (tag),
  CONSTRAINT focus_tags_lower CHECK (tag = lower(tag) AND tag ~ '^[a-z0-9-]+$')
);

-- freeCodeCamp content, derived (counts and days only, no identifiers or personal fields).
CREATE TABLE fcc_certs (
  slug text,
  title text NOT NULL,
  track text NOT NULL,
  earned boolean NOT NULL,
  earned_on date,
  CONSTRAINT fcc_certs_pkey PRIMARY KEY (slug),
  CONSTRAINT fcc_certs_track CHECK (track IN ('v9', 'v9-umbrella', 'legacy')),
  CONSTRAINT fcc_certs_date_matches CHECK (earned = (earned_on IS NOT NULL))
);

CREATE TABLE fcc_sections (
  slug text,
  title text NOT NULL,
  cert_slug text,
  challenges_total integer NOT NULL,
  challenges_done integer NOT NULL,
  first_day date,
  last_day date,
  CONSTRAINT fcc_sections_pkey PRIMARY KEY (slug),
  CONSTRAINT fcc_sections_total_positive CHECK (challenges_total > 0),
  CONSTRAINT fcc_sections_done_range CHECK (challenges_done BETWEEN 0 AND challenges_total),
  CONSTRAINT fcc_sections_days_match CHECK (
    (challenges_done = 0 AND first_day IS NULL AND last_day IS NULL)
    OR (challenges_done > 0 AND first_day IS NOT NULL AND last_day IS NOT NULL AND last_day >= first_day)
  ),
  CONSTRAINT fcc_sections_cert_fkey FOREIGN KEY (cert_slug) REFERENCES fcc_certs (slug)
);

CREATE TABLE fcc_activity (
  section_slug text NOT NULL,
  month date NOT NULL,
  completed integer NOT NULL,
  CONSTRAINT fcc_activity_pkey PRIMARY KEY (section_slug, month),
  CONSTRAINT fcc_activity_first_of_month CHECK (month = date_trunc('month', month)::date),
  CONSTRAINT fcc_activity_positive CHECK (completed > 0),
  CONSTRAINT fcc_activity_section_fkey FOREIGN KEY (section_slug) REFERENCES fcc_sections (slug)
);

CREATE TABLE fcc_projects (
  section_slug text NOT NULL,
  title text NOT NULL,
  completed_on date NOT NULL,
  CONSTRAINT fcc_projects_pkey PRIMARY KEY (section_slug, title),
  CONSTRAINT fcc_projects_section_fkey FOREIGN KEY (section_slug) REFERENCES fcc_sections (slug)
);

-- The December cycle.
CREATE TABLE applications (
  slot integer,
  status text NOT NULL DEFAULT 'open',
  title text,
  focus text,
  chosen_on date,
  CONSTRAINT applications_pkey PRIMARY KEY (slot),
  CONSTRAINT applications_slot_range CHECK (slot BETWEEN 1 AND 12),
  CONSTRAINT applications_status CHECK (status IN ('open', 'chosen', 'sent', 'dropped')),
  CONSTRAINT applications_chosen_has_ad CHECK (
    (status = 'open' AND title IS NULL AND chosen_on IS NULL)
    OR (status <> 'open' AND title IS NOT NULL AND length(btrim(title)) > 0 AND chosen_on IS NOT NULL)
  ),
  CONSTRAINT applications_focus_fkey FOREIGN KEY (focus) REFERENCES focus_tags (tag)
);

CREATE TABLE job_requirements (
  id integer,
  application_slot integer NOT NULL,
  kind text NOT NULL,
  name text NOT NULL,
  focus text,
  CONSTRAINT job_requirements_pkey PRIMARY KEY (id),
  CONSTRAINT job_requirements_owner_key UNIQUE (id, application_slot),
  CONSTRAINT job_requirements_name_key UNIQUE (application_slot, kind, name),
  CONSTRAINT job_requirements_kind CHECK (kind IN ('tech', 'skill', 'baseline', 'pending')),
  CONSTRAINT job_requirements_application_fkey FOREIGN KEY (application_slot) REFERENCES applications (slot),
  CONSTRAINT job_requirements_focus_fkey FOREIGN KEY (focus) REFERENCES focus_tags (tag)
);

CREATE TABLE showcase_items (
  id text,
  kind text NOT NULL,
  title text NOT NULL,
  section_code text,
  status text NOT NULL,
  path text,
  CONSTRAINT showcase_items_pkey PRIMARY KEY (id),
  CONSTRAINT showcase_items_kind CHECK (kind IN ('section', 'piece', 'repo', 'site')),
  CONSTRAINT showcase_items_status CHECK (status IN ('planned', 'in_progress', 'built', 'public'))
);

CREATE TABLE improvements (
  id integer,
  application_slot integer NOT NULL,
  requirement_id integer NOT NULL,
  item_id text NOT NULL,
  scope text NOT NULL,
  title text NOT NULL,
  status text NOT NULL,
  closed_on date,
  commit_sha text,
  CONSTRAINT improvements_pkey PRIMARY KEY (id),
  CONSTRAINT improvements_scope CHECK (scope IN ('baseline', 'ad')),
  CONSTRAINT improvements_status CHECK (status IN ('pending', 'open', 'in_progress', 'closed', 'dropped')),
  CONSTRAINT improvements_closed_has_date CHECK ((status = 'closed') = (closed_on IS NOT NULL)),
  CONSTRAINT improvements_closed_has_commit CHECK ((status = 'closed') = (commit_sha IS NOT NULL)),
  CONSTRAINT improvements_commit_format CHECK (commit_sha IS NULL OR commit_sha ~ '^[0-9a-f]{7,40}$'),
  CONSTRAINT improvements_requirement_fkey FOREIGN KEY (requirement_id, application_slot) REFERENCES job_requirements (id, application_slot),
  CONSTRAINT improvements_item_fkey FOREIGN KEY (item_id) REFERENCES showcase_items (id)
);

-- The 0% baseline and any later snapshots of the cycle: how many checklist items were closed of how many.
CREATE TABLE progress_snapshots (
  taken_on date NOT NULL,
  label text NOT NULL,
  closed integer NOT NULL,
  total integer NOT NULL,
  CONSTRAINT progress_snapshots_pkey PRIMARY KEY (taken_on, label),
  CONSTRAINT progress_snapshots_range CHECK (closed BETWEEN 0 AND total)
);

-- name: application-progress
-- One row per application: its checklist (every improvement that is not dropped), the closed ones and the share.
CREATE VIEW application_progress AS
SELECT
  a.slot,
  a.status,
  count(i.id) FILTER (WHERE i.status <> 'dropped') AS checklist,
  count(i.id) FILTER (WHERE i.status = 'closed') AS closed,
  CASE
    WHEN count(i.id) FILTER (WHERE i.status <> 'dropped') = 0 THEN 0::numeric
    ELSE count(i.id) FILTER (WHERE i.status = 'closed')::numeric / count(i.id) FILTER (WHERE i.status <> 'dropped')
  END AS share
FROM applications AS a
LEFT JOIN improvements AS i ON i.application_slot = a.slot
GROUP BY a.slot, a.status;

-- name: cycle-progress
-- The cycle is 12 applications worth 1/12 each. Progress is the sum of their shares divided by 12, in percent.
CREATE VIEW cycle_progress AS
SELECT
  count(*) AS slots,
  coalesce(sum(closed), 0) AS closed,
  coalesce(sum(checklist), 0) AS checklist,
  round(100 * coalesce(sum(share), 0) / 12, 1) AS percent
FROM application_progress;

COMMENT ON TABLE focus_tags IS 'Short tags used for ?focus= deep links; applications and requirements point at them.';
COMMENT ON TABLE fcc_certs IS 'freeCodeCamp certificates: a flag and a day. No account details.';
COMMENT ON TABLE fcc_sections IS 'Curriculum sections: completed and total challenge counts and the first and last day of work.';
COMMENT ON TABLE fcc_activity IS 'Completed challenges per section and month.';
COMMENT ON TABLE fcc_projects IS 'Certification projects completed: the public project title and the day.';
COMMENT ON TABLE applications IS 'Twelve application slots for December. A slot stays open, with no title, until an ad is picked.';
COMMENT ON TABLE job_requirements IS 'Tech and skills an application needs: baseline ones shared by every ad, ones read from the chosen ad, and a pending marker.';
COMMENT ON TABLE showcase_items IS 'Everything that can be improved: sections, pieces, repos and site pages.';
COMMENT ON TABLE improvements IS 'One checklist entry: a requirement, the showcase item that answers it, a status, and the day and commit when closed.';
COMMENT ON TABLE progress_snapshots IS 'Recorded progress points, starting with the 0% baseline of 2026-12-07.';
