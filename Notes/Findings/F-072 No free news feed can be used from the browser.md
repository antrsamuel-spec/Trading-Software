---
id: F-072
date: 2026-12-02
tags: [finding, data, calendar]
---

# F-072: No free news feed can be used from the browser

Index: [[Findings]] · Found 2026-12-02 · Used by: [[D-100 Event calendar|D-100]]

> **In plain words:** free sources for news and calendar results either block websites or do not clearly allow it.

| Source | Result |
|---|---|
| Fed calendar and press feed | answers, but no browser access (no CORS) |
| US Bureau of Labor Statistics calendar file | refused (403); its pages were readable |
| US Bureau of Economic Analysis calendar file | works, browser access allowed |
| Popular unofficial weekly calendar file | no browser access; permission to republish not found |
| GDELT news | limit of one request per 5 s; our request was refused (429), not tested further |
| A commercial calendar service | paid plan needed for a public site |

**Consequence:** official dates are stored in the program; headlines and published results are left out.

**Corrected the same day:** newsrooms' posts on Bluesky can be used ([[F-073 Newsroom posts are live and free but later than the price|F-073]]). Published results are still missing.
