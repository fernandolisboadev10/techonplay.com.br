CREATE TABLE ballots (
  voter TEXT NOT NULL PRIMARY KEY,
  game TEXT NOT NULL
);

CREATE INDEX ballots_game ON ballots (game);

-- Preserve the Neon Rails vote already included in the public tally.
INSERT INTO ballots (voter, game) VALUES ('legacy-neon-rails', 'neon-rails');
