---
tags: [academy, lesson]
lesson: notes-and-files
path: required
minutes: 7
source: frontend/src/academy/lessons/p4-12-notes.lesson
---

# 4.12 Notes, files and a copy of everything

> **In plain words:** Write down what you expect before you know the result, take tables and pictures with you, and keep a copy of your work.

Up: [[Academy Index]] · Previous: [[AC 4.11 Stress tests for your positions|Stress tests for your positions]] · Next: [[AC 5.1 Trends, ranges and swing points|Trends, ranges and swing points]]

| | |
|---|---|
| Path | Phase 4 · Orders, costs and risk · required, in order |
| Kind | A tool of this app |
| Time | about 7 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson 4.12 · about the Terminal tab |
| Demonstrations | 0 on the chart, 1 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC 2.8 The terminal's functions|The terminal's functions]]

> [!abstract]- Words used here
> - **Funding**: A regular payment between buyers and sellers of a perpetual future.
> - **Open interest**: How many contracts are open right now.

## What you will learn

1. Why write anything down
2. A note that is worth something
3. Taking a panel with you
4. A copy of everything
5. Check yourself (4 questions)

## Step 1: Why write anything down

Afterwards, everything looks obvious. People honestly remember having expected what happened (*hindsight bias*). The only protection is a text with a date on it, written **before**.

`NOTE` keeps such texts per market. Each one remembers the price of that moment and shows what the price has done since.

> [!example] In the app: Terminal tab
> The *Show me* button opens the Terminal tab and outlines the part described here.
>
> Type BTC NOTE and press Enter. Write two sentences and press Ctrl+Enter.

`NOTE ALL` lists every note, and words after it search: `NOTE ALL FUNDING`.

## Step 2: A note that is worth something

The daily routine in [[AC 7.6 The working day of a trader|The working day of a trader]] has a place for it.

Four short answers are enough:

1. **What do I see?** Facts only: "Open interest up 20 % in two days, price flat."
2. **What do I expect**, and until when?
3. **What would prove me wrong?** A price or an event, not a feeling.
4. **How sure am I?** In percent.

> Ten notes say "70 % sure". If seven came true, your 70 % means something. If four did, you are too sure of yourself, and now you know it.

> [!warning] Careful
> "Since then +8 %" is not a result. It leaves out fees, funding, and how far the price went against you on the way. Use it to find old thoughts, not to count wins.

## Step 3: Taking a panel with you

Every panel has a **⤓** in its title bar:

- **Table as CSV file**: for a spreadsheet. HP writes unrounded prices and times in UTC.
- **Copy for a spreadsheet**: the same, to paste at once.
- **Picture (PNG)**: the whole panel, charts included, with source and time underneath.

Some numbers on screen are shortened. The file holds the longer number where there is one: 1.2B on screen can be 1234567890 in the file.

> [!tip] Tip
> The market data belongs to the exchange, and its licence allows your own, non-commercial use. Ask yourself before you publish a table. The source is written into every file.

A panel gives you what it shows. For whole years of candles, for funding, options, yields or ship traffic, type `DATA`: it loads a set and saves all of it. [[AC 6.16 Data as files - check it yourself|Data as files: check it yourself]] shows how to work with such a file.

## Step 4: A copy of everything

All you make here lives in this browser: notes, lists, screens, alarms, drawings, positions, strategies, portfolios and your progress in the Academy. If you clear the browser's data, it is gone. Nobody can bring it back, because nobody else has it.

`SAVE` writes all of it into one file and can put it back, on this computer or another one.

If you run your own recorder, `SAVE` can also keep an encrypted copy there: type a passphrase, **Send a copy**, then **Test the copy** to see that it opens. The passphrase is stored nowhere, so write it down. If another device saved a newer copy, the app says so and does not write over it unasked.

- Putting it back **replaces** your settings and notes of now.
- The file is readable text. Keep it where you would keep a diary.

## Check yourself

**1. When does a note about an expectation help you most?**

- A. When it is written before the result is known
- B. When it is long
- C. When it is written after a good trade

> [!success]- Answer
> **A. When it is written before the result is known** Afterwards, memory adapts to what happened.

**2. Which sentence belongs under "what would prove me wrong"?**

- A. "If I have a bad feeling"
- B. "A daily close below 92,000"
- C. "If others sell too"

> [!success]- Answer
> **B. "A daily close below 92,000"** It must be something two people would judge the same way.

**3. Eight of ten notes marked "90 % sure" came true. What does that say?**

- A. You were a little too sure, though ten notes are few
- B. You were right
- C. You should double your positions

> [!success]- Answer
> **A. You were a little too sure, though ten notes are few** 90 % would mean nine of ten. With ten notes, one more or less can be chance.

**4. You clear the browser's data without a file from SAVE. What happens to your notes?**

- A. They come back at the next visit
- B. The operator can restore them
- C. They are gone

> [!success]- Answer
> **C. They are gone** They were only ever stored on your device.

---

Up: [[Academy Index]] · Previous: [[AC 4.11 Stress tests for your positions|Stress tests for your positions]] · Next: [[AC 5.1 Trends, ranges and swing points|Trends, ranges and swing points]]
