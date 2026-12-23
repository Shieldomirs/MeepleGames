// Всё общение с Telegram. В обычном браузере работает то же самое, только без его кнопок и вибрации.
// Память вкладки. Во встроенных окнах браузер может её запретить, тогда просто живём без неё.
export const tab = { get(k) { try { return sessionStorage.getItem(k); } catch { return null; } }, set(k, v) { try { sessionStorage.setItem(k, v); } catch { /* не страшно */ } } };
const inside = /tgWebApp/.test(location.hash + location.search) || !!window.TelegramWebviewProxy || !!tab.get('__telegram__initParams');
let app = null;

const script = (src, ms) => new Promise((done) => { const s = document.createElement('script'); s.src = src; s.onload = s.onerror = done; setTimeout(done, ms); document.head.append(s); });
const has = (v) => app?.isVersionAtLeast(v);

export async function start() {
  if (inside) { await script('https://telegram.org/js/telegram-web-app.js', 4000); app = window.Telegram?.WebApp?.platform !== 'unknown' ? window.Telegram?.WebApp || null : null; }
  if (!app) return;
  app.ready(); app.expand(); paint(); app.onEvent('themeChanged', paint);
  if (has('7.7')) app.disableVerticalSwipes();
  document.documentElement.classList.add('tg');
}
function paint() {
  document.documentElement.dataset.theme = app.colorScheme;
  const bg = app.colorScheme === 'dark' ? '#171513' : '#fff9f0';
  if (has('6.1')) { app.setHeaderColor(has('6.9') ? bg : 'bg_color'); app.setBackgroundColor(bg); }
}

export const inTelegram = () => !!app;
export const startParam = () => app?.initDataUnsafe?.start_param || new URLSearchParams(location.search).get('startapp') || new URLSearchParams(location.search).get('tgWebAppStartParam') || '';
export const buzz = (kind = 'light') => { if (has('6.1')) kind === 'ok' ? app.HapticFeedback.notificationOccurred('success') : kind === 'pick' ? app.HapticFeedback.selectionChanged() : app.HapticFeedback.impactOccurred(kind); };

let backFn = null;
export function backButton(fn) {
  if (!has('6.1')) return;
  if (backFn) app.BackButton.offClick(backFn);
  backFn = fn; if (fn) { app.BackButton.onClick(fn); app.BackButton.show(); } else app.BackButton.hide();
}

export function open(url) {
  if (app && /^https:\/\/t\.me\//.test(url)) app.openTelegramLink(url); else if (app) app.openLink(url); else window.open(url, '_blank', 'noopener');
}

export async function share(text, url) {
  if (app) { app.openTelegramLink(`https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`); return 'sent'; }
  if (navigator.share && matchMedia('(pointer: coarse)').matches) { try { await navigator.share({ text, url }); return 'sent'; } catch (e) { if (e.name === 'AbortError') return 'cancel'; } }
  try { await navigator.clipboard.writeText(`${text}\n${url}`); return 'copied'; } catch { return 'failed'; }
}

// Память: облако Telegram, чтобы вечера были и на телефоне, и на компьютере. Копия всегда лежит на устройстве.
const local = { get(k) { try { return localStorage.getItem(`mg_${k}`); } catch { return null; } }, set(k, v) { try { localStorage.setItem(`mg_${k}`, v); return true; } catch { return false; } } };
export async function read(key, fallback) {
  let raw = null;
  if (has('6.9')) raw = await new Promise((done) => { app.CloudStorage.getItem(key, (err, v) => done(err ? null : v)); setTimeout(() => done(null), 2500); });
  raw = raw || local.get(key);
  try { return raw ? JSON.parse(raw) : fallback; } catch { return fallback; }
}
export function write(key, value) {
  const raw = JSON.stringify(value), kept = local.set(key, raw);
  if (!has('6.9')) return Promise.resolve(kept);
  return new Promise((done) => { app.CloudStorage.setItem(key, raw, (err) => done(!err || kept)); setTimeout(() => done(kept), 3000); });
}
