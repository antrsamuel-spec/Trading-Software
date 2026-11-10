---
tags: [plain-english]
---

# Where everything is saved

Up: [[Plain English Index]] · Previous: [[PE-12 How we check things work]] · Next: [[PE-14 Order flow and footprints]]

| What | Where | Why there |
|---|---|---|
| The code and these notes | `Trading/Trading Software` in your Obsidian vault (synced by OneDrive) | So you can read everything in Obsidian |
| The project's history | GitHub (private): `antrsamuel-spec/Trading-Software` | An online, permanent record of every version |
| Downloaded prices, installed tools, built web page | `%LOCALAPPDATA%\TradingSoftware` on this computer | Big or busy files would slow OneDrive down |
| Git's own bookkeeping files | `%LOCALAPPDATA%\TradingSoftware\git` | OneDrive can scramble these while syncing |

## GitHub, briefly

**Git** keeps every version of every file, like an unlimited undo history. **GitHub** stores that history online.

Work on each phase happens on a separate **branch** (a parallel copy). When a phase is ready, it's offered as a **pull request**: a page on GitHub showing exactly what changed, which you review and approve with **Merge**.

## The change log in these notes

Every change also gets a note with the exact time, the reason, what was checked, a plain-words summary and the list of files changed. Start from the [[Timeline]].

## If something is lost

- Lose this computer's local folder: the code is in the vault and on GitHub. Prices re-download, except old 1-minute data Yahoo no longer offers.
- Lose the vault: clone the project again from GitHub.
