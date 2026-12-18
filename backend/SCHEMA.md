# CrickDNA data model

The users collection owns the account. A unique normalized email identifies one user.
The password field stores a random salt and scrypt key. Login and verification replace
the current session atomically. Password reset revokes it. Store only hashed session,
verification and reset tokens, with expiry. Signup records separate versioned Terms
acceptance and Privacy Notice acknowledgement. A sparse
unique index supports cookie lookup. Check expiry on every protected request.
A TTL index here would delete the account itself. Training access is active when a
paid-access expiry is in the future or the authenticated account ID matches the backend
`CRICKDNA_COMPLIMENTARY_MEMBER_ID` setting. To transfer access, replace that ID
with the replacement account ID in the backend environment and redeploy.

## Profile and catalog

- One player profile per user, with versioned onboarding answers and an age confirmation timestamp.
  The legacy role, level and batting order remain readable for older profiles.
- Signed-in, verified players have one revisioned onboarding draft. The final save
  commits the profile and separate HealthScreening together, then clears the draft and active readiness checks.
- HealthScreening holds versioned consent and dated safety answers. Withdrawal clears
  those details, drafts and active checks while retaining workout history.
- The read-only program catalog uses stable slugs and ordered exercises from both MVP exercise bases.
  Public program routes expose summaries. The v2.0 master import keeps its review
  flags and adds links to the existing exercise IDs without replacing them.
  Imported candidates stay pending until their technique and session policy are reviewed.

## Assessments and inquiries

- The guest website assessment runs in the browser. Its temporary draft expires within
  24 hours and can transfer confirmed answers into onboarding with player approval.
- POST /api/assessments requires a session, confirmed answers, consent set to true and
  an Idempotency-Key header (use a fresh UUID per submission and reuse it for retries).
  Store only the structured result, including the limitation choice, without the opening text.
- GET /api/assessments/latest returns the signed-in player's latest saved result.
- POST /api/contact accepts fullName, email and message. Identical submissions within
  one fixed 15-minute window share a MongoDB receipt. No email is sent.

## Training records

- An enrollment references an account and an active catalog program. Players confirm enrollment after onboarding.
- Readiness checks expire and reference the latest dated screening. An unresolved safety answer blocks workout generation.
- A workout references a player, a program and its readiness check. It stores the validated adaptive plan and actual completion separately from the exercise catalog. The Trainer receives bounded history from the preceding 10 days.
- An active workout is unique per player and program. Starting and completing ordered steps save server checkpoints. The dashboard can reopen the same workout after refresh. If readiness expires or Training access changes, the player can close the session and save feedback. Exercise progress requires a valid readiness check.
- Private records use the authenticated account ID for ownership checks. Account deletion removes linked player data in a transaction.
