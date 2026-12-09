// 설정 창 (어느 화면에서든 위에 뜸). 버튼을 누르면 값이 바뀌고 바로 저장·적용
// 항목 추가: ROWS에 한 줄 + storage.js DEFAULTS에 기본값
var Tetris = window.Tetris || (window.Tetris = {});

(function (T) {
  'use strict';

  // type: bool = ON/OFF, cycle = values를 차례로 돌림
  var ROWS = [
    { key: 'sonicDrop', name: 'SONIC DROP', type: 'bool', desc: 'ON: 공중에서 Space = 바닥까지만, 한 번 더 누르면 고정 · OFF: Space = 바로 고정' },
    { key: 'softDrop', name: 'SOFT DROP', type: 'cycle', values: [200, 400, 600, 800, 1000, 2000], unit: '%', desc: '↓ 키를 누르고 있을 때 낙하 속도 (100% = 기본 속도, 600% = 6배)' },
    { key: 'ghost', name: 'GHOST', type: 'bool', desc: '블록이 떨어질 위치를 테두리로 표시' },
    { key: 'nextCount', name: 'NEXT', type: 'cycle', values: [1, 2, 3, 4, 5], desc: '다음 블록 표시 개수 (T-스핀 연습은 항상 1개)' },
    { key: 'sfx', name: 'SOUND EFFECTS', type: 'bool', desc: '이동·회전·줄 삭제 효과음' },
    { key: 'bgm', name: 'MUSIC', type: 'bool', desc: '게임 중 배경음' },
    { key: 'volume', name: 'VOLUME', type: 'cycle', values: [0, 25, 50, 75, 100], unit: '%', desc: '전체 소리 크기' }
  ];
  // 조작 안내 줄의 Space 설명 (data-help="space"가 붙은 곳)
  var HELP = { true: 'SPACE 바닥까지(한 번 더 = 고정)', false: 'SPACE 하드' };

  var box = null, opts = {};
  var settings = T.Storage.loadSettings();

  function build() {
    box = document.createElement('div');
    box.id = 'dialog-settings';
    box.className = 'dialog-backdrop';
    box.hidden = true;
    var rows = ROWS.map(function (r) {
      return '<div class="setting-row"><div><div class="setting-name">' + r.name + '</div>' +
        '<div class="setting-desc">' + r.desc + '</div></div>' +
        '<button class="ng-btn ng-cut setting-toggle" data-set="' + r.key + '"></button></div>';
    }).join('');
    box.innerHTML =
      '<div class="ng-dialog ng-dialog--info ng-cut" role="dialog" aria-labelledby="settings-title">' +
        '<div class="ng-dialog__bar"></div>' +
        '<div class="ng-dialog__body"><h3 id="settings-title" class="ng-dialog__title">Settings</h3>' + rows + '</div>' +
        '<div class="ng-dialog__actions">' +
          '<button class="ng-btn ng-cut ng-btn--primary" data-set="close">Close<kbd>ESC</kbd></button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(box);
    box.addEventListener('click', function (e) {
      var b = e.target.closest('[data-set]');
      if (!b) return;
      if (b.dataset.set === 'close') { close(); return; }
      change(b.dataset.set);
    });
  }

  function change(key) {
    var r = ROWS.filter(function (x) { return x.key === key; })[0];
    if (r.type === 'bool') settings[key] = !settings[key];
    else settings[key] = r.values[(r.values.indexOf(settings[key]) + 1) % r.values.length];
    T.Storage.saveSettings(settings);
    draw();
    if (T.Audio) T.Audio.apply(settings);
    if (opts.onChange) opts.onChange(settings, key);
  }

  function drawHelp() {
    var helps = document.querySelectorAll('[data-help="space"]');
    for (var i = 0; i < helps.length; i++) helps[i].textContent = HELP[settings.sonicDrop];
  }

  function draw() {
    ROWS.forEach(function (r) {
      var b = box.querySelector('[data-set="' + r.key + '"]'), v = settings[r.key];
      var on = r.type === 'bool' ? v : true;
      b.textContent = r.type === 'bool' ? (v ? 'ON' : 'OFF') : v + (r.unit || '');
      if (r.type === 'bool') b.setAttribute('aria-pressed', String(v));
      b.classList.toggle('ng-btn--secondary', on);
      b.classList.toggle('ng-btn--ghost', !on);
    });
    drawHelp();
  }

  // o = { onChange(settings, key), onClose() }
  function open(o) {
    opts = o || {};
    if (!box) build();
    draw();
    box.hidden = false;
    box.querySelector('[data-set]').focus();
  }

  function close() {
    if (!box || box.hidden) return;
    box.hidden = true;
    if (opts.onClose) opts.onClose();
  }

  T.Settings = {
    get: function () { return settings; },
    open: open,
    close: close,
    isOpen: function () { return !!box && !box.hidden; }
  };

  // 페이지가 열릴 때 안내 줄을 현재 설정에 맞춤 (스크립트는 body 끝에서 읽으므로 이미 화면이 있음)
  drawHelp();
})(Tetris);
