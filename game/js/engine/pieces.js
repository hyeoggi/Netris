// 7종 블록 모양 + SRS 회전 보정표(월킥)
// 좌표: x는 오른쪽 +, y는 아래쪽 + (화면 기준)
var Tetris = window.Tetris || (window.Tetris = {});

(function (T) {
  'use strict';

  var TYPES = ['I', 'O', 'T', 'S', 'Z', 'J', 'L'];

  // 회전 0 상태 모양 (n = 상자 크기)
  var BASE = {
    I: { n: 4, cells: [[0, 1], [1, 1], [2, 1], [3, 1]] },
    O: { n: 2, cells: [[0, 0], [1, 0], [0, 1], [1, 1]] },
    T: { n: 3, cells: [[1, 0], [0, 1], [1, 1], [2, 1]] },
    S: { n: 3, cells: [[1, 0], [2, 0], [0, 1], [1, 1]] },
    Z: { n: 3, cells: [[0, 0], [1, 0], [1, 1], [2, 1]] },
    J: { n: 3, cells: [[0, 0], [0, 1], [1, 1], [2, 1]] },
    L: { n: 3, cells: [[2, 0], [0, 1], [1, 1], [2, 1]] }
  };

  // SHAPES[type][rot] = [x0,y0,x1,y1,...] — 시작할 때 한 번만 계산 (게임 중 새 데이터 안 만듦)
  var SHAPES = {};
  TYPES.forEach(function (t) {
    var b = BASE[t], cur = b.cells, states = [];
    for (var r = 0; r < 4; r++) {
      var a = new Int8Array(8);
      for (var i = 0; i < 4; i++) { a[i * 2] = cur[i][0]; a[i * 2 + 1] = cur[i][1]; }
      states.push(a);
      cur = cur.map(function (c) { return [b.n - 1 - c[1], c[0]]; }); // 시계 방향 회전
    }
    SHAPES[t] = states;
  });

  // SRS 표준표 (원본은 y 위쪽 +) → 화면 기준(y 아래 +)으로 변환해 저장
  // 상태: 0=기본, 1=R(시계), 2=180, 3=L(반시계)
  var JLSTZ = {
    '0>1': [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
    '1>0': [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
    '1>2': [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
    '2>1': [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
    '2>3': [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
    '3>2': [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
    '3>0': [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
    '0>3': [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]]
  };
  var I_KICKS = {
    '0>1': [[0, 0], [-2, 0], [1, 0], [-2, -1], [1, 2]],
    '1>0': [[0, 0], [2, 0], [-1, 0], [2, 1], [-1, -2]],
    '1>2': [[0, 0], [-1, 0], [2, 0], [-1, 2], [2, -1]],
    '2>1': [[0, 0], [1, 0], [-2, 0], [1, -2], [-2, 1]],
    '2>3': [[0, 0], [2, 0], [-1, 0], [2, 1], [-1, -2]],
    '3>2': [[0, 0], [-2, 0], [1, 0], [-2, -1], [1, 2]],
    '3>0': [[0, 0], [1, 0], [-2, 0], [1, -2], [-2, 1]],
    '0>3': [[0, 0], [-1, 0], [2, 0], [-1, 2], [2, -1]]
  };
  function convert(table) {
    var out = {};
    Object.keys(table).forEach(function (k) {
      var list = table[k], a = new Int8Array(list.length * 2);
      list.forEach(function (p, i) { a[i * 2] = p[0]; a[i * 2 + 1] = -p[1]; });
      out[k] = a;
    });
    return out;
  }
  var KICK_JLSTZ = convert(JLSTZ), KICK_I = convert(I_KICKS);
  var KICK_NONE = new Int8Array([0, 0]);

  T.Pieces = {
    TYPES: TYPES,
    SHAPES: SHAPES,
    boxSize: function (type) { return BASE[type].n; },
    cells: function (type, rot) { return SHAPES[type][rot]; },
    kicks: function (type, from, to) {
      if (type === 'O') return KICK_NONE;
      return (type === 'I' ? KICK_I : KICK_JLSTZ)[from + '>' + to];
    }
  };
})(Tetris);
