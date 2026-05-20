# MVP Report: Clip Kitchen: Comment Rush

## Summary

Clip Kitchen: Comment Rush is now prepared as an English-first YouTube Playables candidate. The game is a static HTML5 Canvas experience where players sort comment bubbles into creator stations, build streaks, trigger highlights, and protect a 60-second run from chaos overload.

The current release candidate does not use real user comments, channel data, third-party IP, external links, third-party ads, in-app purchases, or remote assets beyond the required YouTube Playables SDK.

## Implemented Game

- Core loop: drag or keyboard-sort bubbles into Q&A, Heart, Highlight, and Block stations.
- Comment types: Question, Praise, Meme, Spam, Argument.
- Round rules: 60-second timer; misses and wrong stations increase Chaos Meter; full chaos ends the run.
- Scoring: correct sorts add Views, correct streaks increase multiplier, any five-correct streak triggers a streak highlight, and three same-type matches trigger a stronger triple highlight.
- Tools: Pin auto-sorts one bubble, Slow Mode reduces motion, Mod Shield clears harmful bubbles, Trend Boost doubles Views.
- Progression: creator rooms unlock by best score and do not affect competitive balance.

## Playables Integration

`index.html` loads the YouTube Playables SDK before `game.js`. The adapter calls:

- `ytgame.game.firstFrameReady()`
- `ytgame.game.gameReady()`
- `ytgame.game.loadData()`
- `ytgame.game.saveData()`
- `ytgame.engagement.sendScore({ value: viewsScore })`
- `ytgame.system.onPause()` / `onResume()` / `onAudioEnabledChange()`

Local fallback mode uses `localStorage` when the SDK is unavailable. Playables ads are disabled by default through `ENABLE_PLAYABLES_ADS = false`; no real ads are requested unless the flag is intentionally changed after Portal monetization approval.

## Release Path

- Submit the YouTube Playables interest form and wait for Developer Portal / Partner Manager access.
- Upload `clip-kitchen-playables.zip` in Developer Portal once access is granted.
- Run Portal Verify and test, YouTube Dev Link, and Test Suite Link across desktop web, mobile web, Android, and iOS.
- Submit for Certification only after the release checklist in `release/certification_checklist.md` is complete.

## Monetization Path

- In-Playables ads stay disabled until Portal monetization is enabled and approved.
- Short-term revenue should come from YouTube channel content: Shorts, livestreams, challenge videos, devlogs, sponsorship disclosures, and later YPP features such as ads, memberships, Supers, and Shopping.
- Do not add third-party ads, outbound monetization links, or off-platform purchase flows to the Playables package.
