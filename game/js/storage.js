// 브라우저 저장 (이 컴퓨터·이 브라우저에만 남음). 저장이 막혀 있으면 기본값으로 동작
// 저장하는 것: 설정, 닉네임, 모드별 최고 점수
var Tetris = window.Tetris || (window.Tetris = {});

(function (T) {
  'use strict';

  var KEY = 'netris.settings', KEY_NICK = 'netris.nickname', KEY_HIGH = 'netris.high';
  // 게임 이름이 바뀌기 전(neon-tetris.*)에 저장된 값이 있으면 새 이름으로 한 번 복사해 닉네임·최고 점수를 지킨다 (이전 값은 지우지 않음)
  var OLD_KEYS = { 'netris.settings': 'neon-tetris.settings', 'netris.nickname': 'neon-tetris.nickname', 'netris.high': 'neon-tetris.high' };
  // 설정 기본값: 여기에 항목을 추가하면 저장·불러오기가 자동으로 따라옴
  var DEFAULTS = {
    sonicDrop: true,  // Space: 공중이면 바닥까지만, 바닥이면 고정
    softDrop: 600,    // 소프트 드롭(↓) 속도 % (100 = 기본 낙하 속도, 600 = 6배)
    ghost: true,      // 떨어질 위치 테두리
    nextCount: 5,     // NEXT 표시 개수 (1~5)
    sfx: true,        // 효과음
    bgm: true,        // 배경음
    volume: 50        // 전체 볼륨 (0~100)
  };
  var NICK_MAX = 12;
  var MODES = ['tetris', 'sec60', 'practice']; // 최고 점수를 따로 저장하는 모드

  function read(key) { try { return localStorage.getItem(key); } catch (e) { return null; } }
  function write(key, v) { try { localStorage.setItem(key, v); } catch (e) { /* 저장 불가 → 이번 접속에서만 */ } }
  function readJSON(key) { try { return JSON.parse(read(key) || '{}') || {}; } catch (e) { return {}; } }
  (function migrate() {
    for (var nk in OLD_KEYS) {
      if (read(nk) === null) { var ov = read(OLD_KEYS[nk]); if (ov !== null) write(nk, ov); }
    }
  })();

  function loadSettings() {
    var s = {}, saved = readJSON(KEY), k;
    for (k in DEFAULTS) s[k] = typeof saved[k] === typeof DEFAULTS[k] ? saved[k] : DEFAULTS[k]; // 모양이 다른 값은 무시
    return s;
  }
  function saveSettings(s) { write(KEY, JSON.stringify(s)); }

  // 닉네임: 앞뒤 공백 제거, 최대 12자, 비어 있으면 PLAYER
  function cleanNick(n) { n = String(n == null ? '' : n).trim().slice(0, NICK_MAX); return n || 'PLAYER'; }
  function getNickname() { return cleanNick(read(KEY_NICK)); }
  function setNickname(n) { n = cleanNick(n); write(KEY_NICK, n); return n; }

  function getHigh(mode) { var v = readJSON(KEY_HIGH)[mode]; return typeof v === 'number' && v > 0 ? v : 0; }
  // 점수 제출: 최고 점수를 넘으면 저장하고 true
  function submitScore(mode, score) {
    if (MODES.indexOf(mode) < 0 || !(score > getHigh(mode))) return false;
    var all = readJSON(KEY_HIGH); all[mode] = score;
    write(KEY_HIGH, JSON.stringify(all));
    return true;
  }

  T.Storage = {
    KEY: KEY, KEY_NICK: KEY_NICK, KEY_HIGH: KEY_HIGH, DEFAULTS: DEFAULTS, NICK_MAX: NICK_MAX,
    loadSettings: loadSettings, saveSettings: saveSettings,
    getNickname: getNickname, setNickname: setNickname,
    getHigh: getHigh, submitScore: submitScore
  };
})(Tetris);
