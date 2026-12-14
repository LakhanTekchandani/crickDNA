# CrickDNA data model

The users collection owns the account. A unique normalized email identifies one user.
The password field stores a random salt and scrypt key. Registration and login replace
the current session atomically. Store only its SHA-256 digest and expiry. A sparse
unique index supports cookie lookup. Check expiry on every protected request.
A TTL index here would delete the account itself. Training access is active when a
paid-access expiry is in the future or the authenticated account ID matches the backend
`CRICKDNA_COMPLIMENTARY_MEMBER_ID` setting. To transfer access, replace that ID
with the replacement account ID in the backend environment and redeploy.

## Profile and catalog

- One player profile per user, with a unique userId, role and playing level.
- PUT /api/profile replaces role, level and optional battingOrder for the signed-in account.
- The read-only program catalog uses stable slugs and ordered exercises from both MVP exercise bases.
  Public program routes expose summaries. The v2.0 master import keeps its review
  flags and adds links to the existing exercise IDs without replacing them.
  Imported candidates stay pending until their technique and session policy are reviewed.

## Assessments and inquiries

- POST /api/assessments/preview accepts an answers array in conversation order.
  Start with an empty array and append one answer at a time. This endpoint never saves drafts.
- POST /api/assessments requires a session, confirmed answers, consent set to true and
  an Idempotency-Key header (use a fresh UUID per submission and reuse it for retries).
  Store only the structured result, including the limitation choice, without the opening text.
- GET /api/assessments/latest returns the signed-in player's latest saved result.
- POST /api/contact accepts fullName, email and message. Identical submissions within
  one fixed 15-minute window share a MongoDB receipt. No email is sent.

## Planned relationships
- Each workout references its owner and program. Index owner and completion time
  for progress history. Derive progress from completed workouts.

Create these collections when their respective API flows are implemented.
Use the authenticated account ID for ownership checks on every private record.
