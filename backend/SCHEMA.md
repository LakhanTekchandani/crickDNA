# CrickDNA data model

The users collection owns the account. A unique normalized email identifies one user.
The password field stores a random salt and scrypt key. Registration and login replace
the current session atomically. Store only its SHA-256 digest and expiry. A sparse
unique index supports cookie lookup. Check expiry on every protected request.
A TTL index here would delete the account itself.

## Profile and catalog

- One player profile per user, with a unique userId, role and playing level.
- PUT /api/profile replaces role, level and optional battingOrder for the signed-in account.
- The read-only program catalog uses stable slugs and ordered exercises from both MVP exercise bases.
  GET /api/programs/:slug/exercises supports category and difficulty filters.

## Planned relationships
- Each assessment belongs to one user after explicit signup or login and consent to save.
  Store the confirmed inputs, result, rule version and optional recommended program.
  Guest drafts stay in the browser. Paused and unmatched results can omit a program.
- Each workout references its owner and program. Index owner and completion time
  for progress history. Derive progress from completed workouts.
- Contact inquiries can be anonymous and have an optional owner.

Create these collections when their respective API flows are implemented.
Use the authenticated account ID for ownership checks on every private record.
