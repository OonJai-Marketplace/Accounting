# Rejected journal edits — 143.515

Data Check offers “Cancel edit & restore saved version” for a rejected journal change whose original entry is confirmed. Confirmation cancels all unconfirmed changes in that request. It reads those entries directly from Supabase, retains the original request and changes in local cancellation history, and persists the saved server version as the device overlay. It makes no database writes. Missing/inaccessible/non-posted entries, failed reads, changed queue contents, and uncertain outcomes retain the request for review. Account/workspace checks and the journal synchronization lock protect cancellation.

An unrelated journal change no longer blocks targeted new-entry delivery or reconnect delivery. Source-group retries continue processing independent items after a failure and report the remaining count. Same-journal change ordering, audit-deletion numbering dependencies, server validation and offline behavior remain in place.

Validation:
- `node validation/test-rejected-edit515.cjs`: passed cancellation, fresh reads, failed-read retention, concurrent change detection, uncertain-state guard, durable projection, targeted/reconnect independence and group continuation.
- `node validation/test-rejected-edit515-browser.cjs`: passed full-app Data Check button, declined/accepted confirmation, restored value and retained history.
- `node validation/test-active-journal-save-order.cjs`: passed partial-sync ordering and descriptions.
- Module build/check, changed-source syntax and release manifest checks: passed.
- Historical structure gate: HEAD already has 15 runtime hash mismatches against the old approved extraction. This release does not reset that historical baseline.
- Older journal posting-date/retirement unit fixtures lack required initialization services; older Data Check 281 fixture lacks required reconciliation verification. These tests cannot certify this release; focused current tests above cover the changed behavior.

Production schema was read to verify the selected columns. No financial records or database schema were changed. Browser tests used synthetic data, not the user's device queue.
