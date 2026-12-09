// 게임 화면(play.html) 흐름 + 게임 반복 (1초 60번 고정 계산, 그리기는 화면 주사율대로)
// 모드: ?mode=tetris (끝없이, 기본) / ?mode=60s (60초, 속도 고정)
var Tetris = window.Tetris || (window.Tetris = {});

(function (T) {
  'use strict';

  if (T.Device.isMobile()) {
    document.getElementById('mobile-block').hidden = false;
    return;
  }
  document.getElementById('app').hidden = false;

  var HOME_URL = 'index.html';
  // 모드별 설정: key = 최고 점수 저장 이름, opts = 엔진 옵션
  var MODES = {
    tetris: { key: 'tetris', name: '', opts: {} },
    '60s': { key: 'sec60', name: ' · 60 SEC', opts: { timeLimit: 60 * 60, fixedLevel: 1 } } // 60초 = 3600프레임, 레벨 1 속도 고정
  };
  var modeParam = (/[?&]mode=([^&]+)/.exec(location.search) || [])[1];
  var mode = MODES[modeParam] || MODES.tetris;
  document.getElementById('mode-name').textContent = mode.name;
  if (mode.opts.timeLimit) document.getElementById('time-label').textContent = 'TIME LEFT';

  var STEP = 1000 / 60, MAX_STEPS = 5;
  var settings = T.Settings.get();
  function newGame() {
    var o = { sonicDrop: settings.sonicDrop, softDropFactor: settings.softDrop / 100 };
    for (var k in mode.opts) o[k] = mode.opts[k];
    return new T.Game(o);
  }
  var game = newGame();
  var high = T.Storage.getHigh(mode.key);
  var kb = new T.Keyboard();
  var renderer = new T.Renderer(document.getElementById('board'), document.getElementById('hold'), document.getElementById('next'));
  renderer.showGhost = settings.ghost;
  var ui = new T.UI();
  // 상태: countdown(3,2,1) → play → paused / over
  var COUNT_MS = 3000, GO_MS = 800; // 3초 세고, GAME START!는 0.8초 보임 (그동안 게임은 이미 진행)
  var state = 'countdown', started = false, cdMs = 0, acc = 0, last = performance.now(), cdText = null;
  var overInfo = null;

  function startCountdown() {
    state = 'countdown'; started = false; cdMs = 0; acc = 0; cdText = null;
    kb.reset();
    ui.showDialog(null);
    T.Audio.bgm(false);
  }

  function setPaused(v) {
    if (v) {
      if (state !== 'play' && state !== 'countdown') return;
      state = 'paused';
      kb.reset();
      ui.setCountdown(null);
      ui.showDialog('pause');
      T.Audio.bgm(false);
    } else {
      if (state !== 'paused') return;
      ui.showDialog(null);
      last = performance.now(); acc = 0;
      if (started) { state = 'play'; T.Audio.bgm(true); }
      else startCountdown(); // 카운트다운 중 멈췄으면 처음부터 다시 셈
    }
  }

  function retry() {
    game = newGame();
    last = performance.now();
    startCountdown();
  }

  // 게임이 끝남: 최고 점수 저장 → 결과 팝업
  function finish() {
    state = 'over';
    ui.setCountdown(null);
    T.Audio.bgm(false);
    var isNew = T.Storage.submitScore(mode.key, game.score);
    if (isNew) high = game.score;
    overInfo = { title: game.timeUp ? 'Time up' : 'Game over', score: game.score, high: high, isNew: isNew,
      lines: game.lines, time: T.formatTime(game.frame) };
    ui.showDialog('over', overInfo);
  }

  // 설정 창: 팝업 위에 뜨고, 닫으면 그 팝업으로 돌아감. 바꾼 값은 지금 게임에 바로 적용
  function openSettings() {
    T.Settings.open({
      onChange: function (s) { settings = s; game.sonicDrop = s.sonicDrop; game.softDropFactor = s.softDrop / 100; renderer.showGhost = s.ghost; },
      onClose: function () { if (state === 'paused') ui.showDialog('pause'); else if (state === 'over') ui.showDialog('over', overInfo); }
    });
  }

  kb.onAction = function (act) {
    if (T.Settings.isOpen()) { if (act === 'pause') T.Settings.close(); return; } // 설정 창에서는 Esc = 닫기
    if (act === 'pause') setPaused(state !== 'paused');
    else if (act === 'retry' && (state === 'over' || state === 'paused')) retry();
  };
  document.getElementById('pause-btn').addEventListener('click', function (e) {
    e.currentTarget.blur();
    setPaused(state !== 'paused');
  });
  // 팝업 버튼
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-act]');
    if (!b || b.disabled) return;
    b.blur();
    if (b.dataset.act === 'resume') setPaused(false);
    else if (b.dataset.act === 'retry') retry();
    else if (b.dataset.act === 'settings') openSettings();
    else if (b.dataset.act === 'home') location.href = HOME_URL;
  });

  // 탭 전환·다른 창 클릭 → 자동 일시정지
  document.addEventListener('visibilitychange', function () { if (document.hidden) setPaused(true); });
  window.addEventListener('blur', function () { setPaused(true); });

  T.Menu.init({}); // 팝업 안에서 ↑↓로 버튼 이동 (Esc는 게임이 처리)
  ui.showDialog(null);

  // 개발용 수치 (?dev=1)
  var dev = /[?&]dev=1/.test(location.search), devEl = document.getElementById('dev');
  var fps = 0, frames = 0, fpsTime = last, workMs = 0, inputMs = 0, seenKey = 0;
  if (dev) devEl.hidden = false;

  function frame(now) {
    var t0 = performance.now();
    var dt = now - last; last = now;
    if (dt > 250) dt = 250;
    var steps = 0;

    // 카운트다운: 3 → 2 → 1 → (게임 시작) GAME START!
    if (state === 'countdown' || (state === 'play' && cdMs < COUNT_MS + GO_MS)) {
      cdMs += dt;
      if (state === 'countdown' && cdMs >= COUNT_MS) {
        state = 'play'; started = true; acc = 0;
        kb.reset(); // 세는 동안 누른 키는 버림
        T.Audio.bgm(true);
      }
      var text = cdMs < 1000 ? '3' : cdMs < 2000 ? '2' : cdMs < COUNT_MS ? '1' :
        cdMs < COUNT_MS + GO_MS ? 'GAME START!' : null;
      if (text !== cdText) { // 숫자가 바뀔 때 한 번 삑
        cdText = text;
        if (text) T.Audio.play(text.length > 1 ? 'go' : 'count');
      }
      ui.setCountdown(text);
    }

    if (state === 'play') {
      acc += dt;
      while (acc >= STEP && steps < MAX_STEPS) {
        game.tick(kb.sample());
        T.Audio.playEvents(game.events);
        acc -= STEP; steps++;
        if (game.over) break;
      }
      if (steps === MAX_STEPS) acc = 0;
      if (game.over) finish();
    }

    renderer.drawBoard(game);
    renderer.drawSide(game, settings.nextCount);
    ui.update(game, Math.max(high, game.score));

    if (dev) {
      var t1 = performance.now();
      workMs = workMs * 0.9 + (t1 - t0) * 0.1;
      if (steps > 0 && kb.lastKeyTime > seenKey) { seenKey = kb.lastKeyTime; inputMs = t1 - kb.lastKeyTime; }
      frames++;
      if (now - fpsTime >= 1000) {
        fps = frames * 1000 / (now - fpsTime); frames = 0; fpsTime = now;
        devEl.textContent = 'FPS ' + fps.toFixed(0) + '  |  프레임 작업 ' + workMs.toFixed(2) + 'ms  |  입력→그리기 ' + inputMs.toFixed(1) + 'ms';
      }
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  T.debug = { get game() { return game; }, get state() { return state; }, keyboard: kb, pause: setPaused, mode: mode }; // 개발 확인용
})(Tetris);
