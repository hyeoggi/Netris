// 게임 상태 + "입력 → 다음 상태" 계산 (화면 그리기 없음)
// tick(input)을 1초에 60번 부르면 게임이 진행됨. 사람·봇·네트워크 모두 같은 input을 넣음.
// input: { left, right, cw, ccw, hardDrop, hold, softDrop } (true/false)
var Tetris = window.Tetris || (window.Tetris = {});

(function (T) {
  'use strict';

  var R = T.Rules, P = T.Pieces;
  var W = 10, H = 40, VISIBLE = 20, HIDDEN = H - VISIBLE; // 보이는 20줄 + 위쪽 여유 20줄
  var SPAWN_Y = HIDDEN - 2;
  var TYPE_ID = { I: 1, O: 2, T: 3, S: 4, Z: 5, J: 6, L: 7 };
  var PREVIEW = 5;
  var EMPTY_INPUT = {};

  function Game(opts) {
    opts = opts || {};
    this.width = W;
    this.height = H;
    this.hiddenRows = HIDDEN;
    this.board = new Uint8Array(W * H); // 0 = 빈칸, 1~7 = 블록 종류
    this.seed = opts.seed != null ? (opts.seed >>> 0) : ((Math.random() * 4294967296) >>> 0);
    this.bag = new T.Bag(this.seed);
    this.queue = [];
    this.piece = { type: null, rot: 0, x: 0, y: 0 };
    this.hold = null;
    this.holdUsed = false;
    this.score = 0;
    this.lines = 0;
    this.level = 1;
    this.frame = 0;
    this.pieceCount = 0;     // 고정된 블록 수
    this.lastClear = 0;      // 마지막으로 지운 줄 수
    this.gravityAcc = 0;
    this.lockTimer = 0;
    this.lockResets = 0;
    this.lowestY = 0;
    this.lastRotate = false; // 마지막 동작이 회전인가 (T-스핀 판정)
    this.lastKick = 0;       // 마지막 회전에 쓴 월킥 순번 (0~4)
    this.b2b = false;        // 어려운 삭제 연속 중인가
    this.combo = -1;         // 연속 삭제 수 (-1 = 없음, 첫 삭제 0)
    this.action = null;      // 마지막 득점 동작 { lines: [...], points, frame }
    this.over = false;
    this.events = [];        // 이번 프레임에 일어난 일 (소리·효과용)
    this.lastLock = null;    // 마지막 고정 { cells: [보드 칸 번호 4개], spin: 0~2, lines } (연습 모드 판정용)
    // 60초 모드 옵션: timeLimit = 제한 프레임 수(3600 = 60초), fixedLevel = 레벨(속도) 고정
    this.timeLimit = opts.timeLimit || 0;
    this.fixedLevel = opts.fixedLevel || 0;
    this.timeUp = false;     // 시간이 다 돼서 끝났는가
    if (this.fixedLevel) this.level = this.fixedLevel;
    // 연습 모드 옵션: board = 시작 판(Uint8Array W*H), queue = 반복할 블록 순서(예: ['T'])
    if (opts.board) this.board.set(opts.board);
    this.fixedQueue = opts.queue ? opts.queue.slice() : null;
    // 소닉 드롭: Space가 공중이면 바닥까지만 내리고 고정 안 함(0.5초 고정 시간 동안 회전 가능), 바닥이면 고정
    this.sonicDrop = !!opts.sonicDrop;
    // 소프트 드롭 배율 (설정의 % ÷ 100). 값이 없으면 기본 6배
    this.softDropFactor = opts.softDropFactor > 0 ? opts.softDropFactor : R.SOFT_DROP_FACTOR;
    if (this.fixedQueue) this.queue = this.fixedQueue.slice();
    else while (this.queue.length < PREVIEW) this.queue.push(this.bag.next());
    this._spawn(this._takeNext());
  }

  var G = Game.prototype;

  G.fits = function (type, rot, x, y) {
    var c = P.cells(type, rot), b = this.board;
    for (var i = 0; i < 8; i += 2) {
      var cx = x + c[i], cy = y + c[i + 1];
      if (cx < 0 || cx >= W || cy < 0 || cy >= H) return false;
      if (b[cy * W + cx] !== 0) return false;
    }
    return true;
  };

  G.grounded = function () {
    var p = this.piece;
    return !this.fits(p.type, p.rot, p.x, p.y + 1);
  };

  // 고스트 블록(떨어질 위치)의 y
  G.ghostY = function () {
    var p = this.piece, y = p.y;
    while (this.fits(p.type, p.rot, p.x, y + 1)) y++;
    return y;
  };

  G._takeNext = function () {
    var t = this.queue.shift();
    this.queue.push(this.fixedQueue ? t : this.bag.next()); // 고정 순서면 같은 순서 반복
    return t;
  };

  G._spawn = function (type) {
    var p = this.piece;
    p.type = type;
    p.rot = 0;
    p.x = P.boxSize(type) === 2 ? 4 : 3;
    p.y = SPAWN_Y;
    this.gravityAcc = 0;
    this.lockTimer = 0;
    this.lockResets = 0;
    this.lastRotate = false;
    if (!this.fits(type, 0, p.x, p.y)) { // 나올 자리가 막힘 → 게임오버
      this.over = true;
      this.events.push('gameover');
      return;
    }
    if (this.fits(type, 0, p.x, p.y + 1)) p.y++; // 가이드라인: 나오자마자 1칸 내려옴
    this.lowestY = p.y;
  };

  // 움직이거나 돌렸을 때 바닥 고정 시간 다시 0.5초 (최대 15번)
  G._onMoved = function () {
    if (this.grounded() && this.lockResets < R.MAX_LOCK_RESETS) {
      this.lockTimer = 0;
      this.lockResets++;
    }
  };

  G._move = function (dx) {
    var p = this.piece;
    if (this.fits(p.type, p.rot, p.x + dx, p.y)) {
      p.x += dx;
      this.lastRotate = false;
      this._onMoved();
      this.events.push('move');
      return true;
    }
    this.events.push('bump'); // 벽에 부딪힘 소리
    return false;
  };

  G._rotate = function (dir) {
    var p = this.piece, to = (p.rot + dir + 4) % 4;
    var k = P.kicks(p.type, p.rot, to);
    for (var i = 0; i < k.length; i += 2) {
      var nx = p.x + k[i], ny = p.y + k[i + 1];
      if (this.fits(p.type, to, nx, ny)) {
        p.x = nx; p.y = ny; p.rot = to;
        this.lastRotate = true; this.lastKick = i / 2;
        this._onMoved();
        this.events.push('rotate');
        return true;
      }
    }
    return false;
  };

  G._hold = function () {
    if (this.holdUsed) return false; // 블록 하나당 1번만
    var cur = this.piece.type;
    if (this.hold === null) {
      this.hold = cur;
      this._spawn(this._takeNext());
    } else {
      var t = this.hold;
      this.hold = cur;
      this._spawn(t);
    }
    this.holdUsed = true;
    this.events.push('hold');
    return true;
  };

  G._hardDrop = function () {
    var p = this.piece, gy = this.ghostY();
    this.score += (gy - p.y) * R.HARD_DROP_POINT;
    if (gy > p.y) this.lastRotate = false; // 한 칸이라도 떨어지면 T-스핀 아님
    p.y = gy;
    this._lock();
  };

  // 소닉 드롭: 바닥까지 내리기만 (점수는 하드 드롭과 같음, 고정은 0.5초 뒤 또는 Space 한 번 더)
  G._sonicDrop = function () {
    var p = this.piece, gy = this.ghostY();
    this.score += (gy - p.y) * R.HARD_DROP_POINT;
    p.y = gy;
    this.lastRotate = false; // 내려온 뒤에 돌려야 T-스핀
    this.gravityAcc = 0; this.lockTimer = 0;
    this.events.push('move');
  };

  // 칸이 막혔나 (벽·바닥 밖도 막힘)
  G._blocked = function (x, y) {
    return x < 0 || x >= W || y < 0 || y >= H || this.board[y * W + x] !== 0;
  };

  // T 중심 대각선 모서리 (회전 상태별로 앞쪽 2개 먼저). 상자 안 좌표
  var T_CORNERS = [
    [0, 0, 2, 0, 0, 2, 2, 2], // 0: 위가 앞
    [2, 0, 2, 2, 0, 0, 0, 2], // 1(R): 오른쪽이 앞
    [0, 2, 2, 2, 0, 0, 2, 0], // 2: 아래가 앞
    [0, 0, 0, 2, 2, 0, 2, 2]  // 3(L): 왼쪽이 앞
  ];

  // T-스핀 판정: 0 = 아님, 1 = 미니, 2 = 일반 (블록 고정 직전에 한 번만 호출)
  G._tspin = function () {
    var p = this.piece;
    if (p.type !== 'T' || !this.lastRotate) return 0;
    var c = T_CORNERS[p.rot], front = 0, back = 0;
    if (this._blocked(p.x + c[0], p.y + c[1])) front++;
    if (this._blocked(p.x + c[2], p.y + c[3])) front++;
    if (this._blocked(p.x + c[4], p.y + c[5])) back++;
    if (this._blocked(p.x + c[6], p.y + c[7])) back++;
    if (front + back < 3) return 0;
    if (front === 2 || this.lastKick === 4) return 2; // 월킥 5번째 시도면 일반
    return 1;
  };

  G._boardEmpty = function () {
    var b = this.board;
    for (var i = 0; i < b.length; i++) if (b[i] !== 0) return false;
    return true;
  };

  // 점수 계산 (PRD v0.2 3장) → this.action 기록
  G._score = function (spin, n, level) {
    if (spin === 1 && n >= 3) spin = 2; // 미니 3줄은 없음 → 일반으로
    var base, name;
    if (spin === 2) { base = R.TSPIN_SCORE[n]; name = n ? 'T-SPIN ' + R.LINE_NAME[n] : 'T-SPIN'; }
    else if (spin === 1) { base = R.MINI_SCORE[n]; name = n ? 'MINI T-SPIN ' + R.LINE_NAME[n] : 'MINI T-SPIN'; }
    else { base = R.LINE_SCORE[n]; name = R.LINE_NAME[n]; }

    var difficult = n > 0 && (n === 4 || spin > 0);
    var b2b = difficult && this.b2b;
    if (n > 0) this.b2b = difficult; // 쉬운 삭제면 끊김. 줄 없음이면 그대로

    var points = base * (b2b ? R.B2B_MULTIPLIER : 1) * level;
    var lines = [];
    if (b2b) lines.push('B2B');
    if (name) lines.push(name);

    if (n > 0) {
      this.combo++;
      if (this.combo > 0) { points += R.COMBO_SCORE * this.combo * level; lines.push(this.combo + ' COMBO'); }
      if (this._boardEmpty()) {
        points += (n === 4 && b2b ? R.PC_B2B_TETRIS : R.PC_BONUS[n]) * level;
        lines.push('PERFECT CLEAR');
        this.events.push('perfect');
      }
    } else {
      this.combo = -1;
    }

    this.score += points;
    if (spin > 0) this.events.push('tspin');
    if (lines.length) this.action = { lines: lines, points: points, frame: this.frame };
  };

  G._lock = function () {
    var p = this.piece, c = P.cells(p.type, p.rot), id = TYPE_ID[p.type];
    var spin = this._tspin(); // 줄 지우기 전에 판정
    var cells = [];
    for (var i = 0; i < 8; i += 2) {
      var at = (p.y + c[i + 1]) * W + p.x + c[i];
      this.board[at] = id;
      cells.push(at);
    }
    this.lastLock = { cells: cells.sort(function (a, b) { return a - b; }), spin: spin, lines: 0 };
    this.pieceCount++;
    this.events.push('lock');
    var n = this._clearLines();
    this.lastClear = n;
    this.lastLock.lines = n;
    this._score(spin, n, this.level); // 지우기 전 레벨 기준
    if (n > 0) {
      this.lines += n;
      if (!this.fixedLevel) this.level = R.levelFor(this.lines);
      this.events.push('clear');
    }
    this.holdUsed = false;
    this._spawn(this._takeNext());
  };

  // 꽉 찬 줄 삭제 (새 배열 만들지 않고 제자리에서 당김)
  G._clearLines = function () {
    var b = this.board, count = 0;
    for (var y = H - 1; y >= 0; y--) {
      var full = true;
      for (var x = 0; x < W; x++) { if (b[y * W + x] === 0) { full = false; break; } }
      if (full) {
        b.copyWithin(W, 0, y * W); // 위쪽 줄들을 한 칸 아래로
        b.fill(0, 0, W);
        count++;
        y++; // 같은 줄 다시 검사
      }
    }
    return count;
  };

  // 1프레임(1/60초) 진행
  G.tick = function (input) {
    if (this.over) return;
    input = input || EMPTY_INPUT;
    this.events.length = 0;
    this.frame++;
    if (this.timeLimit && this.frame > this.timeLimit) { // 제한 시간만큼 진행했으면 끝 (시간 표시는 딱 제한 시간)
      this.frame = this.timeLimit;
      this.over = true; this.timeUp = true;
      this.events.push('timeup');
      return;
    }

    if (input.hold) this._hold();
    if (this.over) return;
    if (input.cw) this._rotate(1);
    if (input.ccw) this._rotate(-1);
    // left/right: true = 1칸, 숫자 = 그 칸 수 (ARR 0 = 벽까지 한 번에)
    for (var m = input.left === true ? 1 : (input.left | 0); m > 0; m--) if (!this._move(-1)) break;
    for (var n = input.right === true ? 1 : (input.right | 0); n > 0; n--) if (!this._move(1)) break;
    if (input.hardDrop) {
      if (!this.sonicDrop || this.grounded()) { this._hardDrop(); return; }
      this._sonicDrop();
    }

    // 중력 (소프트 드롭이면 설정한 배율, 기본 6배)
    var p = this.piece;
    var g = R.gravityPerFrame(this.level) * (input.softDrop ? this.softDropFactor : 1);
    this.gravityAcc += g;
    while (this.gravityAcc >= 1 - 1e-9) {
      if (!this.fits(p.type, p.rot, p.x, p.y + 1)) { this.gravityAcc = 0; break; }
      p.y++;
      this.lastRotate = false;
      this.gravityAcc -= 1;
      if (input.softDrop) this.score += R.SOFT_DROP_POINT;
    }
    if (this.gravityAcc < 0) this.gravityAcc = 0;

    // 더 낮은 줄에 도달하면 고정 횟수 초기화
    if (p.y > this.lowestY) { this.lowestY = p.y; this.lockResets = 0; }

    // 바닥 고정
    if (this.grounded()) {
      this.lockTimer++;
      if (this.lockTimer >= R.LOCK_DELAY_FRAMES || this.lockResets >= R.MAX_LOCK_RESETS) this._lock();
    } else {
      this.lockTimer = 0;
    }
  };

  // 화면용: 다음 블록 n개 (설정 1~5)
  G.preview = function (n) { return this.queue.slice(0, n || PREVIEW); };

  T.Game = Game;
  T.Game.TYPE_ID = TYPE_ID;
})(Tetris);
