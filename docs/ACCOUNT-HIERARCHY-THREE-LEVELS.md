# Three-level accounts: phases 1–3

Status: development only. No production database migrations, merge or deployment.
User scope: main account (1), sub-account (2), sub-sub-account (3). Phase 4 is not started.
Base: f3f2f0e. Restored on 2026-12-08 after the previous unpublished scratch checkout expired.

## Phase 1: foundation

Read-only database review on 2026-12-07 found 213 chart accounts (33 at level 1,
166 at level 2, 14 at level 3) and 175 sub-account records. No broken chart links
or posting parents with children were found. Existing third-level accounts were
under non-posting groups. Re-read live state before eventual deployment.

Retain accounts.parent_code, sub_accounts.parent_account_id and stable linked
posting IDs. Existing locations, posting flags and journals are not changed.
Posting level-2 accounts can gain level-3 subdivisions with the same currency,
classification and purpose. Non-posting groups retain multi-currency behavior.
Existing reparenting is out of scope. Code renames retain IDs and propagate.
A new subdivision starts at zero. No automatic allocation or historical rewrite.

## Phase 2: account creation and database rules

Create Account offers levels 1–3 through the existing forms. Parent choices show
full paths and filter by preceding level. Selecting a posting parent defaults its
currency. Existing accounts retain their level/location. Posting pickers include
third-level posting accounts and exclude non-posting group accounts.

STAGING-ACCOUNT-HIERARCHY-THREE-LEVELS.sql extends the inspected live save trigger,
retaining its administrator and posted-history checks. New internal triggers
serialize chart writes and reject fourth levels, cycles, missing parents, broken
posting links, currency/classification mismatch, reparenting and parent deletion.
No financial data, table grants, RLS policies or account assignments are changed.

## Phase 3: calculations, ledgers, permissions and reconciliation

- Ancestor traversal includes posting parents. Direct amounts remain source rows;
  combined subtotals are display-only. Account selection includes descendants.
  Explicit direct selection remains available from direct rows.
- Parent and child selected together contribute once to financial totals. Original
  currencies stay separate; recorded LAK amounts use existing valuation logic.
- Original and reporting monthly comparisons include direct and combined values
  without adding subtotals to grand totals. Cash/payroll report selection uses the
  same union of direct posting accounts.
- Desktop ledger reads include subdivisions on the server and from cached journals;
  cached openings and pending changes cover the same account IDs. Detail identifies
  the source account, and combined running balances retain existing date behavior.
- Sub-user account permissions remain exact ID assignments. Parent assignment does
  not grant child access. Working-standing and negative-fund alerts remain based on
  explicitly assigned funds; their existing event-driven behavior is unchanged.
- STAGING-ACCOUNT-HIERARCHY-PHASE3.sql retains the original direct reconciliation
  calculation and combines it with descendant snapshots. Receipt/posting date modes
  and staged correction previews keep their existing semantics. Bank reconciliation
  saves, progress and monthly closing checks all use the combined fingerprint.
- Descendant amount changes invalidate parent evidence. Unrelated accounts and
  memo-only edits do not. Empty subdivisions preserve prior fingerprints. Saved
  documents are not rewritten. Internal allocations affect turnover but net to zero
  in the parent closing balance; actual bank statement fields remain independent.

## Checks

Dependencies used in temporary test environment: jsdom 26.1.0 and
@electric-sql/pglite 0.3.14. From repository root:

    NODE_PATH=<dependencies>/node_modules node validation/test-account-hierarchy.cjs
    NODE_PATH=<dependencies>/node_modules node validation/test-account-hierarchy-db.cjs
    node validation/test-negative-funds475.cjs
    node validation/test-working-standing477.cjs
    python tools/build-modules.py --check
    python validation/test-phase0-structure.py

Synthetic DOM/model tests cover all levels, parent paths, currency inheritance,
posting choices, direct/combined balances, LAK/USD separation, monthly original and
reporting totals, transfer neutrality, ignored pending/void entries, unchanged
source rows, and explicit phone permissions.

PostgreSQL/WASM tests execute both staging scripts with synthetic records and
cover account write guards, protected history, combined bank reconciliation saves,
empty-child compatibility, correction previews, monthly reconciliation completion
and invalidation, scoped ledger reads, renames and administrator restrictions.
No live test transactions or live book closings are used. These checks do not
certify physical devices, concurrent hosted writes, final print layouts or full
Google Sheets/backup compatibility.

## Release boundary and remaining work

Keep the branch unpublished until remaining release checks are complete:
4. Report/print/PDF/spreadsheet integration is staged; final visual checks remain in phase 6.
5. Sync, backup validation and template compatibility are staged; hosted round-trip checks remain in phase 6.
6. Full regression, concurrent database checks, security advisors, refreshed live
   function/schema comparison, migration packaging, cache version updates and
   coordinated deployment. Do not deploy either frontend or SQL independently.

The staging SQL scripts are not auto-applied migrations. Before release compare
against the then-current function definitions; never overwrite newer server fixes.

The full phase-0 fingerprint gate still reports 11 pre-existing mismatches, verified
byte-for-byte unchanged from the starting commit. The prior count was 12 after
phase 2; phase 3 changes the desktop report bundle previously in that list, so its
expected fingerprint is now updated with this authorized change. The other files
were not rebaselined. This remains a final-release verification item.


## Phase 4 — report, print and export integration (staged)

The recorded valuation detail now walks the hierarchy once. Each posting account
appears once, including a separately labelled direct row for a posting parent.
Parent subtotals include own activity plus descendants without changing any
financial totals. Mixed original currencies remain separate within the subtotal;
no mixed-currency carrying rate is calculated. Reporting Amount parent subtotals
are explicitly labelled in both print output and CSV, and the note explains own
postings plus descendants. Print account-column recognition now covers Parent
account and Reporting account, with hierarchy resolution for code/name labels.

The existing shared print/PDF formatter, A4 layout, type size and signature
workflow remain in place. No saved reports are regenerated or rewritten. The
CSV export uses the same report model and keeps direct/subtotal distinctions.
Sub-user report access remains based on explicitly assigned account identities;
creating descendants does not grant them to a sub-user.

Validation: test-account-hierarchy.cjs now exercises the production valuation
renderer, print table builder/formatter and CSV exporter with synthetic three-level
accounts. It checks one Savings detail row, BCEL 8,000,000 DR combined versus its
separate direct row, two-level indentation, subtotal emphasis, 10pt print tables,
signatures, copy-format isolation and CSV labels. Original source journals remain
unchanged. Existing original/reporting monthly and multi-currency tests also pass.
These are automated HTML/model/export checks, not physical printer or browser PDF
pagination certification; visual pagination and device checks remain in phase 6.
Phase 5 follows below.


## Phase 5 — sync, backup and template compatibility (staged)

- Reference loading and its cached response format preserve chart IDs, parent codes,
  sub-account parent IDs and posting links. Payroll pickers already accept posting
  accounts at every level. Recurring definitions retain exact posting IDs; no
  schedule, payroll mapping, journal or saved template is rewritten.
- The Accounts Sheet gains parent_code, account_level and account_path in I–K.
  A–H retain their meanings, including refreshed_at in H. The update remains an
  authoritative chart copy triggered by confirmed account mutations, with no new
  poller. Unchanged hierarchy/content produces no repeat Sheet write.
- Archive validation now rejects missing/duplicate codes, cycles, missing parents,
  fourth levels, cross-currency subdivisions and inconsistent sub-account posting
  links. Valid backups pass through unchanged. Portable range backups already carry
  full account/sub-account reference rows, while range restore retains existing
  master accounts; this phase does not convert range restore into chart replacement.
- Prepaid amortization now recognizes a third-level subdivision under a 1300
  prepaid parent in both client validation and staged database definitions. The
  save overlap check and posting balance check resolve that exact child ID, not the
  combined parent balance. The staging script copies four live definitions read on
  2026-12-08 and changes only prepaid classification calls. Existing permissions,
  historical rates, manual posting, locks, idempotency and numbering remain intact.
- The account delete prompt no longer promises cascading deletion of children.

New validation/test-account-hierarchy-phase5.cjs covers valid/invalid archive
hierarchies, reference-loading identity round-trip, both payroll picker predicates,
actual Sheet serialization and no-change detection, client amortization preparation,
and PostgreSQL nested prepaid validation and release recognition. Phase 1–4 tests,
account Sheet event/no-poll tests and template cloud recovery regressions pass.

Release all three SQL staging scripts, frontend assets and the Google bridge
change together only after phase 6. Recompare live definitions before applying SQL.
A hosted restore drill, full save/post schedule lifecycle and actual connected Sheet
round-trip remain final integration checks; no live restore, Sheet write or plan
posting was performed for these tests. Code-based special-purpose template mappings
remain explicit: hierarchy alone does not assign payroll, tax, FX or fund permissions.
