# Playables Certification Checklist

## Access

- [ ] Submit YouTube Playables interest form.
- [ ] Receive Developer Portal / Partner Manager access.
- [ ] Confirm the submitting YouTube channel is onboarded for Playables.

## Package

- [x] Root `index.html` exists.
- [x] YouTube Playables SDK loads before game code.
- [x] Game package is static and self-contained except for the required SDK URL.
- [x] Package files use safe names with no spaces.
- [x] Package size is far below 30 MiB.
- [x] Save data is versioned JSON and far below 3 MiB.
- [x] No external art, audio, analytics, third-party ads, or API calls.

## SDK Behavior

- [x] `firstFrameReady()` is called after the first visible frame is ready.
- [x] `gameReady()` is called after the menu is interactive.
- [x] `loadData()` is awaited before save writes.
- [x] `saveData()` writes versioned best score, run count, seed, selected room, and unlocked rooms.
- [x] `sendScore({ value })` sends only the best Views score when it improves.
- [x] Pause/resume integrates with `ytgame.system.onPause/onResume`.
- [x] Audio state integrates with `isAudioEnabled` and `onAudioEnabledChange`.
- [x] Playables ads are disabled by default.

## UX And Design

- [x] English is the default launch language.
- [x] Mouse, touch, and keyboard input are supported.
- [x] Keyboard mapping is visible: `1` Q&A, `2` Heart, `3` Highlight, `4` Block.
- [x] The game has clear run completion and chaos fail states.
- [x] No share prompts, external links, account creation, purchases, or extra terms.
- [x] No UI element imitates YouTube close/menu/audio controls.

## Manual Testing Before Portal Upload

- [ ] Desktop web: Chrome, Firefox, Safari, Edge.
- [ ] Mobile web: iOS Safari and Android Chrome.
- [ ] Responsive layouts: 9:32, 9:16, 1:1, 16:9, 32:9.
- [ ] Resize during menu, active gameplay, pause, and game over.
- [ ] Start, pause, resume, finish, replay.
- [ ] Mouse drag, touch drag, and keyboard sort.
- [ ] SDK unavailable fallback still plays locally.
- [ ] Portal Verify and test passes.
- [ ] Test Suite Link passes desktop web, mobile web, Android, and iOS.

## Monetization

- [x] In-game ads are disabled in the candidate ZIP.
- [ ] Enable Portal monetization only after YouTube approval.
- [ ] Re-test ads if `ENABLE_PLAYABLES_ADS` is ever changed to `true`.
