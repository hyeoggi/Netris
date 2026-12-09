// 보드·홀드·다음 블록 그리기 (canvas). 색은 Tetris.Theme에서만 가져옴
var Tetris = window.Tetris || (window.Tetris = {});

(function (T) {
  'use strict';

  var CELL = 30;

  function setupCanvas(canvas, w, h) {
    var dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
    var ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return ctx;
  }

  // 블록 한 칸: 네온 관 느낌 (바깥 색 + 안쪽 어둡게)
  function drawCell(ctx, x, y, s, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x + 1, y + 1, s - 2, s - 2);
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    var m = Math.max(3, Math.round(s * 0.18));
    ctx.fillRect(x + m, y + m, s - m * 2, s - m * 2);
  }

  function Renderer(boardCanvas, holdCanvas, nextCanvas) {
    this.theme = T.Theme;
    this.w = 10 * CELL; this.h = 20 * CELL;
    this.ctx = setupCanvas(boardCanvas, this.w, this.h);
    // 고정된 블록은 별도 층에 그려 두고, 바뀔 때만 다시 그림
    this.layer = document.createElement('canvas');
    this.layerCtx = setupCanvas(this.layer, this.w, this.h);
    this.holdCtx = setupCanvas(holdCanvas, 160, 64);
    this.nextCtx = setupCanvas(nextCanvas, 160, 360);
    this._lastGame = null; this._lastCount = -1; this._lastHold = '';
    this.target = null;      // 연습 모드: 정답 위치 { type, rot, x, y } → 반투명으로 그림
    this.hidePiece = false;  // 연습 모드: 결과 표시 중 떨어지는 블록 숨김
  }

  var R = Renderer.prototype;

  R._drawLayer = function (game) {
    var c = this.layerCtx, th = this.theme, types = T.Pieces.TYPES;
    c.fillStyle = th.boardBg;
    c.fillRect(0, 0, this.w, this.h);
    var gw = th.gridWidth || 1, off = (gw % 2) / 2;
    c.strokeStyle = th.grid; c.lineWidth = gw;
    c.beginPath();
    for (var x = 1; x < 10; x++) { c.moveTo(x * CELL + off, 0); c.lineTo(x * CELL + off, this.h); }
    for (var y = 1; y < 20; y++) { c.moveTo(0, y * CELL + off); c.lineTo(this.w, y * CELL + off); }
    c.stroke();
    var b = game.board, top = game.hiddenRows;
    for (var row = 0; row < 20; row++) {
      for (var col = 0; col < 10; col++) {
        var v = b[(row + top) * 10 + col];
        if (v) drawCell(c, col * CELL, row * CELL, CELL, v <= 7 ? th.pieces[types[v - 1]] : v === 8 ? th.garbage : th.stack);
      }
    }
  };

  R.drawBoard = function (game) {
    if (game !== this._lastGame || game.pieceCount !== this._lastCount) {
      this._drawLayer(game);
      this._lastGame = game; this._lastCount = game.pieceCount;
    }
    var ctx = this.ctx, th = this.theme;
    ctx.drawImage(this.layer, 0, 0, this.w, this.h);
    if (game.over || this.hidePiece) return;

    var p = game.piece, cells = T.Pieces.cells(p.type, p.rot), color = th.pieces[p.type];
    var top = game.hiddenRows, gy = game.ghostY(), i, cx, cy;

    // 정답 위치 (반투명 블록)
    var tg = this.target;
    if (tg) {
      var tc = T.Pieces.cells(tg.type, tg.rot);
      ctx.globalAlpha = th.targetAlpha || 0.3;
      for (i = 0; i < 8; i += 2) {
        cx = tg.x + tc[i]; cy = tg.y + tc[i + 1] - top;
        if (cy >= 0) drawCell(ctx, cx * CELL, cy * CELL, CELL, th.pieces[tg.type]);
      }
      ctx.globalAlpha = 1;
    }

    // 고스트 (떨어질 위치 테두리). 설정에서 끄면 showGhost = false
    ctx.strokeStyle = color; ctx.globalAlpha = th.ghostAlpha; ctx.lineWidth = th.ghostWidth || 2;
    for (i = 0; this.showGhost !== false && i < 8; i += 2) {
      cx = p.x + cells[i]; cy = gy + cells[i + 1] - top;
      if (cy >= 0) ctx.strokeRect(cx * CELL + 3, cy * CELL + 3, CELL - 6, CELL - 6);
    }
    ctx.globalAlpha = 1;

    // 현재 블록 (빛 번짐)
    // 같은 블록을 glowPasses번 겹쳐 그려 그림자를 누적 (4 = 4배 진하게)
    ctx.shadowColor = color; ctx.shadowBlur = th.glowBlur || 12;
    var passes = th.glowPasses || 1;
    for (var k = 0; k < passes; k++) {
      for (i = 0; i < 8; i += 2) {
        cx = p.x + cells[i]; cy = p.y + cells[i + 1] - top;
        if (cy >= 0) drawCell(ctx, cx * CELL, cy * CELL, CELL, color);
      }
    }
    ctx.shadowBlur = 0;
  };

  // 작은 칸에 블록을 가운데 맞춰 그림
  R._mini = function (ctx, type, boxX, boxY, boxW, boxH, s, alpha) {
    var cells = T.Pieces.cells(type, 0), minX = 9, maxX = 0, minY = 9, maxY = 0, i;
    for (i = 0; i < 8; i += 2) {
      minX = Math.min(minX, cells[i]); maxX = Math.max(maxX, cells[i]);
      minY = Math.min(minY, cells[i + 1]); maxY = Math.max(maxY, cells[i + 1]);
    }
    var ox = boxX + (boxW - (maxX - minX + 1) * s) / 2, oy = boxY + (boxH - (maxY - minY + 1) * s) / 2;
    ctx.globalAlpha = alpha;
    for (i = 0; i < 8; i += 2) {
      drawCell(ctx, ox + (cells[i] - minX) * s, oy + (cells[i + 1] - minY) * s, s, this.theme.pieces[type]);
    }
    ctx.globalAlpha = 1;
  };

  R.drawSide = function (game, nextCount) {
    var key = game.pieceCount + '|' + game.hold + '|' + game.holdUsed + '|' + game.queue[0] + '|' + nextCount;
    if (game === this._lastSideGame && key === this._lastHold) return; // 바뀐 게 없으면 안 그림
    this._lastSideGame = game; this._lastHold = key;

    var hc = this.holdCtx;
    hc.clearRect(0, 0, 160, 64);
    if (game.hold) this._mini(hc, game.hold, 0, 0, 160, 64, 20, game.holdUsed ? 0.3 : 1);

    var nc = this.nextCtx, list = game.queue, n = Math.min(nextCount || 5, list.length);
    nc.clearRect(0, 0, 160, 360);
    for (var i = 0; i < n; i++) this._mini(nc, list[i], 0, i * 72, 160, 72, i === 0 ? 20 : 17, 1);
  };

  T.Renderer = Renderer;
})(Tetris);
