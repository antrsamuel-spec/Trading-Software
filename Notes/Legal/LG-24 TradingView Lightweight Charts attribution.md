---
tags: [legal]
topic: LG-24
---

# LG-24 TradingView Lightweight Charts attribution

Up: [[Legal Index]] · Group: E. Software and branding · Previous: [[LG-23 Open-source licences|LG-23]] · Next: [[LG-25 Fonts|LG-25]]

> **In plain words:** the chart library asks for credit to TradingView: a logo link on the chart and its notice text somewhere visitors can see. The app does both.

## The rule

Lightweight Charts is Apache-2.0. Its README: "This license requires specifying TradingView as the product creator." You must add the attribution notice from the NOTICE file and a link to https://www.tradingview.com/ on a page available to users. The `attributionLogo` chart option "will satisfy the link requirement"; the README does not say it satisfies the notice text.

NOTICE text:

> TradingView Lightweight Charts™
> Copyright (с) 2025 TradingView, Inc. https://www.tradingview.com/

## What the app does

- Every chart keeps `attributionLogo: true` (unchanged since [[D-084 Interface design - dark, Obsidian layout, Binance accents|D-084]]).
- **Legal → Open-source licences** starts with the NOTICE text and the link.

## What you must do

Never turn `attributionLogo` off without adding a visible credit elsewhere.

## Sources

- https://raw.githubusercontent.com/tradingview/lightweight-charts/master/NOTICE
- https://raw.githubusercontent.com/tradingview/lightweight-charts/master/README.md
