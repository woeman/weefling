# Weefling

A cosy underwater life game. You play a small, cheerful diver in a chunky old brass diving helmet who drifts down to a reef that has gone pale and quiet. You bring it back to life one patch at a time, and the sea creatures who wandered off come home one by one. You befriend them (no catching, no hunting) and fill in your reef journal.

Think of the daily, gentle rhythm of a life game like Animal Crossing, set entirely under the sea, with an art style that is soft, toy-like and very pretty to look at.

The full design brief is in [BRIEF.md](BRIEF.md).

## Status

First playable prototype, December 2026. One small reef, fourteen creatures to befriend (six of them turn up one at a time as the reef blooms), six reef patches to restore, real-time day and night. By day the reef is a sunlit cathedral of rock with whales and shafts of light; after dark lantern trees light up and great jellies drift in. The big scenery comes back to life as patches are restored. Past the Sunny shallows an old gate leads to Tidewick, a small sunken village with six lamps to light.

## How to play the prototype

Open `index.html` (a copy of `prototype/weefling.html`) in a modern browser (Chrome, Edge, Safari or Firefox). It's a single file. It loads three.js and two Google Fonts from the web, so it needs an internet connection the first time.

| Action | Computer | Phone |
|---|---|---|
| Walk | W A S D or arrow keys | Drag on the left side of the screen, or tap the sand to walk there |
| Turn and tilt the camera | J and L turn, I and K tilt and zoom | Drag on the right side, pinch to zoom |
| Hop | Space | Hop button |
| Tend a pale patch, say hello, read a note | E or Enter | The round action button |
| Decorate (then: move, turn, put down, undo, put away) | B (then W A S D, R, E, Z, X) | The pouch under the clock (then drag, and the buttons) |
| Reef journal | G | Book button |
| Wardrobe: helmet paint, suit colours and something on top | O | Helmet button |
| Photo mode: poses, time of day, postcards and an album | P, then Space to snap | Camera button |
| Watch me play (the game plays itself) | V, or the button on the title screen | Watch button |
| Peek at another time of day | T, or tap the clock | Tap the clock |

Friendships grow over days. Each day a couple of friends have a small favour to ask (look for the bubble above their heads, or the list in the journal). Good, close and best friends share stories and a keepsake, which goes on the driftwood shelf by the front path. Nothing fades if you stay away.

The old gate has three lamps, and one lights for each good friend. Once all three are lit it opens for good. In Tidewick, Wick the lamplighter waits beside the next dark lamp, colour comes back street by street, and two of your good friends come along on each visit. When every lamp is lit you can ring the bell on the hill.

In photo mode the usual look controls work, and W A S D (or two fingers) shifts the shot. Postcards are kept in an album in that browser, and each can be saved or shared.

Shells, sea glass and the odd pearl wash up on the sand each day. Walk over them to pop them in your pouch, then turn them into lanterns, benches, arches and more for the reef, or dress up the diving bell. Putting something away gives back everything it was made from, and treasure you don't pick up waits for you.

Progress saves in the browser on that device. Watch me play uses a separate demo reef, so it never touches your own progress.

### Install it on a phone

Open https://woeman.github.io/weefling/ in Chrome on Android, open the ⋮ menu and choose **Install app** (it may say **Add to Home screen**). The installed app loads the same page, so it needs a connection and picks up new versions without a reinstall.

### Watch me play, the long version

`index.html?watch=1` plays the game by itself, full screen, with no clicks, no buttons and no sound. Any key, tap or stick hands it back to you on your own reef. Nothing it does is saved.

| Address | What plays |
|---|---|
| `?watch=1` | A different programme each time |
| `&style=roam` | First light to last: the marathon, thirteen chapters from dawn to the great jellies |
| `&style=dark` | After dark: slow, close and glowing |
| `&style=bloom` | Bringing it back: a pale reef to a bright one |
| `&style=postcards` | Composed pictures with the diver in them, each one posted as a card |
| `&chapter=2` | Only that chapter, counting from 0 |
| `&tv=1` | Inside the TV channel: keys and taps do nothing |

`watch.json` lists the programmes, chapters and their measured lengths. The director and camera are in `prototype/src/game/14a-show.js`, the chapters in `14b-programmes.js` and `14d-styles.js`, and the soft-focus lens in `14c-lens.js`. After changing a chapter, run `node prototype/test/watch.mjs --write` to measure it, then build.

## Folder layout

| Path | What it is |
|---|---|
| `README.md` | This file |
| `index.html` | A copy of `prototype/weefling.html` at the root, so GitHub Pages can serve the game from main |
| `watch.json` | What `?watch=1` can play and how long each part runs |
| `manifest.webmanifest`, `icons/` | What lets a phone install the game as an app. They sit at the root because the page links to them from there |
| `BRIEF.md` | The design brief: concept, the diver, look, mechanics, open questions, art exploration for ChatGPT |
| `prototype/weefling.html` | The playable single-file prototype (three.js, no build step) |
| `prototype/src/` | Source for the game: `template.html` for the page, and `game/` for the code, split by subject and joined in name order. After a change, run `node prototype/build.mjs`, which rebuilds `weefling.html` and the root `index.html` |
| `prototype/test/` | Automated play-tests, run one at a time: `play.mjs` runs watch me play to the end, `friendship.mjs` lives through many days of favours and keepsakes, `places.mjs` travels to Tidewick and back, `newcomers.mjs` checks that the six newcomers turn up and behave, `decorate.mjs` gathers treasure and makes, moves and puts away every decoration, `studio.mjs` tries on every outfit and pose, `watch.mjs` plays every chapter of `?watch=1`, and `shaders.mjs` checks the shaders |
| `art-direction/` | Reserved for ChatGPT's art direction options (see BRIEF.md) |

## Rules for this repo

- Everything in the game is original. No characters, art, names, music or user interface copied from any existing game.
- Australian English in everything a player reads (colour, favourite, neighbour).
- Each new render or build replaces the old one, to save space. Don't keep numbered copies.
- `main` is the shared starting point. Work happens on branches (`claude/...`, `chatgpt/...`, `gemini/...`, `grok/...`) and merges only with Will's say-so.
