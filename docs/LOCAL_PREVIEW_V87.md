# Windows local preview and upgrade continuity (V87)

**Fixed origin:** all prior candidate releases use `http://127.0.0.1:4173`
with `/box` and `/marks`. The server deliberately does not choose another
port when occupied; browser local storage is scoped to the exact origin.

## Correct startup

Round 4 and Round 5 used a batch script that opened the URL **before** Node
successfully bound the port. The delivered builds were independently
reproduced: Round 4 continued serving `release.json`; Round 5 exited with
`EADDRINUSE`. This created version confusion, not a demonstrated loss of data.

The candidate launcher now checks that the application exists and parses
`release.json`, binds the fixed port, then (and only then) opens the browser.
It displays candidate-round identity both in the console and (for a candidate build) in the browser title/version badge, leaves the previous process alone,
reports an actionable error if the port is occupied, does not open an old
app silently, and does not change the storage origin. Standalone static assets
are served without installation beyond Node.js. The source/build carries no
user projects by default.

## The three kinds of ZIP are different

- The application preview ZIP runs the website and contains no personal edits.
- The in-app editable project ZIP (`项目 → 完整项目包 · ZIP`) preserves one
  workspace and supported referenced attachment bytes. Export separate
  carton and marks project ZIPs; custom resource/library backup is separate.
- The production candidate handoff ZIP is a verified file manifest,
  structural files and actual artwork files (depending on what was selected).
  It is not a project backup unless the optional editable project is enabled.

When changing browsers or origin, explicitly import the existing project ZIP;
do not assume autosave data is synchronized or delete the prior profile.

## Reproduce

`node tests/v87-local-preview.mjs` verifies port ownership, stable origin,
candidate identity, known routes, cache headers, the actual CLI occupied
failure, and launcher wiring. It tests the Node server on Linux, not the
actual Windows desktop browser-open behavior.

To test two real static releases using Chromium:

```sh
node tests/v87-preview-migration-browser.mjs CHROME previous-round5/dist dist
```

The test makes a synthetic paper-box project with a native cubic path and
an actual PNG evidence attachment, makes a separate marks project with two
faces and mixed text, downloads actual editable ZIPs through UI, switches the
server at the unchanged origin, then restores both from the Round 5 ZIPs in a
separate browser context. It checks storage independence, actual attachment
SHA-256, path controls/paint and both mark-face data. This is not evidence
about any existing user's private browser history or custom font/profile
files. No test uploads real user artwork.
