-- Keep any duplicates already saved, but only the first keeps its submission ID.
UPDATE leads SET submission_id = NULL
WHERE submission_id IS NOT NULL
  AND id NOT IN (SELECT MIN(id) FROM leads WHERE submission_id IS NOT NULL GROUP BY submission_id);

CREATE UNIQUE INDEX leads_submission_id ON leads (submission_id);