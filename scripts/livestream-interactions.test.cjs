const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const vm = require('node:vm')
const ts = require('typescript')
const path = require('node:path')

function loadHandler(file, name, context) {
  const source = ts.createSourceFile(file, fs.readFileSync(path.join(__dirname, '../src/', file), 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
  let handler
  function visit(node) {
    if (ts.isVariableDeclaration(node) && node.name.getText(source) === name) handler = node.initializer.getText(source)
    ts.forEachChild(node, visit)
  }
  visit(source)
  assert.ok(handler, `${name} exists`)
  const { outputText } = ts.transpileModule(`globalThis.handler = ${handler}`, { compilerOptions: { target: ts.ScriptTarget.ES2022 } })
  const sandbox = { ...context }
  vm.runInNewContext(outputText, sandbox)
  return sandbox.handler
}

const room = 'features/livestream/components/live-room-view.tsx'
const chat = 'features/livestream/components/chat-panel.tsx'
for (const outcome of ['success', 'rejected', 'unavailable']) {
  test(`share ${outcome}: show copied only after clipboard succeeds`, async () => {
    let resolve, reject
    const values = [], errors = []
    const handler = loadHandler(room, 'handleShare', {
      setCopied: (value) => values.push(value),
      navigator: outcome === 'unavailable' ? {} : { clipboard: { writeText: (url) => {
        assert.equal(url, 'https://pipevid.test/live/room')
        return new Promise((a, b) => { resolve = a; reject = b })
      } } },
      window: { location: { href: 'https://pipevid.test/live/room' } },
      setTimeout: () => {}, toast: { error: (message) => errors.push(message) },
    })
    const result = handler()
    assert.deepEqual(values, [false])
    if (outcome === 'success') resolve()
    if (outcome === 'rejected') reject(new Error('denied'))
    await result
    assert.deepEqual(values, outcome === 'success' ? [false, true] : [false])
    assert.equal(errors.length, outcome === 'success' ? 0 : 1)
  })
}
function chatContext(overrides = {}) {
  const state = { draft: ' hello ', error: null, busy: false, calls: 0 }
  const context = {
    message: state.draft, isLive: true, streamId: 'room', sendingRef: { current: false },
    getAuthToken: () => 'token',
    setSending: (value) => { state.busy = value },
    setMessage: (value) => { state.draft = typeof value === 'function' ? value(state.draft) : value },
    setSendError: (value) => { state.error = value },
    livestreamApi: { sendChatMessage: async (id, text) => { state.calls++; assert.equal(text, 'hello') } },
    ...overrides,
  }
  return { state, context }
}
for (const kind of ['offline', 'anonymous', 'empty']) {
  test(`chat ${kind}: no request and no draft erased`, async () => {
    const { state, context } = chatContext(kind === 'offline' ? { isLive: false } : kind === 'anonymous' ? { getAuthToken: () => null } : { message: '  ' })
    await loadHandler(chat, 'handleSubmitMessage', context)({ preventDefault() {} })
    assert.equal(state.calls, 0)
    assert.equal(state.draft, ' hello ')
    if (kind === 'anonymous') assert.equal(state.error, 'Đăng nhập để tham gia trò chuyện.')
  })
}
test('chat: pending request blocks duplicate submit; failure preserves a newer draft', async () => {
  let reject
  const { state, context } = chatContext()
  context.livestreamApi.sendChatMessage = () => { state.calls++; return new Promise((_, fail) => { reject = fail }) }
  const handler = loadHandler(chat, 'handleSubmitMessage', context)
  const pending = handler({ preventDefault() {} })
  await handler({ preventDefault() {} })
  assert.equal(state.calls, 1)
  assert.equal(state.busy, true)
  state.draft = 'new draft'
  reject(new Error('offline'))
  await pending
  assert.equal(state.draft, 'new draft')
  assert.equal(state.busy, false)
  assert.equal(context.sendingRef.current, false)
  assert.equal(state.error, 'Không gửi được tin nhắn, thử lại nhé.')
})
test('chat: failed request restores old draft when input is still empty', async () => {
  const { state, context } = chatContext({ livestreamApi: { sendChatMessage: () => Promise.reject(new Error('too many requests')) } })
  await loadHandler(chat, 'handleSubmitMessage', context)({ preventDefault() {} })
  assert.equal(state.draft, 'hello')
  assert.equal(state.error, 'Bạn gửi quá nhanh, hãy chờ một chút.')
})
for (const [file, handlerName, extra] of [[room, 'handleHeart', { streamItem: { id: 'room', is_live: false } }], [chat, 'handleSendHeart', { streamId: 'room', isLive: false }]]) {
  test(`${handlerName}: no heart request for a room known to be offline`, () => {
    let calls = 0
    loadHandler(file, handlerName, { ...extra, livestreamApi: { heartStream() { calls++ } } })()
    assert.equal(calls, 0)
  })
}
