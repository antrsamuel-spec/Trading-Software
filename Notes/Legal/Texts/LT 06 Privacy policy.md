---
tags: [legal, legal-text]
legal_text: privacy
source: frontend/src/legal/docs/06-privacy.legal
---

# Privacy policy

> **In plain words:** What happens to data about you when you use this site.

Up: [[Legal Texts Index]] · Previous: [[LT 05 Hypothetical performance|Hypothetical performance]] · Next: [[LT 07 Browser storage|Browser storage]]

*The exact text visitors see in the app's Legal tab. Values in «» come from `config/legal.toml`. Edit the source file, then run `node scripts/legal_texts.ts`.*

Version «versions.privacy», last updated «versions.updated».

## In short

This site has **no accounts, no cookies, no analytics, no advertising and no tracking**. The only personal data involved is the technical connection data every website needs (such as your IP address), used only to deliver the site and keep it secure.

## 1. Who is responsible (controller)

«name from config/legal.toml», «address from config/legal.toml», «country from config/legal.toml», «email from config/legal.toml». See the [[LT 02 Imprint|Imprint]].

## 2. What is processed, why, and on what legal basis

**Delivering the site.** When you open the site, your browser sends technical data: IP address, date and time, the page or data requested, browser type and operating system. This data passes through the providers below and reaches the operator's computer, which answers the request.
- Purpose: to show you the site and its data.
- Legal basis: Art. 6(1)(f) GDPR (legitimate interest in operating a website).

**Security and fair use.** To prevent overload and abuse, the server counts requests and failed sign-in attempts per IP address, **in memory only**, for at most 15 minutes. Nothing is written to disk.
- Legal basis: Art. 6(1)(f) GDPR (legitimate interest in a secure, available service).

**No access log.** The operator's server does not keep a log of visitors' requests.

**Settings in your browser.** Your chosen layout, colours, Academy progress and similar settings are stored **only in your own browser** and are not sent to anyone. See [[LT 07 Browser storage|Browser storage]].

## 3. Recipients and hosting providers

| Provider | Role | Data |
|---|---|---|
| Vercel Inc., 440 N Barranca Ave #4133, Covina, CA 91723, USA | Serves the site's files and forwards data requests | IP address, request data, technical logs |
| Tailscale Inc. (Canada and USA) | Relays the encrypted connection to the operator's computer | IP address and connection metadata |

Both act on the basis of their terms and data processing agreements. Their privacy policies: vercel.com/legal/privacy-policy and tailscale.com/privacy-policy.

**Transfers outside the EU.** Both providers may process data in the USA (Tailscale also in Canada, which has an EU adequacy decision). Transfers rely on the EU–US Data Privacy Framework where the provider is certified, and otherwise on the EU standard contractual clauses included in their terms.

**Market data providers** (Yahoo, Binance, Deribit) receive **no data about you**: the operator's computer fetches market data on its own behalf.

## 4. How long data is kept

- Operator's server: no visitor log; rate-limit counters are deleted after at most 15 minutes.
- Vercel and Tailscale keep technical logs for the periods stated in their privacy policies.
- Browser storage stays until you delete it ([[LT 07 Browser storage|Browser storage]]).

## 5. Your rights

You have the right to access (Art. 15 GDPR), rectification (Art. 16), erasure (Art. 17), restriction of processing (Art. 18), data portability (Art. 20) and to **object** to processing based on legitimate interests (Art. 21). Write to «email from config/legal.toml». You also have the right to lodge a complaint with a data protection supervisory authority, in particular in the EU country where you live or work, or where the alleged infringement took place.

## 6. Other information

- You are not obliged to provide any data; without the technical connection data the site cannot be displayed.
- There is no automated decision-making or profiling.
- No data is sold or shared for advertising.
- This policy will be updated if the site changes, for example if features that process more data are added.
