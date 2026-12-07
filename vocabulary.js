"use strict";

const lexicons = new Map();
const common = {
  en: {
    hello: "привет",
    hi: "привет",
    book: "книга",
    run: "бежать",
    work: "работать",
    take: "брать",
    get: "получать",
    go: "идти",
    make: "делать",
    do: "делать",
    have: "иметь",
    be: "быть",
    see: "видеть",
    like: "нравиться",
    love: "любовь",
    time: "время",
    right: "правый",
    light: "свет",
    water: "вода",
    house: "дом",
    home: "дом",
    world: "мир",
    learn: "учить",
    study: "изучать",
    speak: "говорить",
    listen: "слушать",
    look: "смотреть",
    watch: "смотреть",
    read: "читать",
    write: "писать",
    play: "играть",
    help: "помощь",
    break: "перерыв",
    bank: "банк",
    train: "поезд",
    set: "набор",
    kind: "добрый",
    fine: "хорошо",
    good: "хороший",
    day: "день",
    new: "новый",
    hard: "трудный",
    mean: "означать",
    miss: "скучать",
    fall: "падать",
    spring: "весна",
    change: "изменение",
    sound: "звук",
    word: "слово",
    language: "язык",
    dog: "собака",
    cat: "кошка",
    apple: "яблоко",
    thanks: "спасибо",
    "thank you": "спасибо",
  },
  de: {
    hallo: "привет",
    danke: "спасибо",
    bitte: "пожалуйста",
    lernen: "учить",
    gehen: "идти",
    sein: "быть",
    haben: "иметь",
    sprechen: "говорить",
    gut: "хорошо",
    morgen: "завтра",
    tschüss: "пока",
    heute: "сегодня",
    arbeiten: "работать",
    lesen: "читать",
    schreiben: "писать",
    essen: "есть",
    trinken: "пить",
  },
};
function wordKey(word) {
  return word
    .normalize("NFC")
    .trim()
    .replace(/\s+/g, " ")
    .replace(/[’‘]/g, "'")
    .toLowerCase();
}
function dictionary() {
  if (!lexicons.has(lang())) {
    const index = new Map();
    const rows = lang() === "en" ? lexEN : lexDE;
    for (const row of rows) {
      const key = wordKey(row[0]);
      if (!index.has(key)) index.set(key, []);
      index.get(key).push(row);
    }
    lexicons.set(lang(), index);
  }
  return lexicons.get(lang());
}
function lookup(value) {
  const raw = value.trim().replace(/[.!?]+$/, "");
  const bare = lang() === "de" ? raw.replace(/^(der|die|das)\s+/i, "") : raw;
  const key = wordKey(bare);
  const rows = dictionary().get(key) || [];
  const exact = rows.find((row) => row[0] === bare);
  const noun = exact || rows[0];
  const preferred =
    Object.hasOwn(common[lang()], key) && !(exact?.[1] && lang() === "de")
      ? common[lang()][key]
      : null;
  const learned = base.find(
    (x) => x.lang === lang() && wordKey(x.word) === wordKey(raw),
  );
  const options = [
    learned?.meaning,
    preferred,
    ...(exact?.slice(2) || []),
    ...rows.flatMap((row) => row.slice(2)),
  ].filter(Boolean);
  return {
    meanings: [...new Set(options.map((t) => t.replace(/\u0301/g, "")))],
    article: noun?.[1] ? noun[1] + " " + noun[0] : "",
  };
}

function deckControls(count) {
  const foreign = names[lang()];
  return (
    '<div class="deck"><h3>Карточки для самопроверки</h3><p class="muted small">Вспомните ответ, откройте перевод и отметьте, насколько легко было вспомнить.</p><div class="line"><select id="direction" aria-label="Что показать первым"><option value="foreign">' +
    foreign +
    ' → Русский</option><option value="ru">Русский → ' +
    foreign +
    '</option></select><label class="inline-check"><input type="checkbox" id="shuffle" checked>Перемешать</label>' +
    btn("set", icon("words") + "Начать · " + count, "primary") +
    "</div></div>"
  );
}
function startDeck() {
  const ids = Array.from(
    document.querySelectorAll(".entry"),
    (row) => row.dataset.id,
  );
  if ($("#shuffle").checked) {
    for (let i = ids.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [ids[i], ids[j]] = [ids[j], ids[i]];
    }
  }
  start("set", ids, false, $("#direction").value === "foreign");
}
const onlineNote =
  '<small>Онлайн-перевод отправляет текст в MyMemory. Встроенный <a href="https://github.com/Grishiset/tempo-languages#источники-словаря" target="_blank" rel="noopener">словарь FreeDict</a> работает офлайн.</small>';
async function translate(word, signal) {
  const params = new URLSearchParams({ q: word, langpair: lang() + "|ru" });
  const response = await fetch(
    "https://api.mymemory.translated.net/get?" + params,
    {
      signal: AbortSignal.any([signal, AbortSignal.timeout(10000)]),
      credentials: "omit",
      referrerPolicy: "no-referrer",
    },
  );
  if (!response.ok) throw Error("Сервис перевода недоступен.");
  const data = await response.json();
  const answer = data.responseData?.translatedText?.trim();
  if (data.quotaFinished || Number(data.responseStatus) === 429)
    throw Error("Лимит онлайн-перевода исчерпан. Попробуйте позже.");
  if (
    Number(data.responseStatus) !== 200 ||
    !answer ||
    wordKey(answer) === wordKey(word)
  )
    throw Error("Перевод не найден.");
  return answer;
}
function message(error) {
  return error.name === "Error"
    ? error.message
    : "Нет связи с переводчиком. Введите перевод вручную или попробуйте позже.";
}
function newCard(word, meaning, text, ru) {
  return {
    id: "u" + crypto.randomUUID(),
    lang: lang(),
    word,
    meaning,
    text: text || word,
    ru: ru || meaning,
    tip: "Выделите голосом главное слово. Сравните длину гласных и паузы.",
  };
}
function commitWords(cards, editedId) {
  const own = editedId
    ? db.own.map((x) => (x.id === editedId ? { ...cards[0], id: editedId } : x))
    : [...cards, ...db.own];
  try {
    localStorage.setItem(key, JSON.stringify({ ...db, own }));
  } catch {
    toast("Не удалось сохранить. Проверьте свободное место в браузере.");
    return;
  }
  db.own = own;
  filter = "own";
  query = "";
  go("book");
  toast(
    editedId ? "Карточка обновлена" : "Добавлено карточек · " + cards.length,
  );
}
function pairKey(word, meaning) {
  return JSON.stringify([wordKey(word), wordKey(meaning)]);
}
function openWord(card) {
  const example = card && (card.text !== card.word || card.ru !== card.meaning);
  modal(
    card ? "Изменить карточку" : "Добавить в словарь",
    '<form id="addForm" class="stack">' +
      (card ? "" : btn("bulk", "Вставить список слов", "outline")) +
      "<label>" +
      names[lang()] +
      ' · слово или фраза<input name="word" required autofocus autocomplete="off" value="' +
      esc(card?.word) +
      '"></label><div id="article"></div>' +
      '<label>Перевод на русский<input name="meaning" required placeholder="Подставится из словаря" value="' +
      esc(card?.meaning) +
      '"></label>' +
      '<div id="choices"></div><small role="status" id="hint"></small>' +
      '<button type="submit" class="primary">Сохранить карточку</button>' +
      "<details " +
      (example ? "open" : "") +
      '><summary>Добавить пример</summary><label>Фраза<input name="text" value="' +
      esc(example ? card.text : "") +
      '"></label><label>Перевод примера<input name="ru" value="' +
      esc(example ? card.ru : "") +
      '"></label></details>' +
      '<button type="button" class="outline" id="online">Перевести онлайн</button>' +
      onlineNote +
      "</form>",
  );
  const form = $("#addForm"),
    word = form.elements.word,
    meaning = form.elements.meaning,
    hint = $("#hint"),
    choices = $("#choices"),
    article = $("#article"),
    online = $("#online");
  let controller,
    manual = Boolean(card);
  function suggest() {
    controller?.abort();
    online.disabled = false;
    const result = lookup(word.value);
    if (!manual) meaning.value = result.meanings[0] || "";
    hint.textContent = !word.value.trim()
      ? ""
      : result.meanings.length
        ? "Проверьте значение перед сохранением."
        : "Можно вписать перевод или воспользоваться онлайн-переводом.";
    choices.replaceChildren();
    article.replaceChildren();
    if (result.article && result.article !== word.value.trim()) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "outline small";
      button.textContent = "С артиклем · " + result.article;
      button.onclick = () => {
        word.value = result.article;
        suggest();
      };
      article.append(button);
    }
    if (result.meanings.length > 1) {
      const select = document.createElement("select");
      select.setAttribute("aria-label", "Другие значения");
      select.add(
        new Option("Выбрать значение · " + result.meanings.length, ""),
      );
      for (const t of result.meanings) select.add(new Option(t, t));
      select.onchange = () => {
        if (select.value) {
          meaning.value = select.value;
          manual = true;
          controller?.abort();
          online.disabled = false;
        }
      };
      choices.append(select);
    }
  }
  word.oninput = () => {
    manual = false;
    suggest();
  };
  if (!card)
    word.onpaste = (e) => {
      const text = e.clipboardData.getData("text").trim();
      if (/[\n\t]/.test(text)) {
        e.preventDefault();
        openBulk();
        $("#batch").value = text;
      }
    };
  meaning.oninput = () => {
    manual = true;
    controller?.abort();
    online.disabled = false;
  };
  online.onclick = async () => {
    if (!word.reportValidity() || !word.value.trim()) return;
    controller?.abort();
    controller = new AbortController();
    const { signal } = controller;
    online.disabled = true;
    hint.textContent = "Ищу перевод…";
    try {
      const answer = await translate(word.value.trim(), signal);
      if (!signal.aborted) {
        meaning.value = answer;
        manual = true;
        hint.textContent = "Проверьте перевод MyMemory.";
      }
    } catch (error) {
      if (!signal.aborted) hint.textContent = message(error);
    } finally {
      if (!signal.aborted) online.disabled = false;
    }
  };
  dialog.addEventListener("close", () => controller?.abort(), { once: true });
  form.onsubmit = (e) => {
    e.preventDefault();
    const w = word.value.trim(),
      m = meaning.value.trim();
    if (!w || !m) {
      hint.textContent = "Укажите слово и перевод.";
      return;
    }
    if (
      all().some(
        (x) =>
          x.id !== card?.id &&
          x.id.startsWith("u") &&
          pairKey(x.word, x.meaning) === pairKey(w, m),
      )
    ) {
      hint.textContent = "Такая карточка уже есть в «Моих словах».";
      return;
    }
    const text = form.elements.text.value.trim(),
      ru = form.elements.ru.value.trim();
    if (Boolean(text) !== Boolean(ru)) {
      form.querySelector("details").open = true;
      hint.textContent = "Заполните оба поля примера или оставьте оба пустыми.";
      return;
    }
    commitWords([newCard(w, m, text, ru)], card?.id);
  };
  suggest();
  word.focus();
}

function parseLines(text) {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const match = /\t+|\s*[=;]\s*|\s+[-–—]\s+/.exec(line);
      if (!match) return { word: line, meaning: "" };
      return {
        word: line.slice(0, match.index).trim(),
        meaning: line.slice(match.index + match[0].length).trim(),
      };
    });
}
function openBulk() {
  const seed = $("#addForm").elements.word.value.trim();
  modal(
    "Список слов",
    '<div class="stack"><label>' +
      names[lang()] +
      ' · по одному слову или фразе на строку<textarea id="batch" rows="8" placeholder="' +
      (lang() === "en"
        ? "apple&#10;take a break = сделать перерыв"
        : "das Haus&#10;Guten Tag = Добрый день") +
      '"></textarea></label><small>Можно вставить два столбца из таблицы или пары через знак равенства. Исправьте варианты прямо в списке.</small>' +
      '<button id="fill" class="outline">Подставить переводы из словаря</button><div role="status" id="batchStatus"></div><button id="storeBatch" class="primary">Сохранить карточки</button><button id="webBatch" class="outline">Перевести пропуски онлайн</button>' +
      onlineNote +
      "</div>",
  );
  const field = $("#batch"),
    status = $("#batchStatus"),
    fill = $("#fill"),
    store = $("#storeBatch"),
    web = $("#webBatch");
  field.value = seed;
  field.focus();
  const format = (rows) => {
    field.value = rows
      .map((r) => r.word + (r.meaning ? " = " + r.meaning : ""))
      .join("\n");
  };
  function prepare() {
    const rows = parseLines(field.value);
    let added = 0;
    for (const row of rows)
      if (!row.meaning) {
        row.meaning = lookup(row.word).meanings[0] || "";
        if (row.meaning) added++;
      }
    format(rows);
    const missing = rows.filter((r) => !r.word || !r.meaning).length;
    status.textContent = rows.length
      ? "Строк · " +
        rows.length +
        ". Требуют заполнения · " +
        missing +
        ". Проверьте переводы."
      : "Вставьте слова в поле выше.";
    return { rows, missing, added };
  }
  fill.onclick = prepare;
  field.oninput = () => (status.textContent = "");
  store.onclick = () => {
    const { rows, missing, added } = prepare();
    if (!rows.length || missing) return;
    if (added) {
      status.textContent =
        "Переводы подставлены. Проверьте их и нажмите «Сохранить карточки» ещё раз.";
      return;
    }
    const known = new Set(
      db.own
        .filter((x) => x.lang === lang())
        .map((x) => pairKey(x.word, x.meaning)),
    );
    const cards = [];
    for (const { word, meaning } of rows) {
      const key = pairKey(word, meaning);
      if (!known.has(key)) {
        known.add(key);
        cards.push(newCard(word, meaning));
      }
    }
    if (cards.length) commitWords(cards);
    else status.textContent = "Все эти пары уже есть в «Моих словах».";
  };
  const controller = new AbortController();
  dialog.addEventListener("close", () => controller.abort(), { once: true });
  web.onclick = async () => {
    const { rows } = prepare(),
      missing = rows.filter((r) => r.word && !r.meaning);
    if (!missing.length) return;
    field.readOnly = fill.disabled = store.disabled = web.disabled = true;
    try {
      for (const [index, row] of missing.entries()) {
        status.textContent =
          "Перевожу · " + (index + 1) + " из " + missing.length;
        row.meaning = await translate(row.word, controller.signal);
        format(rows);
      }
      status.textContent = "Проверьте переводы перед сохранением.";
    } catch (error) {
      status.textContent = message(error);
    } finally {
      field.readOnly = fill.disabled = store.disabled = web.disabled = false;
    }
  };
}
