-- Mirrors the freeCodeCamp Number Guessing Game project.
-- Demonstrates a PL/pgSQL function that stores each guess and a view of finished games, ordered by the guesses needed (up to and including the correct one).

-- name: play-guess
CREATE FUNCTION play_guess(game_id integer, guess integer) RETURNS text
LANGUAGE plpgsql
AS $fn$
DECLARE
  secret_value integer;
BEGIN
  IF guess < 1 OR guess > 100 THEN
    RAISE EXCEPTION 'guess must be from 1 to 100';
  END IF;
  SELECT secret INTO secret_value FROM games WHERE id = game_id;
  IF secret_value IS NULL THEN
    RAISE EXCEPTION 'unknown game';
  END IF;
  IF EXISTS (SELECT 1 FROM guesses AS earlier WHERE earlier.game_id = play_guess.game_id AND earlier.guess = secret_value) THEN
    RAISE EXCEPTION 'game already finished';
  END IF;
  INSERT INTO guesses (game_id, guess) VALUES (game_id, guess);
  IF guess < secret_value THEN
    RETURN 'higher';
  ELSIF guess > secret_value THEN
    RETURN 'lower';
  END IF;
  RETURN 'correct';
END;
$fn$;

-- name: best-scores
CREATE VIEW best_scores AS
SELECT g.id AS game_id, COUNT(u.id)::integer AS guess_count
FROM games AS g
JOIN guesses AS u ON u.game_id = g.id
WHERE u.id <= (
  SELECT MIN(hit.id)
  FROM guesses AS hit
  WHERE hit.game_id = g.id
    AND hit.guess = g.secret
)
GROUP BY g.id
ORDER BY COUNT(u.id), g.id;
