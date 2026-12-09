// 게임 화면 촬영 도구: node tools/shoot_tool.js      (사용법: tools/README.md)
// 04.TetRis 폴더를 읽기 전용으로 127.0.0.1:8766 에 제공하고, 임시 크롬 창으로 play.html 을 열어
// 카운트다운 → ACTION(T-스핀 더블) → 일시정지 → 게임오버 순서로 화면을 JPEG 로 저장한다 (저장 위치: tools/out/shots/)
// ※ ACTION·게임오버는 개발용 접근(Tetris.debug)으로 시작 조건(백투백·콤보, 가득 찬 판)만 설정한 "연출 장면"이다.
//    점수·ACTION 글자는 실제 엔진이 계산한 값. 사진을 쓸 때 "연출"이라는 점을 밝힐 것
const http = require('http'), fs = require('fs'), path = require('path'), cp = require('child_process'), os = require('os');
const ROOT = path.resolve(__dirname, '..');   // 04.TetRis 폴더 (이 파일은 04.TetRis/tools/ 안에 있음)
const OUT = path.join(__dirname, 'out', 'shots');
function findChrome() {   // 환경변수 CHROME_PATH 가 있으면 그것을, 없으면 윈도우·맥·리눅스 기본 위치에서 찾음
  const c = [process.env.CHROME_PATH];
  if (process.platform === 'win32') c.push(process.env['ProgramFiles'] + '\\Google\\Chrome\\Application\\chrome.exe', process.env['ProgramFiles(x86)'] + '\\Google\\Chrome\\Application\\chrome.exe', process.env['LOCALAPPDATA'] + '\\Google\\Chrome\\Application\\chrome.exe');
  else if (process.platform === 'darwin') c.push('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome');
  else c.push('/usr/bin/google-chrome', '/usr/bin/chromium');
  const f = c.filter(Boolean).find(p => fs.existsSync(p));
  if (!f) throw new Error('크롬 위치를 찾지 못함. 환경변수 CHROME_PATH 에 chrome 실행 파일 경로를 지정하세요');
  return f;
}
const CHROME = findChrome();
const PORT = 8766, DBG = 9334;
fs.mkdirSync(OUT, { recursive: true });
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg' };
const server = http.createServer((q, r) => {
  const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
  if (!p.startsWith(ROOT)) { r.writeHead(403); return r.end(); }
  fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); return r.end('no'); } r.writeHead(200, { 'Content-Type': types[path.extname(p)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); r.end(d); });
});
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function main() {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'tetris_shoot_'));
  const chrome = cp.spawn(CHROME, ['--user-data-dir=' + profile, '--remote-debugging-port=' + DBG, '--remote-allow-origins=*',
    '--no-first-run', '--no-default-browser-check', '--window-size=1300,900', '--window-position=20,20', '--app=about:blank'], { stdio: 'ignore' });
  try {
    let target;
    for (let i = 0; i < 40 && !target; i++) {
      await sleep(500);
      try { const list = await (await fetch('http://127.0.0.1:' + DBG + '/json/list')).json(); target = list.find(t => t.type === 'page'); } catch (e) {}
    }
    if (!target) throw new Error('크롬 창을 찾지 못함');
    const ws = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
    let id = 0; const pending = {};
    ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pending[d.id]) { pending[d.id](d); delete pending[d.id]; } };
    const send = (method, params) => new Promise(res => { const i = ++id; pending[i] = res; ws.send(JSON.stringify({ id: i, method, params })); });
    const evalJS = async expr => {
      const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
      if (r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails.exception || r.result.exceptionDetails));
      return r.result.result.value;
    };
    const KEYS = { ArrowLeft: 37, ArrowRight: 39, ArrowUp: 38, ArrowDown: 40, Space: 32, KeyZ: 90, Escape: 27 };
    const KEYNAME = { Space: ' ', KeyZ: 'z' };
    const tap = async code => {
      const o = { key: KEYNAME[code] || code, code, windowsVirtualKeyCode: KEYS[code] };
      await send('Input.dispatchKeyEvent', Object.assign({ type: 'rawKeyDown' }, o));
      await sleep(60);
      await send('Input.dispatchKeyEvent', Object.assign({ type: 'keyUp' }, o));
    };
    const shot = async name => {
      const r = await send('Page.captureScreenshot', { format: 'jpeg', quality: 90 });
      fs.writeFileSync(path.join(OUT, name), Buffer.from(r.result.data, 'base64'));
      const info = await evalJS("JSON.stringify({title: document.title, top: document.querySelector('.title').textContent, action: document.getElementById('action').innerText.replace(/\\n/g,' | '), score: document.getElementById('score').textContent, lines: document.getElementById('lines').textContent, time: document.getElementById('time').textContent, state: Tetris.debug.state, hasOldName: /neon\\s*tetris/i.test(document.body.innerText + document.title)})");
      console.log(name, info);
    };

    // 고정 화면 크기 1280x800, 창이 포커스를 잃어도 자동 일시정지가 걸리지 않게 포커스 에뮬레이션
    await send('Page.enable', {}); await send('Runtime.enable', {});
    await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
    await send('Emulation.setFocusEmulationEnabled', { enabled: true });
    await send('Page.navigate', { url: 'http://127.0.0.1:' + PORT + '/game/play.html?mode=tetris' });

    // 1) 카운트다운 "3"
    await sleep(900);
    await shot('s1_countdown.jpg');

    // 2) ACTION: 카운트다운 끝날 때까지 기다린 뒤 T-스핀 더블 예제 판을 넣고 실제 키 입력으로 수행
    await sleep(3200);
    const setup = await evalJS(`(async function(){
      function load(src){ return new Promise(function(res,rej){ var s=document.createElement('script'); s.src=src; s.onload=res; s.onerror=function(){rej(new Error('load '+src));}; document.body.appendChild(s); }); }
      await load('js/practice/solver.js'); await load('js/practice/examples.js');
      var T=Tetris, d=T.EXAMPLES[16]; if (d.name !== 'T-SPIN DOUBLE') return 'unexpected example: ' + d.name;
      var pr=T.Solver.fromData(d);
      var live=T.debug.game, fresh=new T.Game({board: pr.board, queue:['T'], sonicDrop:true});
      Object.keys(fresh).forEach(function(k){ live[k]=fresh[k]; });
      live.b2b = true;          // 앞서 어려운 줄 삭제를 해서 백투백 중인 상태로 시작 (개발용 설정)
      live.combo = ${process.env.START_COMBO || 1};         // 연속 삭제 중인 상태로 시작 (개발용 설정)
      window.__path = pr.path;
      return JSON.stringify({name: d.name, path: pr.path, state: T.debug.state});
    })()`);
    console.log('ACTION 준비:', setup);
    await sleep(500);
    const path2 = JSON.parse(setup).path;
    const MAP = { '←': 'ArrowLeft', '→': 'ArrowRight', '↻': 'ArrowUp', '↺': 'KeyZ', '↓': 'Space' };
    for (const m of path2) { await tap(MAP[m]); await sleep(220); }
    await tap('Space');                // 마지막: 고정
    await sleep(500);
    await shot('s2_action.jpg');

    // 3) 일시정지
    await sleep(300);
    await tap('Escape'); await sleep(600);
    await shot('s3_pause.jpg');
    await tap('Escape'); await sleep(500);   // 다시 계속

    // 4) 게임오버: 판을 거의 가득 채워 다음 블록이 나올 자리가 막히게 한 뒤, 현재 블록을 고정
    await evalJS(`(function(){ var g=Tetris.debug.game, W=10; for (var i=0;i<g.board.length;i++){ var row=(i/W)|0, col=i%W; g.board[i] = (row>=20 && col<9) ? (1+((row*3+col*5)%7)) : 0; } return 1; })()`);
    await tap('Space'); await sleep(200); await tap('Space');
    await sleep(900);
    await shot('s4_gameover.jpg');
    ws.close();
  } finally {
    chrome.kill();
    try { cp.execSync('taskkill /PID ' + chrome.pid + ' /T /F', { stdio: 'ignore' }); } catch (e) {}
    await sleep(800);
    try { fs.rmSync(profile, { recursive: true, force: true }); } catch (e) {}
  }
}

server.listen(PORT, '127.0.0.1', async () => {
  try { await main(); } catch (e) { console.error('실패:', e.message); process.exitCode = 1; }
  server.close(); process.exit();
});
