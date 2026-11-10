---
id: F-022
found: 2026-11-10
area: tooling
tags: [finding]
---

# F-022: Python on Windows writes Windows line endings

Index: [[Findings]]

> **In plain words:** Windows and the code-history tool disagreed on an invisible character at the end of each line. It's now settled in one place.

**What:** `Path.write_text` on Windows writes CRLF line endings, and git, set to convert line endings, warned it would rewrite them.

**Why it matters:** Any rewrite changes every file's hash, so the change log would report false changes. `.gitattributes` pins LF in the repository.

**Evidence:** Git warnings during the first commit, 2026-11-10.

**Related:** [[D-029 Git database kept outside OneDrive]]
