---
tags: [academy, lesson]
lesson: data-files
path: required
minutes: 22
source: frontend/src/academy/lessons/p6-16-data-files.lesson
---

# 6.16 Data as files: check it yourself

> **In plain words:** Load candles, funding, option trades, yields or ship traffic as a file, avoid five common mistakes, and answer your first own question.

Up: [[Academy Index]] · Previous: [[AC 6.15 Time quarters - a popular idea, tested|Time quarters: a popular idea, tested]] · Next: [[AC 7.1 Your trading plan|Your trading plan]]

| | |
|---|---|
| Path | Phase 6 · Testing ideas honestly · required, in order |
| Kind | A tool of this app |
| Time | about 22 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson 6.16 · about the Terminal tab |
| Demonstrations | 0 on the chart, 1 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC 6.14 From idea to evidence - a research routine|From idea to evidence: a research routine]]

> [!abstract]- Words used here
> - **Funding**: A regular payment between buyers and sellers of a perpetual future.
> - **Key rate**: The interest rate that a central bank sets.

## What you will learn

1. When the app has no button for it
2. What the file looks like
3. Five mistakes that everybody makes once
4. A first question in Python
5. Whose data is it?
6. Find the holes
7. Questions to check yourself
8. In short
9. Check yourself (4 questions)

## Step 1: When the app has no button for it

The app answers many questions. Sooner or later you have one of your own: "Is my coin wilder on Mondays?" "Was funding high before the last five falls?" For that you need the numbers themselves.

`DATA` puts them into a table and saves it as a file. Your browser asks each source directly.

> [!example] In the app: BTC DATA CANDLES 1H 90
> The *Show me* button opens the Terminal tab, runs `BTC DATA CANDLES 1H 90` and outlines the part described here.
>
> Choose a set of data, a time step and a period. Then press "Get the data": you see the first and last lines, and what each column means.

| Your question | The set to load |
|---|---|
| Are some weekdays or hours wilder? | Candles |
| Do high payments between traders come before a fall? | Funding, together with candles |
| Which strikes hold the most? | Options of now, or gamma by strike |
| How wrong was the estimate for the Fed? | Yields and the key rate |
| Did fewer ships pass a strait before oil rose? | Straits, together with the oil figures |

## Step 2: What the file looks like

A CSV file is plain text: one line per row, a comma between the values, the names in the first line.

`Time,Open,High,Low,Close,Volume …`
`2026-12-24 08:00:00,49310.5,49480,49201.1,49455.2,3120.4 …`

- Times are **UTC**, with the year first, so they sort correctly.
- Numbers use a **point**. An empty place means "not known", not zero.
- The last lines start with **#**. They say what the file holds, when it was loaded and where it comes from. In Python, pandas skips them: `pd.read_csv("file.csv", comment="#", encoding="utf-8-sig")`.

> [!tip] Tip
> In countries that write 1,5 instead of 1.5, do not open the file with a double click: Excel may read 49310.5 as text or as a date. Use *Data → From Text/CSV* and tell Excel that the numbers are written the English way.

## Step 3: Five mistakes that everybody makes once

1. **The wrong clock.** 08:00 UTC is 09:00 in Berlin in winter and 10:00 in summer. Say which one you mean ([[AC 1.5 Trading hours and the crypto day|Trading hours and the crypto day]]).
2. **The start for the end.** A candle carries the time at which it *begins*. Its close is known an hour later. Who acts on the close at the time of the line trades in the past ([[AC 6.6 What a backtest is, and the no-peeking rule|What a backtest is, and the no-peeking rule]]).
3. **The last line.** From most places, the newest candle is still running, and its numbers change. Here the file holds finished candles only.
4. **Holes.** If hours are missing, "24 lines back" is not "a day back". Compare the times, not the line numbers.
5. **Only the survivors.** A list of today's 50 largest coins contains none that disappeared. Tested on the past, it looks brilliant.

## Step 4: A first question in Python

You need no installation: the box below runs in your browser. The data stand in the text of the task, as they would in a file.

> [!example] Exercise: Which weekday moves the most?
> Write `ranges_by_weekday(text)`. `text` is a file from the app with one line per day. Return a dictionary: weekday (0 = Monday … 6 = Sunday) to the average range of its days in percent, `(High / Low - 1) * 100`. Leave out lines without a high or a low, and the lines at the end that start with `#`. Weekdays without any line do not appear.
>
> Start from:
> ```python
> import csv, io
> from datetime import datetime
>
> def ranges_by_weekday(text):
>     found = {}
>     for row in csv.DictReader(io.StringIO(text)):
>         # row["High"] is a text such as "104", "" or None (when the line is too short)
>         # datetime.fromisoformat(row["Time"]).weekday() gives the weekday
>         pass
>     return found
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import csv, io
> from datetime import datetime
>
> def ranges_by_weekday(text):
>     found = {}
>     for row in csv.DictReader(io.StringIO(text)):
>         if row["Time"].startswith("#") or not row["High"] or not row["Low"]:
>             continue
>         day = datetime.fromisoformat(row["Time"]).weekday()
>         found.setdefault(day, []).append((float(row["High"]) / float(row["Low"]) - 1) * 100)
>     return {day: sum(v) / len(v) for day, v in found.items()}
> ```

Then load your own file, count how many days stand behind each average, and ask whether the difference is larger than luck ([[AC 6.15 Time quarters - a popular idea, tested|Time quarters: a popular idea, tested]] shows how).

## Step 5: Whose data is it?

The numbers belong to their sources. For your own use they are free. Passing them on has rules, and they differ: public offices mostly allow it if you name them, exchanges mostly do not. The page names the source of every set.

For the table you see in any other panel, use the **⤓** in its title bar ([[AC 4.12 Notes, files and a copy of everything|Notes, files and a copy of everything]]).

## Step 6: Find the holes

Mistake number 4 is easy to catch with a few lines:

> [!example] Exercise: Where hours are missing
> Write `holes(times, hours=1)`. `times` are texts such as `"2026-12-24 08:00:00"`, in order. Return a list of `(before, after)` for every step larger than `hours`.
>
> Start from:
> ```python
> from datetime import datetime
>
> def holes(times, hours=1):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> from datetime import datetime
>
> def holes(times, hours=1):
>     t = [datetime.fromisoformat(x) for x in times]
>     return [(times[i - 1], times[i]) for i in range(1, len(t)) if (t[i] - t[i - 1]).total_seconds() > hours * 3600]
> ```

## Step 7: Questions to check yourself

1. Your file of a stock contract has Saturday candles. Is that an error?
2. Why keep the lines that start with `#`?
3. A column is empty for the newest day. What do you do?

> [!info] Answers
> 1. No: the contract trades while the exchange is closed ([[AC E4.2 Nights, weekends and the opening|Nights, weekends and the opening]]).
> 2. They say what the file holds, when it was loaded and whose data it is.
> 3. Treat it as unknown, not as zero; it may not have been published yet.

## Step 8: In short

- UTC, year first; a candle's time is its beginning.
- Leave unknown empty, and compare times, not line numbers.
- Sources set the rules for passing data on.

## Check yourself

**1. A candle in the file has the time 14:00 and a step of one hour. When was its close known?**

- A. At 14:00
- B. At 15:00
- C. At 13:00

> [!success]- Answer
> **B. At 15:00** The time is the beginning of the candle.

**2. A cell in the file is empty. What do you do?**

- A. Write a zero into it
- B. Take the average of all cells
- C. Leave the line out, or treat it as unknown

> [!success]- Answer
> **C. Leave the line out, or treat it as unknown** A zero would be a number that nobody measured.

**3. You test an idea on the 50 largest coins of today, five years back. What is wrong?**

- A. You leave out all coins that were large then and are gone now
- B. Five years are too short
- C. Fifty is an even number

> [!success]- Answer
> **A. You leave out all coins that were large then and are gone now** Only survivors are in the list, so every idea looks better.

**4. You compare "the line 24 rows earlier" as yesterday. When does that fail?**

- A. On weekends
- B. When hours are missing in the file
- C. When the price falls

> [!success]- Answer
> **B. When hours are missing in the file** Then 24 rows are more than 24 hours.

---

Up: [[Academy Index]] · Previous: [[AC 6.15 Time quarters - a popular idea, tested|Time quarters: a popular idea, tested]] · Next: [[AC 7.1 Your trading plan|Your trading plan]]
