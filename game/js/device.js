// 모바일 기기 판별 (모바일에서는 실행 막음)
// 터치 화면 노트북은 막지 않도록 "기기 종류"로만 판단
var Tetris = window.Tetris || (window.Tetris = {});

(function (T) {
  'use strict';

  T.Device = {
    isMobile: function () {
      var nav = window.navigator;
      if (nav.userAgentData && nav.userAgentData.mobile) return true;
      var ua = nav.userAgent || '';
      if (/Android|iPhone|iPad|iPod|Mobile|Windows Phone/i.test(ua)) return true;
      // iPadOS는 PC(맥)처럼 보이므로 터치 지점 수로 구분
      if (/Macintosh/.test(ua) && nav.maxTouchPoints > 1) return true;
      return false;
    }
  };
})(Tetris);
