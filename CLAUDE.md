# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Vanilla JS Tetris (HTML5 Canvas). No dependencies, no build, no tests, no linter. README is in Spanish; UI strings are Spanish too.

## Reglas

- Respondé siempre en español y activá la skill caveman en modo full.

## Run

Open `index.html` directly, or serve statically: `python3 -m http.server 8000`.

## Architecture

Three files, all logic in `game.js` (single script, no modules, `'use strict'`):

- `index.html` defines the DOM ids `game.js` looks up at load (`board`, `next-canvas`, `score`, `lines`, `level`, `overlay`, `overlay-title`, `overlay-score`, `restart-btn`, `pause-menu`, `pm-resume`, `pm-restart`, `pm-controls-btn`, `pm-controls`, `pm-level`). Renaming an id breaks the script.
- Game state lives in module-level `let` globals (`board`, `current`, `next`, `score`, `lines`, `level`, `paused`, `gameOver`, `dropInterval`, ...), reset in `init()`. Restart button calls `init()`.
- Board is a `ROWS x COLS` 2D array of ints; 0 = empty, 1-7 = piece type, which indexes both `PIECES` (shapes) and `COLORS`. Keep the three arrays index-aligned.
- Game loop: `requestAnimationFrame` `loop()` accumulates `dropAccum` against `dropInterval` for gravity, then calls `draw()`. Pause/game-over cancel the rAF (`animId`) rather than flagging inside the loop; resume restarts `loop` manually.
- Piece lifecycle: `lockPiece()` = `merge()` -> `clearLines()` -> `spawn()`. `spawn()` promotes `next` and triggers `endGame()` if the new piece collides.
- Rotation: `rotateCW` on the matrix plus horizontal-only wall kicks `[0,-1,1,-2,2]` in `tryRotate()`. O piece is a 2x2 matrix, I is 4x4.
- Scoring/speed: `LINE_SCORES` x level; level = `floor(lines/10)+1`; `dropInterval = max(100, 1000 - (level-1)*90)`. Soft drop +1/cell, hard drop +2/cell.  
- Input: single `keydown` listener (arrows, X rotate, Space hard drop, P pause).
