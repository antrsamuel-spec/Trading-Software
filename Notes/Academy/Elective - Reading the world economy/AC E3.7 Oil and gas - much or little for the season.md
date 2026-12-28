---
tags: [academy, lesson]
lesson: oil-gas
path: optional
minutes: 22
source: frontend/src/academy/lessons/e2-7-oil-gas.lesson
---

# E3.7 Oil and gas: much or little for the season?

> **In plain words:** Read the weekly figures of what is in storage, compare them with the same week of other years, and notice when a calm number hides something.

Up: [[Academy Index]] · Previous: [[AC E3.6 Which currency is moving|Which currency is moving?]] · Next: [[AC E3.8 Straits, ships and pictures from space|Straits, ships and pictures from space]]

| | |
|---|---|
| Path | Reading the world economy · optional · highly relevant |
| Kind | A tool of this app |
| Time | about 22 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson E3.7 · about the Terminal tab |
| Demonstrations | 0 on the chart, 2 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC E3.2 What inflation is made of|What inflation is made of]]

> [!abstract]- Words used here
> - **Key rate**: The interest rate that a central bank sets.

## What you will learn

1. Why oil belongs into a trader's week
2. The season hides everything
3. The three things to look at
4. When a calm number hides something
5. Does the report move the price of oil?
6. Questions to check yourself
7. In short
8. Check yourself (4 questions)

## Step 1: Why oil belongs into a trader's week

Energy is a small part of the basket and moves inflation more than any other ([[AC E3.2 What inflation is made of|What inflation is made of]]). Inflation moves the key rate, and the key rate moves everything else. The chain starts in tanks, pipelines and ships, and there are weekly numbers for them.

> [!example] In the app: ENRG
> The *Show me* button opens the Terminal tab, runs `ENRG` and outlines the part described here.
>
> What the United States have in storage, what flows in a week, and the price of oil. Click a line for its chart.

## Step 2: The season hides everything

Gas is stored in summer and burned in winter. "Stocks fell by 101 billion cubic feet in a week" sounds alarming, and it is a normal week in December.

So never compare with last week. Compare with **the same week of other years**:

![[fig-season-band.svg]]
*Figure: Falling in winter is normal. Being above the band is the news.*

> On 18 December 2026 there were 3,655 billion cubic feet. In that week of the five years before, it was between 3,264 and 3,562. So: 101 less than a week ago, and still **more than in any of the five years**.

> [!question] Practice: Much or little for the season?
> In the app this gives a new task with new numbers each time.

> [!example] In the app: ENRG GAS
> The *Show me* button opens the Terminal tab, runs `ENRG GAS` and outlines the part described here.
>
> The band is the lowest and the highest of the past five years. The lines are this year and the last.

## Step 3: The three things to look at

1. **Against usual**: percent above or below the average of the same week.
2. **The range**: is it outside of everything seen in five years?
3. **The direction over several weeks.** One week can be a ship that arrived late.

| Figure | What little of it can mean |
|---|---|
| Crude oil | Refineries need more than arrives |
| Cushing | The place where the US oil price is settled; almost empty tanks there make the price jumpy |
| Petrol, diesel | Prices at the pump follow, and later inflation |
| Government reserve | The cushion for a crisis has been used |

## Step 4: When a calm number hides something

At the end of 2026, crude oil in storage was 0.4 % below usual. All quiet?

> One line below: the government reserve stood at 259 million barrels, 153 million less than a year before and far below everything in five years. The normal tanks were full **because** the reserve had been emptied into them.

One figure is a sentence out of a story. Read the lines around it.

> [!tip] Tip
> Oil is published on Wednesdays and gas on Thursdays at 10:30 in New York, later in weeks with a holiday. `ECO` counts down to the big dates, and `N FROM:IEA` shows what the International Energy Agency posts.

## Step 5: Does the report move the price of oil?

The crude oil figures appear on Wednesdays at 10:30 in New York. The oil contract on Binance exists since April 2026, so there are only **39** Wednesdays to count:

| Hour in New York | Wednesdays | Other weekdays (154) |
|---|---|---|
| 09:00 to 10:00 | 1.28 % | 1.36 % |
| 10:00 to 11:00 (the report) | **1.47 %** | 1.28 % |
| 11:00 to 12:00 | 1.40 % | 1.26 % |

The hour of the report and the one after were a little wider than usual for that time. With 39 cases in one unusual year, that is a hint, not a result. Compare with the jobs report, which widened Bitcoin's hour by half ([[AC E3.1 Reading a US figure - new, usual, unusual|Reading a US figure: new, usual, unusual]]).

> [!example] Exercise: Where in the season's range?
> Write `season(now, others)`. `others` is the figure of the same week in earlier years. Return `(percent, place)`: how far `now` lies above (+) or below (−) their average in percent, and `"above"`, `"below"` or `"inside"` their range.
>
> Start from:
> ```python
> def season(now, others):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> def season(now, others):
>     mean = sum(others) / len(others)
>     place = "above" if now > max(others) else "below" if now < min(others) else "inside"
>     return (now / mean - 1) * 100, place
> ```

## Step 6: Questions to check yourself

1. Gas fell by 101 in a December week. Why is that not news?
2. Crude is 0.4 % below usual and the reserve far below every year. What do you write down?
3. Why is 39 Wednesdays too few for a rule?

> [!info] Answers
> 1. Stocks fall every winter week; the question is by how much against usual.
> 2. That the normal figure rests on an emptied cushion: the calm is weaker than it looks.
> 3. Single weeks scatter widely, and one year's events, here a closed strait, colour them all.

## Step 7: In short

- Compare with the same week of other years.
- Look at several lines together, the reserve too.
- The report's hour was slightly wider in 2026; too few weeks to be sure.

## Check yourself

**1. Gas in storage fell last week. It is the middle of January. What do you do first?**

- A. Buy gas
- B. Compare with the same week of other years
- C. Look at the price of Bitcoin

> [!success]- Answer
> **B. Compare with the same week of other years** In winter it falls every week. The question is whether it falls more than usual.

**2. A figure lies above its five-year band. What does that say?**

- A. In none of the five years was there so much in this week
- B. It will fall soon
- C. The figure is wrong

> [!success]- Answer
> **A. In none of the five years was there so much in this week** It is a fact about the past, not a forecast.

**3. Commercial stocks look normal while the government reserve fell by a third. What do you conclude?**

- A. There is plenty of oil
- B. The reserve does not matter
- C. The normal stocks were refilled from a cushion that is now smaller

> [!success]- Answer
> **C. The normal stocks were refilled from a cushion that is now smaller** The calm was bought, and it cannot be bought again as easily.

**4. Why does a crypto trader look at oil at all?**

- A. Coins are mined with petrol
- B. Energy drives inflation, inflation drives interest rates, and these reach every market
- C. Oil companies own most coins

> [!success]- Answer
> **B. Energy drives inflation, inflation drives interest rates, and these reach every market** It is a long chain, and it starts here.

---

Up: [[Academy Index]] · Previous: [[AC E3.6 Which currency is moving|Which currency is moving?]] · Next: [[AC E3.8 Straits, ships and pictures from space|Straits, ships and pictures from space]]
