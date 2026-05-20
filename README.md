# Clip Kitchen: Comment Rush

Clip Kitchen: Comment Rush is an English-first YouTube Playables candidate built as a static HTML5 Canvas game. Players sort fast-moving comment bubbles into creator stations, build streaks, trigger highlights, and chase a single best `Views` score.

## Run Locally

This project has no install step.

```bash
python3 -m http.server 8000
```

Open `http://localhost:8000`.

## Playables Candidate Features

- Static `index.html` entrypoint with the YouTube Playables SDK loaded before game code.
- 60-second run with completion and chaos fail states.
- Mouse, touch, and keyboard input. Keyboard: `1` Q&A, `2` Heart, `3` Highlight, `4` Block, `Esc` resumes/restarts from overlays.
- Five comment types: question, praise, meme, spam, argument.
- Four creator tools: Pin, Slow Mode, Mod Shield, Trend Boost.
- Visible combo floaters, five-correct streak highlights, same-type three-match highlight bonus, and missed-comment penalties.
- Versioned save data under the 3 MiB Playables limit.
- Best-score-only `sendScore({ value })` reporting.
- Playables ads are behind `ENABLE_PLAYABLES_ADS = false` and are not active by default.

## Release Packaging

The local release prep is documented in `release/`. To generate the candidate ZIP:

```bash
sh release/build-release.sh
```

The script validates JavaScript syntax, package filenames, external URL usage, and then writes `clip-kitchen-playables.zip`.

## Official References

- [YouTube Playables developer docs](https://developers.google.com/youtube/gaming/playables)
- [Playables SDK reference](https://developers.google.com/youtube/gaming/playables/reference/sdk)
- [Playables certification requirements](https://developers.google.com/youtube/gaming/playables/certification/requirements)
