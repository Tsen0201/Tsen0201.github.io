// ─── Gomoku (五子棋) Game Logic ──────────────────────────────────────

(() => {
  'use strict';

  const SIZE = 15;
  const WIN  = 5;

  // State
  let board      = [];   // 0 = empty, 1 = black, 2 = white
  let currentTurn = 1;    // 1 = black, 2 = white
  let gameOver    = false;
  let moveCount   = 0;
  let lastMove    = null;
  let winCells    = [];

  // DOM references (set in init)
  let boardEl, statusTextEl, stoneIndicatorEl, overlayEl, resultTitleEl, resultMsgEl;

  // ─── Initialisation ──────────────────────────────────────────────────

  function init() {
    boardEl          = document.getElementById('board');
    statusTextEl     = document.getElementById('status-text');
    stoneIndicatorEl = document.getElementById('stone-indicator');
    overlayEl        = document.getElementById('result-overlay');
    resultTitleEl    = document.getElementById('result-title');
    resultMsgEl      = document.getElementById('result-msg');

    document.getElementById('btn-restart').addEventListener('click', resetGame);
    document.getElementById('btn-overlay-restart').addEventListener('click', () => {
      overlayEl.classList.remove('show');
      resetGame();
    });

    buildBoard();
    resetGame();
  }

  // ─── Build DOM board once ─────────────────────────────────────────────

  const STAR_POINTS = [
    [3, 3], [3, 11], [11, 3], [11, 11], [7, 7]
  ];

  function isStarPoint(r, c) {
    return STAR_POINTS.some(([sr, sc]) => sr === r && sc === c);
  }

  function buildBoard() {
    boardEl.innerHTML = '';
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        const cell = document.createElement('div');
        cell.className = 'cell';
        cell.dataset.row = r;
        cell.dataset.col = c;

        if (isStarPoint(r, c)) {
          cell.classList.add('star-point');
          const dot = document.createElement('span');
          dot.className = 'dot';
          cell.appendChild(dot);
        }

        // Hover ghost element
        const ghost = document.createElement('span');
        ghost.className = 'hover-ghost black'; // default class updated on turn change
        cell.appendChild(ghost);

        cell.addEventListener('click', () => handleClick(r, c, cell));
        boardEl.appendChild(cell);
      }
    }
  }

  // ─── Reset ────────────────────────────────────────────────────────────

  function resetGame() {
    board = Array.from({ length: SIZE }, () => Array(SIZE).fill(0));
    currentTurn = 1;
    gameOver    = false;
    moveCount   = 0;
    lastMove    = null;
    winCells    = [];

    // Clear stones from DOM cells
    document.querySelectorAll('.cell').forEach(cell => {
      cell.classList.remove('occupied');
      const stone = cell.querySelector('.stone');
      if (stone) stone.remove();
      // Reset ghost colour
      const ghost = cell.querySelector('.hover-ghost');
      if (ghost) {
        ghost.classList.remove('white');
        ghost.classList.add('black');
      }
    });

    updateStatus();
    document.querySelector('.status-bar').classList.remove('winner');
  }

  // ─── Handle Click ─────────────────────────────────────────────────────

  function handleClick(r, c, cellEl) {
    if (gameOver || board[r][c] !== 0) return;

    // Place stone
    board[r][c] = currentTurn;
    moveCount++;

    // Remove last-move marker from previous stone
    if (lastMove) {
      const prev = getCell(lastMove[0], lastMove[1]);
      const prevStone = prev.querySelector('.stone');
      if (prevStone) prevStone.classList.remove('last-move');
    }
    lastMove = [r, c];

    // Create stone DOM element
    const stone = document.createElement('div');
    stone.className = 'stone ' + (currentTurn === 1 ? 'black' : 'white') + ' last-move';
    cellEl.appendChild(stone);
    cellEl.classList.add('occupied');

    // Check win
    const result = checkWin(r, c, currentTurn);
    if (result) {
      winCells = result;
      highlightWin(result);
      showResult(currentTurn);
      gameOver = true;
      return;
    }

    // Check draw
    if (moveCount === SIZE * SIZE) {
      showDraw();
      gameOver = true;
      return;
    }

    // Switch turn
    currentTurn = currentTurn === 1 ? 2 : 1;
    updateGhosts();
    updateStatus();
  }

  // ─── Status helpers ───────────────────────────────────────────────────

  function updateStatus() {
    const label = currentTurn === 1 ? '黑方' : '白方';
    statusTextEl.textContent = `輪到 ${label} 落子`;
    stoneIndicatorEl.className = 'stone-indicator ' + (currentTurn === 1 ? 'black' : 'white');
  }

  function updateGhosts() {
    const cls = currentTurn === 1 ? 'black' : 'white';
    const rem = currentTurn === 1 ? 'white' : 'black';
    document.querySelectorAll('.hover-ghost').forEach(g => {
      g.classList.remove(rem);
      g.classList.add(cls);
    });
  }

  // ─── Win detection ────────────────────────────────────────────────────

  const DIRECTIONS = [
    [0, 1],   // horizontal
    [1, 0],   // vertical
    [1, 1],   // diagonal ↘
    [1, -1],  // diagonal ↗
  ];

  function checkWin(r, c, player) {
    for (const [dr, dc] of DIRECTIONS) {
      const cells = [[r, c]];
      // forward
      for (let i = 1; i < WIN; i++) {
        const nr = r + dr * i;
        const nc = c + dc * i;
        if (inBounds(nr, nc) && board[nr][nc] === player) cells.push([nr, nc]);
        else break;
      }
      // backward
      for (let i = 1; i < WIN; i++) {
        const nr = r - dr * i;
        const nc = c - dc * i;
        if (inBounds(nr, nc) && board[nr][nc] === player) cells.push([nr, nc]);
        else break;
      }
      if (cells.length >= WIN) return cells;
    }
    return null;
  }

  function inBounds(r, c) {
    return r >= 0 && r < SIZE && c >= 0 && c < SIZE;
  }

  // ─── Highlight & Result ───────────────────────────────────────────────

  function highlightWin(cells) {
    cells.forEach(([r, c]) => {
      const stone = getCell(r, c).querySelector('.stone');
      if (stone) stone.classList.add('win-highlight');
    });
    document.querySelector('.status-bar').classList.add('winner');
  }

  function showResult(player) {
    const name = player === 1 ? '⚫ 黑方' : '⚪ 白方';
    statusTextEl.textContent = `${name} 獲勝！`;
    resultTitleEl.textContent = '🎉 遊戲結束';
    resultMsgEl.textContent  = `${name} 連成五子，贏得勝利！`;
    setTimeout(() => overlayEl.classList.add('show'), 400);
  }

  function showDraw() {
    statusTextEl.textContent = '平局！棋盤已滿';
    resultTitleEl.textContent = '🤝 平局';
    resultMsgEl.textContent  = '棋盤已滿，雙方平手。';
    setTimeout(() => overlayEl.classList.add('show'), 400);
  }

  // ─── Helpers ──────────────────────────────────────────────────────────

  function getCell(r, c) {
    return boardEl.querySelector(`.cell[data-row="${r}"][data-col="${c}"]`);
  }

  // ─── Boot ─────────────────────────────────────────────────────────────
  document.addEventListener('DOMContentLoaded', init);
})();
