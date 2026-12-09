// 점수, 레벨, 낙하 속도 규칙 (PRD 3장 값)
var Tetris = window.Tetris || (window.Tetris = {});

(function (T) {
  'use strict';

  var FPS = 60;               // 1초에 60번 계산
  var MAX_GRAVITY = 20;       // 1프레임 최대 20칸 (20G)

  T.Rules = {
    FPS: FPS,
    // 점수표 (PRD v0.2 3장 "점수 규칙 상세"). 모두 × 지우기 전 레벨. 인덱스 = 지운 줄 수
    LINE_SCORE: [0, 100, 300, 500, 800],
    TSPIN_SCORE: [400, 800, 1200, 1600],
    MINI_SCORE: [100, 200, 400],
    PC_BONUS: [0, 800, 1200, 1800, 2000],
    PC_B2B_TETRIS: 3200,
    B2B_MULTIPLIER: 1.5,
    COMBO_SCORE: 50,          // × 콤보 수
    LINE_NAME: ['', 'SINGLE', 'DOUBLE', 'TRIPLE', 'TETRIS'],
    ACTION_FRAMES: 120,       // ACTION 칸 표시 시간 (2초)
    SOFT_DROP_POINT: 1,       // 칸당
    HARD_DROP_POINT: 2,       // 칸당
    LINES_PER_LEVEL: 10,
    LOCK_DELAY_FRAMES: 30,    // 0.5초
    MAX_LOCK_RESETS: 15,
    SOFT_DROP_FACTOR: 6,      // SDF 6배

    levelFor: function (lines) { return Math.floor(lines / 10) + 1; },

    // 1칸 내려가는 데 걸리는 초 (가이드라인 공식, 레벨 1 = 1초)
    secondsPerRow: function (level) {
      return Math.pow(0.8 - (level - 1) * 0.007, level - 1);
    },

    // 1프레임에 내려가는 칸 수
    gravityPerFrame: function (level) {
      return Math.min(MAX_GRAVITY, 1 / (this.secondsPerRow(level) * FPS));
    }
  };
})(Tetris);
