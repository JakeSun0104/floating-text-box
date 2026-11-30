// 悬浮文本框 - 显示文字，并让窗口大小贴合内容
const box = document.getElementById('box');
const text = document.getElementById('text');
let settings = {};

function render() {
  text.textContent = settings.text;
  text.style.fontSize = settings.fontSize + 'px';
  text.style.maxHeight = settings.maxHeight + 'px';
  box.style.setProperty('--bg', settings.opacity);
  document.body.classList.toggle('locked', settings.locked);
  fit();
}

function fit() {
  window.api.send('fit-size', { width: settings.boxWidth, height: box.offsetHeight });
}

new ResizeObserver(fit).observe(box);
window.api.on('settings', (s) => { settings = s; render(); });
window.api.on('scroll', (dir) => text.scrollBy({ top: dir * text.clientHeight * 0.6, behavior: 'smooth' }));
window.api.invoke('get-settings').then((s) => { settings = s; render(); });
