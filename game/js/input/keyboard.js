// 키보드 → 엔진 입력 변환 (DAS / ARR / DCD / SDF)
// 키를 누른 순간 기록 → 다음 계산(최대 약 17ms 뒤)에 바로 반영
var Tetris = window.Tetris || (window.Tetris = {});

(function (T) {
  'use strict';

  var DEFAULT_KEYS = {
    ArrowLeft: 'left', ArrowRight: 'right', ArrowDown: 'softDrop', Space: 'hardDrop',
    ArrowUp: 'cw', KeyX: 'cw', KeyZ: 'ccw', KeyC: 'hold', Escape: 'pause', KeyR: 'retry'
  };

  function Keyboard(opts) {
    opts = opts || {};
    this.das = opts.das != null ? opts.das : 10;  // 프레임 (167ms)
    this.arr = opts.arr != null ? opts.arr : 2;   // 프레임 (33ms), 0 = 벽까지 즉시
    this.dcd = opts.dcd != null ? opts.dcd : 2;   // 프레임 (33ms)
    this.keys = opts.keys || DEFAULT_KEYS;

    this.held = { left: false, right: false, softDrop: false };
    this.pressed = { cw: false, ccw: false, hardDrop: false, hold: false, left: false, right: false };
    this.dir = 0;          // 현재 이동 방향 (-1, 0, 1) — 나중에 누른 쪽 우선
    this.dasTimer = 0;
    this.arrTimer = 0;
    this.lastKeyTime = 0;  // 개발용: 입력 → 화면 반영 시간 측정
    this.onAction = null;  // pause, retry 같은 게임 밖 동작

    // 매 프레임 같은 객체 재사용 (새 데이터 안 만듦)
    this.out = { left: 0, right: 0, cw: false, ccw: false, hardDrop: false, hold: false, softDrop: false };

    var self = this;
    this._down = function (e) { self._onKey(e, true); };
    this._up = function (e) { self._onKey(e, false); };
    window.addEventListener('keydown', this._down);
    window.addEventListener('keyup', this._up);
  }

  var K = Keyboard.prototype;

  K._onKey = function (e, down) {
    var act = this.keys[e.code];
    if (!act) return;
    e.preventDefault();
    if (act === 'pause' || act === 'retry') {
      if (down && !e.repeat && this.onAction) this.onAction(act);
      return;
    }
    if (e.repeat) return; // 브라우저 자동 반복은 무시 (DAS/ARR로 직접 처리)
    if (down) this.lastKeyTime = performance.now();

    if (act === 'left' || act === 'right') {
      var d = act === 'left' ? -1 : 1;
      this.held[act] = down;
      if (down) {
        this.dir = d; this.dasTimer = 0; this.arrTimer = 0;
        this.pressed[act] = true; // 누른 순간 1칸
      } else if (this.dir === d) {
        var other = act === 'left' ? 'right' : 'left';
        this.dir = this.held[other] ? -d : 0; // 반대쪽을 아직 누르고 있으면 그쪽으로
        this.dasTimer = 0; this.arrTimer = 0;
      }
    } else if (act === 'softDrop') {
      this.held.softDrop = down;
    } else if (down) {
      this.pressed[act] = true;
    }
  };

  // 모든 키를 뗀 상태로 (일시정지·창 떠남)
  K.reset = function () {
    this.held.left = this.held.right = this.held.softDrop = false;
    for (var k in this.pressed) this.pressed[k] = false;
    this.dir = 0; this.dasTimer = 0; this.arrTimer = 0;
  };

  // 1프레임마다 호출 → 엔진에 넣을 입력
  K.sample = function () {
    var o = this.out, p = this.pressed;
    o.left = 0; o.right = 0;
    o.cw = p.cw; o.ccw = p.ccw; o.hardDrop = p.hardDrop; o.hold = p.hold;
    o.softDrop = this.held.softDrop;

    var step = 0;
    if (p.left) step -= 1;
    if (p.right) step += 1;

    if (this.dir !== 0 && !p.left && !p.right) {
      this.dasTimer++;
      if (this.dasTimer >= this.das) {
        if (this.arr === 0) step = this.dir * 10;
        else if (++this.arrTimer >= this.arr) { this.arrTimer = 0; step = this.dir; }
      }
    }
    if (step < 0) o.left = -step; else if (step > 0) o.right = step;

    // DCD: 회전·하드드롭·홀드 직후 자동 이동 잠깐 멈춤
    if ((p.cw || p.ccw || p.hardDrop || p.hold) && this.dasTimer >= this.das) {
      this.dasTimer = Math.max(0, this.das - this.dcd);
      this.arrTimer = 0;
    }

    for (var k in p) p[k] = false;
    return o;
  };

  T.Keyboard = Keyboard;
})(Tetris);
