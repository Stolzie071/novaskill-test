/**
 * Telegram → Google Sheets. Runs on Google's one-minute time trigger.
 * Add TELEGRAM_BOT_TOKEN in Project Settings → Script properties, then run setupBot.
 * The token is never included in the website or sheet.
 */
const BOT_CONFIG = Object.freeze({
  spreadsheetId: '15-ZDnp7kfWnDYJpj3lsgn5kY1xrCIjiI7qqNLbe4ytc',
  username: 'iloyoutempBot',
  reportSheet: 'Задание №1',
  emailSheet: 'Задача 2',
});

function setupBot() {
  const me = telegram_('getMe', {});
  if (String(me.username).toLowerCase() !== BOT_CONFIG.username.toLowerCase()) {
    throw new Error('Токен принадлежит другому боту. Нужен @' + BOT_CONFIG.username);
  }
  prepareSpreadsheet_();
  const webhook = telegram_('getWebhookInfo', {});
  if (webhook.url) {
    throw new Error('У бота уже настроен webhook. Сначала уточните, используется ли он другим проектом.');
  }
  telegram_('setMyCommands', {
    commands: [
      { command: 'start', description: 'Как сохранить email в таблицу' },
      { command: 'help', description: 'Помощь' },
    ],
  });
  telegram_('setMyDescription', {
    description: 'Отправьте email — он появится в таблице NovaSkill. Сообщения обрабатываются примерно раз в минуту.',
  });
  const existing = ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'syncEmails');
  if (existing.length === 0) ScriptApp.newTrigger('syncEmails').timeBased().everyMinutes(1).create();
  existing.slice(1).forEach(t => ScriptApp.deleteTrigger(t));
  console.log('Готово: https://t.me/' + me.username + '. Отправьте email и запустите syncEmails для немедленной проверки.');
}

function syncEmails() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(1000)) return;
  try {
    const properties = PropertiesService.getScriptProperties();
    const offset = Number(properties.getProperty('TELEGRAM_OFFSET') || '0');
    if (!Number.isSafeInteger(offset) || offset < 0) throw new Error('Некорректный TELEGRAM_OFFSET');
    const sheet = SpreadsheetApp.openById(BOT_CONFIG.spreadsheetId).getSheetByName(BOT_CONFIG.emailSheet);
    if (!sheet) throw new Error('Сначала запустите setupBot: лист для email ещё не создан.');
    const updates = telegram_('getUpdates', { offset, limit: 100, timeout: 0, allowed_updates: ['message'] });
    updates.sort((a, b) => a.update_id - b.update_id);
    updates.forEach(update => {
      handleUpdate_(update, {
        save: emails => persistEmails_(sheet, update, emails),
        reply: text => reply_(update.message.chat.id, text),
      });
      // Advance only after successful storage. A failed reply cannot duplicate rows on retry.
      properties.setProperty('TELEGRAM_OFFSET', String(update.update_id + 1));
    });
  } finally {
    lock.releaseLock();
  }
}

function handleUpdate_(update, io) {
  const message = update.message;
  if (!message || !message.chat || message.chat.type !== 'private') return;
  const text = typeof message.text === 'string' ? message.text.trim() : '';
  if (/^\/(start|help)(?:@\w+)?(?:\s|$)/i.test(text)) {
    io.reply('Привет! Отправь email, и я сохраню его на листе «Задача 2» в таблице NovaSkill. Можно отправить несколько адресов. Сообщения обрабатываются примерно раз в минуту.');
    return;
  }
  const emails = extractEmails_(text);
  if (emails.length === 0) {
    io.reply('Не нашёл email. Пришли адрес в формате name@example.com.');
    return;
  }
  io.save(emails);
  io.reply('Сохранено в таблицу:\n' + emails.join('\n'));
}

function extractEmails_(text) {
  // Practical address extraction: includes plus aliases, subdomains and Unicode domains.
  const candidates = String(text).match(/[^\s@<>()\[\],;:"\\]+@[^\s@<>()\[\],;:"\\]+/gu) || [];
  return [...new Set(candidates.map(x => x.replace(/[.!?]+$/, '')).filter(email => {
    const parts = email.split('@');
    if (parts.length !== 2 || email.length > 254 || !parts[0] || parts[0].length > 64) return false;
    if (parts[0].startsWith('.') || parts[0].endsWith('.') || parts[0].includes('..')) return false;
    const labels = parts[1].split('.');
    return labels.length >= 2 && labels.every(label => label.length > 0 && label.length <= 63 && /^[\p{L}\p{N}](?:[\p{L}\p{N}-]*[\p{L}\p{N}])?$/u.test(label));
  }))].slice(0, 20);
}

function persistEmails_(sheet, update, emails) {
  const lastRow = sheet.getLastRow();
  if (lastRow > 1) {
    const seen = sheet.getRange(2, 3, lastRow - 1, 1).createTextFinder(String(update.update_id)).matchEntireCell(true).findNext();
    if (seen) return false;
  }
  const received = new Date(Number(update.message.date) * 1000);
  const rows = emails.map(email => [safeCell_(email), received, String(update.update_id)]);
  sheet.getRange(lastRow + 1, 1, rows.length, 3).setValues(rows);
  return true;
}

function safeCell_(value) {
  // Sheets interprets leading = as a formula; keep untrusted email text literal.
  return /^[=+\-@']/.test(value) ? "'" + value : value;
}

function reply_(chatId, text) {
  try {
    telegram_('sendMessage', { chat_id: chatId, text });
  } catch (error) {
    // Blocking/deleting a conversation does not prevent already received email storage.
    if (error.telegramCode === 403 || error.telegramCode === 400) {
      console.warn('Telegram не разрешил ответить пользователю; сохранённые данные оставлены в таблице.');
      return;
    }
    throw error;
  }
}

function telegram_(method, payload) {
  const token = (PropertiesService.getScriptProperties().getProperty('TELEGRAM_BOT_TOKEN') || '').trim();
  if (!token) throw new Error('Добавьте TELEGRAM_BOT_TOKEN в настройках проекта → Свойства скрипта.');
  let data;
  try {
    const response = UrlFetchApp.fetch('https://api.telegram.org/bot' + token + '/' + method, {
      method: 'post', contentType: 'application/json', payload: JSON.stringify(payload), muteHttpExceptions: true,
    });
    data = JSON.parse(response.getContentText());
  } catch (_error) {
    // Do not leak the token via UrlFetchApp exception URLs or logs.
    throw new Error('Не удалось выполнить запрос к Telegram: ' + method + '. Повторите запуск позже.');
  }
  if (!data.ok) {
    const error = new Error('Telegram вернул ошибку ' + data.error_code + ' для ' + method);
    error.telegramCode = data.error_code;
    throw error;
  }
  return data.result;
}

function prepareSpreadsheet_() {
  const book = SpreadsheetApp.openById(BOT_CONFIG.spreadsheetId);
  book.setSpreadsheetTimeZone('Europe/Moscow');
  let report = book.getSheetByName(BOT_CONFIG.reportSheet);
  if (!report) {
    report = book.getSheetByName('Задание 1');
    if (report) report.setName(BOT_CONFIG.reportSheet);
    else report = book.insertSheet(BOT_CONFIG.reportSheet);
  }
  if (report.getLastRow() === 0) {
    const rows = [
      ['Параметр', 'Значение'],
      ['Проект', 'NovaSkill — интерактивный отчёт'],
      ['Ссылка на страницу', 'Добавить после публикации'],
      ['Вывод', 'Предлагаю пилот собственной команды с вечерним покрытием: 7 менеджеров в смене, 10 сотрудников при 5/2 или 12 с допущением о резерве 20%. На пики нужны отдельные смены или временная помощь подрядчика. Полный переход стоит решать после проверки скорости ответа, полной оплаты за 14 дней и стоимости обеих моделей. Финансовая выгода по исходным данным не доказана.'],
      ['Использованные инструменты', 'OpenAI Codex; React; TypeScript; Vite; Playwright'],
      ['Фактическое время работы', 'Заполнить перед сдачей'],
      ['Telegram-бот', 'https://t.me/' + BOT_CONFIG.username],
      ['Как проверить бота', 'Отправьте email. Сообщения обрабатываются примерно раз в минуту. Запись появится на листе «Задача 2».'],
    ];
    report.getRange(1, 1, rows.length, 2).setValues(rows);
    report.getRange(1, 1, 1, 2).setFontWeight('bold').setBackground('#e5ead7');
    report.setColumnWidth(1, 220);
    report.setColumnWidth(2, 700);
    report.getRange(1, 2, rows.length, 1).setWrap(true);
    report.setFrozenRows(1);
  }
  let emails = book.getSheetByName(BOT_CONFIG.emailSheet);
  if (!emails) {
    emails = book.getSheetByName('Задание 2');
    if (emails) emails.setName(BOT_CONFIG.emailSheet);
    else emails = book.insertSheet(BOT_CONFIG.emailSheet);
  }
  if (emails.getLastRow() === 0) {
    emails.getRange(1, 1, 1, 3).setValues([['Email', 'Получено (МСК)', 'ID события']]);
    emails.getRange(1, 1, 1, 3).setFontWeight('bold').setBackground('#e5ead7');
    emails.setFrozenRows(1);
    emails.setColumnWidth(1, 340);
    emails.setColumnWidth(2, 180);
    emails.getRange('B2:B').setNumberFormat('dd.mm.yyyy hh:mm:ss');
    emails.hideColumns(3);
  } else {
    const headers = emails.getRange(1, 1, 1, 3).getValues()[0];
    if (headers[0] !== 'Email' || headers[2] !== 'ID события') {
      throw new Error('На листе «Задача 2» уже есть данные другого формата. Проверьте заголовки, скрипт их не перезаписывал.');
    }
  }
}

function stopBot() {
  ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'syncEmails').forEach(t => ScriptApp.deleteTrigger(t));
  console.log('Автоматическое получение сообщений остановлено. Таблица и её записи сохранены.');
}
