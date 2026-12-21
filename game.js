'use strict';

const COLS = 10;
const ROWS = 20;
const BLOCK = 30;

const COLORS = [
  null,
  '#4dd0e1', // I - cyan
  '#ffd54f', // O - yellow
  '#ba68c8', // T - purple
  '#81c784', // S - green
  '#e57373', // Z - red
  '#f5f5f5', // J - white (soft)
  '#ffb74d', // L - orange
  '#f06292', // + - rosa
  '#4db6ac', // U - verde azulado
  '#9575cd', // Y - violeta
  '#fff176', // 1x1 - amarillo claro
  '#90a4ae', // anillo 3x3 - gris azulado
];

const PIECES = [
  null,
  [[0,0,0,0],[1,1,1,1],[0,0,0,0],[0,0,0,0]], // I
  [[2,2],[2,2]],                               // O
  [[0,3,0],[3,3,3],[0,0,0]],                  // T
  [[0,4,4],[4,4,0],[0,0,0]],                  // S
  [[5,5,0],[0,5,5],[0,0,0]],                  // Z
  [[6,0,0],[6,6,6],[0,0,0]],                  // J
  [[0,0,7],[7,7,7],[0,0,0]],                  // L
  // especiales (no estándar)
  [[0,8,0],[8,8,8],[0,8,0]],                  // + (pentominó)
  [[9,0,9],[9,9,9],[0,0,0]],                  // U (pentominó)
  [[0,10],[10,10],[0,10],[0,10]],             // Y (pentominó)
  [[11]],                                      // 1x1 single (recompensa)
  [[12,12,12],[12,0,12],[12,12,12]],          // 3x3 hueca (reto)
];

const STANDARD_TYPES = 7;
const SPECIAL_CHANCE = 0.12;           // prob. de que una pieza sea especial
const SPECIAL_TYPES = [8, 9, 10, 12];  // el single (11) solo sale como recompensa
const SINGLE_TYPE = 11;

const LINE_SCORES = [0, 100, 300, 500, 800];

const canvas = document.getElementById('board');
const ctx = canvas.getContext('2d');
const nextCanvas = document.getElementById('next-canvas');
const nextCtx = nextCanvas.getContext('2d');
const scoreEl = document.getElementById('score');
const linesEl = document.getElementById('lines');
const levelEl = document.getElementById('level');
const overlay = document.getElementById('overlay');
const overlayTitle = document.getElementById('overlay-title');
const overlayScore = document.getElementById('overlay-score');
const restartBtn = document.getElementById('restart-btn');
const themeBtn = document.getElementById('theme-btn');
const holdCanvas = document.getElementById('hold-canvas');
const holdCtx = holdCanvas.getContext('2d');
const skinSelect = document.getElementById('skin-select');

let gridColor = '#22222e';

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  themeBtn.textContent = theme === 'dark' ? '☀️' : '🌙';
  themeBtn.title = theme === 'dark' ? 'Modo claro' : 'Modo oscuro';
  gridColor = getComputedStyle(document.documentElement).getPropertyValue('--grid').trim() || gridColor;
}

function loadTheme() {
  let saved = null;
  try { saved = localStorage.getItem('theme'); } catch (e) {}
  return saved === 'light' ? 'light' : 'dark';
}

// ---- Skins ----
function hexToRgba(hex, a) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
}

function roundedPath(context, x, y, w, h, r) {
  context.beginPath();
  context.moveTo(x + r, y);
  context.arcTo(x + w, y, x + w, y + h, r);
  context.arcTo(x + w, y + h, x, y + h, r);
  context.arcTo(x, y + h, x, y, r);
  context.arcTo(x, y, x + w, y, r);
  context.closePath();
}

const SKINS = {
  retro: {
    name: 'Retro',
    colors: COLORS,
    grid: null,
    draw(context, px, py, size, color) {
      context.fillStyle = color;
      context.fillRect(px + 1, py + 1, size - 2, size - 2);
      context.fillStyle = 'rgba(255,255,255,0.12)';
      context.fillRect(px + 1, py + 1, size - 2, 4);
    },
  },
  neon: {
    name: 'Neon',
    colors: [null, '#00f0ff', '#ffee00', '#d400ff', '#39ff14', '#ff1744', '#ffffff', '#ff9100',
             '#ff2bd6', '#00ffb3', '#7c4dff', '#f9ff5c', '#40c4ff'],
    grid: 'rgba(0,240,255,0.10)',
    draw(context, px, py, size, color) {
      context.shadowColor = color;
      context.shadowBlur = 8;
      context.strokeStyle = color;
      context.lineWidth = 2;
      context.strokeRect(px + 3, py + 3, size - 6, size - 6);
      context.shadowBlur = 0;
      context.shadowColor = 'transparent';
      context.fillStyle = hexToRgba(color, 0.35);
      context.fillRect(px + 4, py + 4, size - 8, size - 8);
    },
  },
  pastel: {
    name: 'Pastel',
    colors: [null, '#a8e6ef', '#fff1b8', '#d9b8f0', '#b8e6bd', '#f5b8b8', '#fafafa', '#ffd9a8',
             '#f8bbd0', '#b2dfdb', '#c5b8e8', '#fff9c4', '#cfd8dc'],
    grid: null,
    draw(context, px, py, size, color) {
      roundedPath(context, px + 1.5, py + 1.5, size - 3, size - 3, size * 0.28);
      context.fillStyle = color;
      context.fill();
      context.strokeStyle = 'rgba(90,90,110,0.35)';
      context.lineWidth = 1.5;
      context.stroke();
    },
  },
  pixel: {
    name: 'Pixel art',
    colors: [null, '#29b6f6', '#fbc02d', '#8e24aa', '#43a047', '#e53935', '#cfd8dc', '#fb8c00',
             '#d81b60', '#00897b', '#5e35b1', '#fdd835', '#607d8b'],
    grid: null,
    draw(context, px, py, size, color) {
      const u = Math.max(2, Math.round(size / 6)); // "píxel" de textura
      context.fillStyle = color;
      context.fillRect(px, py, size, size);
      // textura: damero sutil
      context.fillStyle = 'rgba(255,255,255,0.14)';
      for (let i = u; i < size - u; i += u)
        for (let j = u; j < size - u; j += u)
          if (((i + j) / u) % 2 === 0) context.fillRect(px + i, py + j, u, u);
      // bisel claro arriba/izquierda, oscuro abajo/derecha
      context.fillStyle = 'rgba(255,255,255,0.45)';
      context.fillRect(px, py, size, u);
      context.fillRect(px, py, u, size);
      context.fillStyle = 'rgba(0,0,0,0.4)';
      context.fillRect(px, py + size - u, size, u);
      context.fillRect(px + size - u, py, u, size);
    },
  },
};

let currentSkin = 'retro';

function blockColor(idx) {
  return SKINS[currentSkin].colors[idx];
}

function loadSkin() {
  let saved = null;
  try { saved = localStorage.getItem('skin'); } catch (e) {}
  return Object.prototype.hasOwnProperty.call(SKINS, saved) ? saved : 'retro';
}

function applySkin(skin) {
  currentSkin = skin;
  document.documentElement.dataset.skin = skin; // CSS: fondo de canvas por skin
  if (skinSelect) skinSelect.value = skin;
}

let board, current, next, score, lines, level, paused, gameOver, lastTime, dropAccum, dropInterval, animId;
let held, canHold, combo;

// ---- Efectos visuales / sonoros ----
let particles = [], flashes = [], popups = [], shake = 0, fxLast = 0;
let muted = false;
let audioCtx = null;

function getAudio() {
  if (!audioCtx) {
    try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; }
  }
  if (audioCtx.state === 'suspended') audioCtx.resume();
  return audioCtx;
}

function tone(freq, start, dur, type = 'square', vol = 0.06) {
  if (muted) return;
  const a = getAudio();
  if (!a) return;
  const t = a.currentTime + start;
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(a.destination);
  o.start(t);
  o.stop(t + dur + 0.02);
}

const semitone = n => 261.63 * Math.pow(2, n / 12); // do central + n semitonos

function sfxLines(n) {
  const scale = [0, 4, 7, 12];
  for (let i = 0; i < n; i++) tone(semitone(scale[i]), i * 0.07, 0.18, 'triangle', 0.09);
}

function sfxTetris() {
  [0, 4, 7, 12, 16, 19, 24].forEach((n, i) => tone(semitone(n), i * 0.06, 0.28, 'square', 0.07));
  tone(semitone(12), 0.45, 0.6, 'triangle', 0.1);
  tone(semitone(19), 0.45, 0.6, 'triangle', 0.08);
}

function sfxCombo(c) {
  const base = Math.min(c, 10) * 2;
  tone(semitone(12 + base), 0.18, 0.1, 'sine', 0.1);
  tone(semitone(19 + base), 0.26, 0.16, 'sine', 0.1);
}

function sfxHold(ok) {
  if (ok) { tone(semitone(7), 0, 0.07, 'sine', 0.1); tone(semitone(14), 0.06, 0.09, 'sine', 0.1); }
  else tone(110, 0, 0.12, 'sawtooth', 0.05);
}

function addPopup(text, color, size, life = 1.1) {
  popups.push({ text, color, size, t: 0, life });
}

function spawnLineFx(rows, isTetris) {
  for (const r of rows) {
    flashes.push({ y: r, t: 0, life: isTetris ? 0.7 : 0.35, gold: isTetris });
    for (let c = 0; c < COLS; c++) {
      const color = blockColor(board[r][c]);
      const n = isTetris ? 4 : 2;
      for (let i = 0; i < n; i++) {
        particles.push({
          x: (c + 0.5) * BLOCK, y: (r + 0.5) * BLOCK,
          vx: (Math.random() - 0.5) * (isTetris ? 520 : 320),
          vy: -Math.random() * (isTetris ? 420 : 260) - 40,
          size: 3 + Math.random() * 4, t: 0, life: 0.6 + Math.random() * 0.5, color,
        });
      }
    }
  }
}


function createBoard() {
  return Array.from({ length: ROWS }, () => new Array(COLS).fill(0));
}

function makePiece(type) {
  const shape = PIECES[type].map(row => [...row]);
  return { type, shape, x: Math.floor(COLS / 2) - Math.floor(shape[0].length / 2), y: 0 };
}

function randomPiece() {
  if (Math.random() < SPECIAL_CHANCE)
    return makePiece(SPECIAL_TYPES[Math.floor(Math.random() * SPECIAL_TYPES.length)]);
  return makePiece(Math.floor(Math.random() * STANDARD_TYPES) + 1);
}

function collide(shape, ox, oy) {
  for (let r = 0; r < shape.length; r++) {
    for (let c = 0; c < shape[r].length; c++) {
      if (!shape[r][c]) continue;
      const nx = ox + c;
      const ny = oy + r;
      if (nx < 0 || nx >= COLS || ny >= ROWS) return true;
      if (ny >= 0 && board[ny][nx]) return true;
    }
  }
  return false;
}

function rotateCW(shape) {
  const rows = shape.length, cols = shape[0].length;
  const result = Array.from({ length: cols }, () => new Array(rows).fill(0));
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++)
      result[c][rows - 1 - r] = shape[r][c];
  return result;
}

function tryRotate() {
  const rotated = rotateCW(current.shape);
  const kicks = [0, -1, 1, -2, 2];
  for (const kick of kicks) {
    if (!collide(rotated, current.x + kick, current.y)) {
      current.shape = rotated;
      current.x += kick;
      return;
    }
  }
}

function merge() {
  for (let r = 0; r < current.shape.length; r++)
    for (let c = 0; c < current.shape[r].length; c++)
      if (current.shape[r][c])
        board[current.y + r][current.x + c] = current.shape[r][c];
}

function clearLines() {
  let cleared = 0;
  const fullRows = [];
  for (let r = 0; r < ROWS; r++) if (board[r].every(v => v !== 0)) fullRows.push(r);
  if (fullRows.length) {
    const isTetris = fullRows.length === 4;
    spawnLineFx(fullRows, isTetris); // antes de borrar: necesita los colores
    combo++;
    if (isTetris) {
      sfxTetris();
      addPopup('TETRIS!', '#ffd54f', 44, 1.4);
      shake = 14;
    } else {
      sfxLines(fullRows.length);
      shake = 3 * fullRows.length;
    }
    if (combo >= 2) {
      score += 50 * (combo - 1) * level; // bonus de combo
      sfxCombo(combo);
      addPopup(`COMBO x${combo}`, '#4dd0e1', 26, 1.1);
    }
  } else {
    combo = 0;
  }
  for (let r = ROWS - 1; r >= 0; r--) {
    if (board[r].every(v => v !== 0)) {
      board.splice(r, 1);
      board.unshift(new Array(COLS).fill(0));
      cleared++;
      r++;
    }
  }
  if (cleared) {
    lines += cleared;
    score += (LINE_SCORES[cleared] || 0) * level;
    level = Math.floor(lines / 10) + 1;
    dropInterval = Math.max(100, 1000 - (level - 1) * 90);
    // recompensa: Tetris (4 líneas) -> la siguiente pieza es un single 1x1
    if (cleared === 4) next = makePiece(SINGLE_TYPE);
    updateHUD();
  }
}

function ghostY() {
  let gy = current.y;
  while (!collide(current.shape, current.x, gy + 1)) gy++;
  return gy;
}

function hardDrop() {
  const gy = ghostY();
  score += (gy - current.y) * 2;
  current.y = gy;
  lockPiece();
}

function softDrop() {
  if (!collide(current.shape, current.x, current.y + 1)) {
    current.y++;
    score += 1;
    updateHUD();
  } else {
    lockPiece();
  }
}

function lockPiece() {
  tone(140, 0, 0.05, 'sine', 0.05); // golpe suave al asentar
  merge();
  clearLines();
  spawn();
}

function spawn() {
  current = next;
  next = randomPiece();
  canHold = true; // la pieza nueva puede usar hold
  if (collide(current.shape, current.x, current.y)) {
    endGame();
  }
  drawNext();
  drawHold();
}

function holdPiece() {
  if (!canHold) { sfxHold(false); return; }
  const type = current.type;
  if (held) {
    current = makePiece(held.type); // intercambio
  } else {
    current = next;
    next = randomPiece();
  }
  held = makePiece(type); // vuelve a orientación inicial
  canHold = false;
  dropAccum = 0;
  sfxHold(true);
  if (collide(current.shape, current.x, current.y)) endGame();
  drawNext();
  drawHold();
}

function updateHUD() {
  scoreEl.textContent = score.toLocaleString();
  linesEl.textContent = lines;
  levelEl.textContent = level;
}

// ---- Skins ----
function drawBlock(context, x, y, colorIndex, size, alpha) {
  if (!colorIndex) return;
  context.globalAlpha = alpha ?? 1;
  SKINS[currentSkin].draw(context, x * size, y * size, size, blockColor(colorIndex));
  context.globalAlpha = 1;
}

function drawGrid() {
  ctx.strokeStyle = SKINS[currentSkin].grid || gridColor;
  ctx.lineWidth = 0.5;
  for (let c = 1; c < COLS; c++) {
    ctx.beginPath();
    ctx.moveTo(c * BLOCK, 0);
    ctx.lineTo(c * BLOCK, ROWS * BLOCK);
    ctx.stroke();
  }
  for (let r = 1; r < ROWS; r++) {
    ctx.beginPath();
    ctx.moveTo(0, r * BLOCK);
    ctx.lineTo(COLS * BLOCK, r * BLOCK);
    ctx.stroke();
  }
}

function draw() {
  const now = performance.now();
  const dt = Math.min(50, now - fxLast) / 1000;
  fxLast = now;
  ctx.save();
  if (shake > 0) {
    ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
    shake = Math.max(0, shake - 40 * dt);
  }
  drawScene();
  ctx.restore();
  drawEffects(dt);
}

function drawEffects(dt) {
  // destellos de fila
  flashes = flashes.filter(f => (f.t += dt) < f.life);
  for (const f of flashes) {
    const a = 1 - f.t / f.life;
    ctx.globalAlpha = a * 0.85;
    ctx.fillStyle = f.gold ? '#ffd54f' : '#ffffff';
    ctx.fillRect(0, f.y * BLOCK, COLS * BLOCK, BLOCK);
  }
  // partículas
  particles = particles.filter(p => (p.t += dt) < p.life);
  for (const p of particles) {
    p.vy += 900 * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    ctx.globalAlpha = 1 - p.t / p.life;
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
  }
  ctx.globalAlpha = 1;
  // textos flotantes
  popups = popups.filter(p => (p.t += dt) < p.life);
  popups.forEach((p, i) => {
    const k = p.t / p.life;
    const scale = k < 0.15 ? 0.6 + (k / 0.15) * 0.5 : 1.1 - (k - 0.15) * 0.1;
    ctx.save();
    ctx.globalAlpha = k > 0.7 ? 1 - (k - 0.7) / 0.3 : 1;
    ctx.translate(COLS * BLOCK / 2, ROWS * BLOCK * 0.38 + i * 40 - k * 40);
    ctx.scale(scale, scale);
    ctx.font = `800 ${p.size}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 5;
    ctx.strokeStyle = 'rgba(0,0,0,0.75)';
    ctx.lineJoin = 'round';
    ctx.strokeText(p.text, 0, 0);
    ctx.fillStyle = p.color;
    ctx.fillText(p.text, 0, 0);
    ctx.restore();
  });
}

function drawScene() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawGrid();

  // board
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLS; c++)
      drawBlock(ctx, c, r, board[r][c], BLOCK);

  // en game over la pieza nueva colisiona con el tablero: no dibujarla (se pisaría)
  if (gameOver) return;

  // ghost
  const gy = ghostY();
  for (let r = 0; r < current.shape.length; r++)
    for (let c = 0; c < current.shape[r].length; c++)
      if (current.shape[r][c])
        drawBlock(ctx, current.x + c, gy + r, current.shape[r][c], BLOCK, 0.2);

  // current piece
  for (let r = 0; r < current.shape.length; r++)
    for (let c = 0; c < current.shape[r].length; c++)
      drawBlock(ctx, current.x + c, current.y + r, current.shape[r][c], BLOCK);
}

function drawPreview(pctx, cv, piece) {
  const NB = 30;
  pctx.clearRect(0, 0, cv.width, cv.height);
  if (!piece) return;
  const shape = piece.shape;
  const offX = Math.floor((4 - shape[0].length) / 2);
  const offY = Math.floor((4 - shape.length) / 2);
  for (let r = 0; r < shape.length; r++)
    for (let c = 0; c < shape[r].length; c++)
      drawBlock(pctx, offX + c, offY + r, shape[r][c], NB);
}

function drawNext() {
  drawPreview(nextCtx, nextCanvas, next);
}

function drawHold() {
  drawPreview(holdCtx, holdCanvas, held);
  holdCanvas.classList.toggle('locked', !canHold); // atenuado si ya se usó este turno
}

function endGame() {
  gameOver = true;
  cancelAnimationFrame(animId);
  draw(); // repinta el estado final (ya mergeado) sin la pieza que colisiona
  overlayTitle.textContent = 'GAME OVER';
  overlayScore.textContent = `Puntuación: ${score.toLocaleString()}`;
  overlay.classList.remove('hidden');
}

function togglePause() {
  if (gameOver) return;
  paused = !paused;
  if (!paused) {
    lastTime = performance.now();
    loop(lastTime);
  } else {
    cancelAnimationFrame(animId);
    overlayTitle.textContent = 'PAUSA';
    overlayScore.textContent = '';
    overlay.classList.remove('hidden');
  }
}

function loop(ts) {
  const dt = ts - lastTime;
  lastTime = ts;
  dropAccum += dt;
  if (dropAccum >= dropInterval) {
    dropAccum = 0;
    if (!collide(current.shape, current.x, current.y + 1)) {
      current.y++;
    } else {
      lockPiece();
    }
  }
  draw();
  if (gameOver) return; // endGame() canceló el rAF; no reprogramar
  animId = requestAnimationFrame(loop);
}

function init() {
  board = createBoard();
  score = 0;
  lines = 0;
  level = 1;
  paused = false;
  gameOver = false;
  dropInterval = 1000;
  dropAccum = 0;
  lastTime = performance.now();
  held = null;
  canHold = true;
  combo = 0;
  particles = []; flashes = []; popups = []; shake = 0;
  fxLast = performance.now();
  next = randomPiece();
  spawn();
  updateHUD();
  overlay.classList.add('hidden');
  cancelAnimationFrame(animId);
  animId = requestAnimationFrame(loop);
}

document.addEventListener('keydown', e => {
  if (e.target === skinSelect) { // select con foco: no jugar ni cambiar skin con teclas de juego
    if (e.code === 'Escape') skinSelect.blur();
    else e.preventDefault();
    return;
  }
  if (e.code === 'KeyP') { togglePause(); return; }
  if (e.code === 'KeyM') { muted = !muted; return; }
  if (paused || gameOver) return;
  switch (e.code) {
    case 'ArrowLeft':
      if (!collide(current.shape, current.x - 1, current.y)) current.x--;
      break;
    case 'ArrowRight':
      if (!collide(current.shape, current.x + 1, current.y)) current.x++;
      break;
    case 'ArrowDown':
      softDrop();
      break;
    case 'ArrowUp':
    case 'KeyX':
      tryRotate();
      break;
    case 'Space':
      e.preventDefault();
      hardDrop();
      break;
    case 'KeyC':
    case 'ShiftLeft':
    case 'ShiftRight':
      holdPiece();
      break;
  }
  updateHUD();
});

restartBtn.addEventListener('click', init);

themeBtn.addEventListener('click', () => {
  const theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  applyTheme(theme);
  try { localStorage.setItem('theme', theme); } catch (e) {}
  themeBtn.blur(); // evita que Space dispare el botón
  draw();
  drawNext();
  drawHold();
});

// ---- Skins ----
skinSelect.addEventListener('change', () => {
  applySkin(skinSelect.value);
  try { localStorage.setItem('skin', currentSkin); } catch (e) {}
  skinSelect.blur(); // evita que Space/flechas cambien la selección
  draw();
  drawNext();
  drawHold();
});

applyTheme(loadTheme());
applySkin(loadSkin());
init();
