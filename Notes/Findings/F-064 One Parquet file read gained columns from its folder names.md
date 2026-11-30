---
id: F-064
found: 2026-11-30
area: data
tags: [finding]
---

# F-064: One Parquet file read gained columns from its folder names

Index: [[Findings]] · Decision: [[D-092 The engine runs in the visitor's browser|D-092]]

> **In plain words:** the newer version of the file-reading library guessed extra columns from the names of the folders a cache file sits in, so cached prices came back with columns that do not exist. Reading now ignores folder names.

**What:** under pyarrow 22 (the version in Pyodide), `pyarrow.parquet.read_table(path)` on a single file treats `name=value` parts of its folder path as Hive partitions and adds them as columns. The cache tests failed inside Pyodide; the native environment was not affected yet only because it pins an older pyarrow.

**Fix / consequence:** every Parquet read goes through `fileio.read_parquet_table` / `read_parquet_frame` with `partitioning=None` (cache, trades, positioning data, gamma recorder). This is a portability fix for any future pyarrow upgrade too.

**Evidence:** cache tests pass in Pyodide and natively ([[2026-11-30 S17 Verification]]).
