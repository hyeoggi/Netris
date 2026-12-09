// 효과음·배경음 (Web Audio로 직접 만든 소리, 소리 파일 없음). 음색·음 높이는 theme.js의 sounds·bgm
// 브라우저 규칙: 사용자가 처음 키를 누르거나 클릭해야 소리를 낼 수 있음 → 그때 준비 (소리 지연 방지)
var Tetris = window.Tetris || (window.Tetris = {});

(function (T) {
  'use strict';

  var ctx = null, master = null, sfxBus = null, bgmBus = null;
  var settings = T.Storage.loadSettings();
  var wantBgm = false, bgmTimer = null, bgmStep = 0, bgmNext = 0;
  var LOOKAHEAD = 0.12; // 배경음은 0.12초 앞까지 미리 예약 (끊김 방지)

  function unlock() {
    if (!ctx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      master = ctx.createGain(); master.connect(ctx.destination);
      sfxBus = ctx.createGain(); sfxBus.connect(master);
      bgmBus = ctx.createGain(); bgmBus.connect(master);
      apply(settings);
    }
    if (ctx.state === 'suspended') ctx.resume();
    if (wantBgm) startLoop();
  }
  window.addEventListener('keydown', unlock, true);
  window.addEventListener('pointerdown', unlock, true);

  function apply(s) {
    settings = s;
    if (!ctx) return;
    master.gain.value = (s.volume / 100) * (s.volume / 100); // 귀로 듣는 크기에 맞춰 제곱
    sfxBus.gain.value = s.sfx ? 1 : 0;
    bgmBus.gain.value = s.bgm ? 1 : 0;
  }

  function tone(bus, wave, freq, at, len, gain) {
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = wave; o.frequency.value = freq;
    g.gain.setValueAtTime(gain, at);
    g.gain.exponentialRampToValueAtTime(0.0001, at + len); // 끝을 부드럽게 줄여 "틱" 소리 방지
    o.connect(g); g.connect(bus);
    o.start(at); o.stop(at + len + 0.02);
  }

  // 효과음 하나 (이름은 theme.js sounds 참고)
  function play(name) {
    if (!ctx || !settings.sfx || settings.volume === 0) return;
    var s = T.Theme.sounds && T.Theme.sounds[name];
    if (!s) return;
    var t = ctx.currentTime;
    for (var i = 0; i < s.notes.length; i++) tone(sfxBus, s.wave, s.notes[i], t + i * s.len, s.len, s.gain);
  }

  // 엔진 이벤트 목록을 한 번에 (한 프레임에 같은 소리는 한 번만)
  function playEvents(list) {
    for (var i = 0; i < list.length; i++) if (list.indexOf(list[i]) === i) play(list[i]);
  }

  function midi(n) { return 440 * Math.pow(2, (n - 69) / 12); }

  function schedule() {
    var b = T.Theme.bgm, step = 60 / b.bpm / 4; // 16분음표 길이
    while (bgmNext < ctx.currentTime + LOOKAHEAD) {
      var l = b.lead[bgmStep % b.lead.length], s = b.bass[bgmStep % b.bass.length];
      if (l) tone(bgmBus, b.leadWave, midi(l), bgmNext, step * 0.9, b.leadGain);
      if (s) tone(bgmBus, b.bassWave, midi(s), bgmNext, step * 1.8, b.bassGain);
      bgmNext += step; bgmStep++;
    }
  }

  function startLoop() {
    if (bgmTimer || !ctx || !T.Theme.bgm) return;
    bgmNext = ctx.currentTime + 0.05;
    bgmTimer = setInterval(schedule, 40);
    schedule();
  }

  // 배경음 켜기/끄기 (게임 진행 중에만 켬). 설정에서 MUSIC을 꺼도 박자는 이어가고 소리만 0
  function bgm(on) {
    wantBgm = on;
    if (on) startLoop();
    else if (bgmTimer) { clearInterval(bgmTimer); bgmTimer = null; }
  }

  T.Audio = { apply: apply, play: play, playEvents: playEvents, bgm: bgm };
})(Tetris);
