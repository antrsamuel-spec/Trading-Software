---
tags: [legal]
topic: LG-23
---

# LG-23 Open-source licences

Up: [[Legal Index]] · Group: E. Software and branding · Previous: [[LG-22 Attribution summary|LG-22]] · Next: [[LG-24 TradingView Lightweight Charts attribution|LG-24]]

> **In plain words:** the app is built on free open-source software. Most licences only ask that their copyright notice travels with the software; the Legal tab lists every package and its licence.

## The rule

- **MIT, BSD, ISC**: keep the copyright and licence notice with copies of the software.
- **Apache-2.0**: the same, plus pass on any NOTICE file.
- **OFL-1.1** (fonts): may be bundled; may not be sold on their own.
- None of the licences used here is "copyleft" (no GPL), so your own code does not have to be published.

## How it applies to this app

The browser downloads the bundled frontend (React, Lightweight Charts, fonts), so those packages are *distributed* to every visitor and their notices must be available. The Python packages run only on your PC (not distributed), but listing them is good practice.

## What the app does

- `scripts/licenses.py` reads `frontend/package-lock.json` and the installed Python packages and writes `frontend/src/legal/licenses.json`; **Legal → Open-source licences** shows every package, version and licence, with the full texts of the licence types used.
- `run.py test` checks that the list is up to date with the lock files.

## What you must do

Nothing. After changing dependencies, run `python scripts/licenses.py` (the test run reminds you).

## Sources

- https://opensource.org/license/mit, https://www.apache.org/licenses/LICENSE-2.0, https://openfontlicense.org/

## Update 2026-11-30 (D-094)

The website now ships **Pyodide** (MPL-2.0), **CPython** (PSF-2.0) and 22 Python packages from Pyodide 314.0.2, unchanged. `scripts/licenses.py` lists them (70 packages in all) and the licence page shows where each runs.
