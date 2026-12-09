// 점수판·안내 표시 (HTML). 값이 바뀐 칸만 고침
var Tetris = window.Tetris || (window.Tetris = {});

(function (T) {
  'use strict';

  function pad(n, w) { n = String(n); while (n.length < w) n = '0' + n; return n; }

  function formatTime(frames) {
    var cs = Math.floor(frames * 100 / 60);
    return pad(Math.floor(cs / 6000), 2) + ':' + pad(Math.floor(cs / 100) % 60, 2) + '.' + pad(cs % 100, 2);
  }

  function UI() {
    this.el = {};
    var ids = ['time', 'score', 'high', 'level', 'lines', 'action', 'countdown', 'countdown-text',
      'dialog-pause', 'dialog-over', 'over-score'];
    for (var i = 0; i < ids.length; i++) this.el[ids[i]] = document.getElementById(ids[i]);
    this.cache = {};
    this._actionKey = '';
  }

  // ACTION 줄별 색 구분용 이름
  function actionClass(text) {
    if (text === 'B2B') return 'b2b';
    if (text.indexOf('COMBO') >= 0) return 'combo';
    if (text === 'PERFECT CLEAR') return 'pc';
    return '';
  }

  // 마지막 득점 동작을 2초 동안 표시 (바뀔 때만 다시 그림)
  UI.prototype._drawAction = function (game) {
    var a = game.action, show = a && game.frame - a.frame < T.Rules.ACTION_FRAMES;
    var key = show ? game.seed + ':' + a.frame + ':' + a.points : '';
    if (key === this._actionKey) return;
    this._actionKey = key;
    var box = this.el.action;
    box.textContent = '';
    if (!show) return;
    for (var i = 0; i < a.lines.length; i++) {
      var d = document.createElement('div');
      d.className = actionClass(a.lines[i]);
      d.textContent = a.lines[i];
      box.appendChild(d);
    }
    var pts = document.createElement('div');
    pts.className = 'pts';
    pts.textContent = '+' + a.points;
    box.appendChild(pts);
  };

  UI.prototype._set = function (id, text) {
    if (this.cache[id] === text) return;
    this.cache[id] = text;
    this.el[id].textContent = text;
  };

  UI.prototype.update = function (game, highScore) {
    this._set('time', formatTime(game.timeLimit ? game.timeLimit - game.frame : game.frame)); // 60초 모드는 남은 시간
    this._set('score', String(game.score));
    this._set('high', highScore ? String(highScore) : '—');
    this._set('level', String(game.level));
    this._set('lines', String(game.lines));
    this._drawAction(game);
  };

  // 카운트다운: text = '3' | '2' | '1' | 'GAME START!' | null(숨김)
  UI.prototype.setCountdown = function (text) {
    if (this.cache.countdown === text) return;
    this.cache.countdown = text;
    this.el.countdown.hidden = text === null;
    if (text === null) return;
    this.el['countdown-text'].textContent = text;
    this.el.countdown.classList.toggle('go', text.length > 1);
  };

  function setText(id, text) { var e = document.getElementById(id); if (e) e.textContent = text; }

  // 팝업: 'pause' | 'over' | null
  // over의 info = 점수(숫자) 또는 { title, score, high, isNew, lines, time } (있는 칸만 채움)
  UI.prototype.showDialog = function (name, info) {
    this.el['dialog-pause'].hidden = name !== 'pause';
    this.el['dialog-over'].hidden = name !== 'over';
    if (name === 'over') {
      if (typeof info === 'number') info = { score: info };
      this.el['over-score'].textContent = String(info.score);
      if (info.title) setText('over-title', info.title);
      if (info.high != null) setText('over-high', info.high ? String(info.high) : '—');
      if (info.lines != null) setText('over-lines', String(info.lines));
      if (info.time) setText('over-time', info.time);
      var nw = document.getElementById('over-new');
      if (nw) nw.hidden = !info.isNew;
    }
    var box = name && this.el['dialog-' + name];
    if (box) box.querySelector('.ng-btn--primary').focus(); // Enter로 바로 선택
  };

  T.UI = UI;
  T.formatTime = formatTime;
})(Tetris);
