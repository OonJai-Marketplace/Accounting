# Bookkeeping direct saving — 143.516

Explicit company journal Post, Edit and Void now await the targeted database attempt before clearing an unchanged editor. The encrypted intent is persisted before sending so a closed tab, failed connection or lost acknowledgement cannot lose the request. Only a verified server receipt is shown as saved. Offline work remains visibly pending and retries with its original reference.

A single Bookkeeping delivery coordinator replaces the separate journal and template reconnect handlers, the old voucher reconnect sender, and the journal branch of the startup retry timer. Recovery runs on reconnect, restored session, startup and return to Bookkeeping; a transient failure permits one delayed retry per event. There is no polling or automatic full workspace sync. Permanent validation and permission rejections wait for review. Different records continue independently; actual same-record/version/number-release dependencies stay ordered.

Coverage:
- Company journal posts, edits and voids; Data Check cancellation of confirmed rejected edits restores the current database version without writing a reversal to the database. Cancelled proposals remain in recovery history. An uncertain outcome must be checked before cancellation.
- Finance budget/request saves await database confirmation; offline retained saves recover independently of HR/payroll drafts. Finalization and record-version checks remain authoritative.
- Explicit template saves send immediately and a newer save during an active request follows it. Three-way merge, permanent numbering and conflict review remain.
- Pending voucher/receipt issuance recovers by its stable request; simultaneous sends share a flight and cross-tab lock. Existing correction screens still require their server version and retained editor draft.
- Explicitly approved recurring/amortization postings retain the exact occurrence and arguments for reconnect recovery. Merely due plans never post automatically.

Closing, reconciliation, submitted-user approval and protected correction workflows retain their current explicit confirmation and fresh-server checks. To-do edits already write directly and retain their existing conflict checks. Receipt PDFs keep the existing Drive destination and resumable upload workflow; this change does not move files to Supabase or automatically upload unfinished scans. The separate phone client and non-Bookkeeping saving sequences are unchanged.

Validation uses isolated fixtures, not production financial mutations:
- test-bookkeeping-direct516.cjs: server-first UI, direct edits, offline void/reconnect, lost acknowledgement, rejected edit isolation.
- test-bookkeeping-delivery516.cjs: event-only recovery, one capped retry, independent sources, shared flight, offline/account guards and no Payroll delivery.
- test-rejected-edit515.cjs and test-rejected-edit515-browser.cjs: cancellation confirmation, fresh restore, retained history, uncertainty/race guards and unrelated saves.
- test-budget-background-save.cjs (updated expectations): awaited receipts, offline/reload recovery, same-record ordering, finalization, timeouts, duplicate retries, version conflicts, account changes, persistence failure and linked-report checks.
- test-template-cloud275.cjs: cloud recovery, merge/conflicts, lost response, owner changes, stable numbers and a second explicit save during an active request.
- test-plan-delivery516.cjs: only approved occurrences recover, immutable payloads, lost acknowledgement and blocked request isolation.
- test-event-sync421.cjs: editor preservation during acknowledgement, reload recovery, targeted journal and report revision reads.
- test-active-journal-save-order.cjs and test-payment-numbering401.cjs: journal ordering and existing document number/offline recovery behavior.

Known repository-wide validation limitations: the Phase 0 historical structure comparison reports 19 mismatches: 15 were already present before this release, and four additional outputs (vouchers, idle-sync, startup and sync-assessment) now intentionally differ for this change. This historical extraction gate is not passing; current source-to-output checks provide the release build check. Older offline-audit/posting-date fixtures omit initialization dependencies introduced in earlier releases; these do not establish a regression in this change. Current generated-module and release-integrity checks are required separately. Browser fixtures do not establish physical-phone performance or live deployment behavior.
