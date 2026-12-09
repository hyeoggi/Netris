// T-스핀 문제 만들기·풀기 (연습 모드와 예제 페이지가 같이 씀)
// 판정은 게임 엔진(game.js)을 그대로 사용 → 연습 모드 판정과 항상 같음
var Tetris = window.Tetris || (window.Tetris = {});

(function (T) {
  'use strict';

  var P = T.Pieces, W = 10, H = 40;
  var GARBAGE = 8, STACK = 9;       // 판 칸 값: 8 = 아래 쓰레기 줄, 9 = 쌓인 블록 (색은 theme.js)
  var ROWS = 12;                    // 예제 데이터에 저장하는 아래쪽 줄 수
  var MOVES = ['←', '→', '↻', '↺', '↓'];
  var work = null, check = null;    // 탐색용·재생 검증용 게임 (처음 쓸 때 한 번만 만듦)

  function games() { if (!work) { work = new T.Game({ seed: 1 }); check = new T.Game({ seed: 1 }); } }

  function rng(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function byNum(a, b) { return a - b; }

  function tCells(rot, x, y) { var c = P.cells('T', rot), o = []; for (var i = 0; i < 8; i += 2) o.push((y + c[i + 1]) * W + x + c[i]); return o; }

  // 모든 블록이 바닥과 이어져 있나 (공중에 뜬 블록 없음)
  function grounded(b) {
    var seen = new Uint8Array(W * H), st = [], cnt = 0, all = 0, p;
    for (p = 0; p < W * H; p++) if (b[p]) all++;
    for (var x = 0; x < W; x++) { p = (H - 1) * W + x; if (b[p]) { seen[p] = 1; st.push(p); } }
    while (st.length) {
      p = st.pop(); cnt++;
      var px = p % W, nb = [p - W, p + W, px > 0 ? p - 1 : -1, px < W - 1 ? p + 1 : -1];
      for (var i = 0; i < 4; i++) { var q = nb[i]; if (q >= 0 && q < W * H && b[q] && !seen[q]) { seen[q] = 1; st.push(q); } }
    }
    return cnt === all;
  }

  // 무작위 판 만들기: 높이 지도 + T 자리 파내기 (T 위가 덮이면 끼워 넣기 홈이 됨)
  // focus = true면 트리플이 나오기 쉬운 모양만 만듦
  function makeBoard(rand, focus) {
    function ri(a, b) { return a + Math.floor(rand() * (b - a + 1)); }
    var base = ri(0, 2), b = new Uint8Array(W * H);
    for (var r = 0; r < base; r++) { var hole = ri(0, 9); for (var x = 0; x < W; x++) if (x !== hole) b[(H - 1 - r) * W + x] = GARBAGE; }
    var rot = focus ? (rand() < .5 ? 1 : 3) : ri(0, 3), bx = ri(-1, 8), lowRow = base + ri(0, 1); // lowRow: T 가장 아래 칸의 줄(아래부터)
    var c = P.cells('T', rot), maxCy = 0;
    for (var i = 1; i < 8; i += 2) maxCy = Math.max(maxCy, c[i]);
    var by = (H - 1 - lowRow) - maxCy;
    var cells = tCells(rot, bx, by);
    for (i = 0; i < 8; i += 2) { var xx = bx + c[i]; if (xx < 0 || xx >= W) return null; }
    // 높이: 부드러운 기본 높이 + T 주변은 자유롭게
    var h = [], k = ri(1, 4);
    for (x = 0; x < W; x++) { k = Math.max(0, Math.min(5, k + ri(-1, 1))); h.push(base + k); }
    for (x = bx - 1; x <= bx + 3; x++) if (x >= 0 && x < W) h[x] = Math.max(base, lowRow + ri(-1, 4));
    // 목표 줄 수(1~3)만큼은 T 자리 빼고 꽉 채움 → 더블·트리플이 나오기 쉽게
    var target = focus ? 3 : ri(0, 3);
    if (target) for (x = 0; x < W; x++) h[x] = Math.max(h[x], lowRow + target + (x >= bx - 1 && x <= bx + 3 ? ri(0, 2) : 0));
    var isT = {}; cells.forEach(function (p) { isT[p] = 1; });
    for (x = 0; x < W; x++) for (r = base; r < h[x]; r++) { var p = (H - 1 - r) * W + x; if (!isT[p]) b[p] = STACK; }
    // 절반 확률로 T가 지나갈 통로를 하나 더 파냄 (트리플처럼 옆으로 밀어 넣는 홈)
    if (focus || rand() < 0.5) {
      var r2 = ri(0, 3), tx = bx + ri(-2, 2), ty = by - ri(1, 3), c2 = P.cells('T', r2);
      for (i = 0; i < 8; i += 2) {
        var qx = tx + c2[i], qy = ty + c2[i + 1];
        if (qx >= 0 && qx < W && qy < H - base) b[qy * W + qx] = 0;
      }
    }
    if (!grounded(b)) return null;
    // 이미 꽉 찬 줄이 있으면 제외 (실제 게임에서는 생길 수 없음)
    for (r = 0; r < H; r++) { var full = true; for (x = 0; x < W; x++) if (!b[r * W + x]) { full = false; break; } if (full) return null; }
    // T 자리 중 하나라도 위가 막혀 있어야 함 (그냥 떨어뜨려서는 안 들어감)
    var covered = false;
    cells.forEach(function (p) { for (var q = p - W; q >= 0; q -= W) if (b[q]) { covered = true; break; } });
    if (!covered) return null;
    // 너무 높으면 제외
    for (x = 0; x < W; x++) if (h[x] > base + 6) return null;
    return { board: b, rot: rot, x: bx, y: by, cells: cells.slice().sort(byNum) };
  }

  // 시작 위치에서 갈 수 있는 모든 상태 탐색 (lr: 0 = 마지막이 회전 아님, 1 = 회전, 2 = 월킥 5번째)
  function search(board) {
    var g = work;
    g.board.set(board); g.over = false; g._spawn('T');
    if (g.over) return [];
    var s0 = { x: g.piece.x, y: g.piece.y, rot: 0, lr: 0, prev: null, mv: null };
    var seen = {}, q = [s0], out = [];
    function key(s) { return s.rot + ',' + s.x + ',' + s.y + ',' + s.lr; }
    seen[key(s0)] = 1;
    while (q.length) {
      var s = q.shift();
      if (!g.fits('T', s.rot, s.x, s.y + 1)) out.push(s); // 바닥에 닿음 → 놓을 수 있음
      for (var m = 0; m < 5; m++) {
        var n = null;
        if (m < 2) { var dx = m ? 1 : -1; if (g.fits('T', s.rot, s.x + dx, s.y)) n = { x: s.x + dx, y: s.y, rot: s.rot, lr: 0 }; }
        else if (m < 4) {
          var to = (s.rot + (m === 2 ? 1 : 3)) % 4, k = P.kicks('T', s.rot, to);
          for (var i = 0; i < k.length; i += 2) if (g.fits('T', to, s.x + k[i], s.y + k[i + 1])) { n = { x: s.x + k[i], y: s.y + k[i + 1], rot: to, lr: i / 2 === 4 ? 2 : 1 }; break; }
        } else {
          var y = s.y; while (g.fits('T', s.rot, s.x, y + 1)) y++;
          if (y > s.y) n = { x: s.x, y: y, rot: s.rot, lr: 0 };
        }
        if (!n) continue;
        var kk = key(n); if (seen[kk]) continue; seen[kk] = 1;
        n.prev = s; n.mv = MOVES[m]; q.push(n);
      }
    }
    return out;
  }

  // 실제 엔진으로 놓아 보기 → T-스핀 이름 (예: 'T-SPIN DOUBLE')
  function lockName(board, s) {
    var g = work;
    g.board.set(board); g.b2b = false; g.combo = -1; g.action = null; g.over = false;
    g.piece.type = 'T'; g.piece.rot = s.rot; g.piece.x = s.x; g.piece.y = s.y;
    g.lastRotate = s.lr > 0; g.lastKick = s.lr === 2 ? 4 : 0;
    g._lock();
    return g.action ? g.action.lines.filter(function (l) { return l.indexOf('T-SPIN') >= 0; })[0] || g.action.lines.join(' ') : '';
  }

  function pathOf(s) { var a = []; while (s.prev) { a.unshift(s.mv); s = s.prev; } return a; }

  // 정답 경로를 진짜 엔진 동작(_move, _rotate, 하드 드롭)으로 다시 재생해서 확인
  function replay(board, path, expectCells, expectName) {
    var g = check;
    g.board.set(board); g.b2b = false; g.combo = -1; g.action = null; g.over = false; g._spawn('T');
    path.forEach(function (m) {
      if (m === '←') g._move(-1); else if (m === '→') g._move(1);
      else if (m === '↻') g._rotate(1); else if (m === '↺') g._rotate(-1);
      else { while (g.fits('T', g.piece.rot, g.piece.x, g.piece.y + 1)) { g.piece.y++; g.lastRotate = false; } }
    });
    var cells = tCells(g.piece.rot, g.piece.x, g.piece.y).sort(byNum);
    g._hardDrop();
    var name = g.action ? g.action.lines.join(' ') : '';
    return cells.join() === expectCells.join() && name.indexOf(expectName) >= 0;
  }

  // 판 + 정답 칸 → 정답 경로 찾기. accept(name)이 true인 첫 결과 (가장 짧은 경로)
  function solve(board, cells, accept) {
    games();
    var states = search(board), want = cells.join();
    for (var i = 0; i < states.length; i++) {
      var s = states[i]; if (!s.lr) continue;
      if (tCells(s.rot, s.x, s.y).sort(byNum).join() !== want) continue;
      var name = lockName(board, s);
      if (name.indexOf('T-SPIN') < 0 || (accept && !accept(name))) continue;
      var path = pathOf(s);
      if (!replay(board, path, cells, name)) return null;
      return { name: name, rot: s.rot, x: s.x, y: s.y, cells: cells, path: path, kick5: s.lr === 2 };
    }
    return null;
  }

  // ---- 예제 데이터 (examples.js) 변환 ----
  // rows: 아래쪽 12줄, 위→아래 순서. '.' 빈칸, 'G' 쓰레기 줄, 'S' 쌓인 블록
  function toData(board, ans) {
    var rows = [];
    for (var y = H - ROWS; y < H; y++) {
      var s = '';
      for (var x = 0; x < W; x++) { var v = board[y * W + x]; s += v === GARBAGE ? 'G' : v ? 'S' : '.'; }
      rows.push(s);
    }
    return { name: ans.name, rows: rows, rot: ans.rot, x: ans.x, y: ans.y, path: ans.path.join(' ') };
  }

  function toBoard(rows) {
    var b = new Uint8Array(W * H), top = H - rows.length;
    for (var r = 0; r < rows.length; r++) for (var x = 0; x < W; x++) {
      var ch = rows[r].charAt(x);
      if (ch !== '.') b[(top + r) * W + x] = ch === 'G' ? GARBAGE : STACK;
    }
    return b;
  }

  // 예제 데이터 → 문제 { board, name, rot, x, y, cells, path }
  function fromData(d) {
    return { board: toBoard(d.rows), name: d.name, rot: d.rot, x: d.x, y: d.y,
      cells: tCells(d.rot, d.x, d.y).sort(byNum), path: d.path.split(' ') };
  }

  // 좌우 반전 문제 (엔진으로 다시 풀어서 확인, 안 풀리면 null)
  var MIRROR_ROT = [0, 3, 2, 1];
  function mirror(d) {
    var rows = d.rows.map(function (r) { return r.split('').reverse().join(''); });
    var rot = MIRROR_ROT[d.rot], x = W - 3 - d.x, board = toBoard(rows);
    var cells = tCells(rot, x, d.y).sort(byNum);
    var ans = solve(board, cells, function (n) { return n === d.name; });
    return ans ? { board: board, name: ans.name, rot: ans.rot, x: ans.x, y: ans.y, cells: cells, path: ans.path } : null;
  }

  // 새 문제 하나 만들기 (랜덤 실전). accept(name)으로 종류 고름
  function generate(rand, accept, maxTries) {
    games();
    for (var t = 0; t < (maxTries || 5000); t++) {
      var e = makeBoard(rand, false); if (!e) continue;
      var ans = solve(e.board, e.cells, accept);
      if (ans) return { board: e.board, name: ans.name, rot: ans.rot, x: ans.x, y: ans.y, cells: ans.cells, path: ans.path };
    }
    return null;
  }

  T.Solver = {
    W: W, H: H, GARBAGE: GARBAGE, STACK: STACK, ROWS: ROWS,
    rng: rng, tCells: tCells, makeBoard: makeBoard, solve: solve,
    toData: toData, toBoard: toBoard, fromData: fromData, mirror: mirror, generate: generate,
    init: games
  };
})(Tetris);
