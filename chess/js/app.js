/* Ход конём — интерфейс */
{
'use strict';
const $ = id => document.getElementById(id);
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* хранилище недоступно */ } }
};
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/* ---------- Соперники ---------- */
const BOTS = [
  { id: 'mila', name: 'Мила', elo: 400, tag: 'Новичок', fav: 'Своя система',
    sig: 'a2a4 e7e5 h2h4 d7d5 a1a3',
    about: 'Учится второй месяц. Любит ходить пешками с краю и радуется каждому взятию.',
    prof: { depth: 1, temp: 260, blunder: .3 },
    av: { bg: '#ffb3c1', skin: '#f5cfb0', hair: '#8a4a25', style: 'pigtails', shirt: '#ffffff', blush: 1 },
    say: { hello: ['Привет! Я буду белыми… ой, или чёрными? Давай играть!', 'Ура, партия! Только не обижай моих коников.'],
      oops: ['Ого, я что-то съела? Это можно было?', 'Кажется, мне повезло!'], good: ['Ой-ой-ой, куда делась моя фигура?', 'Так нечестно… ладно, честно.'],
      win: ['Я выиграла?! Надо рассказать маме!'], lose: ['Ты очень хорошо играешь! Научишь меня?'], draw: ['Ничья — это как дружба, да?'] } },
  { id: 'boris', name: 'Борис', elo: 750, tag: 'Дворовый боец', fav: 'Ранний выход ферзя',
    sig: 'e2e4 e7e5 d1h5 b8c6 f1c4 g7g6',
    about: 'Двадцать лет играет на скамейке у подъезда. Выводит ферзя с первых ходов и идёт напролом.',
    prof: { depth: 2, temp: 120, blunder: .13, aggr: 1.6 },
    av: { bg: '#ffb347', skin: '#e9b38c', hair: '#3a3a3a', style: 'cap', shirt: '#2f5aa8', acc: 'mustache' },
    say: { hello: ['Ну, давай, расставляй. Только без этих ваших теорий.', 'Садись. У нас во дворе так: проиграл — уступи место.'],
      oops: ['Хо! Зевнул, браток!', 'Вот это я понимаю — подарок!'], good: ['Хитро… Ну ничего, у меня ферзь ещё жив.', 'Это ты где такому научился?'],
      win: ['Двор не проведёшь! Ещё партию?'], lose: ['Повезло тебе. Завтра реванш, на том же месте.'], draw: ['Ничья. Ну, по-соседски.'] } },
  { id: 'anya', name: 'Аня', elo: 1050, tag: 'Шахматный кружок', fav: 'Итальянская партия',
    sig: 'e2e4 e7e5 g1f3 b8c6 f1c4 f8c5',
    about: 'Ходит в кружок по вторникам и четвергам. Знает дебюты, развивает фигуры, но иногда спешит.',
    prof: { depth: 2, temp: 45, blunder: .05, book: true },
    av: { bg: '#8fd0e0', skin: '#f2c8a8', hair: '#c4843a', style: 'ponytail', shirt: '#e0402a' },
    say: { hello: ['Привет! Нас учили: сначала центр, потом фигуры, потом рокировка.', 'Давай! Я как раз выучила новый дебют.'],
      oops: ['Ой, а это же просто висит!', 'Тренер говорил — всегда проверяй взятия.'], good: ['Хм, я этого не посчитала…', 'Красиво! Запишу эту комбинацию.'],
      win: ['Ура! Покажу партию на занятии.'], lose: ['Здорово сыграно. Буду тренировать тактику.'], draw: ['Ничья — тоже неплохо!'] } },
  { id: 'lev', name: 'Лев Аркадьевич', elo: 1350, tag: 'Позиционный профессор', fav: 'Отказанный ферзевый гамбит',
    sig: 'd2d4 d7d5 c2c4 e7e6 b1c3 g8f6 c1g5 f8e7',
    about: 'Преподаёт математику. Не торопится, укрепляет позицию и терпеливо ждёт вашей ошибки.',
    prof: { depth: 3, temp: 26, blunder: .02, aggr: -.6, book: true },
    av: { bg: '#d8d0bb', skin: '#efc9a8', hair: '#e9e9e9', style: 'bald', shirt: '#5b4636', acc: 'glasses' },
    say: { hello: ['Добрый вечер. Позиция — как уравнение: спешка её не решит.', 'Прошу. Посмотрим, как вы распоряжаетесь пространством.'],
      oops: ['Позвольте, но это же грубая ошибка.', 'Неосторожно. Запишем в минус.'], good: ['Изящно. Признаю, недооценил.', 'Любопытный ход. Очень любопытный.'],
      win: ['Терпение — главная фигура на доске.'], lose: ['Браво. Безупречная логика.'], draw: ['Равновесие. Математически справедливо.'] } },
  { id: 'zarina', name: 'Зарина', elo: 1650, tag: 'Гамбиты и жертвы', fav: 'Королевский гамбит',
    sig: 'e2e4 e7e5 f2f4 e5f4 g1f3 g7g5',
    about: 'Чемпионка города по блицу. Отдаёт пешки ради инициативы и всегда идёт на короля.',
    prof: { depth: 4, temp: 14, blunder: .01, aggr: 2.4, book: true },
    av: { bg: '#e8452f', skin: '#d9a07a', hair: '#151515', style: 'long', shirt: '#151515', acc: 'earring' },
    say: { hello: ['Пешки — это топливо. Готов к атаке?', 'Предупреждаю: я не защищаюсь, я нападаю.'],
      oops: ['Спасибо! Атака сама себя не проведёт.', 'Ошибка. Теперь держись.'], good: ['Неплохая защита. Но я ещё не закончила.', 'Ладно, этот раунд твой.'],
      win: ['Король под ударом — партия окончена.'], lose: ['Сильно. Обычно атакую я.'], draw: ['Ничья? Скучно, но честно.'] } },
  { id: 'viktor', name: 'Виктор', elo: 1950, tag: 'Мастер спорта', fav: 'Сицилианская, вариант Найдорфа',
    sig: 'e2e4 c7c5 g1f3 d7d6 d2d4 c5d4 f3d4 g8f6 b1c3 a7a6',
    about: 'Играет в клубных турнирах с детства. Считает варианты быстро и точно, ошибается редко.',
    prof: { ms: 900, maxDepth: 5, temp: 0, book: true },
    av: { bg: '#3d6fa5', skin: '#eabd98', hair: '#5a3a22', style: 'short', shirt: '#f4f1ea', acc: 'beard' },
    say: { hello: ['Добрый день. Хорошей партии.', 'Начнём. Играем на результат.'],
      oops: ['Неточность. Я этим воспользуюсь.', 'Это стоит фигуры.'], good: ['Сильный ход.', 'Хорошо видите доску.'],
      win: ['Спасибо за партию. Разберите эндшпиль.'], lose: ['Поздравляю. Заслуженная победа.'], draw: ['Ничья. Справедливый итог.'] } },
  { id: 'tamara', name: 'Тамара Ильинична', elo: 2200, tag: 'Заслуженный тренер', fav: 'Испанская партия',
    sig: 'e2e4 e7e5 g1f3 b8c6 f1b5 a7a6 b5a4 g8f6 e1g1',
    about: 'Тридцать лет ведёт шахматную школу. Наказывает за каждую неточность, но объясняет почему.',
    prof: { ms: 1800, maxDepth: 9, temp: 0, book: true },
    av: { bg: '#2f6b4a', skin: '#f0caa9', hair: '#bdbdbd', style: 'bun', shirt: '#7d2131', acc: 'glasses' },
    say: { hello: ['Садитесь ровно. Думайте над каждым ходом.', 'Ну-ка, покажите, чему научились.'],
      oops: ['Слон висит, голубчик. Смотрим внимательнее.', 'Сначала проверьте шахи и взятия.'], good: ['Вот! Так и надо играть.', 'Умница. Хороший план.'],
      win: ['Для начала неплохо. Разберём ошибки.'], lose: ['Ученик превзошёл учителя. Горжусь.'], draw: ['Ничья с тренером — это уже результат.'] } },
  { id: 'monolit', name: 'Монолит', elo: 2500, tag: 'Машина', fav: 'Защита Нимцовича',
    sig: 'd2d4 g8f6 c2c4 e7e6 b1c3 f8b4',
    about: 'Шахматный движок на полной мощности: перебирает миллионы позиций. Без эмоций и без пощады.',
    prof: { ms: 3800, temp: 0, book: true },
    av: { machine: true, bg: '#121512' },
    say: { hello: ['ИНИЦИАЛИЗАЦИЯ. ПАРТИЯ НАЧАТА.', 'ГОТОВ. ВЕРОЯТНОСТЬ ВАШЕЙ ПОБЕДЫ НИЗКАЯ.'],
      oops: ['ОШИБКА ОБНАРУЖЕНА. ОЦЕНКА ИЗМЕНЕНА.', 'ПРЕИМУЩЕСТВО ЗАФИКСИРОВАНО.'], good: ['НЕОЖИДАННО. ПЕРЕСЧЁТ.', 'ЛЮБОПЫТНО.'],
      win: ['МАТ. КОНЕЦ ВЫЧИСЛЕНИЙ.'], lose: ['ПОРАЖЕНИЕ. ЭТО… НЕВОЗМОЖНО.'], draw: ['РАВНОВЕСИЕ. ПАРТИЯ ЗАВЕРШЕНА.'] } }
];
const botById = id => BOTS.find(b => b.id === id) || BOTS[2];

/* Портрет соперника: геометрия, без растровых картинок */
function avatar(a) {
  if (a.machine) return `<svg viewBox="0 0 100 100"><rect width="100" height="100" fill="${a.bg}"/>
    <g stroke="#2a302a" stroke-width="1">${[20, 40, 60, 80].map(v => `<path d="M${v} 0V100M0 ${v}H100"/>`).join('')}</g>
    <path d="M34 100V26L50 18L66 26V100Z" fill="#1f2a22"/><path d="M50 18L66 26V100H50Z" fill="#0a0d0b"/>
    <rect x="38" y="44" width="24" height="5" rx="2" fill="#ff5c40"/><rect x="38" y="44" width="24" height="5" rx="2" fill="#ff5c40" opacity=".35" transform="translate(0 1) scale(1 1.6)" transform-origin="50 46"/></svg>`;
  const s = a.skin, h = a.hair;
  const back = {
    long: `<path d="M27 46Q27 20 50 20Q73 20 73 46V86H27Z" fill="${h}"/>`,
    ponytail: `<path d="M68 34Q86 40 80 72Q76 60 68 52Z" fill="${h}"/>`,
    pigtails: `<circle cx="26" cy="50" r="9" fill="${h}"/><circle cx="74" cy="50" r="9" fill="${h}"/>`,
    bun: `<circle cx="50" cy="20" r="10" fill="${h}"/>`
  }[a.style] || '';
  const top = {
    bald: `<path d="M30 46Q29 36 34 34V48Z M70 46Q71 36 66 34V48Z" fill="${h}"/>`,
    cap: `<path d="M29 40Q29 20 50 20Q71 20 71 40Z" fill="${a.shirt}"/><path d="M50 37H82Q80 42 70 42H50Z" fill="${a.shirt}"/><path d="M29 40H71" stroke="rgba(0,0,0,.25)" stroke-width="2"/>`,
    short: `<path d="M30 44Q28 22 50 22Q72 22 70 44Q66 32 52 32Q38 32 30 44Z" fill="${h}"/>`,
    long: `<path d="M30 46Q30 22 50 22Q70 22 70 46Q62 30 46 31Q36 34 30 46Z" fill="${h}"/>`,
    ponytail: `<path d="M30 44Q30 22 50 22Q70 22 70 44Q64 30 50 30Q36 30 30 44Z" fill="${h}"/>`,
    pigtails: `<path d="M30 46Q30 22 50 22Q70 22 70 46Q60 30 50 34Q40 30 30 46Z" fill="${h}"/>`,
    bun: `<path d="M30 44Q30 24 50 24Q70 24 70 44Q64 31 50 31Q36 31 30 44Z" fill="${h}"/>`
  }[a.style] || '';
  const acc = {
    glasses: `<g fill="none" stroke="#1a1a1a" stroke-width="2.2"><circle cx="42" cy="48" r="6"/><circle cx="58" cy="48" r="6"/><path d="M48 48H52"/></g>`,
    mustache: `<path d="M41 60Q50 55 59 60Q54 63 50 61Q46 63 41 60Z" fill="#3a3a3a"/>`,
    beard: `<path d="M32 50Q33 74 50 76Q67 74 68 50Q64 62 58 62H42Q36 62 32 50Z" fill="${h}"/>`,
    earring: `<circle cx="31" cy="58" r="2.6" fill="#f2c14e"/>`
  }[a.acc] || '';
  return `<svg viewBox="0 0 100 100"><rect width="100" height="100" fill="${a.bg}"/>${back}
    <path d="M14 100Q16 76 50 74Q84 76 86 100Z" fill="${a.shirt}"/><path d="M44 62H56V76Q50 80 44 76Z" fill="${s}" style="filter:brightness(.9)"/>
    <ellipse cx="50" cy="48" rx="19" ry="22" fill="${s}"/>
    ${a.blush ? '<circle cx="39" cy="56" r="4" fill="#ff8fa3" opacity=".5"/><circle cx="61" cy="56" r="4" fill="#ff8fa3" opacity=".5"/>' : ''}
    <circle cx="42.5" cy="48" r="2.3" fill="#1a1a1a"/><circle cx="57.5" cy="48" r="2.3" fill="#1a1a1a"/>
    <path d="M44 59Q50 63 56 59" fill="none" stroke="#1a1a1a" stroke-width="2" stroke-linecap="round"/>${top}${acc}</svg>`;
}
const ME_AV = `<svg viewBox="0 0 100 100"><rect width="100" height="100" fill="#1d4d35"/><g transform="translate(14 10) scale(.72)">
  <path d="${HKPieces.SHAPES.n.body[0]}" fill="#f4efe3"/><path d="${HKPieces.COLLAR}" fill="#f4efe3"/><path d="${HKPieces.BASE}" fill="#f4efe3"/></g></svg>`;

/* ---------- Дебюты ---------- */
const OPENINGS = [
  ['e2e4', 'Королевская пешка'], ['d2d4', 'Ферзевая пешка'], ['c2c4', 'Английское начало'], ['g1f3', 'Дебют Рети'],
  ['e2e4 e7e5', 'Открытая игра'], ['e2e4 c7c5', 'Сицилианская защита'], ['e2e4 e7e6', 'Французская защита'],
  ['e2e4 c7c6', 'Защита Каро — Канн'], ['e2e4 d7d5', 'Скандинавская защита'], ['e2e4 g7g6', 'Современная защита'],
  ['e2e4 d7d6', 'Защита Пирца — Уфимцева'], ['e2e4 g8f6', 'Защита Алехина'],
  ['e2e4 e7e5 g1f3 b8c6 f1b5', 'Испанская партия'], ['e2e4 e7e5 g1f3 b8c6 f1c4', 'Итальянская партия'],
  ['e2e4 e7e5 g1f3 b8c6 f1c4 g8f6', 'Защита двух коней'], ['e2e4 e7e5 g1f3 b8c6 d2d4', 'Шотландская партия'],
  ['e2e4 e7e5 g1f3 g8f6', 'Русская партия'], ['e2e4 e7e5 f2f4', 'Королевский гамбит'], ['e2e4 e7e5 b1c3', 'Венская партия'],
  ['e2e4 e7e5 d1h5', 'Ранний выход ферзя'], ['e2e4 e7e5 g1f3 d7d6', 'Защита Филидора'],
  ['e2e4 c7c5 g1f3 d7d6 d2d4 c5d4 f3d4 g8f6 b1c3 a7a6', 'Сицилианская, вариант Найдорфа'],
  ['e2e4 c7c5 g1f3 b8c6 d2d4 c5d4 f3d4 g7g6', 'Сицилианская, ускоренный дракон'], ['e2e4 c7c5 b1c3', 'Сицилианская, закрытый вариант'],
  ['e2e4 c7c6 d2d4 d7d5 e4e5', 'Каро — Канн, система с e5'], ['e2e4 e7e6 d2d4 d7d5 e4e5', 'Французская, система с e5'],
  ['d2d4 d7d5', 'Ферзевый дебют'], ['d2d4 d7d5 c2c4', 'Ферзевый гамбит'], ['d2d4 d7d5 c2c4 e7e6', 'Отказанный ферзевый гамбит'],
  ['d2d4 d7d5 c2c4 c7c6', 'Славянская защита'], ['d2d4 d7d5 c2c4 d5c4', 'Принятый ферзевый гамбит'],
  ['d2d4 d7d5 g1f3 g8f6 c1f4', 'Лондонская система'], ['d2d4 d7d5 c1f4', 'Лондонская система'], ['d2d4 g8f6', 'Индийская защита'],
  ['d2d4 g8f6 c2c4 g7g6', 'Староиндийская защита'], ['d2d4 g8f6 c2c4 g7g6 b1c3 d7d5', 'Защита Грюнфельда'],
  ['d2d4 g8f6 c2c4 e7e6 b1c3 f8b4', 'Защита Нимцовича'], ['d2d4 g8f6 c2c4 e7e6 g1f3 b7b6', 'Новоиндийская защита'],
  ['d2d4 g8f6 c2c4 c7c5 d4d5 b7b5', 'Волжский гамбит'], ['d2d4 f7f5', 'Голландская защита'], ['c2c4 e7e5', 'Английское начало, обратная сицилианская']
].map(([l, n]) => [l.split(' '), n]);
function openingName(moves) {
  let best = '';
  for (const [line, name] of OPENINGS) {
    if (line.length > moves.length) continue;
    if (line.every((m, i) => moves[i] === m) && line.length >= (best ? best.len : 0)) best = { name, len: line.length };
  }
  return best ? best.name : '';
}

/* ---------- Состояние ---------- */
const TCS = { none: null, '3+2': { base: 180000, inc: 2000 }, '10+0': { base: 600000, inc: 0 }, '15+10': { base: 900000, inc: 10000 } };
let settings = Object.assign({ board: 'tournament', pieces: 'hk', coords: true, dots: true, sound: true, evalbar: false, premove: true }, store.get('hk.settings', {}));
let stats = store.get('hk.stats', {});
let ui = Object.assign({ bot: 'anya', color: 'w', tc: 'none', assist: true }, store.get('hk.ui', {}));
let game = null;        // текущая партия
let mode = 'lobby';     // lobby | game
let pos = new HK.Position();
let view = null;        // номер просматриваемого полухода или null (живая позиция)
let premove = null;     // предход: { from, to, uci }
let sel = -1, legalCache = null, hint = null, flipped = false, thinking = false, token = 0, lastEval = null;
let lastTick = 0, clockTimer = 0;

function save() {
  store.set('hk.ui', ui);
  store.set('hk.game', game);
}

/* ---------- Движок в отдельном потоке ---------- */
function makeClient() {
  let w = null, seq = 0;
  const wait = new Map();
  const local = () => { local.eng = local.eng || new HK.Engine(); return local.eng; };
  function runLocal(msg) {
    const p = new HK.Position();
    if (msg.type === 'review') return { data: HK.reviewGame(local(), msg.moves, { ms: Math.min(msg.ms || 150, 150) }) };
    for (const u of msg.moves) { const m = p.findUci(u); if (!m) break; p.make(m); }
    if (msg.type === 'new') return {};
    if (msg.type === 'bot') {
      const r = HK.botMove(local(), p, msg.moves, msg.prof);
      return { uci: r.move ? HK.toUci(r.move) : null, score: r.score, book: !!r.book };
    }
    const a = local().think(p, { ms: Math.min(msg.ms || 500, 700) });
    return { uci: a.move ? HK.toUci(a.move) : null, score: a.score, depth: a.depth, pv: a.pv, white: p.turn === HK.WHITE };
  }
  function fallback() {
    w = null;
    for (const [id, it] of wait) { wait.delete(id); setTimeout(() => it.res(runLocal(it.msg)), 20); }
  }
  function attach() {
    try {
      w = new Worker('js/worker.js');
      w.onmessage = e => {
        const it = wait.get(e.data.id);
        if (!it) return;
        if (e.data.type === 'progress') { if (it.prog) it.prog(e.data.done, e.data.total); return; }
        wait.delete(e.data.id); it.res(e.data);
      };
      w.onerror = fallback;
    } catch (e) { w = null; }
  }
  attach();
  return {
    ask(msg, prog) {
      return new Promise(res => {
        if (!w) { setTimeout(() => res(runLocal(msg)), 30); return; }
        const id = ++seq; wait.set(id, { msg, res, prog });
        w.postMessage(Object.assign({ id }, msg));
      });
    },
    reset() { if (w) { w.terminate(); wait.clear(); } attach(); }
  };
}
const botEng = makeClient(), anaEng = makeClient();
let revEng = null, reviewing = false, reviewProg = 0;

/* ---------- Оценка ходов ---------- */
const CLS = {
  brilliant: { n: 'Бриллиантовый', c: '#16a69f', g: '!!' },
  great: { n: 'Отличный', c: '#3c7fc4', g: '!' },
  best: { n: 'Лучший', c: '#5ea43a', g: 'star' },
  excellent: { n: 'Превосходный', c: '#79ad3f', g: 'thumb' },
  good: { n: 'Хороший', c: '#87a07c', g: 'check' },
  book: { n: 'Теоретический', c: '#a8835a', g: 'book' },
  forced: { n: 'Вынужденный', c: '#8b9198', g: 'arrow' },
  inaccuracy: { n: 'Неточность', c: '#e2ac1b', g: '?!' },
  mistake: { n: 'Ошибка', c: '#ec8a24', g: '?' },
  miss: { n: 'Упущенная возможность', c: '#e0566a', g: 'x' },
  blunder: { n: 'Зевок', c: '#cf3a2e', g: '??' }
};
const CLS_ORDER = ['brilliant', 'great', 'best', 'excellent', 'good', 'book', 'forced', 'inaccuracy', 'mistake', 'miss', 'blunder'];
const GLYPH = {
  star: '<path d="M12 4.8l2.1 4.5 4.9.6-3.6 3.3 1 4.9L12 15.7l-4.4 2.4 1-4.9L5 9.9l4.9-.6z" fill="#fff"/>',
  thumb: '<path d="M6.6 11h2.6v7H6.6zM10.4 18h5.3c.8 0 1.5-.6 1.7-1.3l1.1-4.3c.2-.9-.5-1.8-1.4-1.8h-3.3l.5-2.5c.2-.8-.4-1.6-1.2-1.7l-.4-.1-2.3 3.9z" fill="#fff"/>',
  check: '<path d="M7.4 12.4l3.1 3.1 6.1-6.5" fill="none" stroke="#fff" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round"/>',
  book: '<path d="M5.8 7.4c2.1-.7 4.2-.4 5.6.9v9.2c-1.4-1.1-3.5-1.3-5.6-.7zM18.2 7.4c-2.1-.7-4.2-.4-5.6.9v9.2c1.4-1.1 3.5-1.3 5.6-.7z" fill="#fff"/>',
  arrow: '<path d="M6.8 12h9M12.6 8.4l3.6 3.6-3.6 3.6" fill="none" stroke="#fff" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round"/>',
  x: '<path d="M8.4 8.4l7.2 7.2M15.6 8.4l-7.2 7.2" stroke="#fff" stroke-width="2.7" stroke-linecap="round"/>'
};
function badge(k, cls) {
  const c = CLS[k];
  const g = GLYPH[c.g] || `<text x="12" y="16.4" text-anchor="middle" font-size="${c.g.length > 1 ? 11.5 : 14}" font-weight="900" font-family="'HK Flex',Arial,sans-serif" letter-spacing="-.6" fill="#fff">${c.g}</text>`;
  return `<svg class="${cls || 'bd'}" viewBox="0 0 24 24" role="img" aria-label="${c.n}"><circle cx="12" cy="12" r="11" fill="${c.c}"/>${g}</svg>`;
}
const winPct = cp => cp >= HK.MATE - 200 ? 100 : cp <= -(HK.MATE - 200) ? 0 : 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * cp)) - 1);
const whiteEval = (rv, j) => (j % 2 === 0 ? rv.score[j] : -rv.score[j]);

/* Сколько материала сторона side может сразу потерять (самая уязвимая фигура) */
function hanging(p, side) {
  const V = HK.ATT_VAL;
  let worst = 0;
  for (let sq = 0; sq < 128; sq++) {
    if (sq & 0x88) { sq += 7; continue; }
    const pc = p.b[sq], t = pc & 7;
    if (!pc || (pc & 8) !== side || t === 1 || t === 6) continue;
    const a = p.minAttacker(sq, side ^ 8);
    if (!a) continue;
    const d = p.minAttacker(sq, side);
    const loss = d ? (a === 6 ? 0 : V[t] - V[a]) : V[t];
    if (loss > worst) worst = loss;
  }
  return worst;
}
/* Жертва: после хода под боем оказывается заметно больше материала, чем было */
function isSacrifice(p, m) {
  const to = HK.mTo(m), us = p.turn, V = HK.ATT_VAL;
  const capV = HK.mFlags(m) & HK.F_EP ? 1 : (p.b[to] ? V[p.b[to] & 7] : 0);
  const before = hanging(p, us);
  p.make(m);
  const after = p.legalMoves().length ? hanging(p, us) : 0;
  p.unmake();
  return after - capV - before >= 2;
}

function classify(rv, moves) {
  const N = moves.length, out = [], p = new HK.Position(), book = new Set();
  for (const l of HK.BOOK.concat(OPENINGS.map(o => o[0].join(' ')))) {
    const a = l.split(' ');
    for (let k = 1; k <= a.length; k++) book.add(a.slice(0, k).join(' '));
  }
  let inBook = true, prevCapTo = -1;
  for (let i = 0; i < N; i++) {
    const u = moves[i], m = p.findUci(u);
    if (!m) break;
    const wb = winPct(rv.score[i]), wa = winPct(-rv.score[i + 1]), loss = Math.max(0, wb - wa);
    const isBest = rv.best[i] === u || loss < 0.3;
    inBook = inBook && book.has(moves.slice(0, i + 1).join(' '));
    let k;
    if (inBook) k = 'book';
    else if (rv.legal[i] === 1) k = 'forced';
    else if (isBest) k = 'best';
    else if (loss < 2) k = 'excellent';
    else if (loss < 5) k = 'good';
    else if (loss < 10) k = 'inaccuracy';
    else if (loss < 20) k = 'mistake';
    else k = 'blunder';
    const to = HK.mTo(m), capture = !!(HK.mFlags(m) & HK.F_CAP);
    const recapture = capture && to === prevCapTo;
    if (k === 'best' && rv.second[i] != null && !recapture && wb > 5 && wb < 97 && wb - winPct(rv.second[i]) >= 18) k = 'great';
    if ((k === 'best' || k === 'great' || k === 'excellent') && wa >= 50 && wb < 97 && isSacrifice(p, m)) k = 'brilliant';
    if ((k === 'inaccuracy' || k === 'mistake' || k === 'blunder') && i > 0 && ['mistake', 'blunder', 'miss'].includes(out[i - 1].k) && wb >= 60 && wa >= 35) k = 'miss';
    const acc = k === 'book' || k === 'forced' ? null : Math.max(0, Math.min(100, 103.1668 * Math.exp(-0.04354 * loss) - 3.1669));
    let bestSan = '';
    if (rv.best[i] && rv.best[i] !== u) { const bm = p.findUci(rv.best[i]); if (bm) bestSan = p.san(bm); }
    out.push({ k, loss, acc, bestSan, best: rv.best[i] });
    prevCapTo = capture ? to : -1;
    p.make(m);
  }
  const side = w => {
    const list = out.filter((x, i) => (i % 2 === 0) === w), a = list.filter(x => x.acc != null);
    const cnt = {};
    for (const x of list) cnt[x.k] = (cnt[x.k] || 0) + 1;
    return { acc: a.length ? a.reduce((t, x) => t + x.acc, 0) / a.length : 100, cnt };
  };
  return { cls: out, white: side(true), black: side(false), score: rv.score };
}

function startReview() {
  if (!game || !game.result || reviewing) return;
  if (game.review) { goTo(0); return; }
  if (!game.moves.length) { toast('В партии нет ходов для разбора'); return; }
  reviewing = true; reviewProg = 0;
  const g = game, ms = Math.round(Math.max(110, Math.min(280, 22000 / (g.moves.length + 1))));
  revEng = revEng || makeClient();
  render();
  revEng.ask({ type: 'review', moves: g.moves.slice(), ms }, (d, t) => { reviewProg = d / t; drawReview(); }).then(r => {
    reviewing = false;
    if (game !== g) return;
    if (!r || !r.data) { toast('Не удалось разобрать партию'); render(); return; }
    g.review = classify(r.data, g.moves);
    save();
    view = null; goTo(0);
  });
}

function fmtEval(cp) {
  if (Math.abs(cp) >= HK.MATE - 1) return 'мат';
  if (Math.abs(cp) > HK.MATE - 200) return (cp > 0 ? '' : '−') + 'мат в ' + Math.ceil((HK.MATE - Math.abs(cp)) / 2);
  return (cp > 0 ? '+' : cp < 0 ? '−' : '') + (Math.abs(cp) / 100).toFixed(1);
}
const DESC = {
  brilliant: 'Жертва, которая работает: брать фигуру сопернику невыгодно.',
  great: 'Единственный ход, который держит позицию.',
  best: 'Лучший ход по мнению движка.',
  excellent: 'Почти так же силён, как лучший ход.',
  forced: 'Единственный возможный ход.'
};
function moveComment(n) {
  const rv = game.review;
  if (!rv) return '';
  if (n === 0) return `<div class="cmt"><p><b>Разбор готов</b><small>Листайте ходы стрелками или нажимайте на ход в записи и на график.</small></p></div>`;
  const c = rv.cls[n - 1];
  if (!c) return '';
  const san = game.sans[n - 1], num = Math.ceil(n / 2) + (n % 2 ? '. ' : '… ');
  const bot = botById(game.bot), mine = ((n - 1) % 2 === 0) === userWhite();
  let d = DESC[c.k] || '';
  if (c.k === 'book') d = 'Ход из дебютной теории' + (openingName(game.moves.slice(0, n)) ? ': ' + openingName(game.moves.slice(0, n)) : '') + '.';
  else if (c.k === 'good') d = 'Неплохо, но сильнее было ' + c.bestSan + '.';
  else if (c.k === 'miss') d = 'Соперник ошибся, но шанс упущен. Сильнее было ' + c.bestSan + '.';
  else if (c.bestSan && ['inaccuracy', 'mistake', 'blunder'].includes(c.k)) d = 'Лучше было ' + c.bestSan + '.';
  return `<div class="cmt">${badge(c.k)}<p><b>${esc(mine ? 'Вы' : bot.name)}: ${esc(num + san)} — ${CLS[c.k].n.toLowerCase()}</b><small>${esc(d)} Оценка: ${fmtEval(whiteEval(rv, n))}</small></p></div>`;
}

function drawReview() {
  const box = $('review'), tbl = $('reviewTable');
  if (mode !== 'game' || !game || !game.result || (!reviewing && !game.review)) { box.hidden = true; tbl.innerHTML = ''; $('speech').hidden = false; return; }
  box.hidden = false;
  if (reviewing) {
    const pct = Math.round(reviewProg * 100);
    box.innerHTML = `<div class="cmt"><p style="flex:1"><b>Движок разбирает партию… ${pct}%</b><small>Оцениваем каждый ход: от бриллиантовых до зевков.</small><span class="prog"><i style="width:${pct}%"></i></span></p></div>`;
    tbl.innerHTML = '';
    return;
  }
  $('speech').hidden = true;
  const rv = game.review, bot = botById(game.bot), uw = userWhite();
  const me = uw ? rv.white : rv.black, op = uw ? rv.black : rv.white, n = view == null ? game.moves.length : view;
  box.innerHTML = `<div class="acc"><div><span class="av">${ME_AV}</span><span><small>Точность · вы</small><b>${me.acc.toFixed(1)}</b></span></div>
    <div><span class="av">${avatar(bot.av)}</span><span><small>Точность · ${esc(bot.name.split(' ')[0])}</small><b>${op.acc.toFixed(1)}</b></span></div></div>
    <div class="graph" id="graph" title="График оценки: нажмите, чтобы перейти к ходу"><svg id="graphSvg"></svg></div>${moveComment(n)}`;
  drawGraph();
  tbl.innerHTML = `<table class="ctab"><thead><tr><th>Оценка ходов</th><th>Вы</th><th>${esc(bot.name.split(' ')[0])}</th></tr></thead><tbody>` +
    CLS_ORDER.map(k => { const a = me.cnt[k] || 0, b = op.cnt[k] || 0; return `<tr class="${a || b ? '' : 'zero'}"><td>${badge(k)}${CLS[k].n}</td><td>${a}</td><td>${b}</td></tr>`; }).join('') + '</tbody></table>';
}

function drawGraph() {
  const g = $('graph'), svg = $('graphSvg');
  if (!g || !svg || !game || !game.review) return;
  const rv = game.review, N = rv.score.length - 1, W = g.clientWidth, H = g.clientHeight;
  if (!W || !N) return;
  const X = j => j / N * W, Y = j => H * (1 - winPct(whiteEval(rv, j)) / 100);
  let line = '';
  for (let j = 0; j <= N; j++) line += (j ? 'L' : 'M') + X(j).toFixed(1) + ' ' + Y(j).toFixed(1);
  const n = view == null ? N : view;
  const dots = rv.cls.map((c, i) => ['brilliant', 'great', 'mistake', 'miss', 'blunder'].includes(c.k)
    ? `<circle cx="${X(i + 1).toFixed(1)}" cy="${Y(i + 1).toFixed(1)}" r="4" fill="${CLS[c.k].c}" stroke="#262a26" stroke-width="1.5"/>` : '').join('');
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.innerHTML = `<path d="${line}L${W} ${H}L0 ${H}Z" fill="#f2f0e8"/><path d="M0 ${H / 2}H${W}" stroke="#8a8f88" stroke-width="1" stroke-dasharray="3 4" opacity=".7"/>
    <path d="M${X(n)} 0V${H}" stroke="#3c9b62" stroke-width="2.5"/>${dots}`;
}

function drawMarks() {
  const el = $('marks');
  if (!el) return;
  const n = view == null ? (game ? game.moves.length : 0) : view;
  if (mode !== 'game' || !game || !game.review || n === 0 || !game.review.cls[n - 1]) { el.innerHTML = ''; return; }
  const u = game.moves[n - 1], [x, y] = xy(HK.parseSq(u.slice(2, 4)));
  el.innerHTML = `<i style="left:${(x + .84) * 12.5}%;top:${(y + .16) * 12.5}%">${badge(game.review.cls[n - 1].k)}</i>`;
}

/* ---------- Звук: синтез деревянного стука ---------- */
let actx = null;
function sound(kind) {
  if (!settings.sound) return;
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    if (actx.state === 'suspended') actx.resume();
    const t = actx.currentTime, out = actx.createGain();
    out.gain.value = .6; out.connect(actx.destination);
    const knock = (at, freq, vol, len) => {
      const n = Math.floor(actx.sampleRate * len), buf = actx.createBuffer(1, n, actx.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 4);
      const src = actx.createBufferSource(), bp = actx.createBiquadFilter(), g = actx.createGain();
      src.buffer = buf; bp.type = 'bandpass'; bp.frequency.value = freq; bp.Q.value = 2.2; g.gain.value = vol;
      src.connect(bp); bp.connect(g); g.connect(out); src.start(t + at);
      const o = actx.createOscillator(), og = actx.createGain();
      o.frequency.setValueAtTime(freq / 9, t + at); o.frequency.exponentialRampToValueAtTime(freq / 18, t + at + .08);
      og.gain.setValueAtTime(vol * .5, t + at); og.gain.exponentialRampToValueAtTime(.001, t + at + .09);
      o.connect(og); og.connect(out); o.start(t + at); o.stop(t + at + .1);
    };
    const tone = (at, f, len, vol) => {
      const o = actx.createOscillator(), g = actx.createGain();
      o.type = 'triangle'; o.frequency.value = f;
      g.gain.setValueAtTime(0, t + at); g.gain.linearRampToValueAtTime(vol, t + at + .01); g.gain.exponentialRampToValueAtTime(.001, t + at + len);
      o.connect(g); g.connect(out); o.start(t + at); o.stop(t + at + len + .02);
    };
    if (kind === 'move') knock(0, 1300, .9, .06);
    else if (kind === 'cap') { knock(0, 1900, 1.1, .05); knock(.035, 1100, .8, .07); }
    else if (kind === 'castle') { knock(0, 1300, .8, .05); knock(.09, 1200, .8, .05); }
    else if (kind === 'check') { knock(0, 1500, .9, .06); tone(.02, 988, .18, .12); }
    else if (kind === 'end') { [523, 659, 784].forEach((f, i) => tone(i * .09, f, .6, .1)); }
    else if (kind === 'low') tone(0, 1568, .12, .08);
  } catch (e) { /* звук недоступен */ }
}

/* ---------- Доска ---------- */
const board = $('board'), sqsEl = $('sqs'), hlEl = $('hl'), pcsEl = $('pcs'), arrowsEl = $('arrows'), promoEl = $('promo');
const pieceCss = document.createElement('style');
document.head.appendChild(pieceCss);
function applyPieceSet() {
  const set = HKPieces.SETS[settings.pieces] ? settings.pieces : 'hk';
  let css = '';
  for (const t of 'pnbrqk') for (const w of [1, 0]) css += `.pc-${w ? 'w' : 'b'}${t}{background-image:${HKPieces.uri(t, !!w, set)}}`;
  css += `.ic-w{background-image:${HKPieces.uri('k', true, set)}}.ic-b{background-image:${HKPieces.uri('k', false, set)}}`;
  const inner = (w, uid) => HKPieces.svg('k', w, uid, set).replace(/^<svg[^>]*>|<\/svg>$/g, '');
  css += `.ic-r{background-image:url("data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><clipPath id="c"><path d="M0 0H50V100H0Z"/></clipPath>' + inner(false, 'r') + '<g clip-path="url(#c)">' + inner(true, 'r2') + '</g></svg>')}")}`;
  pieceCss.textContent = css;
}
applyPieceSet();

const G = () => (mode === 'game' ? game : null);
const userWhite = () => (G() ? game.color === 'w' : ui.color !== 'b');
const isFlip = () => userWhite() === flipped;
function xy(sq) { const r = sq >> 4, c = sq & 7; return isFlip() ? [7 - c, 7 - r] : [c, r]; }
function sqAt(clientX, clientY) {
  const rc = board.getBoundingClientRect();
  let c = Math.floor((clientX - rc.left) / rc.width * 8), r = Math.floor((clientY - rc.top) / rc.height * 8);
  if (c < 0 || c > 7 || r < 0 || r > 7) return -1;
  if (isFlip()) { c = 7 - c; r = 7 - r; }
  return r * 16 + c;
}

function drawSquares() {
  let h = '';
  for (let dr = 0; dr < 8; dr++) for (let dc = 0; dc < 8; dc++) {
    const c = isFlip() ? 7 - dc : dc, r = isFlip() ? 7 - dr : dr;
    const dark = (r + c) & 1;
    h += `<i class="${dark ? 'd' : ''}" style="background-position:${dc / 7 * 100}% ${dr / 7 * 100}%">${dc === 0 ? `<u>${8 - r}</u>` : ''}${dr === 7 ? `<s>${'abcdefgh'[c]}</s>` : ''}</i>`;
  }
  sqsEl.innerHTML = h;
  const th = boardTheme();
  board.dataset.b = th.k;
  for (const [v, val] of [['--l', th.l], ['--d', th.d], ['--lc', th.lc || th.d], ['--dc', th.dc || th.l], ['--hl', th.hl || 'rgba(246,214,64,.5)'], ['--tl', th.tl || 'none'], ['--td', th.td || th.tl || 'none']]) board.style.setProperty(v, val);
  board.classList.toggle('nocoord', !settings.coords);
}

let pieceMap = new Map(); // sq -> element
function place(el, sq) { const [x, y] = xy(sq); el.style.transform = `translate(${x * 100}%,${y * 100}%)`; }
function pieceClass(p) { return 'pc pc-' + (p & 8 ? 'b' : 'w') + HK.LETTERS[p & 7]; }
function drawPieces(p, anim) {
  const old = pieceMap, next = new Map(), used = new Set();
  if (anim) {
    const moved = old.get(anim.from);
    if (moved) {
      const victim = old.get(anim.cap);
      if (victim && victim !== moved) { old.delete(anim.cap); victim.classList.add('fade'); setTimeout(() => victim.remove(), 220); }
      old.delete(anim.from); old.set(anim.to, moved);
      if (anim.rf != null && old.get(anim.rf)) { const rk = old.get(anim.rf); old.delete(anim.rf); old.set(anim.rt, rk); }
    }
  }
  for (let sq = 0; sq < 128; sq++) {
    if (sq & 0x88) { sq += 7; continue; }
    const pc = p.b[sq];
    if (!pc) continue;
    let el = old.get(sq);
    const cls = pieceClass(pc);
    if (el && !used.has(el)) { if (el.className !== cls) el.className = cls; }
    else { el = document.createElement('div'); el.className = cls; pcsEl.appendChild(el); }
    used.add(el); place(el, sq); next.set(sq, el);
  }
  for (const el of pcsEl.children) if (!used.has(el) && !el.classList.contains('fade')) el.remove();
  pieceMap = next;
}

function shownPos() {
  if (view == null || !G()) return G() ? pos : pos;
  const p = new HK.Position();
  for (let i = 0; i < view; i++) p.make(p.findUci(game.moves[i]));
  return p;
}
function lastMoveOf(n) {
  const list = G() ? game.moves : sigMoves();
  if (!n) return null;
  const u = list[n - 1];
  return { from: HK.parseSq(u.slice(0, 2)), to: HK.parseSq(u.slice(2, 4)) };
}
function sigMoves() { return botById(ui.bot).sig.split(' '); }

function drawHighlights(p) {
  let h = '';
  const box = (sq, cls) => { const [x, y] = xy(sq); return `<b class="${cls}" style="left:${x * 12.5}%;top:${y * 12.5}%"></b>`; };
  const n = G() ? (view == null ? game.moves.length : view) : sigMoves().length;
  const lm = lastMoveOf(n);
  if (lm) h += box(lm.from, 'last') + box(lm.to, 'last');
  if (p.inCheck()) h += box(p.kings[p.turn >> 3], 'chk');
  if (premove && view == null) h += box(premove.from, 'pre') + box(premove.to, 'pre');
  if (sel >= 0) {
    h += box(sel, isUserTurn() || !G() ? 'sel' : 'sel presel');
    if (settings.dots) {
      const tos = G() && !isUserTurn() ? premoveTargets(sel).map(t => [t, !!p.b[t]])
        : legalFrom(sel).map(m => [HK.mTo(m), !!(p.b[HK.mTo(m)] || (HK.mFlags(m) & HK.F_EP))]);
      for (const [to, cap] of tos) {
        if (h.indexOf(`data-t="${to}"`) >= 0) continue;
        h += box(to, cap ? 'ring' : 'dot').replace('<b ', `<b data-t="${to}" `);
      }
    }
  }
  hlEl.innerHTML = h;
  drawArrows();
}
function drawArrows() {
  if (!hint || (view != null && !hint.review)) { arrowsEl.innerHTML = ''; return; }
  const [x1, y1] = xy(hint.from), [x2, y2] = xy(hint.to);
  const ax = x1 + .5, ay = y1 + .5, bx = x2 + .5, by = y2 + .5, len = Math.hypot(bx - ax, by - ay);
  const ux = (bx - ax) / len, uy = (by - ay) / len, ex = bx - ux * .32, ey = by - uy * .32;
  const px = -uy * .22, py = ux * .22;
  arrowsEl.innerHTML = `<g fill="${hint.color}" stroke="${hint.color}" opacity=".82"><path d="M${ax + ux * .2} ${ay + uy * .2}L${ex} ${ey}" stroke-width=".17" stroke-linecap="round"/>
    <path d="M${bx - ux * .06} ${by - uy * .06}L${ex - ux * .1 + px} ${ey - uy * .1 + py}L${ex - ux * .1 - px} ${ey - uy * .1 - py}Z" stroke-width=".04" stroke-linejoin="round"/></g>`;
}

function legalFrom(sq) {
  if (!legalCache) legalCache = pos.legalMoves();
  return legalCache.filter(m => HK.mFrom(m) === sq);
}

/* ---------- Предход ----------
   Пока бот думает, можно заранее наметить ход. Клетки считаются по правилам
   движения фигуры: свои фигуры мешают, чужие — нет (соперник ещё может уйти). */
function canPremove() { return settings.premove && !!G() && !game.result && view == null && !isUserTurn(); }
function premoveTargets(sq) {
  const pc = pos.b[sq]; if (!pc) return [];
  const t = pc & 7, side = pc & 8;
  const own = s => !(s & 0x88) && pos.b[s] && (pos.b[s] & 8) === side;
  const out = [], add = s => { if (!(s & 0x88) && !own(s)) out.push(s); };
  const ray = dirs => { for (const d of dirs) for (let s = sq + d; !(s & 0x88); s += d) { if (own(s)) break; out.push(s); } };
  if (t === 1) {
    const f = side ? 16 : -16, start = side ? 1 : 6;
    if (!own(sq + f)) { add(sq + f); if ((sq >> 4) === start && !own(sq + 2 * f)) add(sq + 2 * f); }
    add(sq + f - 1); add(sq + f + 1);
  } else if (t === 2) for (const d of [-33, -31, -18, -14, 14, 18, 31, 33]) add(sq + d);
  else if (t === 3) ray([-17, -15, 15, 17]);
  else if (t === 4) ray([-16, -1, 1, 16]);
  else if (t === 5) ray([-17, -15, 15, 17, -16, -1, 1, 16]);
  else {
    for (const d of [-17, -16, -15, -1, 1, 15, 16, 17]) add(sq + d);
    const home = side ? 0x04 : 0x74;
    if (sq === home) {
      if ((pos.castle & (side ? 4 : 1)) && !own(home + 1) && !own(home + 2)) out.push(home + 2);
      if ((pos.castle & (side ? 8 : 2)) && !own(home - 1) && !own(home - 2) && !own(home - 3)) out.push(home - 2);
    }
  }
  return out;
}
function setPremove(from, to) {
  const pc = pos.b[from], last = (pc & 7) === 1 && ((to >> 4) === 0 || (to >> 4) === 7);
  premove = { from, to, uci: HK.sqName(from) + HK.sqName(to) + (last ? 'q' : '') };
  sel = -1;
  drawHighlights(shownPos());
}
function clearPremove() {
  if (!premove && sel < 0) return;
  premove = null; sel = -1;
  if (mode === 'game') drawHighlights(shownPos());
}
function playPremove() {
  const pm = premove; premove = null;
  if (!pos.findUci(pm.uci)) { drawHighlights(shownPos()); analyse(); return; }
  setTimeout(() => {
    if (!game || game.result || !isUserTurn() || view != null) return;
    if (!applyMove(pm.uci)) analyse();
  }, 90);
}

/* ---------- Отрисовка панелей ---------- */
function capsHtml(p, white) {
  // фигуры, которые взял игрок цвета white (то есть недостающие у соперника)
  const init = { 1: 8, 2: 2, 3: 2, 4: 2, 5: 1 }, have = { w: {}, b: {} };
  let mat = { w: 0, b: 0 };
  const V = { 1: 1, 2: 3, 3: 3, 4: 5, 5: 9 };
  for (let sq = 0; sq < 128; sq++) {
    if (sq & 0x88) { sq += 7; continue; }
    const pc = p.b[sq], t = pc & 7; if (!pc || t === 6) continue;
    const c = pc & 8 ? 'b' : 'w'; have[c][t] = (have[c][t] || 0) + 1; mat[c] += V[t];
  }
  const opp = white ? 'b' : 'w';
  let h = '', first = true;
  for (const t of [5, 4, 3, 2, 1]) {
    const miss = Math.max(0, init[t] - (have[opp][t] || 0));
    for (let i = 0; i < miss; i++) { h += `<i class="pc-${opp}${HK.LETTERS[t]}${first && i === 0 ? '' : i === 0 ? ' gap' : ''}"></i>`; }
    if (miss) first = false;
  }
  const diff = white ? mat.w - mat.b : mat.b - mat.w;
  if (diff > 0) h += `<em>+${diff}</em>`;
  return h;
}

function fmtClock(ms) {
  ms = Math.max(0, ms);
  if (ms < 20000) { const s = ms / 1000; return '0:' + (s < 10 ? '0' : '') + s.toFixed(1); }
  const t = Math.ceil(ms / 1000), m = Math.floor(t / 60), s = t % 60;
  return m + ':' + (s < 10 ? '0' : '') + s;
}

function drawBars(p) {
  const bot = botById(G() ? game.bot : ui.bot), uw = userWhite();
  $('oppAv').innerHTML = avatar(bot.av);
  $('oppName').innerHTML = `${esc(bot.name)} <small>≈ ${bot.elo}</small>`;
  $('meAv').innerHTML = ME_AV;
  const rec = stats[bot.id];
  $('meName').innerHTML = 'Вы' + (rec ? ` <small>+${rec.w} =${rec.d} −${rec.l}</small>` : '');
  $('oppCaps').innerHTML = capsHtml(p, !uw);
  $('meCaps').innerHTML = capsHtml(p, uw);
  $('think').classList.toggle('on', thinking);
  const tc = G() && game.clock;
  $('oppClock').hidden = $('meClock').hidden = !tc;
  if (tc) {
    const me = uw ? 'w' : 'b', op = uw ? 'b' : 'w', live = !game.result;
    const turn = pos.turn === HK.WHITE ? 'w' : 'b';
    for (const [el, side] of [[$('meClock'), me], [$('oppClock'), op]]) {
      el.textContent = fmtClock(game.clock[side]);
      el.classList.toggle('on', live && turn === side && game.moves.length > 0);
      el.classList.toggle('low', game.clock[side] < 20000);
    }
  }
}

function drawEval() {
  const on = !!G() && (settings.evalbar || !!game.result) && lastEval;
  const eb = $('evalbar');
  eb.classList.toggle('on', !!on);
  if (!on) return;
  let s = lastEval.white, txt;
  if (Math.abs(s) >= HK.MATE - 1) txt = '#';
  else if (Math.abs(s) > HK.MATE - 200) { txt = 'M' + Math.ceil((HK.MATE - Math.abs(s)) / 2); }
  else txt = (Math.abs(s) / 100).toFixed(1);
  const pct = Math.abs(s) > HK.MATE - 200 ? (s > 0 ? 100 : 0) : 50 + 50 * (2 / (1 + Math.exp(-s / 260)) - 1);
  eb.classList.toggle('flip', isFlip());
  eb.querySelector('i').style.height = pct + '%';
  const sp = eb.querySelector('span');
  sp.textContent = txt;
  const atBottom = (pct > 50) !== isFlip();
  sp.style.color = pct > 50 ? '#1b1d1a' : '#f4f2ea';
  sp.style.top = atBottom ? 'auto' : '4px'; sp.style.bottom = atBottom ? '4px' : 'auto';
}

function drawSheet() {
  const ol = $('moves');
  if (!game.sans.length) { ol.innerHTML = `<li><span class="empty">Ходов пока нет. ${userWhite() ? 'Белые начинают — ваш ход.' : 'Белыми ходит ' + esc(botById(game.bot).name) + '.'}</span></li>`; return; }
  const cur = view == null ? game.sans.length : view;
  let h = '';
  for (let i = 0; i < game.sans.length; i += 2) {
    const bd = j => (game.review && game.review.cls[j] ? badge(game.review.cls[j].k) : '');
    h += `<li><span>${i / 2 + 1}.</span><button data-i="${i + 1}" class="${cur === i + 1 ? 'cur' : ''}">${esc(game.sans[i])}${bd(i)}</button>` +
      (game.sans[i + 1] ? `<button data-i="${i + 2}" class="${cur === i + 2 ? 'cur' : ''}">${esc(game.sans[i + 1])}${bd(i + 1)}</button>` : '<span></span>') + '</li>';
  }
  ol.innerHTML = h;
  const c = ol.querySelector('.cur'), sh = $('sheet');
  if (c) { const top = c.offsetTop - sh.offsetTop; if (top < sh.scrollTop || top > sh.scrollTop + sh.clientHeight - 40) sh.scrollTop = top - sh.clientHeight / 2; }
  if (view == null) sh.scrollTop = sh.scrollHeight;
}

const ICONS = {
  hint: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/></svg>',
  undo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 14L4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-3"/></svg>',
  flip: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4v16M4 7l3-3 3 3M17 20V4M14 17l3 3 3-3"/></svg>',
  draw: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M5 9h14M5 15h14"/></svg>',
  flag: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 21V4M5 4h11l-2 4 2 4H5"/></svg>',
  again: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12a8 8 0 1 1-2.3-5.7M20 4v5h-5"/></svg>',
  copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/></svg>',
  people: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="9" cy="8" r="3.2"/><path d="M3.5 19c.6-3.3 2.8-5 5.5-5s4.9 1.7 5.5 5"/><circle cx="17" cy="9" r="2.4"/><path d="M16 14.2c2.4-.3 4.1 1.1 4.6 3.8"/></svg>'
};
function drawActs() {
  const over = !!game.result, myTurn = isUserTurn();
  let h;
  if (!over) {
    h = (game.assist ? `<button class="btn" id="aHint" ${myTurn && view == null ? '' : 'disabled'}>${ICONS.hint}Подсказка</button>
      <button class="btn" id="aUndo" ${game.moves.length && view == null && (game.moves.length > 1 || userWhite()) ? '' : 'disabled'}>${ICONS.undo}Отменить ход</button>` : '') +
      `<button class="btn" id="aFlip">${ICONS.flip}Перевернуть</button>
      <button class="btn" id="aDraw" ${myTurn && game.moves.length >= 10 ? '' : 'disabled'}>${ICONS.draw}Предложить ничью</button>
      <button class="btn danger" id="aResign" ${game.moves.length >= 1 ? '' : 'disabled'}>${ICONS.flag}Сдаться</button>`;
  } else {
    h = `<button class="btn primary" id="aAgain">${ICONS.again}Реванш</button>
      ${game.review ? '' : `<button class="btn live" id="aReview" ${reviewing ? 'disabled' : ''}>${ICONS.hint}${reviewing ? 'Идёт разбор…' : 'Разбор партии'}</button>`}
      <button class="btn" id="aLobby">${ICONS.people}Другой соперник</button>
      <button class="btn" id="aFlip">${ICONS.flip}Перевернуть</button>
      <button class="btn" id="aPgn">${ICONS.copy}Скопировать PGN</button>`;
  }
  $('acts').innerHTML = h;
}

const REASONS = { mate: 'мат', stalemate: 'пат', material: 'недостаточно материала', fifty: 'правило 50 ходов', repetition: 'троекратное повторение', time: 'время истекло', resign: 'сдача', agreed: 'по соглашению' };
function drawStatus() {
  const bot = botById(game.bot);
  let s;
  if (game.result) {
    const r = userResult();
    s = (r === 1 ? 'Победа' : r === 0 ? 'Поражение' : 'Ничья') + ' · ' + REASONS[game.result.reason];
  } else if (view != null) s = 'Просмотр позиции';
  else if (isUserTurn()) s = pos.inCheck() ? 'Шах! Ваш ход' : 'Ваш ход';
  else s = bot.name + ' думает';
  $('status').textContent = s;
  const shown = view == null ? game.moves.length : view;
  $('moveNo').textContent = game.moves.length ? 'ход ' + Math.max(1, Math.ceil(shown / 2)) : '';
  $('opening').textContent = openingName(game.moves) || ' ';
  $('nFirst').disabled = $('nPrev').disabled = shown === 0;
  $('nNext').disabled = $('nLast').disabled = view == null;
  $('nLast').classList.toggle('live', view != null);
}

function render(anim) {
  const p = shownPos();
  drawPieces(p, anim);
  drawHighlights(p);
  drawBars(p);
  if (mode === 'game' && game) { drawSheet(); drawActs(); drawStatus(); drawReview(); }
  drawMarks();
  drawEval();
}

/* ---------- Лобби ---------- */
function drawLobby() {
  $('roster').innerHTML = BOTS.map(b => {
    const r = stats[b.id];
    return `<button class="row${b.id === ui.bot ? ' on' : ''}" data-id="${b.id}" role="option" aria-selected="${b.id === ui.bot}">
      <span class="av">${avatar(b.av)}</span><span><b>${esc(b.name)}</b><small>${esc(b.tag)}${r ? ` · +${r.w} =${r.d} −${r.l}` : ''}</small></span>
      <span class="elo" title="Условный рейтинг">${b.elo}</span></button>`;
  }).join('');
  const b = botById(ui.bot);
  $('about').innerHTML = `${esc(b.about)} <br><small style="color:var(--mut);font-weight:600">На доске любимый дебют: ${esc(b.fav)}</small>`;
  for (const btn of $('segColor').children) btn.setAttribute('aria-pressed', btn.dataset.v === ui.color);
  for (const btn of $('segTc').children) btn.setAttribute('aria-pressed', btn.dataset.v === ui.tc);
  $('assist').checked = ui.assist;
  $('play').textContent = 'Играть с ' + instr(b);
  const saved = game && !game.result && game.moves.length ? game : null;
  $('resume').hidden = !saved;
  if (saved) {
    const sb = botById(saved.bot);
    $('resume').innerHTML = `<span class="av" style="width:40px;height:40px">${avatar(sb.av)}</span><span><b>Продолжить партию</b><small>${esc(sb.name)} · ход ${Math.ceil(saved.moves.length / 2) || 1}${saved.clock ? ' · ' + saved.tcKey : ''}</small></span>`;
  }
  // доска показывает подпись соперника
  const p = new HK.Position();
  for (const u of sigMoves()) p.make(p.findUci(u));
  drawSquares(); drawPieces(p); drawHighlights(p); drawBars(p);
  $('evalbar').classList.remove('on');
}
function instr(b) {
  const map = { 'Мила': 'Милой', 'Борис': 'Борисом', 'Аня': 'Аней', 'Лев Аркадьевич': 'Львом Аркадьевичем', 'Зарина': 'Зариной', 'Виктор': 'Виктором', 'Тамара Ильинична': 'Тамарой Ильиничной', 'Монолит': 'Монолитом' };
  return map[b.name] || b.name;
}

function showLobby() {
  mode = 'lobby'; sel = -1; hint = null; view = null; flipped = false; thinking = false; token++; premove = null;
  $('lobby').hidden = false; $('gamePanel').hidden = true; $('bLobby').hidden = true;
  document.body.classList.add('lobby'); window.scrollTo(0, 0);
  pieceMap.forEach(el => el.remove()); pieceMap = new Map();
  drawLobby();
}
function showGame() {
  mode = 'game';
  $('lobby').hidden = true; $('gamePanel').hidden = false; $('bLobby').hidden = false;
  document.body.classList.remove('lobby'); window.scrollTo(0, 0);
  pieceMap.forEach(el => el.remove()); pieceMap = new Map();
  drawSquares(); render();
}

/* ---------- Партия ---------- */
function isUserTurn() { return game && !game.result && (pos.turn === HK.WHITE) === userWhite(); }
function userResult() {
  const r = game.result.result;
  if (r === '1/2-1/2') return .5;
  return (r === '1-0') === userWhite() ? 1 : 0;
}
function say(kind) {
  const bot = botById(game.bot), list = bot.say[kind];
  if (!list) return;
  const line = list[Math.floor(Math.random() * list.length)];
  game.chat = line;
  $('speech').innerHTML = `<span class="av">${avatar(bot.av)}</span><p>${esc(line)}</p>`;
}

function newGame(botId, color, tcKey, assist) {
  token++;
  const c = color === 'r' ? (Math.random() < .5 ? 'w' : 'b') : color;
  const tc = TCS[tcKey];
  game = { id: Date.now(), bot: botId, color: c, tcKey, tc, assist, moves: [], sans: [], result: null,
    clock: tc ? { w: tc.base, b: tc.base } : null, takebacks: 0, hints: 0, botScore: null, date: new Date().toLocaleDateString('ru-RU'), chat: '' };
  pos = new HK.Position(); view = null; sel = -1; hint = null; flipped = false; legalCache = null; lastEval = null; premove = null;
  if (reviewing && revEng) { revEng.reset(); reviewing = false; }
  botEng.ask({ type: 'new', moves: [] });
  showGame();
  say('hello');
  save();
  if (c === 'b') botTurn();
  else analyse();
}

function applyMove(uci) {
  const m = pos.findUci(uci);
  if (!m) return false;
  const from = HK.mFrom(m), to = HK.mTo(m), fl = HK.mFlags(m);
  const anim = { from, to, cap: fl & HK.F_EP ? to + (pos.turn === HK.WHITE ? 16 : -16) : to };
  if (fl & HK.F_CASTLE) { const rr = to >> 4; if ((to & 7) === 6) { anim.rf = rr * 16 + 7; anim.rt = rr * 16 + 5; } else { anim.rf = rr * 16; anim.rt = rr * 16 + 3; } }
  const mover = pos.turn === HK.WHITE ? 'w' : 'b';
  const san = pos.san(m);
  pos.make(m);
  game.moves.push(uci); game.sans.push(san);
  if (game.clock && game.moves.length > 1) game.clock[mover] += game.tc.inc;
  lastTick = performance.now();
  sel = -1; hint = null; legalCache = null;
  const st = pos.status();
  sound(st ? 'end' : pos.inCheck() ? 'check' : fl & HK.F_CASTLE ? 'castle' : fl & HK.F_CAP ? 'cap' : 'move');
  if (view != null) { view = null; pieceMap.forEach(el => el.remove()); pieceMap = new Map(); render(); }
  else render(anim);
  if (st) { finish(st.result, st.reason); return true; }
  save();
  if (!isUserTurn()) botTurn(); else if (premove) playPremove(); else analyse();
  return true;
}

function botTurn() {
  if (!game || game.result) return;
  const my = ++token, bot = botById(game.bot), t0 = performance.now();
  thinking = true; drawBars(shownPos()); drawStatus(); drawActs();
  const prof = Object.assign({}, bot.prof);
  if (game.clock && prof.ms) {
    const left = game.clock[pos.turn === HK.WHITE ? 'w' : 'b'];
    prof.ms = Math.max(150, Math.min(prof.ms, left / 28 + game.tc.inc * .7));
  }
  botEng.ask({ type: 'bot', moves: game.moves.slice(), prof }).then(r => {
    if (my !== token || !game || game.result) return;
    const humanPause = prof.temp > 0 ? 500 + Math.random() * 900 : 250 + Math.random() * 350;
    const wait = Math.max(0, humanPause - (performance.now() - t0));
    setTimeout(() => {
      if (my !== token || !game || game.result) return;
      thinking = false;
      if (!r.uci) return;
      // реплики на ошибки и удачные ходы
      if (!r.book && game.botScore != null && game.moves.length > 6 && Math.abs(r.score) < HK.MATE - 200) {
        const d = r.score - game.botScore;
        if (d > 180 && Math.random() < .75) say('oops');
        else if (d < -180 && Math.random() < .75) say('good');
      }
      if (!r.book) game.botScore = r.score;
      applyMove(r.uci);
    }, wait);
  });
}

function analyse() {
  if (!game || !(settings.evalbar || game.result)) return;
  if (game.review && game.result) {
    const n = view == null ? game.moves.length : view, rv = game.review, c = rv.cls[n - 1];
    lastEval = { white: whiteEval(rv, n) };
    hint = null;
    if (c && c.best && !['best', 'great', 'brilliant', 'book', 'forced'].includes(c.k)) {
      hint = { from: HK.parseSq(c.best.slice(0, 2)), to: HK.parseSq(c.best.slice(2, 4)), color: '#4f9a34', review: true };
    }
    drawArrows(); drawEval();
    return;
  }
  const n = view == null ? game.moves.length : view, my = game.id + ':' + n;
  if (analyse.busy) anaEng.reset();   // прерываем устаревший расчёт
  analyse.key = my; analyse.busy = true;
  if (game.result) { hint = null; arrowsEl.innerHTML = ''; }
  anaEng.ask({ type: 'analyse', moves: game.moves.slice(0, n), ms: game.result ? 700 : 350 }).then(r => {
    if (analyse.key !== my || !game) return;
    analyse.busy = false;
    if (r.score == null) return;
    lastEval = { white: r.white ? r.score : -r.score, best: r.uci };
    if (game.result) {
      hint = r.uci ? { from: HK.parseSq(r.uci.slice(0, 2)), to: HK.parseSq(r.uci.slice(2, 4)), color: '#2b8a57', review: true } : null;
      drawArrows();
    }
    drawEval();
  });
}

function finish(result, reason) {
  token++; thinking = false; premove = null; sel = -1;
  game.result = { result, reason };
  const r = userResult(), bot = botById(game.bot);
  const s = stats[bot.id] || { w: 0, d: 0, l: 0 };
  if (r === 1) s.w++; else if (r === 0) s.l++; else s.d++;
  stats[bot.id] = s; store.set('hk.stats', stats);
  say(r === 1 ? 'lose' : r === 0 ? 'win' : 'draw');
  save(); render();
  analyse();
  setTimeout(() => showEnd(), 650);
}

function showEnd() {
  if (!game || !game.result) return;
  const r = userResult(), bot = botById(game.bot), s = stats[bot.id];
  const title = r === 1 ? 'Победа' : r === 0 ? 'Поражение' : 'Ничья';
  const score = r === 1 ? '1 : 0' : r === 0 ? '0 : 1' : '½ : ½';
  $('endDlg').innerHTML = `<div class="res"><span class="av">${avatar(bot.av)}</span><div><h2 id="endTitle">${title}</h2><p style="color:var(--mut);font-weight:600">${esc(cap(REASONS[game.result.reason]))} · ${esc(bot.name)}, ≈ ${bot.elo}</p></div></div>
    <div class="score">${score}</div>
    <p class="quote">${esc(game.chat)}</p>
    <dl class="facts"><div><dt>Ходов</dt><dd>${Math.ceil(game.moves.length / 2)}</dd></div><div><dt>Подсказок</dt><dd>${game.hints}</dd></div><div><dt>Общий счёт</dt><dd>+${s.w} =${s.d} −${s.l}</dd></div></dl>
    <div class="row2"><button class="go" id="eAgain">Реванш</button><button class="btn" id="eReview" style="min-height:56px">Разбор партии</button></div>
    <button class="btn" id="eLobby">Выбрать другого соперника</button>`;
  $('ovEnd').classList.add('on');
  $('eAgain').focus();
}
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);

function takeback() {
  if (!game || game.result || !game.assist || view != null) return;
  token++; thinking = false;
  let n = 1;
  if (isUserTurn()) n = 2;
  if (game.moves.length < n) return;
  game.moves.splice(-n); game.sans.splice(-n);
  if (!userWhite() && game.moves.length === 0) { /* бот снова сыграет первый ход */ }
  pos = new HK.Position();
  for (const u of game.moves) pos.make(pos.findUci(u));
  game.takebacks++; sel = -1; hint = null; legalCache = null; game.botScore = null; premove = null;
  pieceMap.forEach(el => el.remove()); pieceMap = new Map();
  render(); save();
  if (!isUserTurn()) botTurn(); else analyse();
}

function askHint() {
  if (!isUserTurn() || view != null) return;
  const my = game.moves.length;
  $('aHint') && ($('aHint').disabled = true);
  if (analyse.busy) { anaEng.reset(); analyse.busy = false; }
  anaEng.ask({ type: 'analyse', moves: game.moves.slice(), ms: 900 }).then(r => {
    if (!game || game.moves.length !== my || !r.uci) return;
    game.hints++;
    hint = { from: HK.parseSq(r.uci.slice(0, 2)), to: HK.parseSq(r.uci.slice(2, 4)), color: '#e0402a' };
    drawArrows(); drawActs();
    toast('Лучший ход по мнению движка — стрелкой на доске');
  });
}

function offerDraw() {
  if (!isUserTurn()) return;
  const my = game.moves.length;
  if (analyse.busy) { anaEng.reset(); analyse.busy = false; }
  anaEng.ask({ type: 'analyse', moves: game.moves.slice(), ms: 500 }).then(r => {
    if (!game || game.result || game.moves.length !== my) return;
    // оценка с точки зрения пользователя (он на ходу)
    const forBot = -r.score, bot = botById(game.bot);
    const accept = forBot < -120 || (Math.abs(forBot) <= 35 && game.moves.length >= 40) || (bot.prof.temp > 100 && forBot < 40);
    if (accept) finish('1/2-1/2', 'agreed');
    else { say(forBot > 150 ? 'oops' : 'good'); toast(bot.name + ' отклоняет ничью'); }
  });
}

function confirmDlg(title, text, yes, fn) {
  $('confirmDlg').innerHTML = `<h2>${esc(title)}</h2><p>${esc(text)}</p><div class="row2"><button class="btn" id="cNo" style="min-height:52px">Отмена</button><button class="go" id="cYes" style="min-height:52px">${esc(yes)}</button></div>`;
  $('ovConfirm').classList.add('on');
  $('cNo').onclick = () => $('ovConfirm').classList.remove('on');
  $('cYes').onclick = () => { $('ovConfirm').classList.remove('on'); fn(); };
  $('cYes').focus();
}

function pgn() {
  const bot = botById(game.bot), uw = userWhite();
  const d = new Date(game.id), date = d.getFullYear() + '.' + String(d.getMonth() + 1).padStart(2, '0') + '.' + String(d.getDate()).padStart(2, '0');
  const res = game.result ? game.result.result : '*';
  let body = '';
  game.sans.forEach((s, i) => { body += (i % 2 === 0 ? (i / 2 + 1) + '. ' : '') + s + ' '; });
  return `[Event "Ход конём"]\n[Date "${date}"]\n[White "${uw ? 'Вы' : bot.name}"]\n[Black "${uw ? bot.name : 'Вы'}"]\n[Result "${res}"]\n` +
    (openingName(game.moves) ? `[Opening "${openingName(game.moves)}"]\n` : '') + `\n${body}${res}\n`;
}
function copyPgn() {
  const text = pgn();
  const show = () => {
    $('confirmDlg').innerHTML = `<h2>Запись партии</h2><textarea class="pgn" readonly id="pgnText">${esc(text)}</textarea><button class="go" id="cNo">Закрыть</button>`;
    $('ovConfirm').classList.add('on');
    $('cNo').onclick = () => $('ovConfirm').classList.remove('on');
    const ta = $('pgnText'); ta.focus(); ta.select();
  };
  try { navigator.clipboard.writeText(text).then(() => toast('PGN скопирован'), show); } catch (e) { show(); }
}

let toastT = 0;
function toast(t) { const el = $('toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 2400); }

/* ---------- Часы ---------- */
function tick() {
  if (!game || !game.clock || game.result || mode !== 'game' || !game.moves.length) { lastTick = performance.now(); return; }
  const now = performance.now(), side = pos.turn === HK.WHITE ? 'w' : 'b';
  const before = game.clock[side];
  game.clock[side] -= now - (lastTick || now); lastTick = now;
  if (before >= 10000 && game.clock[side] < 10000 && (side === 'w') === userWhite()) sound('low');
  if (game.clock[side] <= 0) {
    game.clock[side] = 0;
    // при недостатке материала у соперника — ничья
    const opp = side === 'w' ? HK.BLACK : HK.WHITE;
    let heavy = false, minors = 0;
    for (let sq = 0; sq < 128; sq++) {
      if (sq & 0x88) { sq += 7; continue; }
      const pc = pos.b[sq], t = pc & 7;
      if (!pc || (pc & 8) !== opp || t === 6) continue;
      if (t === 2 || t === 3) minors++; else heavy = true;
    }
    const canMate = heavy || minors >= 2;
    finish(canMate ? (side === 'w' ? '0-1' : '1-0') : '1/2-1/2', 'time');
    return;
  }
  drawBars(shownPos());
  if (Math.floor(now / 1000) !== tick.s) { tick.s = Math.floor(now / 1000); store.set('hk.game', game); }
}

/* ---------- Ввод на доске ---------- */
let drag = null;
function userMove(from, to) {
  const ms = legalFrom(from).filter(m => HK.mTo(m) === to);
  if (!ms.length) return false;
  if (ms.length > 1 && HK.mPromo(ms[0])) { askPromo(from, to); return true; }
  applyMove(HK.toUci(ms[0]));
  return true;
}
function askPromo(from, to) {
  const [x, y] = xy(to), col = userWhite() ? 'w' : 'b';
  const down = y === 0;
  promoEl.innerHTML = `<div style="left:${x * 12.5}%;${down ? 'top:0' : 'bottom:0'}">${['q', 'n', 'r', 'b'].map(t =>
    `<button data-p="${t}" class="pc-${col}${t}" aria-label="${{ q: 'Ферзь', n: 'Конь', r: 'Ладья', b: 'Слон' }[t]}"></button>`).join('')}</div>`;
  promoEl.classList.add('on');
  promoEl.onclick = e => {
    const b = e.target.closest('button');
    promoEl.classList.remove('on'); promoEl.innerHTML = '';
    if (b) applyMove(HK.sqName(from) + HK.sqName(to) + b.dataset.p);
    else { sel = -1; render(); }
  };
}

board.addEventListener('pointerdown', e => {
  if (mode !== 'game' || !game || promoEl.classList.contains('on')) return;
  if (actx == null && settings.sound) sound('none');
  if (view != null) { view = null; pieceMap.forEach(el => el.remove()); pieceMap = new Map(); render(); return; }
  if (e.button === 2) return;
  const pre = !isUserTurn();
  if (pre && !canPremove()) return;
  const sq = sqAt(e.clientX, e.clientY);
  if (sq < 0) return;
  const pc = pos.b[sq], mine = pc && ((pc & 8) === 0) === userWhite();
  if (pre && premove) { premove = null; sel = -1; if (!mine) { drawHighlights(pos); return; } }
  if (pre && sel >= 0 && sq !== sel && premoveTargets(sel).includes(sq)) { setPremove(sel, sq); return; }
  if (!pre && sel >= 0 && sq !== sel && !mine) { userMove(sel, sq) || (sel = -1, drawHighlights(pos)); return; }
  if (mine) {
    const wasSel = sel === sq;
    sel = sq; drawHighlights(pos);
    const el = pieceMap.get(sq), rc = board.getBoundingClientRect();
    if (!el) return;
    drag = { sq, el, rc, wasSel, moved: false, x: e.clientX, y: e.clientY, over: -1 };
    board.setPointerCapture(e.pointerId);
    e.preventDefault();
  } else { sel = -1; drawHighlights(pos); }
});
/* Правый клик отменяет предход и выделение */
board.addEventListener('contextmenu', e => {
  if (mode !== 'game') return;
  e.preventDefault();
  if (drag) endDrag(e, true);
  clearPremove();
});
board.addEventListener('pointermove', e => {
  if (!drag) return;
  if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 4) return;
  drag.moved = true;
  const s = drag.rc.width / 8, x = (e.clientX - drag.rc.left - s / 2) / s * 100, y = (e.clientY - drag.rc.top - s / 2) / s * 100;
  drag.el.classList.add('drag');
  drag.el.style.transform = `translate(${x}%,${y}%) scale(1.12)`;
  const over = sqAt(e.clientX, e.clientY);
  if (over !== drag.over) {
    drag.over = over;
    const old = hlEl.querySelector('.over'); if (old) old.remove();
    const ok = isUserTurn() ? legalFrom(drag.sq).some(m => HK.mTo(m) === over) : premoveTargets(drag.sq).includes(over);
    if (over >= 0 && ok) {
      const [ox, oy] = xy(over); hlEl.insertAdjacentHTML('beforeend', `<b class="over" style="left:${ox * 12.5}%;top:${oy * 12.5}%"></b>`);
    }
  }
});
function endDrag(e, cancel) {
  if (!drag) return;
  const d = drag; drag = null;
  d.el.classList.remove('drag');
  const to = cancel ? -1 : sqAt(e.clientX, e.clientY);
  if (!G() || game.result) { place(d.el, d.sq); sel = -1; drawHighlights(shownPos()); return; }
  const pre = !isUserTurn();
  if (d.moved) {
    if (to >= 0 && to !== d.sq) {
      if (!pre && userMove(d.sq, to)) return;
      if (pre && canPremove() && pos.b[d.sq] && premoveTargets(d.sq).includes(to)) { place(d.el, d.sq); setPremove(d.sq, to); return; }
    }
    place(d.el, d.sq); sel = d.sq; drawHighlights(pos);
  } else if (d.wasSel) { sel = -1; drawHighlights(pos); }
}
board.addEventListener('pointerup', e => endDrag(e, false));
board.addEventListener('pointercancel', e => endDrag(e, true));

/* ---------- Навигация по партии ---------- */
function goTo(n) {
  if (!game) return;
  n = Math.max(0, Math.min(game.moves.length, n));
  const prev = view == null ? game.moves.length : view;
  view = n === game.moves.length ? null : n;
  sel = -1;
  if (view != null) premove = null;
  if (view == null && !game.result) hint = null;
  let anim = null;
  if (n === prev + 1) {
    const u = game.moves[n - 1], p = new HK.Position();
    for (let i = 0; i < n - 1; i++) p.make(p.findUci(game.moves[i]));
    const m = p.findUci(u), to = HK.mTo(m), fl = HK.mFlags(m);
    anim = { from: HK.mFrom(m), to, cap: fl & HK.F_EP ? to + (p.turn === HK.WHITE ? 16 : -16) : to };
    if (fl & HK.F_CASTLE) { const rr = to >> 4; if ((to & 7) === 6) { anim.rf = rr * 16 + 7; anim.rt = rr * 16 + 5; } else { anim.rf = rr * 16; anim.rt = rr * 16 + 3; } }
    sound(fl & HK.F_CAP ? 'cap' : 'move');
  } else if (n !== prev) { pieceMap.forEach(el => el.remove()); pieceMap = new Map(); }
  if (game.result) { hint = null; arrowsEl.innerHTML = ''; }
  render(anim);
  analyse();
}
$('nFirst').onclick = () => goTo(0);
$('nPrev').onclick = () => goTo((view == null ? game.moves.length : view) - 1);
$('nNext').onclick = () => goTo((view == null ? game.moves.length : view) + 1);
$('nLast').onclick = () => goTo(game.moves.length);
$('review').addEventListener('click', e => {
  const g = e.target.closest('#graph');
  if (!g || !game || !game.review) return;
  const r = g.getBoundingClientRect(), N = game.review.score.length - 1;
  goTo(Math.round((e.clientX - r.left) / r.width * N));
});
const graphRO = new ResizeObserver(() => drawGraph());
graphRO.observe($('review'));
$('moves').addEventListener('click', e => { const b = e.target.closest('button[data-i]'); if (b) goTo(+b.dataset.i); });
document.addEventListener('keydown', e => {
  if (e.target.closest('input,textarea') || mode !== 'game' || !game) return;
  if (document.querySelector('.ov.on')) { if (e.key === 'Escape') document.querySelectorAll('.ov.on').forEach(o => o.classList.remove('on')); return; }
  const cur = view == null ? game.moves.length : view;
  if (e.key === 'ArrowLeft') { goTo(cur - 1); e.preventDefault(); }
  else if (e.key === 'ArrowRight') { goTo(cur + 1); e.preventDefault(); }
  else if (e.key === 'Home') goTo(0);
  else if (e.key === 'End') goTo(game.moves.length);
  else if (e.key === 'f') { flipped = !flipped; redrawAll(); }
});

function redrawAll() { pieceMap.forEach(el => el.remove()); pieceMap = new Map(); drawSquares(); if (mode === 'game') render(); else drawLobby(); }

/* ---------- Кнопки ---------- */
$('acts').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || b.disabled) return;
  const id = b.id;
  if (id === 'aHint') askHint();
  else if (id === 'aUndo') takeback();
  else if (id === 'aFlip') { flipped = !flipped; redrawAll(); }
  else if (id === 'aDraw') offerDraw();
  else if (id === 'aResign') confirmDlg('Сдаться?', 'Партия будет записана как поражение.', 'Сдаться', () => finish(userWhite() ? '0-1' : '1-0', 'resign'));
  else if (id === 'aAgain') rematch();
  else if (id === 'aLobby') showLobby();
  else if (id === 'aPgn') copyPgn();
  else if (id === 'aReview') startReview();
});
function rematch() { $('ovEnd').classList.remove('on'); newGame(game.bot, game.color === 'w' ? 'b' : 'w', game.tcKey, game.assist); }
$('ovEnd').addEventListener('click', e => {
  const id = e.target.id;
  if (e.target === $('ovEnd') || id === 'eReview') { $('ovEnd').classList.remove('on'); if (id === 'eReview') startReview(); }
  else if (id === 'eAgain') rematch();
  else if (id === 'eLobby') { $('ovEnd').classList.remove('on'); showLobby(); }
});
$('ovConfirm').addEventListener('click', e => { if (e.target === $('ovConfirm')) $('ovConfirm').classList.remove('on'); });

$('roster').addEventListener('click', e => {
  const b = e.target.closest('.row'); if (!b) return;
  ui.bot = b.dataset.id; save(); drawLobby();
  if (matchMedia('(max-width:900px)').matches) $('pick').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
});
$('segColor').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; ui.color = b.dataset.v; save(); drawLobby(); });
$('segTc').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; ui.tc = b.dataset.v; save(); drawLobby(); });
$('assist').onchange = e => { ui.assist = e.target.checked; save(); };
$('play').onclick = () => { if (game && !game.result && game.moves.length) confirmDlg('Начать новую партию?', 'Текущая партия будет потеряна.', 'Начать', start); else start(); function start() { newGame(ui.bot, ui.color, ui.tc, ui.assist); } };
$('resume').onclick = () => { if (!game) return; showGame(); say('hello'); if (!isUserTurn()) botTurn(); else analyse(); };
$('home').onclick = () => { if (mode === 'game') showLobby(); };
$('bLobby').onclick = showLobby;

/* Настройки */
/* Текстуры досок: рисуются один раз как SVG с шумом */
const svgTex = (body) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="640" height="640" viewBox="0 0 640 640"><filter id="f" x="0" y="0" width="100%" height="100%">${body}</filter><rect width="640" height="640" filter="url(#f)"/></svg>`)}")`;
const TEX = {
  woodH: svgTex('<feTurbulence type="fractalNoise" baseFrequency="0.0035 0.085" numOctaves="4" seed="7"/><feColorMatrix values="0 0 0 0 .40 0 0 0 0 .22 0 0 0 0 .08 1.25 0 0 0 -.48"/>'),
  woodV: svgTex('<feTurbulence type="fractalNoise" baseFrequency="0.085 0.0035" numOctaves="4" seed="11"/><feColorMatrix values="0 0 0 0 .20 0 0 0 0 .09 0 0 0 0 .02 1.3 0 0 0 -.45"/>'),
  marble: svgTex('<feTurbulence type="turbulence" baseFrequency="0.0065 0.011" numOctaves="5" seed="4"/><feColorMatrix values="0 0 0 0 .30 0 0 0 0 .31 0 0 0 0 .33 -3.2 0 0 0 .62"/>'),
  hatch: 'repeating-linear-gradient(135deg,rgba(40,38,33,.72) 0 1.5px,transparent 1.5px 5px)'
};
const BOARDS = [
  { k: 'tournament', n: 'Турнир', l: '#ecebdf', d: '#4f7d5c' },
  { k: 'walnut', n: 'Орех', l: '#ecd7b4', d: '#a8714a' },
  { k: 'wood', n: 'Дерево', l: '#e9c995', d: '#a8693a', tl: TEX.woodH, td: TEX.woodV, lc: '#7a4a24', dc: '#f3dcb6' },
  { k: 'marble', n: 'Мрамор', l: '#efede8', d: '#8f9799', tl: TEX.marble, lc: '#6f7779', dc: '#efede8' },
  { k: 'ice', n: 'Лёд', l: '#e4edf3', d: '#7b9db8', hl: 'rgba(255,214,90,.55)' },
  { k: 'sand', n: 'Песок', l: '#f2e6cc', d: '#c8a068' },
  { k: 'teal', n: 'Бирюза', l: '#e5efe9', d: '#3d8781' },
  { k: 'coral', n: 'Коралл', l: '#f5e6de', d: '#cc7660' },
  { k: 'lilac', n: 'Сирень', l: '#efeaf5', d: '#8d7aae' },
  { k: 'slate', n: 'Графит', l: '#dfe3e4', d: '#6f7f8b', hl: 'rgba(120,200,255,.45)' },
  { k: 'night', n: 'Ночь', l: '#9aa5b1', d: '#3b4653', lc: '#3b4653', dc: '#c4ccd4', hl: 'rgba(110,190,255,.45)' },
  { k: 'paper', n: 'Бумага', l: '#f7f4ec', d: '#f7f4ec', td: TEX.hatch, tl: 'none', lc: '#2b2a26', dc: '#2b2a26' }
];
function boardTheme() { return BOARDS.find(b => b.k === settings.board) || BOARDS[0]; }
function swatchHtml(b) {
  const sq = (dark) => { const img = dark ? (b.td || b.tl) : b.tl; return `<b style="background-color:${dark ? b.d : b.l};${img && img !== 'none' ? `background-image:${img.replace(/"/g, '&quot;')};background-size:${img.startsWith('url') ? '400%' : 'auto'}` : ''}"></b>`; };
  return sq(0) + sq(1) + sq(1) + sq(0);
}
function drawSettings() {
  $('swatches').innerHTML = BOARDS.map(b => `<button class="sw" data-k="${b.k}" aria-pressed="${settings.board === b.k}"><i>${swatchHtml(b)}</i>${b.n}</button>`).join('');
  $('psets').innerHTML = Object.entries(HKPieces.SETS).map(([k, st]) => `<button class="ps" data-k="${k}" aria-pressed="${settings.pieces === k}"><i></i>${st.name}</button>`).join('');
  for (const i of $('psets').querySelectorAll('.ps i')) { const k = i.parentNode.dataset.k; i.style.backgroundImage = HKPieces.uri('n', true, k) + ',' + HKPieces.uri('q', false, k); }
  $('sCoords').checked = settings.coords; $('sDots').checked = settings.dots; $('sSound').checked = settings.sound; $('sEval').checked = settings.evalbar; $('sPre').checked = settings.premove;
}
$('bSettings').onclick = () => { drawSettings(); $('ovSettings').classList.add('on'); $('sClose').focus(); };
$('sClose').onclick = () => $('ovSettings').classList.remove('on');
$('ovSettings').addEventListener('click', e => { if (e.target === $('ovSettings')) $('ovSettings').classList.remove('on'); });
$('swatches').addEventListener('click', e => { const b = e.target.closest('.sw'); if (!b) return; settings.board = b.dataset.k; saveSettings(); drawSettings(); drawSquares(); });
$('psets').addEventListener('click', e => { const b = e.target.closest('.ps'); if (!b) return; settings.pieces = b.dataset.k; saveSettings(); drawSettings(); applyPieceSet(); });
for (const [id, k] of [['sCoords', 'coords'], ['sDots', 'dots'], ['sSound', 'sound'], ['sEval', 'evalbar'], ['sPre', 'premove']]) {
  $(id).onchange = e => { settings[k] = e.target.checked; saveSettings(); if (k === 'premove' && !settings.premove) clearPremove(); drawSquares(); if (mode === 'game') { render(); if (k === 'evalbar') analyse(); } };
}
function saveSettings() { store.set('hk.settings', settings); }

/* ---------- Запуск ---------- */
function boot(data) {
  data = data || {};
  if (data.ui) ui = Object.assign(ui, data.ui);
  const g = data.game || store.get('hk.game', null);
  if (g && g.moves && Array.isArray(g.moves)) {
    game = g;
    pos = new HK.Position();
    for (const u of game.moves) { const m = pos.findUci(u); if (!m) break; pos.make(m); }
  }
  drawSquares();
  showLobby();
  clockTimer = setInterval(tick, 100);
  window.claude?.hot?.snapshot?.(() => ({ game, ui }));
}
if (window.claude?.hot?.ready) window.claude.hot.ready(boot); else boot(window.claude?.hot?.data ?? {});

/* Системная кнопка «Назад» в Android-приложении: true — обработано на странице */
window.hkBack = () => {
  const open = document.querySelector('.ov.on');
  if (open) { open.classList.remove('on'); return true; }
  if (promoEl.classList.contains('on')) { promoEl.classList.remove('on'); promoEl.innerHTML = ''; sel = -1; render(); return true; }
  if (mode === 'game') { showLobby(); return true; }
  return false;
};

if ('serviceWorker' in navigator && location.protocol === 'https:' && !/claude|anthropic|androidplatform/.test(location.hostname)) {
  try { navigator.serviceWorker.register('sw.js').catch(() => {}); } catch (e) { /* без офлайн-режима */ }
}
}
