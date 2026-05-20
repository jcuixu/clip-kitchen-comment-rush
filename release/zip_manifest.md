# ZIP Manifest

## Candidate ZIP

- Output file: `clip-kitchen-playables.zip`
- Builder: `sh release/build-release.sh`
- Intended Portal upload contents:
  - `index.html`
  - `styles.css`
  - `game.js`

## Explicitly Not Included

The release documentation files are local operator materials and are not included in the Playables upload ZIP.

## External URL Policy

The only external URL allowed in the upload package is the required YouTube Playables SDK script:

```text
https://www.youtube.com/game_api/v1
```

No remote images, fonts, analytics, third-party ad SDKs, backend APIs, account systems, or off-platform links are included.

## Validation Commands

```bash
node --check game.js
sh release/build-release.sh
unzip -l clip-kitchen-playables.zip
```
