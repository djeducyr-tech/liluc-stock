'use strict';
const {contextBridge, ipcRenderer} = require('electron');
// Only two fixed actions and a sanitized display snapshot; no privileged API.
contextBridge.exposeInMainWorld('lilucToast', {
  onData(fn) { if (typeof fn === 'function') ipcRenderer.on('liluc:toast-data', (_e, data) => fn(data)); },
  chat() { ipcRenderer.send('liluc:toast-action', 'chat'); },
  dismiss() { ipcRenderer.send('liluc:toast-action', 'dismiss'); }
});
