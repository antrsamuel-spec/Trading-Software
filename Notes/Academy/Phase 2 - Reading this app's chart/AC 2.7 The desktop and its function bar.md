---
tags: [academy, lesson]
lesson: terminal-commands
path: required
minutes: 7
source: frontend/src/academy/lessons/p2-7-terminal-commands.lesson
---

# 2.7 The desktop and its function bar

> **In plain words:** Reach every market and every tool by typing a few letters or from one list, arrange the windows freely, link them by colour and save the result.

Up: [[Academy Index]] · Previous: [[AC 2.6 Live candles and the orderbook|Live candles and the orderbook]] · Next: [[AC 2.8 The terminal's functions|The terminal's functions]]

| | |
|---|---|
| Path | Phase 2 · Reading this app's chart · required, in order |
| Kind | A tool of this app |
| Time | about 7 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson 2.7 · about the Terminal tab |
| Demonstrations | 0 on the chart, 3 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC 2.1 The chart screen, piece by piece|The chart screen, piece by piece]]

## What you will learn

1. Why type instead of click
2. Keys
3. The windows
4. Moving candles
5. Check yourself (4 questions)

## Step 1: Why type instead of click

Professional market terminals are driven from the keyboard. You type **what** you want to look at and **how** you want to see it, and press Enter. Once you know ten short codes, this is faster than any menu.

The function bar sits in the top bar on every page. Click it and every page is listed with its code: click one to open it, or type. The main pages come first and the rest are under **Advanced**; the star beside a name puts it under **Favourites** at the top.

> [!example] In the app: Terminal tab
> The *Show me* button opens the Terminal tab and outlines the part described here.
>
> Type here. **Enter** opens what you asked for in a new window; **Shift + Enter** shows it in the window in front, whose number is on the left.

A command has two parts, a market and a function:

| You type | What happens |
|---|---|
| `BTC GP` | Bitcoin's price chart |
| `ETH DES` | Ether's description: price, range, funding, open interest |
| `GP ETH` | The order does not matter |
| `GP 5M` | The chart of the market that is loaded, on 5-minute candles |
| `SOL` | Loads Solana into the window in front and keeps its function, if it shows a single market |
| `N ETF` | Searches the loaded headlines for "etf" |
| `GP HELP` | Explains the function GP |
| `HELP` | The list of all functions |

Capital letters do not matter. Coin names work too: `bitcoin gp`. While you type, matching markets and functions appear below. Choose one with the arrow keys and Enter, or click it.

> [!tip] Tip
> Some coins have the same name as a function: **W** is the watchlist and also the ticker of a coin. Alone, the word means the function. In front of a function it means the coin: `W GP`.

## Step 2: Keys

| Key | What it does |
|---|---|
| Any letter | Starts typing on the command line (on the desktop; with a chart in front, the letters that are its shortcuts belong to it) |
| **Ctrl+K** | Goes to the command line from any tab |
| **Enter** | Opens the command in a new window |
| **Shift + Enter** | Runs it in the window in front |
| **↑ ↓** | Moves through the suggestions; with an empty line, through your earlier commands |
| **Tab** | Completes the suggestion |
| **Esc** | Clears the line |
| **Alt+1** to **Alt+9** | Chooses a window by its number |
| **Backspace** | One page back in the window in front |
| **F1** | Explains the window in front |

Some pages end with a numbered list, such as the description. Type the number and press Enter to open that line.

## Step 3: The windows

> [!example] In the app: Terminal tab
> The *Show me* button opens the Terminal tab and outlines the part described here.
>
> The desktop. It is empty until you open something: only your background, which a right click changes (also under Appearance). Each window shows one function; the outlined one is in front.

A page opens as a window in the middle of the desktop. At most **six** are open at once.

- **Move** a window by its title bar, or with **Ctrl** held anywhere in it. While you drag, small pictures at the top offer places for the number of windows you have; an edge of the desktop gives a half or a quarter.
- **Resize** it from any edge or corner. The square in its title bar lets it fill the desktop; **×** closes it.
- **The tools** are pages like the others: News, Research, Builder, Backtest, Optimize, Robustness and Portfolio (`NEWS`, `SIG`, `BLD`, `BTST`, `OPT`, `ROB`, `PORT`). Each has one window: asking again brings it to the front.
- **A lesson for a page:** type its code and `academy`, for example `FPC academy`.

### The coin

The box beside the function bar shows the coin of the window in front. Choose another there, or type it in the function bar.

### Linked by colour

Windows of the same colour always show the same market. Click Ether in the watchlist, and a chart, a description and the news of its colour change with it. The coloured square in the title bar sets the group. A new window is **On its own** and stays on its market until you give it a colour.

### Desktops

The list beside the coin holds your desktops. **Main** starts empty every time and cannot be deleted. **Save as a new desktop** keeps what is on screen under a name; from then on every move, size and setting on it is kept by itself. You can rename and delete your desktops, not Main.

> [!example] In the app: Terminal tab
> The *Show me* button opens the Terminal tab and outlines the part described here.
>
> Choose a desktop here. Ready-made ones are made for the coin in front the first time, and keep your changes after that.

| Ready-made | What it puts side by side |
|---|---|
| **Overview** | Your list, a chart, the news and the calendar |
| **Day trading** | A large chart, the orderbook and the trades |
| **Stocks** | Strength of the sectors, the busiest stocks, their night and a chart |
| **Looking for an edge** | Hours and weekdays, who moves first, similar times, pairs |
| **Options** | Gamma field, strikes, option buyers and the state of the market |
| **Volatility** | The surface, its past, the option chain and the what-if map |
| **Economy** | Yield curves, the Fed's way, US figures and the calendar |
| **World** | The globe, the straits, and US oil and gas |

> [!warning] Careful
> The terminal shows data; it does not tell you what to do, and it cannot send orders.

## Step 4: Moving candles

The newest candle flows to each new price instead of jumping, and so do the volume bar, the ends of indicator lines and the price scale. That is only drawing: it arrives within about half a second, and the numbers in the line above the chart are always the exact, newest ones. If your system is set to reduce motion, everything moves at once.

## Check yourself

**1. You want Ether's price chart on 1-hour candles. What do you type?**

- A. ETH GP 1H
- B. CHART ETHEREUM HOUR
- C. 1H

> [!success]- Answer
> **A. ETH GP 1H** Market, function, and what the function needs. GP ETH 1H works as well.

**2. You click Solana in the watchlist, but the chart next to it stays on Bitcoin. Why?**

- A. Solana has no chart
- B. The two panels are not in the same colour group
- C. The watchlist is not live

> [!success]- Answer
> **B. The two panels are not in the same colour group** Only panels of the same colour share their market. Give both the same colour to link them.

**3. You want to keep the windows you arranged for tomorrow. What do you do?**

- A. Nothing: Main keeps them
- B. Choose "Save as a new desktop" in the list of desktops
- C. Take a screenshot

> [!success]- Answer
> **B. Choose "Save as a new desktop" in the list of desktops** Main starts empty every time. A saved desktop keeps itself from then on.

**4. You forgot what FUND does. What is the quickest way to find out?**

- A. Search the Academy
- B. Type FUND HELP
- C. Open every panel

> [!success]- Answer
> **B. Type FUND HELP** A function followed by HELP opens its page, with a link to the lesson. F1 does the same for the active panel.

---

Up: [[Academy Index]] · Previous: [[AC 2.6 Live candles and the orderbook|Live candles and the orderbook]] · Next: [[AC 2.8 The terminal's functions|The terminal's functions]]
