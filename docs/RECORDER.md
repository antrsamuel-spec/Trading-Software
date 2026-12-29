# The recorder

> **In plain words:** a small program that keeps writing down market data while the app is closed, on your own computer, readable only with your password.

## Start it (Windows)
Double-click `recorder/start-recorder.cmd`. It runs until the window is closed, and starts again if it stops.

Health page: `http://127.0.0.1:8787/health`. The browser asks for a name and password: any name; the password is the token in `%LOCALAPPDATA%\ObriumRecorder\token.txt`.

## With Docker (another machine or a spare device)
`docker compose -f recorder/compose.yaml up -d`. **Not tried yet:** Docker is not installed on the development computer.

## What it keeps
| What | How often |
|---|---|
| Trades | every one |
| Liquidations | as Binance sends them (at most one per market and second) |
| Funding, mark and index price | once a minute |
| Order book, grouped into price rows | every 10 seconds, 1000 levels a side |
| Open interest | every minute |

BTC, ETH and SOL, 14 days, at most 5 GB. Change with `RECORDER_SYMBOLS`, `RECORDER_KEEP_DAYS`, `RECORDER_MAX_GB`, `RECORDER_DIR`, `RECORDER_PORT`, `RECORDER_TOKEN` (24 characters or more).

## What stops when the computer is off
Everything: nothing is recorded while the machine is off, asleep or without internet, and alerts (not built yet) would stop too. Every such stretch is listed as a gap; nothing is filled in afterwards. To record around the clock, turn off sleep while it is plugged in.

## Rules it follows
- Public data only, no exchange key, no way to place an order (`tests/test_read_only.py`).
- It listens only on this computer unless `RECORDER_HOST` is changed. Do not open it to the internet without HTTPS.
- Binance's terms allow keeping this for your own use, not handing it to others (`DATA-RIGHTS.md`).

## Not done yet
The app does not read the history yet (item 4). Alerts (items 5 and 7). Bybit (item 8). The 72-hour run without unmarked gaps.

## Where else it could run
Read at the providers' pages on 28 December 2026. Anything that asks for a card needs your explicit yes first.

| Option | Cost and limits | Card | Fits |
|---|---|---|---|
| **Your computer or a spare device** | free; only records while it is on | no | **yes, recommended** |
| [Google Cloud free e2-micro](https://docs.cloud.google.com/free/docs/free-cloud-features) | one small machine, 30 GB disk, 1 GB of outgoing data a month; US regions only | yes (billing account) | perhaps: whether Binance answers a US server is **not verified** |
| [AWS](https://aws.amazon.com/free/) | the free plan's account closes after 6 months or when its credit is used | not stated | no, not lasting |
| [Fly.io](https://docs.fly.io/about/pricing) | small free credit; the smallest always-on machine is $2.19 a month | for the monthly credit | no |
| [Render free](https://render.com/docs/free) | stops after 15 minutes without incoming requests; no lasting disk | not stated | no |
| Oracle Cloud Always Free | page not readable (403) | not checked | unknown |

Size, estimated from one minute of recording: roughly 30 to 60 MB a day for three markets; more on busy days.

## Seeing the history in the app

Open the live heatmap, then Settings, then "Recorded history…". Type the address (`http://127.0.0.1:8787`) and the token, and press Show. The recorder must be started with `RECORDER_ORIGIN` set to the address of the site you open the app on. Only a recorder on this computer can be connected (D-185).
