"use strict";
const $ = (s) => document.querySelector(s),
  main = $("#main"),
  dialog = $("#dialog");
const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const paths = {
  home: "M3 10L12 3l9 7v11h-6v-7H9v7H3Z",
  practice: "M4 8v8m4-12v16m4-13v10m4-15v20m4-14v8",
  book: "M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14",
  stats: "M5 20v-7m7 7V4m7 16V9",
  down: "m6 9 6 6 6-6",
  right: "M4 12h16m-7-7 7 7-7 7",
  up: "M6 18 18 6M7 6h11v11",
  settings:
    "M10 2h4l.6 2.4 2 .9L19 4l2.7 3-1.4 2.3.7 2.1 2 1v3.1l-2.6.9-1 1.8.7 2.1-3 1.7-2-1.7-2 .3L12 22H9l-.8-2.4-2-.9-2 .8-2-3 1.5-2-.4-2L1 11V8l2.6-.7 1.2-1.8-.5-2L7.6 2l1.6 1.6Z M15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0",
  calendar: "M4 5h16v16H4zM4 10h16M8 3v4m8-4v4",
  sun: "M2 18h20M4 21h16M6 18a6 6 0 0 1 12 0M12 3v4M3 9l2 2m16-2-2 2",
  listen:
    "M3 15v-3a9 9 0 0 1 18 0v3M3 13h4v8H5a2 2 0 0 1-2-2zm18 0h-4v8h2a2 2 0 0 0 2-2z",
  speak:
    "M9 5a3 3 0 0 1 6 0v7a3 3 0 0 1-6 0zM5 11v1a7 7 0 0 0 14 0v-1m-7 8v3m-4 0h8",
  words: "m12 3 10 5-10 5L2 8zm-10 9 10 5 10-5M2 16l10 5 10-5",
  play: "M6 4v16l14-8Z",
  stop: "M5 5h14v14H5z",
  close: "m6 6 12 12M6 18 18 6",
  plus: "M12 4v16M4 12h16",
  check: "m4 12 5 5 11-11",
  save: "M6 3h12v18l-6-4-6 4z",
  sound: "M3 9h4l5-4v14l-5-4H3zM16 9q3 3 0 6m3-9q6 6 0 12",
  clock: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2",
};
const icon = (k, fill = false) =>
  '<svg aria-hidden="true" viewBox="0 0 24 24" fill="' +
  (fill || ["play", "stop"].includes(k) ? "currentColor" : "none") +
  '" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="' +
  paths[k] +
  '"/></svg>';
const flag = (l) =>
  '<svg aria-hidden="true" class="flag" viewBox="0 0 30 20">' +
  (l === "de"
    ? '<path d="M0 0h30v20H0"/><path fill="#d22528" d="M0 7h30v13H0"/><path fill="#ffcd34" d="M0 14h30v6H0"/>'
    : '<path fill="#224680" d="M0 0h30v20H0"/><path stroke="white" stroke-width="5" d="m0 0 30 20M0 20 30 0"/><path stroke="#c72838" stroke-width="2" d="m0 0 30 20M0 20 30 0"/><path stroke="white" stroke-width="7" d="M15 0v20M0 10h30"/><path stroke="#c72838" stroke-width="4" d="M15 0v20M0 10h30"/>') +
  "</svg>";
const btn = (a, t, c = "", title = "", attrs = "") =>
  '<button type="button" data-a="' +
  esc(a) +
  '" class="' +
  c +
  '" ' +
  (title ? 'aria-label="' + esc(title) + '" title="' + esc(title) + '"' : "") +
  " " +
  attrs +
  ">" +
  t +
  "</button>";
const names = { en: "Английский", de: "Немецкий" },
  nav = {
    home: "Сегодня",
    practice: "Практика",
    book: "Словарь",
    stats: "Прогресс",
  },
  modes = { listen: "На слух", speak: "Произношение", words: "Слова и фразы" };
const key = "tempo-v1",
  initial = () => ({
    version: 1,
    lang: "en",
    minutes: 10,
    speed: 1,
    own: [],
    cards: {},
    logs: [],
    sessions: {},
    saved: [],
    voice: "built",
  });
let db = initial();
try {
  Object.assign(db, JSON.parse(localStorage.getItem(key)));
} catch {}
let page = "home",
  filter = "all",
  query = "",
  timer,
  rec,
  clip,
  stream,
  player,
  attempt = 0,
  summary,
  recordTimer,
  mediaToken = 0;
const lang = () => db.lang,
  all = () => [...base, ...db.own].filter((x) => x.lang === lang()),
  find = (id) => all().find((x) => x.id === id),
  session = () => db.sessions[lang()],
  logs = () => db.logs.filter((x) => x.lang === lang());
const day = (offset = 0) => {
  let d = new Date();
  d.setDate(d.getDate() + offset);
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
};
const due = (x) => db.cards[x.id]?.next <= day(),
  countDue = () => all().filter(due).length;
function toast(s) {
  const n = $("#notice");
  (dialog.open ? dialog : document.body).append(n);
  n.textContent = s;
  clearTimeout(timer);
  timer = setTimeout(() => (n.textContent = ""), 4800);
}
function save() {
  try {
    localStorage.setItem(key, JSON.stringify(db));
  } catch {
    toast("Браузер не сохранил данные. Скачайте копию в настройках.");
  }
}
function modal(title, body) {
  if (dialog.contains($("#notice"))) document.body.append($("#notice"));
  dialog.innerHTML =
    '<div class="row"><h2>' +
    title +
    "</h2>" +
    btn("close", icon("close"), "square", "Закрыть") +
    "</div>" +
    body;
  if (!dialog.open) dialog.showModal();
}
function go(p) {
  cleanup();
  page = p;
  dialog.close();
  render();
  window.scrollTo(0, 0);
  main.focus({ preventScroll: true });
}
function cards() {
  let desc =
    lang() === "en"
      ? [
          "Разбирайте речь без субтитров",
          "Слушайте, повторяйте и сравнивайте",
          "Повторяйте слова в нужный момент",
        ]
      : [
          "Узнавайте простые фразы на слух",
          "Пробуйте непривычные звуки",
          "Запоминайте первые выражения",
        ];
  return (
    '<div class="cards">' +
    Object.keys(modes)
      .map((k, i) =>
        btn(
          "start:" + k,
          '<div class="row"><span class="badge ' +
            k +
            '">' +
            icon(k) +
            '</span><span class="arrow">' +
            icon("up") +
            "</span></div><h3>" +
            modes[k] +
            "</h3><p>" +
            desc[i] +
            "</p>",
          "card",
        ),
      )
      .join("") +
    "</div>"
  );
}
function week() {
  let start = -(new Date().getDay() + 6) % 7,
    days = logs().map((x) => x.day),
    active = 0;
  let html = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"]
    .map((n, i) => {
      let d = day(start + i),
        ok = days.includes(d);
      if (ok) active++;
      return (
        '<div class="day ' +
        (d === day() ? "current " : "") +
        (ok ? "done" : "") +
        '">' +
        n +
        '<b title="' +
        d +
        (ok ? " · была практика" : "") +
        '">' +
        (ok ? icon("check") : +d.slice(-2)) +
        "</b></div>"
      );
    })
    .join("");
  return (
    '<section class="panel"><div class="row flex"><h3>Эта неделя</h3><span class="muted small">Дней с практикой · ' +
    active +
    '</span></div><div class="week">' +
    html +
    "</div></section>"
  );
}
function resume() {
  let s = session();
  return s
    ? '<div class="panel row flex resume"><div><b>Можно продолжить</b><br><small>' +
        (modes[s.mode] || "Занятие") +
        " · выполнено " +
        s.pos +
        " из " +
        s.queue.length +
        "</small></div>" +
        btn("resume", "Продолжить " + icon("right"), "primary") +
        "</div>"
    : "";
}
function home() {
  return (
    '<div class="row"><h1>Сегодня</h1><span class="date">' +
    icon("calendar") +
    new Date().toLocaleDateString("ru-RU", {
      weekday: "long",
      day: "numeric",
      month: "long",
    }) +
    "</span></div>" +
    resume() +
    '<section class="hero"><div class="tag">' +
    icon("sun") +
    " Занятие на сегодня</div><h2>Сколько есть времени?</h2><p>" +
    (lang() === "en"
      ? "Слушайте, повторяйте и вспоминайте слова."
      : "Начните с простых фраз в удобном ритме.") +
    '</p><div class="times">' +
    [5, 10, 20, 30]
      .map((n) =>
        btn(
          "time:" + n,
          n + " мин",
          "pill " + (n === db.minutes ? "on" : ""),
          "",
          'aria-pressed="' + (n === db.minutes) + '"',
        ),
      )
      .join("") +
    "</div>" +
    btn("start:mix", icon("play") + "Начать занятие", "primary") +
    '</section><div class="row"><h2>Практика по навыкам</h2>' +
    btn("go:practice", "Все " + icon("right"), "small") +
    "</div>" +
    cards() +
    week()
  );
}
function practice() {
  return (
    '<h1>Практика</h1><p class="sub">' +
    names[lang()] +
    " · Выберите один навык или соберите занятие на главной.</p>" +
    resume() +
    cards() +
    '<section class="panel"><h3>Живая речь · своё аудио</h3><p>Выберите запись интервью или подкаста на устройстве. Можно зациклить короткий отрывок и разобрать его без субтитров.</p>' +
    btn("go:studio", icon("listen") + "Открыть плеер", "outline") +
    '</section><section class="panel"><h3>Повторение по памяти</h3><p>На сегодня осталось карточек: ' +
    countDue() +
    ". Знакомые фразы возвращаются реже, сложные — раньше.</p>" +
    btn(
      "review",
      "Повторить по расписанию",
      "primary",
      "",
      countDue() ? "" : "disabled",
    ) +
    '</section><section class="panel"><h3>Как заниматься</h3><p>Сначала послушайте фразу без текста. Запишите, что удалось разобрать, и сверьтесь. Прослушайте ещё раз в обычном темпе, уже без подсказки.</p><p>Повторите фразу с небольшой задержкой за голосом. Запишите себя отдельно и сравните один элемент — ударение, ритм или конкретный звук.</p><p>Вспомните выражение по русской подсказке и придумайте свой пример. Отметьте, насколько легко было вспомнить. Пропущенные дни ничего не обнуляют.</p></section>'
  );
}
function book() {
  return (
    '<div class="row flex"><h1>Словарь</h1>' +
    btn("add", icon("plus") + "Добавить", "primary") +
    '</div><p class="sub">' +
    names[lang()] +
    " · " +
    all().length +
    " карточек · К повторению " +
    countDue() +
    '</p><div class="split"><input id="search" aria-label="Поиск" placeholder="Найти слово, фразу или перевод" value="' +
    esc(query) +
    '"><select id="filter" aria-label="Фильтр">' +
    Object.entries({
      all: "Все карточки",
      due: "К повторению",
      saved: "Избранное",
      own: "Мои фразы",
      seen: "В работе",
    })
      .map(
        ([v, t]) =>
          '<option value="' +
          v +
          '" ' +
          (filter === v ? "selected" : "") +
          ">" +
          t +
          "</option>",
      )
      .join("") +
    '</select></div><section class="panel" id="list"></section>'
  );
}
function list() {
  let xs = all().filter(
    (x) =>
      ({
        all: true,
        due: due(x),
        saved: db.saved.includes(x.id),
        own: x.id.startsWith("u"),
        seen: !!db.cards[x.id],
      })[filter] &&
      [x.word, x.meaning, x.text, x.ru]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  $("#list").innerHTML = xs.length
    ? btn("set", "Тренировать подборку · " + xs.length, "outline") +
      xs
        .map(
          (x) =>
            '<div class="entry row" data-id="' +
            x.id +
            '"><div><b>' +
            esc(x.word) +
            "</b> · " +
            esc(x.meaning) +
            '<details><summary class="small">Пример</summary><p>' +
            esc(x.text) +
            "</p>" +
            esc(x.ru) +
            "<p>" +
            esc(x.tip) +
            "</p>" +
            btn("one:" + x.id, "Разобрать фразу", "outline") +
            "</details><small>" +
            (due(x)
              ? "Пора повторить"
              : db.cards[x.id]
                ? "Повторение " + db.cards[x.id].next
                : "Новая карточка") +
            '</small></div><div class="line">' +
            btn("hear:" + x.id, icon("sound"), "", "Послушать пример") +
            bookmark(x.id) +
            "</div></div>",
        )
        .join("")
    : "Здесь пока нет карточек. Попробуйте другой фильтр или добавьте свою фразу.";
}
function bookmark(id) {
  let b = db.saved.includes(id);
  return btn(
    "mark:" + id,
    icon("save", b),
    b ? "chosen" : "",
    b ? "Убрать из избранного" : "В избранное",
  );
}
function stats() {
  let l = logs();
  return (
    '<h1>Прогресс</h1><p class="sub">' +
    names[lang()] +
    ' · За всё время</p><div class="stats">' +
    [
      [new Set(l.map((x) => x.day)).size, "Дней практики"],
      [l.length, "Упражнений"],
      [all().filter((x) => db.cards[x.id]).length, "Карточек в работе"],
    ]
      .map(
        ([n, t]) =>
          '<div class="panel"><b class="stat">' + n + "</b>" + t + "</div>",
      )
      .join("") +
    "</div>" +
    week() +
    '<section class="panel"><h3>По навыкам</h3>' +
    Object.entries(modes)
      .map(
        ([k, t]) =>
          '<p class="row"><span>' +
          icon(k) +
          " " +
          t +
          "</span><b>" +
          l.filter((x) => x.kind === k).length +
          "</b></p>",
      )
      .join("") +
    '<p class="muted">Засчитывается каждое завершённое упражнение. Можно делать перерывы любой длины.</p></section>' +
    btn("settings", "Сохранить или перенести прогресс", "outline")
  );
}
function render() {
  $("#bar").innerHTML =
    btn(
      "go:home",
      '<img alt="" src="icon.svg">Tempo',
      "brand",
      "Tempo, главная",
    ) +
    "<nav>" +
    Object.entries(nav)
      .map(([k, t]) =>
        btn(
          "go:" + k,
          icon(k) + t,
          page === k ? "active" : "",
          "",
          page === k ? 'aria-current="page"' : "",
        ),
      )
      .join("") +
    '</nav><div class="tools">' +
    btn(
      "language",
      flag(lang()) + "<span>" + names[lang()] + "</span>" + icon("down"),
      "lang",
      "Язык занятий · " + names[lang()],
    ) +
    btn("settings", icon("settings"), "square", "Настройки") +
    "</div>";
  main.innerHTML = { home, practice, book, stats, lesson, finish, studio }[
    page
  ]();
  if (page === "book") list();
  if (page === "lesson") recorder();
}

function ordered(kind, items = all()) {
  const seen = new Map();
  logs().forEach((e, i) => {
    if (e.kind === kind) seen.set(e.id, i);
  });
  const score = (x) =>
    kind === "words" && due(x) ? -3 : !seen.has(x.id) ? -1 : seen.get(x.id);
  return items
    .slice()
    .sort(
      (a, b) =>
        score(a) - score(b) ||
        (due(a) && due(b)
          ? db.cards[a.id].next.localeCompare(db.cards[b.id].next)
          : 0),
    );
}
let pending;
function start(mode, ids, approved = false) {
  if (session() && !approved) {
    pending = () => start(mode, ids, true);
    modal(
      "Начать новое занятие?",
      '<p>Текущий план заменится. Все выполненные упражнения останутся в прогрессе.</p><div class="line">' +
        btn("replace", "Начать новое", "primary") +
        btn("resume", "Продолжить текущее", "outline") +
        "</div>",
    );
    return;
  }
  let queue = [],
    push = (x, kind) => queue.push({ id: x.id, kind }),
    n = db.minutes / 5;
  if (mode === "mix") {
    let fresh = ordered("listen").slice(0, n * 2),
      reviews = ordered("words").filter(due);
    for (let i = 0; i < n; i++) {
      let a = fresh[2 * i],
        b = fresh[2 * i + 1];
      if (reviews.length) push(reviews.shift(), "words");
      push(a, "listen");
      push(a, "speak");
      push(b, "listen");
      push(a, "words");
      push(b, "words");
    }
  } else if (mode === "one") {
    for (let k of Object.keys(modes)) push(find(ids[0]), k);
  } else {
    let xs = ids ? ids.map(find) : ordered(mode).slice(0, 5);
    xs.forEach((x) => push(x, modes[mode] ? mode : "words"));
  }
  if (!queue.length) return;
  db.sessions[lang()] = {
    queue,
    mode,
    pos: 0,
    done: 0,
    retries: [],
    draft: "",
    shown: false,
  };
  save();
  go("lesson");
}
function grade(id, g) {
  let old = db.cards[id]?.gap || 0,
    gap =
      g === 0
        ? 0
        : g === 1
          ? Math.min(7, Math.max(1, Math.round(old * 1.2)))
          : Math.min(120, Math.max(2, Math.round(old * 2.4)));
  db.cards[id] = { gap, next: day(gap) };
}
function next(value) {
  let s = session(),
    { id, kind } = s.queue[s.pos];
  if (value !== "skip") {
    db.logs.push({ id, kind, day: day(), lang: lang() });
    s.done++;
    if (kind === "words") {
      grade(id, +value);
      if (+value === 0 && !s.retries.includes(id)) {
        s.queue.splice(s.pos + 3, 0, { id, kind });
        s.retries.push(id);
      }
    }
  }
  s.pos++;
  s.shown = false;
  s.draft = "";
  s.hidden = false;
  if (s.pos >= s.queue.length) {
    summary = s.done;
    delete db.sessions[lang()];
    save();
    go("finish");
  } else {
    save();
    go("lesson");
  }
}
function finish() {
  return (
    '<div class="lesson panel"><span class="badge">' +
    icon("check") +
    '</span><h2 class="spaced">Занятие завершено</h2><p>Выполнено упражнений: ' +
    summary +
    ". К повторению: " +
    countDue() +
    '.</p><div class="line">' +
    btn("go:home", "На главную", "primary") +
    btn("go:practice", "Ещё практика", "outline") +
    "</div></div>"
  );
}
function controls(x) {
  return (
    '<div class="player">' +
    btn("hear:" + x.id, icon("play"), "primary", "Слушать образец") +
    '<div class="wave" aria-hidden="true">' +
    Array.from(
      { length: 68 },
      (_, i) =>
        '<i style="height:' +
        Math.round(5 + 32 * Math.abs(Math.sin(i * 0.32) * Math.cos(i * 1.7))) +
        'px"></i>',
    ).join("") +
    '</div><select id="speed" aria-label="Скорость речи">' +
    [0.65, 0.8, 1, 1.15, 1.3]
      .map(
        (n) =>
          "<option " +
          (db.speed === n ? "selected" : "") +
          ' value="' +
          n +
          '">' +
          n +
          "×</option>",
      )
      .join("") +
    "</select></div>"
  );
}
const norm = (t) =>
  t
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/[^\p{L}\p{N}' ]/gu, " ")
    .trim()
    .replace(/\s+/g, " ");
function compare(x, draft) {
  if (!norm(draft)) return "";
  let a = norm(draft).split(" "),
    b = norm(x.text).split(" "),
    m = Array.from({ length: a.length + 1 }, () => Array(b.length + 1).fill(0));
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      m[i][j] =
        a[i - 1] === b[j - 1]
          ? m[i - 1][j - 1] + 1
          : Math.max(m[i - 1][j], m[i][j - 1]);
  let hits = new Set(),
    i = a.length,
    j = b.length;
  while (i && j) {
    if (a[i - 1] === b[j - 1]) {
      hits.add(j - 1);
      i--;
      j--;
    } else if (m[i - 1][j] > m[i][j - 1]) i--;
    else j--;
  }
  return (
    "<p>Ваша запись · " +
    esc(draft) +
    "</p>" +
    (norm(draft) === norm(x.text)
      ? '<b class="good">Точно совпало!</b>'
      : "<p>Совпало слов по порядку: " +
        hits.size +
        " из " +
        b.length +
        ". Сверьте написание и сокращения.</p>" +
        (hits.size < b.length
          ? '<p class="bad">Прислушайтесь ещё раз · ' +
            esc(b.filter((_, k) => !hits.has(k)).join(" · ")) +
            "</p>"
          : ""))
  );
}
function lesson() {
  let s = session(),
    { id, kind: k } = s.queue[s.pos],
    x = find(id),
    shown = s.shown;
  let content = "",
    phrase =
      '<div class="phrase" lang="' +
      lang() +
      '">' +
      esc(x.text) +
      "</div><p>" +
      esc(x.ru) +
      "</p>",
    advance = btn("next:done", "Дальше " + icon("right"), "primary");
  if (k === "listen") {
    content =
      "<h2>Что удалось расслышать?</h2><p>Послушайте без текста. Попробуйте уловить смысл или записать фразу целиком.</p>" +
      controls(x);
    if (lang() === "de" && !shown)
      content +=
        "<details><summary>Первое знакомство · подсказка по смыслу</summary><p>" +
        esc(x.ru) +
        "</p><p>Просто послушайте и попробуйте повторить. Писать пока необязательно.</p></details>";
    if (!shown)
      content +=
        '<label>По желанию<textarea id="draft" lang="' +
        lang() +
        '" spellcheck="false" autocomplete="off" placeholder="Запишите, что услышали…">' +
        esc(s.draft) +
        '</textarea></label><div class="line">' +
        btn(
          "show",
          s.draft ? "Сверить с текстом" : "Показать текст",
          "primary",
        ) +
        "</div>";
    else
      content +=
        (s.hidden
          ? ""
          : '<div class="answer">' +
            phrase +
            compare(x, s.draft) +
            "<p><b>" +
            esc(x.word) +
            "</b> · " +
            esc(x.meaning) +
            "</p></div>") +
        '<div class="line">' +
        btn(
          "hide",
          s.hidden ? "Открыть текст" : "Скрыть и послушать",
          "outline",
        ) +
        advance +
        "</div>";
  } else if (k === "speak") {
    content =
      "<h2>Повторите за голосом</h2>" +
      phrase +
      controls(x) +
      '<div class="answer"><b>На что обратить внимание</b><p>' +
      esc(x.tip) +
      '</p></div><p>Сначала повторите с той же интонацией. Затем запишите себя и по очереди послушайте обе версии.</p><div id="record"></div><small>Запись остаётся на устройстве до выхода из упражнения. Можно повторять без микрофона.</small><div class="line">' +
      advance +
      "</div>";
  } else {
    content =
      "<h2>Как это сказать " +
      (lang() === "en" ? "по-английски" : "по-немецки") +
      '?</h2><div class="phrase">' +
      esc(x.meaning) +
      '</div><p class="muted">Вспомните выражение вслух и придумайте с ним свою фразу.</p>';
    if (!shown) content += btn("show", "Показать ответ", "primary");
    else
      content +=
        '<div class="answer"><strong lang="' +
        lang() +
        '">' +
        esc(x.word) +
        "</strong><p>" +
        esc(x.text) +
        "</p>" +
        esc(x.ru) +
        "</div>" +
        controls(x) +
        '<h3>Как вспомнилось?</h3><div class="line">' +
        btn("next:0", "Ещё раз", "outline") +
        btn("next:1", "С трудом", "outline") +
        btn("next:2", "Легко", "primary") +
        "</div><small>«Ещё раз» вернёт карточку в занятие один раз. Остальные ответы назначат повторение на другой день.</small>";
  }
  return (
    '<div class="lesson"><div class="row">' +
    btn("go:home", icon("close") + "На сегодня хватит", "outline") +
    "<span>" +
    (s.pos + 1) +
    " из " +
    s.queue.length +
    '</span></div><div class="meter"><i style="width:' +
    (100 * s.pos) / s.queue.length +
    '%"></i></div><section class="panel"><div class="row"><div class="tag">' +
    icon(k) +
    modes[k] +
    "</div>" +
    bookmark(id) +
    "</div>" +
    content +
    '</section><div class="row"><small>План сохраняется на этом устройстве</small>' +
    btn("next:skip", "Пропустить", "small") +
    "</div></div>"
  );
}
function stopSound() {
  attempt++;
  if (player) {
    player.pause();
    player = null;
  }
  window.speechSynthesis?.cancel();
  document.querySelectorAll("audio").forEach((a) => a.pause());
}
function cleanup() {
  if (localURL) URL.revokeObjectURL(localURL);
  localURL = null;
  stopSound();
  mediaToken++;
  clearTimeout(recordTimer);
  if (rec?.state === "recording") rec.stop();
  stream?.getTracks().forEach((t) => t.stop());
  rec = stream = null;
  if (clip) URL.revokeObjectURL(clip);
  clip = null;
}
async function hear(x) {
  if (rec?.state === "recording") {
    toast("Сначала остановите запись.");
    return;
  }
  stopSound();
  let ticket = attempt;
  if (db.voice === "built" && !x.id.startsWith("u")) {
    try {
      player = new Audio("audio/" + x.id + ".mp3");
      player.playbackRate = db.speed;
      await player.play();
      return;
    } catch {
      if (ticket !== attempt) return;
    }
  }
  let synth = window.speechSynthesis;
  if (!synth) {
    toast("Нет доступного голоса. Проверьте подключение или настройки речи.");
    return;
  }
  let u = new SpeechSynthesisUtterance(x.text);
  u.lang = lang() === "de" ? "de-DE" : db.voice === "gb" ? "en-GB" : "en-US";
  u.rate = db.speed;
  let vs = synth.getVoices(),
    match =
      vs.find((v) => v.lang.replace("_", "-") === u.lang) ||
      vs.find((v) => v.lang.startsWith(lang()));
  if (match) u.voice = match;
  else if (vs.length) {
    toast(
      "Установите голос для выбранного языка или включите встроенный образец.",
    );
    return;
  }
  u.onerror = () => {
    if (ticket === attempt)
      toast("Голос недоступен. Проверьте настройки речи устройства.");
  };
  synth.speak(u);
}
function recorder() {
  if (!$("#record")) return;
  let active = rec?.state === "recording";
  $("#record").innerHTML =
    '<div class="line">' +
    btn(
      "record",
      icon(active ? "stop" : "speak") +
        (active
          ? "Остановить запись"
          : clip
            ? "Записать заново"
            : "Записать себя"),
      "outline",
    ) +
    "</div>" +
    (clip && !active
      ? '<label>Ваша запись<audio controls src="' + clip + '"></audio></label>'
      : "");
  let a = $("#record audio");
  if (a)
    a.onplay = () => {
      player?.pause();
      window.speechSynthesis?.cancel();
    };
}
async function record() {
  if (rec?.state === "recording") {
    rec.stop();
    return;
  }
  stopSound();
  let token = ++mediaToken;
  try {
    if (!window.MediaRecorder || !navigator.mediaDevices?.getUserMedia)
      throw Error();
    let mic = await navigator.mediaDevices.getUserMedia({ audio: true });
    if (token !== mediaToken) {
      mic.getTracks().forEach((t) => t.stop());
      return;
    }
    stream = mic;
    let chunks = [],
      r = (rec = new MediaRecorder(mic));
    r.ondataavailable = (e) => {
      if (e.data.size) chunks.push(e.data);
    };
    r.onstop = () => {
      mic.getTracks().forEach((t) => t.stop());
      if (token !== mediaToken) return;
      clearTimeout(recordTimer);
      if (clip) URL.revokeObjectURL(clip);
      clip = chunks.length
        ? URL.createObjectURL(new Blob(chunks, { type: r.mimeType }))
        : null;
      rec = null;
      recorder();
    };
    r.start();
    recordTimer = setTimeout(() => {
      if (r.state === "recording") r.stop();
    }, 60000);
    recorder();
  } catch {
    stream?.getTracks().forEach((t) => t.stop());
    toast(
      "Микрофон недоступен. Разрешите запись на HTTPS или повторяйте вслух.",
    );
  }
}

function settings() {
  modal(
    "Настройки",
    '<div class="stack"><label>Озвучка<select id="voice">' +
      Object.entries({
        built: "Встроенные записи · США / Германия",
        us: "Голос устройства · США / Германия",
        gb: "Голос устройства · Британия / Германия",
      })
        .map(
          ([v, t]) =>
            '<option value="' +
            v +
            '" ' +
            (db.voice === v ? "selected" : "") +
            ">" +
            t +
            "</option>",
        )
        .join("") +
      "</select></label><small>Встроенные записи созданы синтезатором Piper. Для своих фраз используется голос браузера. Его доступность, акцент и обработка через интернет зависят от устройства.</small><h3>Прогресс и словарь</h3><small>Хранятся в этом браузере. Перед сменой устройства или очисткой данных скачайте копию. Автоматической синхронизации нет.</small>" +
      btn("export", "Скачать копию данных", "outline") +
      '<label>Восстановить из файла JSON<input id="import" type="file" accept=".json,application/json"></label><small>Tempo · Занятия без обязательной серии дней. Время на главной — примерная длительность.</small></div>',
  );
}
function valid(d) {
  const str = (x) => typeof x === "string",
    langs = ["en", "de"],
    kinds = Object.keys(modes);
  if (
    d?.version !== 1 ||
    !langs.includes(d.lang) ||
    ![5, 10, 20, 30].includes(d.minutes) ||
    ![0.65, 0.8, 1, 1.15, 1.3].includes(d.speed) ||
    !["built", "us", "gb"].includes(d.voice) ||
    !Array.isArray(d.own) ||
    !d.own.every(
      (x) =>
        /^u[a-z0-9-]+$/.test(x.id) &&
        str(x.id) &&
        langs.includes(x.lang) &&
        ["word", "meaning", "text", "ru", "tip"].every((k) => str(x[k])),
    )
  )
    return false;
  let ids = new Map([...base, ...d.own].map((x) => [x.id, x.lang]));
  return (
    ids.size === base.length + d.own.length &&
    d.saved.every((x) => ids.has(x)) &&
    d.logs.every(
      (e) =>
        (ids.get(e.id) === e.lang ||
          (e.id === "local" && langs.includes(e.lang))) &&
        kinds.includes(e.kind) &&
        str(e.day),
    ) &&
    Object.entries(d.cards).every(
      ([id, c]) =>
        ids.has(id) &&
        Number.isInteger(c.gap) &&
        /^\d{4}-\d\d-\d\d$/.test(c.next),
    ) &&
    Object.entries(d.sessions).every(
      ([l, s]) =>
        langs.includes(l) &&
        ["one", "mix", "set", "review", ...kinds].includes(s.mode) &&
        Number.isInteger(s.pos) &&
        s.pos >= 0 &&
        s.pos < s.queue.length &&
        Number.isInteger(s.done) &&
        Array.isArray(s.retries) &&
        str(s.draft) &&
        s.queue.every((q) => ids.get(q.id) === l && kinds.includes(q.kind)),
    )
  );
}
document.addEventListener("input", (e) => {
  let t = e.target;
  if (t.id === "search") {
    query = t.value;
    list();
  }
  if (t.id === "draft") {
    session().draft = t.value;
    save();
    $('[data-a="show"]').textContent = t.value
      ? "Сверить с текстом"
      : "Показать текст";
  }
});
document.addEventListener("change", async (e) => {
  let t = e.target;
  if (t.id === "file") loadLocal(t.files[0]);
  if (t.id === "rate" && $("#local")) $("#local").playbackRate = +t.value;
  if (t.id === "filter") {
    filter = t.value;
    list();
  }
  if (t.id === "speed") {
    db.speed = +t.value;
    save();
    if (player) player.playbackRate = db.speed;
  }
  if (t.id === "voice") {
    db.voice = t.value;
    save();
  }
  if (t.id === "import" && t.files.length) {
    try {
      let d = JSON.parse(await t.files[0].text());
      if (!valid(d)) throw Error();
      if (confirm("Заменить текущий прогресс и словарь данными из файла?")) {
        db = d;
        save();
        go("home");
        toast("Копия восстановлена");
      }
    } catch {
      toast("Не удалось прочитать копию Tempo. Проверьте файл.");
    }
    t.value = "";
  }
});
document.addEventListener("submit", (e) => {
  if (e.target.id !== "addForm") return;
  e.preventDefault();
  let f = new FormData(e.target),
    v = (k) => f.get(k).trim(),
    word = v("word"),
    meaning = v("meaning");
  if (!word || !meaning) {
    toast("Введите фразу и перевод.");
    return;
  }
  db.own.unshift({
    id: "u" + Date.now().toString(36),
    lang: lang(),
    word,
    meaning,
    text: v("text") || word,
    ru: v("ru") || meaning,
    tip: "Выделите голосом главное слово. Сравните длину гласных и паузы.",
  });
  filter = "own";
  query = "";
  save();
  go("book");
});
document.addEventListener("click", (e) => {
  let b = e.target.closest("[data-a]");
  if (!b) return;
  let [a, v] = b.dataset.a.split(":");
  switch (a) {
    case "go":
      go(v);
      break;
    case "point":
      setPoint(v);
      break;
    case "repeat": {
      let a = $("#local");
      a.currentTime = from;
      a.play().catch(() =>
        toast("Выберите аудиофайл, который поддерживает браузер."),
      );
      break;
    }
    case "heard":
      db.logs.push({ lang: lang(), kind: "listen", id: "local", day: day() });
      save();
      b.disabled = true;
      b.textContent = "Практика отмечена";
      break;
    case "close":
      dialog.close();
      break;
    case "time":
      db.minutes = +v;
      save();
      render();
      break;
    case "language":
      modal(
        "Язык занятий",
        '<div class="stack">' +
          Object.entries(names)
            .map(([l, t]) =>
              btn(
                "lang:" + l,
                flag(l) + t + (l === lang() ? icon("check") : ""),
                "outline",
              ),
            )
            .join("") +
          "</div><p>У каждого языка свой план и прогресс.</p>",
      );
      break;
    case "lang":
      db.lang = v;
      filter = "all";
      query = "";
      save();
      go("home");
      break;
    case "start":
      start(v);
      break;
    case "resume":
      go("lesson");
      break;
    case "replace":
      pending();
      break;
    case "review":
      start(
        "review",
        all()
          .filter(due)
          .map((x) => x.id),
      );
      break;
    case "one":
      start("one", [v]);
      break;
    case "set":
      start(
        "set",
        [...document.querySelectorAll(".entry")].map((x) => x.dataset.id),
      );
      break;
    case "next":
      next(v);
      break;
    case "show":
      session().shown = true;
      save();
      render();
      break;
    case "hide":
      session().hidden = !session().hidden;
      save();
      render();
      if (session().hidden) hear(find(session().queue[session().pos].id));
      break;
    case "hear":
      hear(find(v));
      break;
    case "record":
      record();
      break;
    case "mark":
      db.saved = db.saved.includes(v)
        ? db.saved.filter((id) => id !== v)
        : [...db.saved, v];
      save();
      if (page === "book" && filter === "saved") list();
      else b.outerHTML = bookmark(v);
      break;
    case "settings":
      settings();
      break;
    case "add":
      modal(
        "Своя карточка",
        '<form id="addForm" class="stack"><small>' +
          names[lang()] +
          '</small><label>Слово или выражение<input required maxlength="200" name="word"></label><label>Перевод<input required maxlength="200" name="meaning"></label><label>Пример, если есть<input maxlength="400" name="text"></label><label>Перевод примера<input maxlength="400" name="ru"></label><button class="primary">Добавить в словарь</button></form>',
      );
      break;
    case "export": {
      let link = document.createElement("a");
      link.href = URL.createObjectURL(
        new Blob([JSON.stringify(db)], { type: "application/json" }),
      );
      link.download = "tempo-" + day() + ".json";
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 30000);
      break;
    }
  }
});
dialog.addEventListener("close", () => {
  if (dialog.contains($("#notice"))) document.body.append($("#notice"));
});
window.addEventListener("pagehide", cleanup);
let localURL = null,
  from = 0,
  to = 0;
function studio() {
  return (
    '<div class="lesson">' +
    btn("go:practice", "К практике", "outline") +
    '<section class="panel"><h2>Живая речь</h2><label>Аудиофайл с устройства<input id="file" type="file" accept="audio/*"></label><p class="muted">Файл остаётся на устройстве. Отрывок и заметки доступны, пока открыт плеер.</p><div id="studio"></div></section></div>'
  );
}
function loadLocal(file) {
  if (!file) return;
  cleanup();
  localURL = URL.createObjectURL(file);
  from = to = 0;
  $("#studio").innerHTML =
    '<p>Послушайте запись один раз целиком или выберите 10–20 секунд. В нужных местах отметьте начало и конец.</p><audio id="local" controls src="' +
    localURL +
    '"></audio><div class="line">' +
    btn("point:from", "Начало здесь", "outline") +
    btn("point:to", "Конец здесь", "outline") +
    btn("point:reset", "Сбросить") +
    '</div><p id="bounds">Вся запись</p><label>Скорость<select id="rate"><option value=".65">0.65×</option><option value=".8">0.8×</option><option selected value="1">1×</option><option value="1.15">1.15×</option></select></label><div class="line"><label style="display:flex"><input type="checkbox" id="loop">Зациклить</label>' +
    btn("repeat", icon("play") + "С начала отрывка", "primary") +
    '</div><label>Какие слова удалось разобрать?<textarea placeholder="Запишите по памяти, затем прослушайте ещё раз"></textarea></label><p>Вернитесь к обычной скорости. Перескажите смысл своими словами и повторите одну реплику с той же интонацией.</p>' +
    btn("heard", "Отметить практику", "outline") +
    "";
  let a = $("#local");
  a.onerror = () => toast("Браузер не смог открыть запись. Попробуйте MP3.");
  a.ontimeupdate = () => {
    if (to && a.currentTime >= to && !a.paused) {
      if ($("#loop").checked) a.currentTime = from;
      else a.pause();
    }
  };
  a.onended = () => {
    if ($("#loop").checked) {
      a.currentTime = from;
      a.play();
    }
  };
}
function setPoint(v) {
  let t = $("#local").currentTime;
  if (v === "reset") from = to = 0;
  if (v === "from") {
    from = t;
    if (to <= from) to = 0;
  }
  if (v === "to") {
    if (t <= from + 0.1) {
      toast("Поставьте конец после начала отрывка.");
      return;
    }
    to = t;
  }
  $("#bounds").textContent =
    "От " +
    from.toFixed(1) +
    " с " +
    (to ? "до " + to.toFixed(1) + " с" : "до конца записи");
}
window.speechSynthesis?.getVoices();
render();
if ("serviceWorker" in navigator && location.protocol !== "file:")
  navigator.serviceWorker.register("./sw.js").catch(() => {});
