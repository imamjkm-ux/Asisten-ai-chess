# JKM CHESS ASSISTANT — V2

Gaming-style chess training and position-review web app with a draggable in-page floating assistant and Stockfish UCI Web Worker integration.

## Important platform distinction
- The floating bubble in this project floats **inside this web page** only.
- A normal website cannot draw an Android system overlay over other apps.
- Cross-app overlay requires a separate Android-native Kotlin app, user-granted `SYSTEM_ALERT_WINDOW` permission, and a compliant foreground service. This repository does not implement Android overlay.
- No screen recording, OCR of other apps, or hidden capture is implemented.

## Engine
The app starts a same-origin Blob bootstrap worker that imports the configured Stockfish browser worker script (default URL is in Settings), and points Emscripten's `locateFile` at the matching `.wasm` beside that script. It speaks UCI (`uci`, `isready`, `setoption`, `position fen`, `go depth`, `stop`) and parses `info` / `bestmove`. MultiPV, depth, asynchronous analysis, stop and repeat are wired.

**CDN compatibility note:** Stockfish package filenames can change between releases. The default worker URL is a suggested Stockfish 17.1 lite single-thread browser build path; if the CDN responds 404 or worker startup fails, replace it in Settings with a verified Stockfish browser worker `.js` URL that loads its companion `.wasm` from the same package path. The worker script must be directly constructible with `new Worker(url)` and support UCI messages. For production, pin and self-host the matching `.js` and `.wasm` files from the official Stockfish web distribution rather than relying on a mutable CDN.

The app does not silently fall back to a guessed move. If the engine worker fails, it reports an error.

## Features
- Interactive internal chessboard, legal move selection, undo and reset.
- FEN and PGN import using chess.js validation.
- Manual piece editor for custom training positions.
- Stockfish UCI Web Worker; adjustable depth and MultiPV.
- Evaluation score, principal variations, candidate lines and a rough win-probability estimate (heuristic, not calibrated).
- Draggable in-page floating assistant.
- PWA manifest and service worker for app-shell caching.

## GitHub Pages deployment
1. Create a public GitHub repository, e.g. `jkm-chess-assistant`.
2. Upload all files from this folder to the repository root.
3. Open **Settings → Pages**.
4. Choose **Deploy from a branch**, branch `main`, folder `/ (root)`, then Save.
5. Open the Pages URL after deployment.
6. Use HTTPS (GitHub Pages provides it) because service workers require a secure context.

## Local development
Serve the folder using any static HTTP server. Do not rely on `file://` for service worker/PWA behavior.

## Validation / known limitations
- FEN/PGN parsing and legal move generation are delegated to chess.js 0.10.3.
- Actual engine output requires a compatible Stockfish WASM worker and its matching WASM asset to load successfully. Browser/CDN compatibility varies; verify the selected build in the target browser.
- Win probability is a simple display heuristic based on centipawn evaluation, not a tournament-grade probability model.
- Blunder/mistake classification is not claimed in this version: reliable classification needs storing pre-move and post-move engine evaluations at comparable depth and time settings.
- Board-image recognition is not implemented. Users can load FEN/PGN or construct positions manually.
- Cross-app Android overlay is not implemented in this web repository.
- Use for training, review, and games where engine assistance is allowed. Do not use hidden assistance in games that prohibit it.

## Files
- `index.html` — UI structure
- `style.css` — responsive gaming UI
- `app.js` — chess board, UCI engine integration, floating in-page bubble
- `manifest.webmanifest` / `sw.js` — PWA shell
