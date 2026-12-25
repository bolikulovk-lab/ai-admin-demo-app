const tg = window.Telegram?.WebApp;
// Вне Telegram platform равен "unknown": отправить заявку боту оттуда нельзя.
const inTelegram = Boolean(tg && tg.platform !== 'unknown');
const C = window.CENTER;
const $ = (s) => document.querySelector(s);

const T = {
  ru: {
    tabCourses: 'Курсы', tabBook: 'Запись', tabAbout: 'О центре', age: 'лет', enrol: 'Записаться на этот курс',
    course: 'Курс', name: 'Ваше имя (для ребёнка добавьте возраст)', phone: 'Телефон', when: 'Когда удобно',
    send: 'Записаться на пробный урок', address: 'Адрес', map: 'Открыть на карте', hours: 'Часы работы',
    payment: 'Оплата', questions: 'Частые вопросы', other: 'UZ',
    times: ['Утром', 'Днём', 'Вечером', 'В выходные'],
    consent: 'Отправляя номер, вы разрешаете центру связаться с вами. Что хранится и как удалить: команда /privacy в боте. Если вам меньше 18 лет, записать должен родитель.',
    errName: 'Напишите имя.', errPhone: 'Проверьте номер: +998 и ещё 9 цифр.', errTime: 'Выберите, когда вам удобно.',
    errOutside: 'Заявка отправляется только из Telegram: откройте приложение кнопкой в боте.',
  },
  uz: {
    tabCourses: 'Kurslar', tabBook: 'Yozilish', tabAbout: 'Markaz', age: 'yosh', enrol: 'Shu kursga yozilish',
    course: 'Kurs', name: 'Ismingiz (farzand uchun yoshini qo‘shing)', phone: 'Telefon', when: 'Qachon qulay',
    send: 'Sinov darsiga yozilish', address: 'Manzil', map: 'Xaritada ochish', hours: 'Ish vaqti',
    payment: 'To‘lov', questions: 'Ko‘p so‘raladigan savollar', other: 'RU',
    times: ['Ertalab', 'Kunduzi', 'Kechqurun', 'Dam olish kunlari'],
    consent: 'Raqam yuborib, markaz siz bilan bog‘lanishiga rozilik berasiz. Nima saqlanadi va qanday o‘chiriladi: botdagi /privacy buyrug‘i. 18 yoshga to‘lmagan bo‘lsangiz, ota-onangiz yozsin.',
    errName: 'Ismingizni yozing.', errPhone: 'Raqamni tekshiring: +998 va yana 9 ta raqam.', errTime: 'Qulay vaqtni tanlang.',
    errOutside: 'Ariza faqat Telegramdan yuboriladi: ilovani botdagi tugma orqali oching.',
  },
};

let lang = new URLSearchParams(location.search).get('lang') === 'uz' ? 'uz' : 'ru';
let time = -1;
const form = $('#form');

const el = (tag, text, cls) => {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (cls) node.className = cls;
  return node;
};

function show(tab) {
  document.querySelectorAll('.tab').forEach((s) => { s.hidden = s.id !== tab; });
  document.querySelectorAll('nav button').forEach((b) => {
    if (b.dataset.tab === tab) b.setAttribute('aria-current', 'page');
    else b.removeAttribute('aria-current');
  });
  scrollTo(0, 0);
}

function render() {
  const t = T[lang];
  const pick = (obj, key) => obj[`${key}_${lang}`];
  document.documentElement.lang = lang;
  document.querySelectorAll('[data-t]').forEach((n) => { n.textContent = t[n.dataset.t]; });
  $('#lang').textContent = t.other;
  $('#name').textContent = C.name;
  $('#tagline').textContent = pick(C, 'tagline');
  $('#trial').textContent = pick(C, 'trial_lesson');

  $('#course-list').replaceChildren(...C.courses.map((c) => {
    const li = el('li', '', 'course');
    const [amount, ...unit] = pick(c, 'price').split(/ (?=\D)/);
    const price = el('p', amount, 'price');
    price.append(el('small', unit.join(' ')));
    const button = el('button', t.enrol);
    button.type = 'button';
    button.onclick = () => { form.course.value = c.id; show('book'); };
    li.append(el('h2', pick(c, 'name')), price, el('p', `${c.age} ${t.age}. ${pick(c, 'schedule')}`, 'meta'), button);
    return li;
  }));

  const chosen = form.course.value;
  form.course.replaceChildren(...C.courses.map((c) => new Option(pick(c, 'name'), c.id)));
  if (chosen) form.course.value = chosen;

  $('#times').replaceChildren(...t.times.map((label, i) => {
    const b = el('button', label);
    b.type = 'button';
    b.setAttribute('aria-pressed', String(i === time));
    b.onclick = () => { time = i; render(); $('#times').children[i].focus(); };
    return b;
  }));

  $('#addr').textContent = pick(C, 'address');
  $('#hrs').textContent = pick(C, 'hours');
  $('#tel').textContent = C.phone;
  $('#pay').textContent = pick(C, 'payment');
  $('#faq').replaceChildren(...C.faq.map((f) => {
    const d = el('details');
    d.append(el('summary', pick(f, 'title')), el('p', pick(f, 'answer')));
    return d;
  }));
}

form.onsubmit = (e) => {
  e.preventDefault();
  const t = T[lang];
  const name = form.elements.name.value.trim();
  const digits = form.phone.value.replace(/\D/g, '');
  const phoneOk = digits.length === 9 || (digits.length === 12 && digits.startsWith('998'));
  const error = !name ? t.errName : !phoneOk ? t.errPhone : time < 0 ? t.errTime : !inTelegram ? t.errOutside : '';
  $('#error').textContent = error;
  if (error) return;
  tg.sendData(JSON.stringify({ course: form.course.value, name, phone: form.phone.value, time: t.times[time], lang }));
};

$('#lang').onclick = () => { lang = lang === 'ru' ? 'uz' : 'ru'; $('#error').textContent = ''; render(); };
document.querySelectorAll('nav button').forEach((b) => { b.onclick = () => show(b.dataset.tab); });
$('#map').onclick = () => (inTelegram ? tg.openLink(C.map_url) : window.open(C.map_url, '_blank', 'noopener'));

render();
if (inTelegram) { tg.ready(); tg.expand(); }
