---
id: F-009
found: 2026-11-09
area: data
tags: [finding]
---

# F-009: Parquet read with a schema drops file metadata

Index: [[Findings]]

> **In plain words:** A file-reading shortcut silently dropped saved information; fixed by reading in two steps.

**What:** `pyarrow.parquet.read_table(path, schema=...)` returns a table without the file's custom metadata.

**Why it matters:** Every cached day failed to reload (8 failing tests). Read first, take the metadata, then cast to the schema.

**Evidence:** Unit tests, 2026-11-09.

**Related:** [[D-005 Cache format and partitioning]]
