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

const card = 'features/channel/components/post-card.tsx'
for (const failure of [false, true]) {
  test(`post like ${failure ? 'failure rolls back and unlocks' : 'success uses server count'}; double clicks send once`, async () => {
    let resolve, reject, calls = 0, state = { liked: false, count: 0 }, busy = false, errors = 0
    const likingRef = { current: false }
    const handler = loadHandler(card, 'handleToggleLike', {
      likingRef, requireAuth: () => true, likeState: state, post: { id: 'post' },
      setLiking: (value) => { busy = value }, setLikeState: (value) => { state = value },
      postApi: { togglePostLike: () => { calls++; return new Promise((a,b) => { resolve = a; reject = b }) } },
      toast: { error: () => errors++ }, console: { error() {} },
    })
    const request = handler(); await handler()
    assert.equal(calls, 1); assert.equal(busy, true); assert.equal(state.liked, true)
    if (failure) reject(new Error('offline')); else resolve({ liked: true, total_likes: 5 })
    await request
    assert.equal(state.liked, !failure); assert.equal(state.count, failure ? 0 : 5)
    assert.equal(busy, false); assert.equal(likingRef.current, false); assert.equal(errors, failure ? 1 : 0)
  })
}
test('anonymous post like does not change state or send request', async () => {
  await loadHandler(card, 'handleToggleLike', { likingRef: { current: false }, requireAuth: () => false })()
})
for (const failure of ['none', 'posts', 'channel']) {
  test(`wall load ${failure}: resolve username before fetching content and distinguish errors`, async () => {
    const state = {}, calls = []
    const setters = Object.fromEntries(['Loading','ChannelError','PostsError','VideosError','ChannelData','Posts','Videos','IsSubscribed','SubscriberCount'].map((key) => ['set'+key, (value) => { state[key] = value }]))
    const handler = loadHandler('features/channel/components/channel-detail-view.tsx', 'loadChannel', {
      ...setters, useCallback: (fn) => fn, loadGeneration: { current: 0 }, channelId: 'username',
      videoApi: {
        getChannelDetails: async () => { if (failure === 'channel') throw new Error('missing'); return { id: 'author-id', is_following: true, subscribers_count: 2 } },
        getVideosByCreator: async (id) => { calls.push(id); return { data: [] } },
      },
      postApi: { listUserPosts: async (id) => { calls.push(id); if (failure === 'posts') throw new Error('offline'); return { data: [{ id: 'post' }] } } },
    })
    await handler()
    assert.equal(state.Loading, false)
    assert.equal(state.ChannelError, failure === 'channel')
    if (failure === 'channel') assert.equal(calls.length, 0)
    else {
      assert.deepEqual(calls, ['author-id', 'author-id'])
      assert.equal(state.PostsError, failure === 'posts')
      assert.equal(state.Posts.length, failure === 'posts' ? 0 : 1)
    }
  })
}
