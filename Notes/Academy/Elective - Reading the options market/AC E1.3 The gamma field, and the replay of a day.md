---
tags: [academy, lesson]
lesson: gamma-field
path: optional
minutes: 12
source: frontend/src/academy/lessons/e1-3-gamma-field.lesson
---

# E1.3 The gamma field, and the replay of a day

> **In plain words:** Watch the strikes light up behind the price, replay a day step by step, and know which part of the past is real.

Up: [[Academy Index]] · Previous: [[AC E1.2 Expiries and coins side by side|Expiries and coins side by side]] · Next: [[AC E1.4 Vanna and charm - when time and volatility move the hedge|Vanna and charm: when time and volatility move the hedge]]

| | |
|---|---|
| Path | Reading the options market · optional · highly relevant |
| Kind | A tool of this app |
| Time | about 12 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson E1.3 · about the Terminal tab |
| Demonstrations | 0 on the chart, 3 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC E1.1 Gamma, strike by strike|Gamma, strike by strike]]

> [!abstract]- Words used here
> - **GEX**: Gamma exposure: how many dollars hedgers would have to trade for a 1 % move (an estimate).
> - **Stop-loss**: An order that closes a losing trade at a set price.
> - **Call, put**: The right to buy (call) or to sell (put) at a fixed price.
> - **Strike**: The fixed price in an option.
> - **Expiry**: The moment at which an option ends.
> - **Call wall, put wall**: The strikes with the most call gamma and the most put gamma.
> - **Zero gamma**: The price at which hedging is thought to change from calming to driving.

## What you will learn

1. From a photo to a film
2. Three questions to ask it
3. Replay
4. Which past is real
5. The landscape
6. Check yourself (4 questions)

## Step 1: From a photo to a film

`GEX` is a photo of this moment. `GXF` is the film: the price as candles, and behind it every strike as a coloured strip through time.

![[fig-gamma-strips.svg]]
*Figure: Strips get stronger and weaker as options are traded, as time passes and as the price comes closer.*

> [!example] In the app: BTC GXF
> The *Show me* button opens the Terminal tab, runs `BTC GXF` and outlines the part described here.
>
> Point at a strip: the card shows the strike, the price of that moment, and everything firms would do there.

- **Green strip**: hedging calms the price near this strike. **Red strip**: it drives it.
- **Solid lines**: the call wall and the put wall, thin for the second and third.
- **Dashed line**: zero gamma. Where it stops and goes on at another price, the nearest change of sign jumped there, for example because many options ended.

## Step 2: Three questions to ask it

1. **Does the price slow down at strong strips, or does it run through them?** Look at the hours it spent near a strip, not at the one time it turned there.
2. **Who follows whom?** If the wall moves to where the price already is, the wall explains nothing. It is a shadow. Only a wall that was there *before* can have held anything.
3. **What changed at the dashed line?** Compare the size of the candles above and below it.

> The call wall jumps from 50,000 to 52,000 at 14:00. The price had passed 50,000 at 13:20. The wall followed: people bought the next strike because the price was rising.

## Step 3: Replay

> [!example] In the app: BTC GXF
> The *Show me* button opens the Terminal tab, runs `BTC GXF` and outlines the part described here.
>
> Replay plays the period from its start. The slider goes to any moment; the numbers below then count only up to that moment.

A day on the right side of the chart always looks logical. The replay takes that away. Use it as an exercise:

1. Put the slider into the middle of a day you do not remember.
2. Write down what you expect for the next hours, and how sure you are ([[AC 4.12 Notes, files and a copy of everything|Notes, files and a copy of everything]]).
3. Play on, and mark right or wrong.
4. After twenty tries, count. Ten right is what a coin gets.

## Step 4: Which past is real

Here honesty matters. Nobody publishes which options were open yesterday at noon. There are two cases, and the text under the chart says which one you see:

| What you see | How it was made |
|---|---|
| **From the record** | The app wrote down the open options every hour. This is what was there |
| **Without a record** | The options of the nearest record or of **now**, with the price and the time of **then** |

The second kind makes the past look too good. Whoever bought calls *because* the price reached 50,000 already appears in the morning, when they had not bought anything. That is looking ahead, the mistake from [[AC 6.6 What a backtest is, and the no-peeking rule|What a backtest is, and the no-peeking rule]].

Something else can be missing: options end every day at 08:00 UTC. If nobody wrote them down before that, the hours before the expiry are drawn without them, although options near their end are often the strongest of all.

> [!tip] Tip
> Press **Keep recording** today. From then on, the app writes down the open options every hour while it is open, on any page. After some days the list **Day** fills up, and each of those days can be replayed as it was.

## Step 5: The landscape

> [!example] In the app: BTC GXF 3D
> The *Show me* button opens the Terminal tab, runs `BTC GXF 3D` and outlines the part described here.
>
> Time runs from left to right, the strikes from front to back, and the height is gamma. The line on the surface is the way the price took.

**Ridges** calm the price, **trenches** drive it. The picture shows at a glance whether the price walked along a ridge or fell off its edge. For exact values use the chart: a view from the side always hides something behind a hill.

## Check yourself

**1. The text says the open options "of now are used with the price and the time of then". What should you conclude?**

- A. The picture shows exactly what was open
- B. The past looks tidier than it was, so it proves nothing about walls
- C. The page is broken

> [!success]- Answer
> **B. The past looks tidier than it was, so it proves nothing about walls** Trades that were made later are shown as if they had been there from the start.

**2. The wall moved to 52,000 after the price had passed 50,000. What does it explain?**

- A. Nothing about the rise: it followed the price
- B. The rise from 50,000
- C. The next fall

> [!success]- Answer
> **A. Nothing about the rise: it followed the price** Only what was there before can have had an effect.

**3. What does a replay protect you from?**

- A. From losses
- B. From judging a moment with the knowledge of what came later
- C. From wrong prices

> [!success]- Answer
> **B. From judging a moment with the knowledge of what came later** You see only what could be seen then, provided the day comes from the record.

**4. In the landscape, the price line runs through a trench. What does the page claim about that time?**

- A. The price fell
- B. Options were cheap
- C. Hedging firms had to trade along with the price

> [!success]- Answer
> **C. Hedging firms had to trade along with the price** A trench is gamma below zero. It says nothing about the direction.

---

Up: [[Academy Index]] · Previous: [[AC E1.2 Expiries and coins side by side|Expiries and coins side by side]] · Next: [[AC E1.4 Vanna and charm - when time and volatility move the hedge|Vanna and charm: when time and volatility move the hedge]]
