---
id: D-140
date: 2026-12-21
status: active
tags: [decision, news, design, 3d]
---

# D-140: A globe, depth and quiet skies

Index: [[DECISIONS]] · Plain English: [[PE-71 A globe for the news]] · Phase: [[Phase 54 - Globe, 3D and Chart Backgrounds]] · Previous: [[D-139 Footprint numbers from further out|D-139]] · Builds on: [[D-138 Accounts and a start page|D-138]]

> **In plain words:** the News page has a globe to pick a country's news, the start page has depth, and charts can have a quiet moving background.

**Reason:** owner request: a globe on the News page that leads to a country's news, 3D elements where they fit, and 3 to 5 minimal moving chart backgrounds.

| Choice | Why |
|---|---|
| The globe is drawn with WebGL 2 by a small shader of our own, no 3D library | No new dependency; it stays sharp and smooth because the shader computes every pixel of the sphere |
| Country shapes from Natural Earth (public domain) via world-atlas (ISC), at 1:50 million, simplified to 0.05 degrees, loaded only with the News page | Sharp enough when zoomed, 340 kB once. `scripts/world_map.mjs` makes the file again |
| Shapes crossing the date line keep continuous longitudes and are drawn a second time one world over; Antarctica is closed through the pole | Otherwise bands across the flat map appear as rings on the globe (found while checking, see [[2026-12-21 S57 Globe, 3D and chart backgrounds]]) |
| Grid lines are computed in the shader; the map's detail is chosen per pixel and corrected for the stretch towards the poles | One-pixel lines everywhere, no smearing near the poles |
| A country's headlines: its name, people, capital or central bank named in the title or summary | There is no country field in the newsrooms' posts. It is a rule: some headlines land on the wrong country, which the page says |
| Countries glow by their number of headlines (for the chosen kind of news); a list beside the globe offers the same choice | The list works with the keyboard and shows the counts |
| 3D where it helps: start page cards lean towards the pointer and the emblem floats above them; the earth in black and white turning behind the way in and the start page (the owner's choice, replacing a first sphere of dots; the News globe's drawing in grey, greys from the theme's brightness); sections come forward out of a little depth | Depth on the entrance, none in the working screens |
| Four chart backgrounds (Night sky, Aurora, Constellations, Deep field) and None, the default | The owner asked for 3 to 5, minimal. Theme colours, faint, behind the candles |
| One shared loop for all backgrounds, at most 30 frames a second, paused when the page is hidden | Prices must keep moving smoothly |
| Everything stands still when the system asks for less motion | Accessibility |
| The background choice is stored with the appearance (`appearance.v1`), no new storage key | Storage page and privacy policy 2.18 updated |
