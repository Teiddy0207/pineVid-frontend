const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const vm = require('node:vm')
const ts = require('typescript')
const path = require('node:path')

function loadApi(apiFetch) {
  const source = fs.readFileSync(path.join(__dirname, '../src/lib/api/notification.ts'), 'utf8')
  const { outputText } = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } })
  const exports = {}
  vm.runInNewContext(outputText, { exports, require: () => ({ apiFetch }) })
  return exports
}

for (const [method, args, endpoint] of [
  ['markNotificationAsRead', ['notice-1'], '/notifications/notice-1/read'],
  ['markAllNotificationsAsRead', [], '/notifications/read-all'],
]) {
  test(`${method}: successful request resolves only after server response`, async () => {
    let release
    const api = loadApi((url, options) => {
      assert.equal(url, endpoint)
      assert.equal(options.method, 'POST')
      return new Promise((resolve) => { release = resolve })
    })
    let finished = false
    const result = api[method](...args).then((value) => { finished = true; return value })
    await Promise.resolve()
    assert.equal(finished, false)
    release({ success: true })
    assert.equal(await result, true)
  })
  test(`${method}: request failure reaches the UI error handler`, async () => {
    const error = new Error('request failed')
    const api = loadApi(() => Promise.reject(error))
    await assert.rejects(api[method](...args), (caught) => caught === error)
  })
}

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

for (const file of ['components/layout/header.tsx', 'features/notifications/components/notifications-view.tsx']) {
  for (const fail of [false, true]) {
    test(`${file}: marking one ${fail ? 'fails without changing read state or navigating' : 'succeeds and updates once'}`, async () => {
      let notifications = [{ id: 'one', is_read: false, target_url: '/watch/one' }]
      let unread = 1
      let errorCount = 0
      const routes = []
      const pendingReads = { current: new Set() }
      const handler = loadHandler(file, 'handleNotificationClick', {
        getAuthToken: () => 'token', pendingReads,
        markNotificationAsRead: () => fail ? Promise.reject(new Error('offline')) : Promise.resolve(true),
        setNotifications: (update) => { notifications = update(notifications) },
        setUnreadCount: (update) => { unread = update(unread) },
        setShowNotifDropdown: () => {},
        toast: { error: () => { errorCount++ } },
        router: { push: (url) => routes.push(url) }, console: { error() {} },
      })
      await handler(notifications[0])
      assert.equal(notifications[0].is_read, !fail)
      assert.equal(unread, fail ? 1 : 0)
      assert.equal(routes.length, fail ? 0 : 1)
      assert.equal(errorCount, fail ? 1 : 0)
      assert.equal(pendingReads.current.size, 0)
    })
    test(`${file}: marking all ${fail ? 'preserves state on failure' : 'updates after success'}`, async () => {
      let notifications = [{ id: 'one', is_read: false }]
      let unread = 1
      let success = 0
      const busy = []
      const handler = loadHandler(file, 'handleMarkAllRead', {
        getAuthToken: () => 'token', markingAll: false,
        markAllNotificationsAsRead: () => fail ? Promise.reject(new Error('offline')) : Promise.resolve(true),
        setNotifications: (update) => { notifications = update(notifications) },
        setUnreadCount: (value) => { unread = value },
        setMarkingAll: (value) => busy.push(value),
        toast: { error() {}, success: () => { success++ } },
        router: { push() {} }, console: { error() {} },
      })
      await handler()
      assert.equal(notifications[0].is_read, !fail)
      assert.equal(unread, fail ? 1 : 0)
      assert.deepEqual(busy, [true, false])
      if (fail) assert.equal(success, 0)
    })
  }
}

for (const tab of ['history', 'saved', 'following']) {
  test(`library ${tab}: failed load is not rendered as an empty success; retry clears error`, async () => {
    let failing = true
    let loading = { history: false, saved: false, following: false }
    let errors = { history: false, saved: false, following: false }
    let data = null
    const request = () => failing ? Promise.reject(new Error('offline')) : Promise.resolve({ data: [] })
    const handler = loadHandler('features/profile/components/viewer-profile.tsx', 'loadLibrary', {
      useCallback: (callback) => callback,
      getAuthToken: () => 'token', router: { push() {} },
      videoApi: { getWatchHistory: request, getSavedVideos: request },
      followApi: { listFollowing: request }, toVideoItem: (item) => item,
      setLibraryLoading: (update) => { loading = update(loading) },
      setLibraryErrors: (update) => { errors = update(errors) },
      setHistoryVideos: (value) => { data = value },
      setSavedVideos: (value) => { data = value },
      setFollowingChannels: (value) => { data = value }, console: { error() {} },
    })
    handler(tab)
    assert.equal(loading[tab], true)
    await new Promise((resolve) => setImmediate(resolve))
    assert.equal(loading[tab], false)
    assert.equal(errors[tab], true)
    assert.equal(data, null)
    failing = false
    handler(tab)
    assert.equal(errors[tab], false)
    await new Promise((resolve) => setImmediate(resolve))
    assert.equal(loading[tab], false)
    assert.equal(errors[tab], false)
    assert.equal(data.length, 0)
  })
}
