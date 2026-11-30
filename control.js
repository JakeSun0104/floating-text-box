// 悬浮文本框 - 控制面板
const $ = (id) => document.getElementById(id);
const sliders = {
  fontSize: (v) => v + 'px',
  boxWidth: (v) => v + 'px',
  maxHeight: (v) => v + 'px',
  opacity: (v) => Math.round(v * 100) + '%',
};
let settings = {};

function update(patch) {
  settings = { ...settings, ...patch };
  window.api.send('update-settings', patch);
}

function render() {
  if (document.activeElement !== $('text')) $('text').value = settings.text;
  for (const [key, fmt] of Object.entries(sliders)) {
    const el = $(key);
    el.value = settings[key];
    el.nextElementSibling.textContent = fmt(settings[key]);
  }
  $('lock').textContent = settings.locked ? '解锁位置' : '锁定位置';
  $('lock-note').textContent = settings.locked
    ? '已锁定：文本框不能拖动，鼠标点击会穿过它，不挡下面的内容。'
    : '未锁定：拖动文本框顶部的小横条可以移动位置，滚轮可以滚动文字。';
}

for (const [key, fmt] of Object.entries(sliders)) {
  $(key).addEventListener('input', (e) => {
    e.target.nextElementSibling.textContent = fmt(e.target.value);
    update({ [key]: +e.target.value });
  });
}
$('text').addEventListener('input', (e) => update({ text: e.target.value }));
$('paste').addEventListener('click', async () => {
  const text = await window.api.invoke('read-clipboard');
  if (text) { $('text').value = text; update({ text }); }
});
$('clear').addEventListener('click', () => { $('text').value = ''; update({ text: '' }); $('text').focus(); });
$('lock').addEventListener('click', () => { update({ locked: !settings.locked }); render(); });

window.api.on('settings', (s) => { settings = s; render(); });
window.api.invoke('get-settings').then((s) => { settings = s; render(); });
