'use strict';
// All notification identity remains in memory. An invalid or empty snapshot clears it.
const WEB_URL = 'https://djeducyr-tech.github.io/liluc-stock/pruebas-v63/?desktop-companion=1&control=1';
function isTrusted(url) {
  try {
    const u = new URL(url);
    return u.protocol === 'https:' && u.hostname === 'djeducyr-tech.github.io' &&
      !u.port && !u.username && !u.password &&
      ['/liluc-stock/pruebas-v63/', '/liluc-stock/pruebas-v63/index.html'].includes(u.pathname);
  } catch { return false; }
}
function normalize(value) {
  if (!value || typeof value !== 'object' || value.visible !== true) return null;
  if (typeof value.key !== 'string' || value.key.length < 1 || value.key.length > 4096 ||
      !/^[a-zA-Z0-9:|_-]+$/.test(value.key)) return null;
  const name = typeof value.name === 'string' ? value.name.replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g, ' ').trim().slice(0, 100) : '';
  return {key: value.key, name: name || 'Operario', urgent: value.urgent === true};
}
class AlertState {
  constructor() { this.alert = null; this.dismissed = null; this.updatedAt = 0; }
  receive(snapshot, now = Date.now()) {
    const next = normalize(snapshot);
    if (!next) { this.alert = null; this.dismissed = null; this.updatedAt = now; return; }
    if (!this.alert || this.alert.key !== next.key) this.dismissed = null;
    this.alert = next; this.updatedAt = now;
  }
  dismiss() { if (this.alert) this.dismissed = this.alert.key; }
  candidate({focused = false, paused = false, locked = false, now = Date.now()} = {}) {
    return this.alert && !focused && !paused && !locked && this.dismissed !== this.alert.key &&
      now - this.updatedAt < 20000 ? this.alert : null;
  }
  clear() { this.receive(null); }
}
module.exports = {WEB_URL, isTrusted, normalize, AlertState};
