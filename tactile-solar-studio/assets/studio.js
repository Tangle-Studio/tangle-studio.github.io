const $ = selector => document.querySelector(selector);
const hint = $('.hint');
const times = document.querySelectorAll('[data-time]');
for (const button of times) {
  button.onclick = () => {
    document.body.dataset.light = button.dataset.time;
    times.forEach(t => t.setAttribute('aria-pressed', String(t === button)));
    hint.textContent = button.textContent + '의 빛 · 스위치와 다이얼을 만져 보세요.';
  };
}
for (const button of document.querySelectorAll('.switch,.slide')) {
  button.onclick = () => {
    const on = button.getAttribute('aria-pressed') !== 'true';
    button.setAttribute('aria-pressed', String(on));
    hint.textContent = button.classList.contains('switch')
      ? (on ? '딸깍, 스위치가 켜졌어요.' : '딸깍, 스위치가 꺼졌어요.')
      : (on ? '오른쪽 끝에 닿았어요.' : '왼쪽으로 돌아왔어요.');
  };
}
const dial = $('.dial');
let degrees = 45, previous = null, moved = false;
function turn(delta) {
  degrees += delta;
  dial.style.setProperty('--angle', degrees + 'deg');
}
function angle(e) {
  const r = dial.parentElement.getBoundingClientRect();
  return Math.atan2(e.clientY-r.top-r.height/2,e.clientX-r.left-r.width/2)*180/Math.PI;
}
dial.onpointerdown = e => {
  if (!e.isPrimary) return;
  dial.setPointerCapture(e.pointerId);
  previous = angle(e);
  moved = false;
};
dial.onpointermove = e => {
  if (previous === null || !dial.hasPointerCapture(e.pointerId)) return;
  const now = angle(e);
  const delta = (now-previous+540)%360-180;
  if (!moved && Math.abs(delta)<3) return;
  moved = true;
  turn(delta);
  previous = now;
};
function announce() {
  hint.textContent = '다이얼을 '+((Math.round(degrees)%360+360)%360)+'°에 맞췄어요.';
}
dial.onlostpointercapture = () => { previous = null; if (moved) announce(); };
dial.onclick = e => { if (!moved || !e.detail) {turn(30);announce();} };
dial.onkeydown = e => {
  if (!['ArrowLeft','ArrowRight'].includes(e.key)) return;
  e.preventDefault();
  turn(e.key === 'ArrowLeft' ? -15 : 15);
  announce();
};
