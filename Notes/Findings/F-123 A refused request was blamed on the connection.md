---
id: F-123
found: 2026-12-28
area: data
tags: [finding]
---

# F-123: A refused request was blamed on the connection

Index: [[Findings]] · Phase: [[Phase 64 - Deeper Lessons]]

> **In plain words:** for a while the options exchange did not give out its volatility index. The app now says that the exchange refuses, not that your internet is broken.

**What:** on 28 December 2026 Deribit answered every request for its volatility index with `method_switched_off_by_admin` (HTTP 400). Its other data kept working, and the index was back within the hour. The engine's message for any such answer was "Could not reach Deribit … Check the internet connection." The screens that ask Deribit themselves already said "Deribit answered with an error (400)".

**Fix:** a refusal now says that Deribit does not give this data at the moment, with its own reason. Test in `tests/test_gamma.py`.

**Left as it is:** nothing replaces the index while it is off; the expected range and volatility conditions are missing for that time.
