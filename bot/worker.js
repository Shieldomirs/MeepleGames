// Ответы бота в чате: приветствие и кнопка, которая открывает приложение.
// Живёт на Cloudflare Workers, бесплатного тарифа хватает. Приложение работает и без него.
// Токен бота здесь не нужен. В панели Cloudflare задаются HOOK_SECRET (секрет, любая длинная строка) и APP_URL (адрес приложения).

const HELLO = 'Привет! Я соберу вам вечер из настольных игр.\n\nСкажите, сколько вас и сколько есть времени, а я подберу игры для разогрева, основную и финальную.';

export function answer(update, appUrl) {
  const m = update.message; if (!m?.text || m.chat.type !== 'private') return null;
  const [command, payload = ''] = m.text.trim().split(/\s+/);
  const start = command.split('@')[0] === '/start' && /^[\w-]{1,512}$/.test(payload) ? payload : '';
  const url = appUrl + (start ? `?startapp=${start}` : '');
  const [text, button] = start.startsWith('e_') ? ['Вас зовут играть! Посмотрите, что будет на столе.', 'Открыть вечер'] : start.startsWith('g_') ? ['Вам советуют игру.', 'Посмотреть игру'] : [HELLO, 'Подобрать игры'];
  return { method: 'sendMessage', chat_id: m.chat.id, text, reply_markup: { inline_keyboard: [[{ text: button, web_app: { url } }]] } };
}

export default {
  async fetch(request, env) {
    if (request.method !== 'POST') return new Response('Meeple Games');
    if (!env.HOOK_SECRET || request.headers.get('X-Telegram-Bot-Api-Secret-Token') !== env.HOOK_SECRET) return new Response('нет доступа', { status: 403 });
    // Ответ уходит прямо в теле: Telegram сам выполнит sendMessage, отдельный запрос с токеном не нужен.
    const reply = answer(await request.json().catch(() => ({})), env.APP_URL);
    return reply ? Response.json(reply) : new Response('ok');
  },
};
