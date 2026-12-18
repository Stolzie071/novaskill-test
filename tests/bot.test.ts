import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'

function bot() {
  const context = vm.createContext({ console })
  vm.runInContext(readFileSync(new URL('../bot/Code.gs', import.meta.url), 'utf8'), context)
  return context
}

function update(id = 100, text = 'first@example.com') {
  return { update_id: id, message: { date: 1797580800, text, chat: { id: 1, type: 'private' } } }
}

test('extracts ordinary addresses, aliases, Unicode domains, punctuation and unique addresses', () => {
  const b = bot()
  const result = b.extractEmails_('Напиши: First.Test+tag@example.co.uk, next@пример.рф. First.Test+tag@example.co.uk')
  assert.deepEqual(Array.from(result), ['First.Test+tag@example.co.uk', 'next@пример.рф'])
  for (const text of ['hello', 'a@@b.com', 'a@localhost', 'a@-bad.com', 'a..b@test.com']) {
    assert.equal(b.extractEmails_(text).length, 0, text)
  }
})

test('only replies with success after saving and rejects non-email messages', () => {
  const b = bot()
  const events: string[] = []
  const io = { save: () => events.push('saved'), reply: () => events.push('reply') }
  b.handleUpdate_(update(), io)
  assert.deepEqual(events, ['saved', 'reply'])
  events.length = 0
  b.handleUpdate_(update(101, 'не адрес'), io)
  assert.deepEqual(events, ['reply'])
  events.length = 0
  assert.throws(() => b.handleUpdate_(update(), { save: () => { throw new Error('write failed') }, reply: () => events.push('reply') }))
  assert.deepEqual(events, [])
})

test('start/help do not create rows and group messages are ignored', () => {
  const b = bot()
  let saved = 0
  let replies = 0
  const io = { save: () => saved++, reply: () => replies++ }
  b.handleUpdate_(update(102, '/start'), io)
  b.handleUpdate_(update(103, '/help'), io)
  const groupUpdate = update(104)
  groupUpdate.message.chat.type = 'group'
  b.handleUpdate_(groupUpdate, io)
  assert.equal(saved, 0)
  assert.equal(replies, 2)
})

test('same update cannot create duplicate rows; same email in new message can', () => {
  const b = bot()
  const data: unknown[][] = [['Email', 'Получено (МСК)', 'ID события']]
  const sheet = {
    getLastRow: () => data.length,
    getRange: (row: number, col: number, count: number) => ({
      createTextFinder: (value: string) => ({
        matchEntireCell: () => ({ findNext: () => data.slice(row - 1, row - 1 + count).some(r => r[col - 1] === value) ? {} : null }),
      }),
      setValues: (rows: unknown[][]) => rows.forEach((value, i) => { data[row - 1 + i] = value }),
    }),
  }
  assert.equal(b.persistEmails_(sheet, update(100), ['first@example.com']), true)
  assert.equal(b.persistEmails_(sheet, update(100), ['first@example.com']), false)
  assert.equal(data.length, 2)
  assert.equal(b.persistEmails_(sheet, update(101), ['first@example.com']), true)
  assert.equal(data.length, 3)
})

test('email-looking text cannot inject a spreadsheet formula', () => {
  const b = bot()
  assert.equal(b.safeCell_('=foo@example.com'), "'=foo@example.com")
  assert.equal(b.safeCell_('normal+alias@example.com'), 'normal+alias@example.com')
})
