---
id: D-198
date: 2027-01-02
status: active
tags: [decision, design]
---

# D-198: one address, for visitors and for members

Index: [[DECISIONS]]

> **In plain words:** open the website while signed out and you see what the app does; signed in, you are straight in the app.

## Decided
- At `/`, somebody signed out sees the page that presents OBRIUM; somebody signed in gets the app. Only one of the two is loaded (`entry.ts`, `account/arrival.ts`).
- "Sign in" on the page leads to `/?signin`. Links from sign-in emails go to the app as before.
- `/welcome` still shows the page. Where no accounts are set up, the app opens directly.

## Why
The owner's instruction of 2 January 2027.
