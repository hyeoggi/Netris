// T-스핀 연습 모드 흐름
// 스테이지 고르기 → 문제(예제 판 + T 하나) → T가 고정되면 판정 → SUCCESS!/FAIL! 2초 → 다음 문제 / 같은 문제 다시
// 스테이지 안 순서: 예제를 1번부터 한 번씩 → 다 풀면 [CONTINUE] = 같은 예제를 무작위 순서로
var Tetris = window.Tetris || (window.Tetris = {});

(function (T) {
  'use strict';

  if (T.Device.isMobile()) {
    document.getElementById('mobile-block').hidden = false;
    return;
  }
  document.getElementById('app').hidden = false;

  var S = T.Solver;
  var STEP = 1000 / 60, MAX_STEPS = 5;
  var RESULT_MS = 2000;           // SUCCESS!/FAIL! 보여주는 시간
  var HOME_URL = 'index.html';    // HOME 버튼 목적지 (홈 화면)
  var LIVE_KINDS = ['T-SPIN SINGLE', 'T-SPIN DOUBLE', 'T-SPIN TRIPLE', 'MINI T-SPIN SINGLE'];

  // 스테이지: kind = 예제 종류(null이면 전체), mirror = 좌우 반전, shuffle = 처음부터 무작위, live = 새 판 만들기
  var STAGES = [
    { title: 'T-SPIN SINGLE', desc: '홈에 T 돌려 넣기', kind: 'T-SPIN SINGLE' },
    { title: 'MINI T-SPIN', desc: '미니 판정', kind: 'MINI T-SPIN SINGLE' },
    { title: 'T-SPIN DOUBLE', desc: '기본형', kind: 'T-SPIN DOUBLE' },
    { title: 'DOUBLE MIRROR', desc: '좌우 반전', kind: 'T-SPIN DOUBLE', mirror: true },
    { title: 'T-SPIN TRIPLE', desc: '월킥 활용', kind: 'T-SPIN TRIPLE' },
    { title: 'RANDOM EXAMPLE', desc: '예제 64개 무작위', kind: null, shuffle: true },
    { title: 'RANDOM LIVE', desc: '새로 만든 판', live: true }
  ];

  var kb = new T.Keyboard();
  var renderer = new T.Renderer(document.getElementById('board'), document.getElementById('hold'), document.getElementById('next'));
  renderer.showGhost = T.Settings.get().ghost;
  var ui = new T.UI();
  var el = {
    stage: document.getElementById('stage'), problem: document.getElementById('problem'),
    dlgStage: document.getElementById('dialog-stage'), list: document.getElementById('stage-list'),
    cd: document.getElementById('countdown'), overText: document.getElementById('over-text')
  };

  // 상태: select(스테이지 고르기) → play → result(2초) → play ... / paused / clear(한 바퀴 끝)
  var state = 'select', acc = 0, last = performance.now(), resultMs = 0, resultOk = false;
  var stage = null, problems = [], order = [], pos = 0, round = 1, solved = 0;
  var cur = null, game = new T.Game({ queue: ['T'] }), base = null;
  var liveRand = S.rng((Date.now() >>> 0) || 1);

  function shuffle(n) {
    var a = []; for (var i = 0; i < n; i++) a.push(i);
    for (i = n - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }

  // 점수·줄·레벨은 문제를 넘어가도 이어짐 (콤보는 제외)
  function snapshot(g) { return { score: g.score, lines: g.lines, level: g.level, b2b: g.b2b, frame: g.frame }; }

  function setText(e, t) { if (e.textContent !== t) e.textContent = t; }

  function showStageDialog(v) {
    el.dlgStage.hidden = !v;
    if (v) { var b = el.list.querySelector('button'); if (b) b.focus(); }
  }

  // ---- 스테이지·문제 ----
  function buildProblems(st) {
    var list = [];
    (T.EXAMPLES || []).forEach(function (d, i) {
      if (st.kind && d.name !== st.kind) return;
      var pr = st.mirror ? S.mirror(d) : S.fromData(d);
      if (pr) { pr.no = i + 1; list.push(pr); }
    });
    return list;
  }

  function startStage(i) {
    stage = STAGES[i];
    stage.index = i;
    problems = stage.live ? [] : buildProblems(stage);
    if (!stage.live && !problems.length) return; // 예제 없음 (examples.js 확인)
    round = 1; pos = 0; solved = 0;
    order = stage.live ? [] : (stage.shuffle ? shuffle(problems.length) : problems.map(function (p, k) { return k; }));
    base = null;
    showStageDialog(false);
    ui.showDialog(null);
    loadProblem();
  }

  function loadProblem() {
    if (stage.live) cur = S.generate(liveRand, function (n) { return LIVE_KINDS.indexOf(n) >= 0; }, 20000);
    else cur = problems[order[pos]];
    if (!cur) { openStages(); return; }
    startAttempt();
  }

  // 같은 문제를 처음 상태로 (실패·R 키)
  function startAttempt() {
    game = new T.Game({ board: cur.board, queue: ['T'], sonicDrop: T.Settings.get().sonicDrop, softDropFactor: T.Settings.get().softDrop / 100 }); // 설정 ON: Space = 바닥까지 내리기, 한 번 더 = 고정
    // 콤보는 이어가지 않음 (문제마다 새로 셈 → 콤보 점수 없음)
    if (base) { game.score = base.score; game.lines = base.lines; game.level = base.level; game.b2b = base.b2b; game.frame = base.frame; }
    base = snapshot(game);
    renderer.target = { type: 'T', rot: cur.rot, x: cur.x, y: cur.y };
    renderer.hidePiece = false;
    ui.setCountdown(null);
    el.cd.classList.remove('fail');
    kb.reset();
    acc = 0; last = performance.now();
    state = 'play';
    updateInfo();
  }

  function updateInfo() {
    setText(el.stage, stage ? (stage.index + 1) + '. ' + stage.title : '—');
    if (!stage) setText(el.problem, '—');
    else if (stage.live) setText(el.problem, 'CLEAR ' + solved);
    else setText(el.problem, (pos + 1) + ' / ' + order.length + (round > 1 ? '  R' + round : '') + '  #' + cur.no);
  }

  // T가 고정된 직후 판정: 정답 칸 + 같은 종류의 T-스핀이면 성공
  function judge() {
    var L = game.lastLock, a = game.action;
    var names = a && a.frame === game.frame ? a.lines : [];
    resultOk = !!L && !game.over && L.cells.join() === cur.cells.join() && names.indexOf(cur.name) >= 0;
    state = 'result'; resultMs = 0;
    renderer.hidePiece = true;
    renderer.target = resultOk ? null : renderer.target;
    el.cd.classList.toggle('fail', !resultOk);
    ui.setCountdown(resultOk ? 'SUCCESS!' : 'FAIL!');
    T.Audio.play(resultOk ? 'success' : 'fail');
    if (resultOk) T.Storage.submitScore('practice', game.score); // 성공한 순간의 점수로 최고 점수 갱신
  }

  function afterResult() {
    if (!resultOk) { base.frame = game.frame; startAttempt(); return; } // 실패: 점수 등은 시도 전으로, 시간만 이어짐
    base = snapshot(game);
    solved++;
    if (stage.live) { loadProblem(); return; }
    pos++;
    if (pos >= order.length) { // 한 바퀴 끝
      state = 'clear';
      ui.setCountdown(null);
      el.overText.textContent = 'ROUND ' + round + ' 완료: 예제 ' + order.length + '개를 모두 풀었습니다. 계속하면 같은 예제가 무작위 순서로 나옵니다.';
      ui.showDialog('over', game.score);
      return;
    }
    loadProblem();
  }

  function nextRound() {
    round++; pos = 0;
    order = shuffle(problems.length);
    ui.showDialog(null);
    loadProblem();
  }

  function openStages() {
    state = 'select';
    kb.reset();
    ui.showDialog(null);
    ui.setCountdown(null);
    renderer.hidePiece = true;
    showStageDialog(true);
  }

  function setPaused(v) {
    if (v) {
      if (state !== 'play') return;
      state = 'paused'; kb.reset();
      ui.showDialog('pause');
    } else {
      if (state !== 'paused') return;
      ui.showDialog(null);
      last = performance.now(); acc = 0;
      state = 'play';
    }
  }

  // ---- 입력 ----
  kb.onAction = function (act) {
    if (T.Settings.isOpen()) { if (act === 'pause') T.Settings.close(); return; } // 설정 창에서는 Esc = 닫기
    if (act === 'pause') setPaused(state !== 'paused');
    else if (act === 'retry' && (state === 'play' || state === 'paused')) { ui.showDialog(null); startAttempt(); }
  };
  document.getElementById('pause-btn').addEventListener('click', function (e) {
    e.currentTarget.blur();
    setPaused(state !== 'paused');
  });
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-act]');
    if (!b || b.disabled) return;
    b.blur();
    var act = b.dataset.act;
    if (act === 'home') location.href = HOME_URL;
    else if (act === 'stages') openStages();
    else if (act === 'settings') T.Settings.open({ // 바꾼 값은 지금 문제에 바로 적용, 닫으면 일시정지 팝업으로
      onChange: function (s) { game.sonicDrop = s.sonicDrop; game.softDropFactor = s.softDrop / 100; renderer.showGhost = s.ghost; },
      onClose: function () { if (state === 'paused') ui.showDialog('pause'); }
    });
    else if (act === 'resume') setPaused(false);
    else if (act === 'continue') nextRound();
    else if (act === 'stage') startStage(+b.dataset.stage);
  });
  document.addEventListener('keydown', function (e) {
    if (state === 'select' && e.key >= '1' && e.key <= String(STAGES.length)) startStage(+e.key - 1);
  });
  document.addEventListener('visibilitychange', function () { if (document.hidden) setPaused(true); });
  window.addEventListener('blur', function () { setPaused(true); });

  // 스테이지 버튼 만들기 (예제 수 표시)
  STAGES.forEach(function (st, i) {
    var n = st.live ? '∞' : (T.EXAMPLES || []).filter(function (d) { return !st.kind || d.name === st.kind; }).length;
    var b = document.createElement('button');
    b.className = 'ng-btn ng-cut ng-btn--secondary';
    b.dataset.act = 'stage'; b.dataset.stage = i;
    b.innerHTML = '<span>' + (i + 1) + '. ' + st.title + '</span><small>' + st.desc + ' · ' + n + '</small>';
    el.list.appendChild(b);
  });

  // ---- 반복 ----
  function frame(now) {
    var dt = now - last; last = now;
    if (dt > 250) dt = 250;

    if (state === 'play') {
      acc += dt;
      var steps = 0;
      while (acc >= STEP && steps < MAX_STEPS) {
        var inp = kb.sample();
        inp.hold = false; // 연습 모드는 홀드 없음
        game.tick(inp);
        T.Audio.playEvents(game.events);
        acc -= STEP; steps++;
        if (game.pieceCount > 0 || game.over) { judge(); break; }
      }
      if (steps === MAX_STEPS) acc = 0;
    } else if (state === 'result') {
      resultMs += dt;
      if (resultMs >= RESULT_MS) afterResult();
    }

    T.Audio.bgm(state === 'play' || state === 'result'); // 배경음은 문제를 푸는 동안만
    renderer.drawBoard(game);
    renderer.drawSide(game, 1);
    ui.update(game, 0);
    requestAnimationFrame(frame);
  }

  ui.showDialog(null);
  T.Menu.init({}); // 팝업 안에서 ↑↓로 버튼 이동 (Esc는 연습 모드가 처리)
  renderer.hidePiece = true;
  showStageDialog(true);
  updateInfo();
  requestAnimationFrame(frame);

  // 개발 확인용: 정답 경로를 그대로 입력 (브라우저 콘솔에서 Tetris.practice.autoplay())
  T.practice = {
    get state() { return state; }, get game() { return game; }, get cur() { return cur; },
    get info() { return { stage: stage && stage.title, pos: pos, round: round, total: order.length, solved: solved, ok: resultOk }; },
    start: startStage,
    autoplay: function (wrong) {
      if (state !== 'play') return false;
      var g = game;
      (wrong ? [] : cur.path).forEach(function (m) {
        if (m === '←') g._move(-1); else if (m === '→') g._move(1);
        else if (m === '↻') g._rotate(1); else if (m === '↺') g._rotate(-1);
        else { while (g.fits('T', g.piece.rot, g.piece.x, g.piece.y + 1)) { g.piece.y++; g.lastRotate = false; } }
      });
      g._hardDrop();
      judge();
      return true;
    }
  };
})(Tetris);
