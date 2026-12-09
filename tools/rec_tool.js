// 확인·녹화 도구: node tools/rec_tool.js serve | record      (사용법: tools/README.md)
// serve  : 04.TetRis 폴더를 읽기 전용으로 127.0.0.1:8765 에 제공 (+ 녹화용 페이지, 업로드 받기, /__out/ 으로 결과 확인)
// record : 임시 크롬 창을 띄워 싱글 화면에서 방향키·마우스 동작을 자동 재생하며 탭을 녹화한 뒤 창을 닫음
//          검은 화면으로 녹화되면(크롬 탭 캡처가 간헐적으로 실패) 자동으로 다시 촬영(최대 4번). 결과: tools/out/rec_out.mp4
const http = require('http'), fs = require('fs'), path = require('path'), cp = require('child_process'), os = require('os');
const ROOT = path.resolve(__dirname, '..');   // 04.TetRis 폴더 (이 파일은 04.TetRis/tools/ 안에 있음)
const OUT = path.join(__dirname, 'out');      // 결과 저장 위치 (프로젝트 사진·영상 폴더와 분리, 직접 골라서 옮길 것)
fs.mkdirSync(OUT, { recursive: true });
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
const PORT = 8765, DBG = 9333;
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg' };

const REC_HTML = `<!doctype html><meta charset="utf-8"><title>REC</title>
<style>html,body{margin:0;height:100%;background:#000;overflow:hidden}iframe{border:0;width:100vw;height:100vh;display:block}
#cur{position:fixed;width:20px;height:20px;border:2px solid #fff;border-radius:50%;background:rgba(255,255,255,.3);pointer-events:none;z-index:9;left:-60px;top:-60px;transform:translate(-50%,-50%)}
#cur.down{background:rgba(255,255,255,.85);width:14px;height:14px}</style>
<iframe id="f" src="/game/single.html"></iframe><div id="cur"></div>
<script>
let rec, chunks = [], mime = '';
window.startRec = async () => {
  const stream = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 60 }, audio: false, preferCurrentTab: true, selfBrowserSurface: 'include' });
  mime = ['video/mp4;codecs=avc1.42E01E', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'].find(t => MediaRecorder.isTypeSupported(t)) || '';
  rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 4000000 });
  rec.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
  rec.start(250);
  return mime;
};
window.stopRec = () => new Promise(res => {
  rec.onstop = async () => {
    const blob = new Blob(chunks, { type: mime }), ext = mime.startsWith('video/mp4') ? 'mp4' : 'webm';
    window.lastBlob = blob;
    await fetch('/__upload?ext=' + ext, { method: 'POST', body: blob });
    res(ext + ':' + blob.size);
  };
  rec.stop(); rec.stream.getTracks().forEach(t => t.stop());
});
// 검은 화면 검사: 녹화본을 3초 재생한 뒤 밝은 픽셀 수를 센다 (정상은 약 9000 이상, 검은 화면은 약 1500)
window.verify = async () => {
  const v = document.createElement('video'); v.muted = true; v.src = URL.createObjectURL(window.lastBlob);
  await v.play(); await new Promise(r => setTimeout(r, 3000));
  const c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight;
  const x = c.getContext('2d'); x.drawImage(v, 0, 0);
  const d = x.getImageData(0, 0, c.width, c.height).data; let n = 0;
  for (let i = 0; i < d.length; i += 16) if (d[i] + d[i + 1] + d[i + 2] > 150) n++;
  return n + ' ' + c.width + 'x' + c.height;
};
window.cur = (x, y, down) => { const c = document.getElementById('cur'); c.style.left = x + 'px'; c.style.top = y + 'px'; c.classList.toggle('down', !!down); };
</script>`;

const server = http.createServer((q, r) => {
  const u = q.url.split('?')[0];
  if (u === '/__rec.html') { r.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }); return r.end(REC_HTML); }
  if (u === '/__upload' && q.method === 'POST') {
    const ext = /ext=(\w+)/.exec(q.url)[1], parts = [];
    q.on('data', d => parts.push(d));
    q.on('end', () => { fs.writeFileSync(path.join(OUT, 'rec_out.' + ext), Buffer.concat(parts)); r.writeHead(200); r.end('ok'); });
    return;
  }
  if (u.startsWith('/__out/')) {   // 녹화 결과 확인용: 임시 폴더의 파일을 읽기 전용으로 제공
    const f = path.join(OUT, path.basename(decodeURIComponent(u)));
    return fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end('no'); } r.writeHead(200, { 'Content-Type': f.endsWith('.mp4') ? 'video/mp4' : 'video/webm' }); r.end(d); });
  }
  const p = path.join(ROOT, decodeURIComponent(u));
  if (!p.startsWith(ROOT)) { r.writeHead(403); return r.end(); }
  fs.readFile(p, (e, d) => {
    if (e) { r.writeHead(404); return r.end('no'); }
    r.writeHead(200, { 'Content-Type': types[path.extname(p)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); r.end(d);
  });
});

const sleep = ms => new Promise(r => setTimeout(r, ms));

async function record() {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'tetris_rec_'));
  const chrome = cp.spawn(CHROME, ['--user-data-dir=' + profile, '--remote-debugging-port=' + DBG, '--remote-allow-origins=*',
    '--no-first-run', '--no-default-browser-check', '--auto-accept-this-tab-capture', '--window-size=1020,800', '--window-position=40,40',
    '--app=http://127.0.0.1:' + PORT + '/__rec.html'], { stdio: 'ignore' });
  try {
    let target;
    for (let i = 0; i < 40 && !target; i++) {
      await sleep(500);
      try { const list = await (await fetch('http://127.0.0.1:' + DBG + '/json/list')).json(); target = list.find(t => t.type === 'page' && /__rec/.test(t.url)); } catch (e) {}
    }
    if (!target) throw new Error('크롬 창을 찾지 못함');
    const ws = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
    let id = 0; const pending = {};
    ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pending[d.id]) { pending[d.id](d); delete pending[d.id]; } };
    const send = (method, params) => new Promise(res => { const i = ++id; pending[i] = res; ws.send(JSON.stringify({ id: i, method, params })); });
    const evalJS = async (expr, gesture) => {
      const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true, userGesture: !!gesture });
      if (r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails.exception || r.result.exceptionDetails));
      return r.result.result.value;
    };
    const key = async k => {
      const code = { ArrowDown: 40, ArrowUp: 38 }[k];
      await send('Input.dispatchKeyEvent', { type: 'rawKeyDown', key: k, code: k, windowsVirtualKeyCode: code });
      await send('Input.dispatchKeyEvent', { type: 'keyUp', key: k, code: k, windowsVirtualKeyCode: code });
    };
    let mx = 900, my = 700;
    const moveTo = async (x, y, steps = 12) => {
      for (let s = 1; s <= steps; s++) {
        const px = mx + (x - mx) * s / steps, py = my + (y - my) * s / steps;
        await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: px, y: py });
        await evalJS('cur(' + px + ',' + py + ')');
        await sleep(25);
      }
      mx = x; my = y;
    };
    const click = async () => {
      await evalJS('cur(' + mx + ',' + my + ',true)');
      await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: mx, y: my, button: 'left', clickCount: 1 });
      await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: mx, y: my, button: 'left', clickCount: 1 });
      await sleep(120); await evalJS('cur(' + mx + ',' + my + ',false)');
    };

    await sleep(1500); // 페이지 로드
    const centers = JSON.parse(await evalJS("JSON.stringify([...document.getElementById('f').contentDocument.querySelectorAll('#menu > .ng-btn')].map(b=>{const r=b.getBoundingClientRect();return [r.x+r.width/2, r.y+r.height/2]}))"));
    console.log('카드 중심 좌표:', JSON.stringify(centers));
    await evalJS("document.getElementById('f').contentWindow.focus(); 1");
    const mime = await evalJS('startRec()', true);
    console.log('녹화 형식:', mime);
    await sleep(1200);                                // 처음 상태 (첫 카드에 포커스 = 핑크)
    // [진단] 녹화 중 실제 화면 캡처 + 상태 로그
    const shot = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(OUT, 'dbg1.png'), Buffer.from(shot.result.data, 'base64'));
    console.log('진단:', await evalJS("JSON.stringify({appHidden: document.getElementById('f').contentDocument.getElementById('app').hidden, vis: document.visibilityState, iw: innerWidth, ih: innerHeight, dpr: devicePixelRatio, ua: navigator.userAgent.slice(0,60)})"));
    await key('ArrowDown'); await sleep(900);         // 2번째 카드
    await key('ArrowDown'); await sleep(900);         // 3번째 카드
    await key('ArrowUp');   await sleep(900);         // 다시 2번째
    await moveTo(centers[0][0], centers[0][1]); await sleep(1000);   // 마우스로 1번째 카드 올림
    await moveTo(centers[2][0], centers[2][1]); await sleep(1000);   // 3번째 카드 올림
    await moveTo(centers[1][0], centers[1][1]); await sleep(900);    // 2번째 카드 올림
    await click();                                                    // 선택 → 보라 깜박임 1초 → 이동
    await sleep(2600);
    console.log('끝 장면(게임 화면) 탭 제목 / 위쪽 제목:', await evalJS("(function(){var d=document.getElementById('f').contentDocument; var t=d.querySelector('.title'); return d.title + ' / ' + (t ? t.textContent : '(없음)');})()"));
    const res = await evalJS('stopRec()');
    console.log('녹화 결과:', res);
    const vr = await evalJS('verify()');
    console.log('검은 화면 검사(밝은 픽셀 수 / 크기):', vr);
    ws.close();
    return parseInt(vr, 10) > 5000;
  } finally {
    chrome.kill();
    try { cp.execSync('taskkill /PID ' + chrome.pid + ' /T /F', { stdio: 'ignore' }); } catch (e) {}
    await sleep(800);
    try { fs.rmSync(profile, { recursive: true, force: true }); } catch (e) {}
  }
}

server.listen(PORT, '127.0.0.1', async () => {
  if (process.argv[2] === 'record') {
    let ok = false;
    for (let n = 1; n <= 4 && !ok; n++) {
      console.log('--- 촬영 시도 ' + n + ' ---');
      try { ok = await record(); } catch (e) { console.error('시도 실패:', e.message); }
      if (!ok) console.log('검은 화면(불량) → 다시 촬영');
    }
    console.log(ok ? '정상 녹화본 확보' : '4번 모두 불량');
    process.exitCode = ok ? 0 : 2;
    server.close(); process.exit();
  } else console.log('serve on ' + PORT);
});
