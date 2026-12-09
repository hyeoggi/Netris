// 홈 화면 (index.html): 닉네임 저장, 최고 점수 표시, 메뉴 이동
var Tetris = window.Tetris || (window.Tetris = {});

(function (T) {
  'use strict';

  if (T.Device.isMobile()) {
    document.getElementById('mobile-block').hidden = false;
    return;
  }
  document.getElementById('app').hidden = false;

  var S = T.Storage;
  function fmt(n) { return n ? n.toLocaleString('en-US') : '—'; }
  document.getElementById('high-tetris').textContent = fmt(S.getHigh('tetris'));
  document.getElementById('high-sec60').textContent = fmt(S.getHigh('sec60'));

  // 닉네임: 칸을 벗어나거나 Enter를 누르면 저장 (빈칸이면 PLAYER)
  var nick = document.getElementById('nickname');
  nick.value = S.getNickname();
  function saveNick() { nick.value = S.setNickname(nick.value); }
  nick.addEventListener('change', saveNick);
  nick.addEventListener('keydown', function (e) {
    e.stopPropagation(); // 입력 중에는 ↑↓ 메뉴 이동 안 함
    if (e.key === 'Enter' || e.key === 'Escape') { saveNick(); T.Menu.focusFirst(); }
  });

  document.getElementById('menu').addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b || b.disabled) return;
    if (b.dataset.go) location.href = b.dataset.go;
    else if (b.dataset.act === 'settings') T.Settings.open({ onClose: function () { b.focus(); } });
  });

  T.Menu.init({ root: document.getElementById('menu'), esc: true, hoverFocus: true }); // 마우스를 올린 카드로 선택을 옮겨, 방향키와 마우스가 같은 "현재 선택" 한 장만 가리키게 함 (싱글 선택과 같음)
})(Tetris);
