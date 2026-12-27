---
id: F-117
found: 2026-12-27
area: data
tags: [finding]
---

# F-117: Too many requests and no brake

Index: [[Findings]] · Phase: [[Phase 60 - Edge Lab]] · Related: [[F-116 No second try after a missed start|F-116]]

> **In plain words:** Binance only answers so many questions a minute. Whoever clicked quickly through the new pages could be locked out for minutes. The app now counts its questions, waits when it gets tight, and stays silent during a lock-out so that it does not become longer.

**What:** an address may spend 2,400 points a minute. The engine has watched Binance's own counter since phase 19, but web pages are not allowed to read that header, so on the website the brake never worked. The pages of the terminal had none at all, and kept asking during a ban, which makes it longer.

**Found** on 27 December 2026 when clicking through all guided tours of phase 60: Binance closed for 14 minutes.

**Fixed:** `frontend/src/live/budget.ts` counts every request of the page and, through the worker, of the engine. Large loads wait in a row below 1,400 points a minute; prices and small requests go first, up to 2,000. After a refusal the app reads the end of the ban from Binance's answer, asks nothing until then, and names the time. The engine obeys the same pause. A large page can now wait up to about a minute when much was loaded just before (measured: 44 s for the pairs page after the other new pages); it says that it is waiting its turn and why.

**Evidence:** `budget.test.ts`, `test_during_a_ban_nothing_is_asked`, and a faked refusal in the test browser: after the few requests already on their way, nothing more was asked, and a chart that was already live kept updating.

**Not shown:** whether Binance's real refusal can be read by a web page. Its other error answers can. If a ban answer cannot, the page sees only a failed request and the meter does not learn of the ban; the counting before it still works.
