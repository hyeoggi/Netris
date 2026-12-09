// NEON GRAY 테마 — 보드(canvas)에 그리는 값. 블록 색은 tokens.css(--piece-*)에서 읽어오고, 선 두께·소리 등은 여기서 수정
var Tetris = window.Tetris || (window.Tetris = {});

// 블록 색은 tokens.css의 --piece-* 에서 읽어온다 (못 읽으면 괄호 안 기본값 사용: CSS 없는 검사 페이지 등)
function cssToken(name, fallback) {
  try {
    var v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    return v || fallback;
  } catch (e) { return fallback; }
}

Tetris.Theme = {
  boardBg: '#000000',
  grid: '#2a2a36',          // 칸 구분선 색
  gridWidth: 2,             // 칸 구분선 두께(px)
  ghostAlpha: 1,            // 고스트 테두리 진하기 (0~1)
  ghostWidth: 3,            // 고스트 테두리 두께(px)
  glowBlur: 12,             // 현재 블록 빛번짐 크기(px)
  glowPasses: 4,            // 빛번짐 겹 수 (4 = 4배 진하게, 1 = 이전)
  pieces: {                 // 색을 바꾸려면 tokens.css의 --piece-i ~ --piece-l 을 수정
    I: cssToken('--piece-i', '#00f0ff'),
    O: cssToken('--piece-o', '#ffcc00'),
    T: cssToken('--piece-t', '#b84dff'),
    S: cssToken('--piece-s', '#39ff88'),
    Z: cssToken('--piece-z', '#ff3b30'),
    J: cssToken('--piece-j', '#2f7bff'),
    L: cssToken('--piece-l', '#ff0a8a')
  },
  previewBg: '#07070a',     // surface-200
  // T-스핀 연습 판 색 (회색 계열, 디자인 시스템 line 색 기준)
  stack: '#6c6c7a',         // 쌓인 블록
  garbage: '#3a3a46',       // 아래 쓰레기 줄
  targetAlpha: 0.3,         // 정답 위치 반투명 T 진하기 (0~1)

  // 효과음 (파일 없이 코드로 만든 소리). wave = 음색, notes = 차례로 낼 음(Hz), len = 음 하나 길이(초), gain = 크기
  // 게임 엔진 이벤트 이름 그대로: move, bump, rotate, hold, lock, clear, tspin, perfect, gameover, timeup
  sounds: {
    move:     { wave: 'square',   notes: [660],           len: 0.025, gain: 0.05 },
    bump:     { wave: 'square',   notes: [140],           len: 0.04,  gain: 0.06 },
    rotate:   { wave: 'triangle', notes: [880],           len: 0.04,  gain: 0.12 },
    hold:     { wave: 'triangle', notes: [520, 780],      len: 0.04,  gain: 0.12 },
    lock:     { wave: 'square',   notes: [180],           len: 0.06,  gain: 0.10 },
    clear:    { wave: 'square',   notes: [523, 659, 784], len: 0.06,  gain: 0.12 },
    tspin:    { wave: 'sawtooth', notes: [392, 587, 784, 1175], len: 0.06, gain: 0.10 },
    perfect:  { wave: 'triangle', notes: [523, 659, 784, 1047, 1319], len: 0.08, gain: 0.16 },
    gameover: { wave: 'sawtooth', notes: [392, 330, 262, 196], len: 0.16, gain: 0.10 },
    timeup:   { wave: 'square',   notes: [784, 784, 1047], len: 0.12, gain: 0.10 },
    count:    { wave: 'square',   notes: [440],           len: 0.10,  gain: 0.10 },  // 카운트다운 3, 2, 1
    go:       { wave: 'square',   notes: [880],           len: 0.25,  gain: 0.10 },  // GAME START!
    success:  { wave: 'triangle', notes: [659, 880, 1319], len: 0.08, gain: 0.14 },  // T-스핀 연습 성공
    fail:     { wave: 'sawtooth', notes: [220, 165],      len: 0.12,  gain: 0.08 }   // T-스핀 연습 실패
  },

  // 배경음 (직접 만든 반복 곡: Am - F - C - G 화음을 펼친 16분음표). 숫자 = 음 높이(MIDI, 69 = 라 440Hz), 0 = 쉼
  bgm: {
    bpm: 128,
    leadWave: 'square', leadGain: 0.035,
    bassWave: 'triangle', bassGain: 0.09,
    lead: [69, 72, 76, 72,  69, 72, 76, 79,   65, 69, 72, 69,  65, 69, 72, 77,
           72, 76, 79, 76,  72, 76, 79, 84,   67, 71, 74, 71,  67, 71, 74, 79],
    bass: [45, 0, 45, 0,  45, 0, 52, 0,   41, 0, 41, 0,  41, 0, 48, 0,
           48, 0, 48, 0,  48, 0, 55, 0,   43, 0, 43, 0,  43, 0, 50, 0]
  }
};
