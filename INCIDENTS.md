# Incidents

I used an AI assistant for this (chats are in TRANSCRIPT.md). We found the likely causes by reading the code, then I ran a test for each one to see it fail before the fix and pass after.

## 1. Late-night leads missing from the summary
**How I found it:** In digest.js the end of the day had +05:30 but the start didn't. With the test set to UTC, a lead from 00:01 IST went missing.
**Cause:** The README says the server is on IST, but Lambda actually runs on UTC. So for the code, the day started at 5:30 AM our time.
**Fix:** Added +05:30 to the start time too.

## 2. "Leads today" drops to zero
**How I found it:** The count was just a variable in app.js. I added a lead straight into the database and the counter still showed 0.
**Cause:** Every copy of the server keeps its own count, and a new copy starts from 0. On a laptop there's only one copy, so it looks fine there.
**Fix:** The count now comes from the database, using today's date in IST.

## 3. Leads list is slow
**How I found it:** The list was running queries inside a loop. My test counted 102 queries for just 50 leads.
**Cause:** It asked for the owner name and notes count separately for every lead. With about 10 ms per query, that adds up to seconds.
**Fix:** Get everything in one query and add an index on notes.

## 4. Manager can see the other team's leads
**How I found it:** In access.js managers got the same access as admin. Opening a single lead or adding a note had no check at all.
**Cause:** No team filter for managers, and missing permission checks.
**Fix:** Managers only get their own team now, and both routes use the same rule. A blocked lead shows "not found" so nobody can tell it exists.

## 5. Notes showing empty
**How I found it:** Checked migration 003 and tested upgrading a database that already had a note.
**Cause:** It said `WHERE content IS NOT NULL`, but the column was new so every row was empty. Nothing got copied. The seed script had the same gap.
**Fix:** Added migration 004 to copy the old text. I didn't edit 003 because it already ran in production. Fixed the seed script too.

## 6. Duplicate leads and emails
**How I found it:** The form was sending a submission_id but the server never checked it. Sending twice at once saved two leads.
**Cause:** Nothing stopped the same submission from being saved again.
**Fix:** Made submission_id unique in the database. A repeat gets the first lead back and no second email. Also disabled the button while sending.
**Limits:** If the email fails after the lead is saved, trying again won't resend it. Old duplicates are still there.

## Other things I noticed
- `npm test` didn't work on newer Node, so I changed the command.
- Not fixed since they're outside the six: anyone can call the digest URL and see lead names and emails, and the user ID header can be faked.