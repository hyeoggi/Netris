// 7-bag 블록 뽑기 (시드 사용: 시드가 같으면 블록 순서가 같음)
var Tetris = window.Tetris || (window.Tetris = {});

(function (T) {
  'use strict';

  // 시드 기반 난수 (mulberry32): 0 이상 1 미만
  function makeRandom(seed) {
    var s = seed >>> 0;
    return function () {
      s = (s + 0x6D2B79F5) >>> 0;
      var t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function Bag(seed) {
    this.random = makeRandom(seed);
    this.bag = T.Pieces.TYPES.slice();
    this.index = 7; // 7이면 다음 호출 때 새로 섞음
  }

  Bag.prototype.next = function () {
    if (this.index >= 7) {
      var b = this.bag;
      for (var i = 6; i > 0; i--) { // 섞기 (Fisher-Yates)
        var j = Math.floor(this.random() * (i + 1));
        var tmp = b[i]; b[i] = b[j]; b[j] = tmp;
      }
      this.index = 0;
    }
    return this.bag[this.index++];
  };

  T.Bag = Bag;
})(Tetris);
