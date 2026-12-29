---
id: D-185
date: 2026-12-29
status: active
tags: [decision, data, privacy]
---

# D-185: The heatmap reads your own recorder, and only one on this computer

Index: [[DECISIONS]]

> **In plain words:** if you run the recorder on your computer, the heatmap can now show what the order book looked like before you opened the page.

## Decided
- A "Recorded history…" button next to the live heatmap's controls takes the recorder's address and token and reads 1 to 24 hours.
- The security policy allows unencrypted requests only to `127.0.0.1` and `localhost`. A recorder on a server elsewhere would need its own decision.
- The address and token are kept under `recorder.v1`, which is left out of backups.
- Recorded columns keep the same number of price rows as live ones; gaps stay empty.
- The recorder must be started with `RECORDER_ORIGIN` set to the site's address.
