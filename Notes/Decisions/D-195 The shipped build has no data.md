---
id: D-195
date: 2026-12-30
status: active
tags: [decision, data]
---

# D-195: the build given to others comes without data

Index: [[DECISIONS]]

> **In plain words:** anyone else who gets the app chooses and connects their own data; the owner's copy stays as it is.

## Decided
- One code, two builds. The default is the owner's: every source on. `OBRIUM_EDITION=empty` builds one with none.
- In the empty build every request passes one gate and is refused unless its source is connected (`netGuard.ts`).
- The user's choice is kept under `connections.v1`.

## Why
The owner's instruction of 30 December 2026. Data a user connects is asked for by that user's browser, directly from the source.

## Not settled
Whether that is enough under a source's terms. It is a question for the source and a lawyer, not something this code decides.
