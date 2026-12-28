# Progress of the OBRIUM programme

> **In plain words:** where the work stands, so that a new session can carry on.

- Brief: `docs/OBRIUM-BRIEF.md` (the owner's text; not in git, the repository is public).
- Approved on 28 December 2026: Phase 0 and Phase 1 on local branches. **Nothing is pushed or deployed until the owner says so.**
- Branches, stacked: `obrium-0-audit` → `phase-0-obrium` → `phase-1-trust`.
- Rules: ask before pushing, deploying, deleting a feature, adding a large dependency or changing stored data formats; one commit per item with its number.

## Done (all local)

| Item | What | Checked by |
|---|---|---|
| 0 | Rename to OBRIUM; imprint from private variables | `test_brand.py` |
| 20, part | Volume profile indicator; profiles on the side the user chooses (D-161) | `volumeProfileView.test.ts` |
| 30 | `scripts/number_check.mjs`; local error log (D-162) | 11 of 11 BTC figures agree; a wrong price fails it |
| 1 | Options priced against the Deribit index (D-163) | `referencePrice.test.ts`, `test_gamma.py` |
| 2 | One data health indicator (D-164) | `health.test.ts`; network cut in Chrome |
| 3 | Holes in trade data hatched; lines break (D-165) | `flowLine.test.ts`; `verify_footprint.py`, 12 of 12 candles exact |
| 11 | Dated BIS copy and Try again (D-166) | `stored.test.ts`, `test_bis_snapshot.py`; Chrome with the BIS down |
| 12 | `DATA-RIGHTS.md` (D-167) | quotes from the providers' pages; unread pages marked |

Full browser check, 28 December: 726 passed, 1 failed (it expected the old logo); that check passes after the fix.

## Waiting for the owner

1. OK to push and merge. It includes a **stored-data change**: the browser's option record gains `basis` (old records load), and `spot` in server recordings is now the Deribit index.
2. Imprint variables in Vercel.
3. OK for Phase 2 (items 6, 4, 5, 7, 8). Item 8 (Bybit) may not store or relay data until Bybit's terms are read.

## Not done

- Item 20: drag-to-fix range, composite, developing POC, buy/sell split.
- Item 12: Deribit, Bybit, IMF, NASA EONET, Bluesky and the Copernicus legal notice were not readable.
- Phases 2 to 5.
