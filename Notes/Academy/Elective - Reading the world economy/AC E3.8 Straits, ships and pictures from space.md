---
tags: [academy, lesson]
lesson: straits
path: optional
minutes: 24
source: frontend/src/academy/lessons/e2-8-straits.lesson
---

# E3.8 Straits, ships and pictures from space

> **In plain words:** Find the few narrow places that world trade must pass, count the ships, and look at ports with your own eyes.

Up: [[Academy Index]] · Previous: [[AC E3.7 Oil and gas - much or little for the season|Oil and gas: much or little for the season?]] · Next: [[AC E3.9 One year, one chain - from a strait to the key rate|One year, one chain: from a strait to the key rate]]

| | |
|---|---|
| Path | Reading the world economy · optional · highly relevant |
| Kind | A tool of this app |
| Time | about 24 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson E3.8 · about the Terminal tab |
| Demonstrations | 0 on the chart, 5 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC E3.7 Oil and gas - much or little for the season|Oil and gas: much or little for the season?]]

## What you will learn

1. A few narrow places
2. Reading the table
3. Pictures from space
4. Ships now
5. Layers of the globe
6. What can go wrong
7. Small numbers, large percentages
8. A test you can do yourself
9. Questions to check yourself
10. In short
11. Check yourself (4 questions)

## Step 1: A few narrow places

Most goods travel by sea, and many routes pass through a place a few kilometres wide. If one closes, ships take a longer way or wait. The oil in them then arrives late, or not at all.

> [!example] In the app: GLOB
> The *Show me* button opens the Terminal tab, runs `GLOB` and outlines the part described here.
>
> The world with its sea lanes. Each ring is a strait: the larger, the more ships pass. Drag, zoom, and click a ring.

| Strait | What depends on it |
|---|---|
| **Hormuz** | The only way out of the Gulf by sea: oil and liquefied gas |
| **Malacca** | Asia's way to oil from the Gulf |
| **Suez** and **Bab el-Mandeb** | The short way between Asia and Europe |
| **Bosporus** | Grain and oil from the Black Sea |
| **Panama** | Between the Atlantic and the Pacific; needs rain for its locks |

## Step 2: Reading the table

> [!example] In the app: SHIP
> The *Show me* button opens the Terminal tab, runs `SHIP` and outlines the part described here.
>
> Ships a day in 28 places: the average of seven days, against a week and a year before. Click one for its chart.

The numbers come from the radio signals that ships send. Compare with **a year ago**, because trade has seasons too.

**When a way closes, another one fills up.** After ships were attacked in the Red Sea from the end of 2023, most lines sailed around Africa instead:

| Ships a day, average of the year | Suez Canal | Cape of Good Hope |
|---|---|---|
| 2023 | 74 | 49 |
| 2024 | 40 | 87 |
| 2026, to 20 December | 41 | 88 |

Three years later it had not turned back. The way around is longer, needs more fuel and keeps ships busy, so there are fewer free ships everywhere.

> [!question] Practice: How much longer is the way around?
> In the app this gives a new task with new numbers each time.

## Step 3: Pictures from space

Two European satellites photograph every place on land and near the coast every few days, down to ten metres, and anyone may look.

> [!example] In the app: SHIP PORTS SINGAPORE
> The *Show me* button opens the Terminal tab, runs `SHIP PORTS SINGAPORE` and outlines the part described here.
>
> The newest clear picture of a port. Bright dashes on the water are ships, and a V behind one is its wake. "Older" goes back in time.

Compare two dates of the same place: Are more ships waiting outside than usual? Are the tanks full? A round tank with a floating lid throws a shadow inside when it is empty. Clouds are the enemy: some weeks show nothing.

## Step 4: Ships now

> [!example] In the app: SHIP NOW TANKER
> The *Show me* button opens the Terminal tab, runs `SHIP NOW TANKER` and outlines the part described here.
>
> Tankers in the Baltic Sea at this minute: length, draught, speed and where they say they are going.

**Draught** is how deep a ship lies in the water. A tanker that arrives shallow and leaves deep has been loaded.

Live positions for the whole world are mostly sold, not given away. The Baltic is free because Finland's traffic agency shares what its stations hear. It is an interesting piece of sea: much of Russia's oil leaves here.

## Step 5: Layers of the globe

> [!example] In the app: GLOB SATELLITE
> The *Show me* button opens the Terminal tab, runs `GLOB SATELLITE` and outlines the part described here.
>
> Each button switches something on or off: day and night, sea lanes, straits, storms, earthquakes, ports, headlines.

*Satellite* shows yesterday, taken strip by strip. *Without clouds* is a picture put together from many days. *Lights at night* shows where people live and work.

## Step 6: What can go wrong

- A ship can **switch its signal off**. Near wars and sanctions many do, so the true number is higher.
- Signals can be **jammed**: ships then appear on land or in circles at an airport.
- **Small numbers jump.** From 2 to 5 ships is "+150 %".
- The counts are published once a week, and corrected later. This is no tool for the next hour.

## Step 7: Small numbers, large percentages

A check before every excitement about a strait:

> [!example] Exercise: A change worth reporting?
> Write `change(now, before, fewest=10)`: the change in percent from `before` to `now`, as a number, or the text `"too few ships"` if `before` is below `fewest`, and `None` if `before` is 0.
>
> Start from:
> ```python
> def change(now, before, fewest=10):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> def change(now, before, fewest=10):
>     if before == 0:
>         return None
>     if before < fewest:
>         return "too few ships"
>     return (now / before - 1) * 100
> ```

## Step 8: A test you can do yourself

The claim "when a strait closes, oil rises" can be checked without the app guessing:

1. Load the straits with `DATA` and list every week in which a large strait lost more than 30 % of its ships against the year before.
2. Count each disruption once, not every week of it.
3. Note the oil price one, four and thirteen weeks later, and the same for weeks without a disruption.
4. Say beforehand what result would make you drop the idea.

Such events are rare, so expect only a handful of cases. The honest answer may well be "too few to say", which is worth knowing before betting on it.

## Step 9: Questions to check yourself

1. A strait's count fell by 40 % and the neighbouring route rose. What happened?
2. Ships appear in circles on land. What is this?
3. Why is weekly ship data no tool for trading the next hour?

> [!info] Answers
> 1. Ships took the other way; trade went on, only longer.
> 2. Jammed or faked signals.
> 3. It is published once a week and corrected later, long after prices moved.

## Step 10: In short

- A few straits carry much of world trade.
- Compare with a year ago and with the other routes.
- Count the ships before quoting a percentage.

## Check yourself

**1. The traffic of a strait falls by half within a week. Which two checks come first?**

- A. The price of Bitcoin and the weather
- B. Whether another way got busier, and whether signals are jammed or switched off
- C. The colour of the ships

> [!success]- Answer
> **B. Whether another way got busier, and whether signals are jammed or switched off** Trade looks for another way, and missing signals look like missing ships.

**2. A tanker shows a draught of 8 metres when it arrives and 15 when it leaves. What happened?**

- A. It was loaded
- B. It was unloaded
- C. It hit the ground

> [!success]- Answer
> **A. It was loaded** Oil is heavy: a loaded ship lies deeper.

**3. Why does a longer way around Africa raise transport prices even for other routes?**

- A. Fuel gets better
- B. The sea is rougher there
- C. Each trip keeps a ship busy for longer, so fewer ships are free

> [!success]- Answer
> **C. Each trip keeps a ship busy for longer, so fewer ships are free** The same goods need more ships.

**4. A strait shows "+233 %". What do you look at before you get excited?**

- A. The flag of the ships
- B. How many ships it is: from 3 to 10 is little
- C. The time zone

> [!success]- Answer
> **B. How many ships it is: from 3 to 10 is little** Large percentages often stand on small numbers.

---

Up: [[Academy Index]] · Previous: [[AC E3.7 Oil and gas - much or little for the season|Oil and gas: much or little for the season?]] · Next: [[AC E3.9 One year, one chain - from a strait to the key rate|One year, one chain: from a strait to the key rate]]
