# Phase 5: usability and trimming (the plan)

> **In plain words:** what is left of the last phase, and the two things only you can decide.

Nothing here is built. Phase 5 is merged only after your yes. "Today" means what a look through the code found on 29 December 2026; where it says *to check*, it has not been looked at closely.

## Decide these two

### A. The core functions (item 43)

The brief asks for about 15 to be shown first, with the rest under **Advanced**. Every command keeps working. Proposal:

| Group | Core |
|---|---|
| Charts | Price chart (GP), Footprint (FPC), Heatmap (HEAT), Cumulative delta (CVD), Orderbook (MDM) |
| Markets | Watchlist (W), Biggest moves (MOST), Description (DES), Funding (FUND) |
| Alerts and news | Price alarms (ALRT), Economic calendar (ECO), News (NEWS) |
| Your trading | Position size and risk (RISK), Journal (JRNL), Backtest (BTST) |

Close calls you may want to swap in: Open interest (OI), Trade list (QR), Screener (EQS).

### B. Where the app opens (item 38)

- **Proposed:** straight to the desktop as you left it; the start page stays behind the home button.
- The other choice is to keep the start page first.

## The items

| Item | What it asks | Today | Size |
|---|---|---|---|
| 31 Phone layout | Small header, drawing tools in a drawer, one window at a time with swipe, 44 px touch targets | Windows stand under each other on a narrow screen. No drawer, no swipe | Large |
| 32 Speed | Less than 33 MB on a first visit; no minute-long waits | Not measured since the desktop change | Large |
| 33 Time zone | Your browser's zone by default, Europe/Berlin, a searchable list, the zone shown beside times | **Built (D-191), not merged** | Small |
| 34 Readability | WCAG AA contrast, nothing under 12 px, in every theme | About 40 style rules are under 12 px; contrast to check | Medium |
| 35 Names | Plain names first, codes second; search by either; favourites | **Built (D-192) with the proposed core list, not merged** | Small |
| 36 Empty screens | A useful default, a short explanation and one next action | To check | Medium |
| 37 One identity | One logo, name, icons and wording | To check | Small |
| 39 News relevance | The chosen market first, filters, muted words, no duplicates | To check | Medium |
| 40 Chart polish | Symbol favourites, list of drawings (hide, lock, delete), compare overlay | Lock, templates, undo and drawings across timeframes exist. No symbol favourites, no compare overlay; a list of drawings to check | Medium |
| 41 Accessibility | Keyboard everywhere, visible focus, labels, screen reader, never colour alone | To check | Medium |
| 43 Function list | Core first, the rest under Advanced | **Built (D-192) with the proposed core list, not merged** | Small (needs A) |
| 44 Duplicates | One way into each thing | Chart and Terminal are one desktop. News still has three ways in (N, TOP, NEWS) | Small |
| 47 Rarely used pages | Country, currency and oil pages under Advanced | **Built (D-192) with the proposed core list, not merged** | Small (needs A) |

## Order proposed

1. Time zone (33), since you trade from Germany and times show Chicago's.
2. Core list and rarely used pages (43, 47, 35).
3. Start where you left off (38).
4. Readability and accessibility (34, 41).
5. News, empty screens, identity, chart polish (39, 36, 37, 40).
6. Phone layout and speed (31, 32): the two large ones, last.
