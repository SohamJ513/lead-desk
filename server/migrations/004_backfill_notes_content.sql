-- 003 copied nothing because its WHERE clause was inverted.
UPDATE notes SET content = body WHERE content IS NULL;