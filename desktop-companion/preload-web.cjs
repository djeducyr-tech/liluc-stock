'use strict';
const {ipcRenderer} = require('electron');
// Runs in the isolated world. No API is exposed to the page and no token/message body is read.
const allowed = () => {
  const u = location;
  return u.protocol === 'https:' && u.hostname === 'djeducyr-tech.github.io' &&
    !u.port && ['/liluc-stock/pruebas-v63/', '/liluc-stock/pruebas-v63/index.html'].includes(u.pathname);
};
const card = () => document.getElementById('chat646Alert');
const snapshot = () => {
  if (!allowed()) return;
  const n = card();
  const key = n?.dataset.desktopAlertKey;
  if (!n || n.hidden || !key) {
    ipcRenderer.send('liluc:web-snapshot', {visible:false});
    return;
  }
  ipcRenderer.send('liluc:web-snapshot', {
    visible: true, key,
    name: n.querySelector('.chat646-name')?.textContent || 'Operario',
    urgent: n.dataset.urgent === 'true'
  });
};
let timer;
function schedule() { clearTimeout(timer); timer = setTimeout(snapshot, 150); }
function start() {
  if (!allowed()) return;
  // Limit observation to the single component (not the whole application).
  const n = card();
  if (n) {
    new MutationObserver(schedule).observe(n, {attributes:true, childList:true, subtree:true, characterData:true});
    snapshot();
  } else setTimeout(start, 500);
}
window.addEventListener('DOMContentLoaded', start, {once:true});
window.addEventListener('focus', schedule);
window.addEventListener('blur', schedule);
setInterval(snapshot, 4000);
ipcRenderer.on('liluc:web-action', (_, {key, action} = {}) => {
  if (!allowed() || typeof key !== 'string') return;
  const n = card();
  if (!n || n.dataset.desktopAlertKey !== key) return;
  const b = action === 'chat' ? n.querySelector('.chat646-action') :
    action === 'dismiss' ? n.querySelector('.chat646-close') : null;
  if (b instanceof HTMLButtonElement) b.click();
  schedule();
});
