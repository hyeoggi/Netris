// 메뉴 키보드 조작: ↑ ↓ = 버튼 이동, Enter = 선택(브라우저 기본 동작), Esc = 설정 창 닫기 / 뒤로
// 팝업이 떠 있으면 맨 위 팝업의 버튼 안에서, 아니면 root 안의 버튼(data-nav)에서 움직임
var Tetris = window.Tetris || (window.Tetris = {});

(function (T) {
  'use strict';

  var root = null, onBack = null, handleEsc = false;

  function buttons() {
    var dialogs = document.querySelectorAll('.dialog-backdrop:not([hidden])');
    var scope = dialogs.length ? dialogs[dialogs.length - 1] : root; // 나중에 붙은 팝업이 위
    if (!scope) return [];
    var sel = dialogs.length ? 'button:not([disabled])' : '[data-nav]:not([disabled])';
    return Array.prototype.slice.call(scope.querySelectorAll(sel));
  }

  document.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      var list = buttons();
      if (!list.length) return;
      e.preventDefault();
      var i = list.indexOf(document.activeElement);
      i = i < 0 ? 0 : (i + (e.key === 'ArrowDown' ? 1 : -1) + list.length) % list.length;
      list[i].focus();
    } else if (e.key === 'Escape' && handleEsc) {
      e.preventDefault();
      if (T.Settings && T.Settings.isOpen()) T.Settings.close();
      else if (onBack) onBack();
    }
  });

  // o = { root: 메뉴가 든 요소(없으면 팝업에서만), back: Esc 때 할 일, esc: Esc를 여기서 처리할지 (게임 화면은 false),
  //       hoverFocus: true 면 마우스를 올린 버튼으로 포커스를 옮겨, 방향키와 마우스가 같은 "현재 선택" 하나만 가리키게 함 }
  T.Menu = {
    init: function (o) {
      root = o.root || null; onBack = o.back || null; handleEsc = !!o.esc;
      var first = root && root.querySelector('[data-nav]:not([disabled])');
      if (first) first.focus();
      if (root && o.hoverFocus) {
        root.addEventListener('mouseover', function (e) {
          var b = e.target.closest('[data-nav]:not([disabled])');
          if (b && b !== document.activeElement) b.focus();
        });
      }
    },
    focusFirst: function () { var l = buttons(); if (l.length) l[0].focus(); }
  };
})(Tetris);
