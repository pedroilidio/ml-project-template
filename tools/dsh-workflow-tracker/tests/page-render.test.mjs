import assert from 'node:assert/strict'
import test from 'node:test'
import { pathToFileURL } from 'node:url'
import { homeView } from './fixtures/home-view.mjs'

const Fragment = Symbol('Fragment')
const hookStore = new Map()
let currentPath = ''
let pageStates = []

function entryFor(path) {
  let entry = hookStore.get(path)
  if (!entry) {
    entry = { stateIndex: 0, states: null }
    hookStore.set(path, entry)
  }
  return entry
}

const React = {
  Fragment,
  createElement(type, props, ...children) {
    return { type, props: { ...(props || {}), children } }
  },
  useCallback: (callback) => callback,
  useEffect: () => {},
  useId: () => 'test-id',
  useMemo: (callback) => callback(),
  useRef: (value) => ({ current: value }),
  useState: (value) => {
    const entry = entryFor(currentPath)
    const index = entry.stateIndex++
    if (entry.states && index < entry.states.length) {
      return [entry.states[index], () => {}]
    }
    return [typeof value === 'function' ? value() : value, () => {}]
  },
  useSyncExternalStore: (_subscribe, getSnapshot) => getSnapshot(),
}

let definition
globalThis.window = {
  __ModuleLoader__: {
    load(value) {
      definition = value
    },
  },
}
globalThis.sessionStorage = {
  getItem: () => null,
  setItem: () => {},
}

await import(pathToFileURL(new URL('../client.js', import.meta.url).pathname).href + '?test=' + Date.now())
const plugin = definition.factory((name) => {
  if (name === 'react') return React
  throw new Error('unexpected require: ' + name)
})

let pageTab
let tabInject
let enterFullscreenCalls = 0
const openedResources = []
const splitCalls = []
let splitAvailable = true
const registeredSlots = []
const ctx = {
  effect(callback) {
    return callback()
  },
  locale: {
    register() {
      return () => {}
    },
    bind() {
      return (key) => key
    },
  },
  sidebarRightTabs: {
    register() {
      return () => {}
    },
  },
  slots: {
    inject(_name, callback) {
      callback()
      return () => {}
    },
    register(options, component) {
      registeredSlots.push(options?.name)
      if (options?.name === 'sidebar.right.pane.tab') {
        pageTab = component
        tabInject = options.inject
      }
      return () => {}
    },
  },
  sidebarRight: {
    openResource(address, options) {
      openedResources.push({ address, options })
    },
    split() {
      if (!splitAvailable) return undefined
      const paneId = 'fixture-file-pane-' + (splitCalls.length + 1)
      splitCalls.push(paneId)
      return paneId
    },
    openTab() {},
    enterFullscreen() {
      enterFullscreenCalls += 1
    },
    mounted: {
      subscribe() {
        return () => {}
      },
      getSnapshot() {
        return 'fixture-session'
      },
    },
  },
  sessions: {
    scope() {
      return { get: () => ({ send: async () => {} }) }
    },
  },
}
plugin.apply(ctx)
assert.equal(typeof pageTab, 'function', 'the Workflow tab should be registered')
assert.equal(typeof tabInject, 'function', 'the Workflow tab should receive injected services')
assert.equal(registeredSlots.includes('main'), false, 'the standalone main page should not be registered')
assert.equal(registeredSlots.includes('sidebar.panellist'), false, 'the sidebar page entry should not be registered')

function render(node, path) {
  if (node === null || node === undefined || typeof node === 'boolean') return null
  if (Array.isArray(node)) return node.map((child, index) => render(child, path + '.' + index))
  if (typeof node === 'string' || typeof node === 'number') return String(node)
  if (node.type === Fragment) return render(node.props.children, path + ':fragment')
  if (typeof node.type === 'function') {
    const previous = currentPath
    currentPath = path
    try {
      return render(node.type({ ...node.props }), path + '>')
    } finally {
      currentPath = previous
    }
  }
  return { tag: node.type, props: node.props, children: render(node.props.children, path + '/') }
}

function pageStatesFor(overrides = {}) {
  const states = [
    { kind: 'session', sessionId: 'fixture-session' },
    homeView,
    'fixture-repository',
    '2026-12-20T10:00:00Z',
    false,
    null,
    false,
    'work',
    'rail',
    'fixture-wait',
    'fixture-root',
    'overview',
    'all',
    'src/fixture/root.py',
    {},
    null,
    false,
    null,
  ]
  for (const [index, value] of Object.entries(overrides)) {
    states[Number(index)] = value
  }
  return states
}

function renderPage(overrides = {}) {
  hookStore.clear()
  pageStates = pageStatesFor(overrides)
  const entry = entryFor('root>')
  entry.stateIndex = 0
  entry.states = pageStates
  const injected = tabInject('fixture-session')
  return render(React.createElement(pageTab, {
    ...injected,
    sessionId: 'fixture-session',
    t: (key) => (key === 'loading' ? 'Loading workflow records…' : key),
    useTabInfo: () => ({ sidebar: { fullscreen: true }, tab: { navigation: {} } }),
  }), 'root')
}

test('the Workflow tab becomes the full page only in fullscreen', () => {
  const base = {
    ...tabInject('fixture-session'),
    sessionId: 'fixture-session',
    t: (key) => key,
  }
  const docked = pageTab({
    ...base,
    useTabInfo: () => ({ sidebar: { fullscreen: false }, tab: { navigation: {} } }),
  })
  assert.equal(docked.type.name, 'WorkflowTabBody')
  const fullscreen = pageTab({
    ...base,
    useTabInfo: () => ({ sidebar: { fullscreen: true }, tab: { navigation: {} } }),
  })
  assert.equal(fullscreen.type.name, 'MethodWorkflowsHomePage')
})

test('the Workflow tab expands through DSH native fullscreen', () => {
  const before = enterFullscreenCalls
  tabInject('fixture-session').enterFullscreen()
  assert.equal(enterFullscreenCalls, before + 1)
})

function containsText(node, text) {
  if (node === null || node === undefined) return false
  if (typeof node === 'string') return node.includes(text)
  if (Array.isArray(node)) return node.some((child) => containsText(child, text))
  return containsText(node.children, text)
}

function containsClass(node, className) {
  if (node === null || node === undefined) return false
  if (Array.isArray(node)) return node.some((child) => containsClass(child, className))
  if (typeof node === 'string') return false
  if (typeof node.props?.className === 'string' && node.props.className.split(/\s+/).includes(className)) {
    return true
  }
  return containsClass(node.children, className)
}

function findButton(node, text) {
  if (node === null || node === undefined) return null
  if (Array.isArray(node)) {
    for (const child of node) {
      const found = findButton(child, text)
      if (found) return found
    }
    return null
  }
  if (typeof node !== 'object') return null
  if (node.tag === 'button' && containsText(node, text)) return node
  return findButton(node.children, text)
}

function collectHtml(node, out = []) {
  if (node === null || node === undefined) return out
  if (Array.isArray(node)) {
    for (const child of node) collectHtml(child, out)
    return out
  }
  if (typeof node !== 'object') return out
  if (typeof node.props?.dangerouslySetInnerHTML?.__html === 'string') {
    out.push(node.props.dangerouslySetInnerHTML.__html)
  }
  collectHtml(node.children, out)
  return out
}

test('the Work-first page renders live methods, in-flight changes, warnings, and closed history', () => {
  const tree = renderPage()
  assert.equal(containsClass(tree, 'mlwf-home'), true)
  assert.equal(containsText(tree, 'Read-only records'), false)
  assert.equal(containsText(tree, 'Approve and implement'), true)
  assert.equal(containsText(tree, 'Conversation bound'), true)
  assert.equal(containsText(tree, 'Reject'), true)
  assert.equal(containsText(tree, 'Defer'), true)
  assert.equal(containsText(tree, 'Minimize'), false)
  assert.equal(containsText(tree, 'Refresh'), true)
  const html = collectHtml(tree).join('\n')
  assert.match(html, /Fixture root method/)
  assert.match(html, /Fixture approved change/)
  assert.match(html, /Work · fixture-repository/)
  assert.match(html, /Fixture waiting change/)
  assert.match(html, /No candidate version/)
  assert.match(html, /Fixture rejected change/)
  assert.match(html, /2 active changes/)
  assert.match(html, /Waiting on you/)
  assert.equal(html.includes('undefined'), false)
})

test('the Decisions view shows the waiting first gate and keeps later in-flight work visible', () => {
  const tree = renderPage({ 7: 'decisions' })
  const html = collectHtml(tree).join('\n')
  assert.match(html, /1 waiting on you/)
  assert.match(html, /Approve method change v2/)
  assert.match(html, /Fixture approved change/)
  assert.match(html, /Fixture unversioned change/)
  assert.match(html, /Later gates/)
  assert.equal(html.includes('undefined'), false)
})

test('the Focus review renders the finalized review, gate history, and structural notes', () => {
  const finalized = renderPage({ 7: 'focus', 8: 'review', 9: 'fixture-final' })
  const finalizedHtml = collectHtml(finalized).join('\n')
  assert.match(finalizedHtml, /Review for/)
  assert.match(finalizedHtml, /Finalization review/)
  assert.match(finalizedHtml, /The final pre-approval review is clean/)
  assert.match(finalizedHtml, /Open change record/)

  const implemented = renderPage({ 7: 'focus', 8: 'review', 9: 'fixture-implemented' })
  const implementedHtml = collectHtml(implemented).join('\n')
  assert.match(implementedHtml, /Structural notes/)
  assert.match(implementedHtml, /finalization review not yet recorded/)
  assert.match(implementedHtml, /Gate history/)
})

test('the Methods Source tab lists files for the DSH viewer and shows the composition tree', () => {
  const tree = renderPage({ 7: 'methods', 11: 'source', 10: 'fixture-root' })
  const html = collectHtml(tree).join('\n')
  assert.match(html, /Method composition/)
  assert.match(html, /Fixture child component/)
  assert.match(html, /Shared/)
  assert.match(html, /data-action="select-file"/)
  assert.match(html, /Select a file to open it in the DSH file viewer/)
  assert.equal(html.includes('source-preview'), false)
  assert.match(html, /no current version/)
  assert.equal(html.includes('undefined'), false)
})


test('the page disables approvals when the bound conversation is no longer on screen', () => {
  const original = ctx.sidebarRight.mounted.getSnapshot
  ctx.sidebarRight.mounted.getSnapshot = () => 'another-session'
  try {
    const tree = renderPage()
    assert.equal(
      containsText(
        tree,
        'Approval and close actions are disabled while this page is not bound to the active conversation.',
      ),
      true,
    )
  } finally {
    ctx.sidebarRight.mounted.getSnapshot = original
  }
})

test('Focus shows a clear unavailable gate for an unversioned change and the approved context', () => {
  const unversioned = renderPage({ 7: 'focus', 8: 'rail', 9: 'fixture-unversioned' })
  assert.match(collectHtml(unversioned).join('\n'), /No candidate version/)
  assert.equal(containsText(unversioned, 'No formal candidate version'), true)

  const approved = renderPage({ 7: 'focus', 8: 'rail', 9: 'fixture-approved' })
  assert.equal(containsText(approved, 'Method change approved'), true)
  assert.equal(containsText(approved, 'Ask agent to implement'), true)
})


test('Focus review file links target the DSH native viewer', () => {
  const tree = renderPage({ 7: 'focus', 8: 'review', 9: 'fixture-final' })
  const html = collectHtml(tree).join('\n')
  assert.match(html, /data-action="open-manifest"/)
  assert.match(html, /data-action="open-change-record"/)
})

test('file links open in one split pane and subsequent files become new tabs there', () => {
  openedResources.length = 0
  splitCalls.length = 0
  splitAvailable = true
  const open = tabInject('fixture-file-session').openFile
  open('src/a.py')
  open('src/b.py')
  assert.equal(splitCalls.length, 1)
  assert.equal(openedResources.length, 2)
  assert.match(
    openedResources[0].address,
    /^dsh-resource:\/\/file\/session\/fixture-file-session\/src\/a\.py$/,
  )
  assert.match(
    openedResources[1].address,
    /^dsh-resource:\/\/file\/session\/fixture-file-session\/src\/b\.py$/,
  )
  assert.equal(openedResources[0].options?.paneId, splitCalls[0])
  assert.equal(openedResources[1].options?.paneId, splitCalls[0])
  assert.notEqual(openedResources[0].options?.paneId, undefined)
  assert.equal(openedResources[0].options?.preferNewPane, undefined)
})

test('file opening falls back to DSH placement when splitting is unavailable', () => {
  openedResources.length = 0
  splitCalls.length = 0
  splitAvailable = false
  try {
    tabInject('fixture-file-fallback-session').openFile('src/c.py')
  } finally {
    splitAvailable = true
  }
  assert.equal(openedResources.length, 1)
  assert.equal(openedResources[0].options?.preferNewPane, true)
})

test('the page offers close decisions for unversioned and implemented changes', () => {
  const unversioned = renderPage({ 7: 'focus', 8: 'rail', 9: 'fixture-unversioned' })
  assert.equal(containsText(unversioned, 'Reject'), true)
  assert.equal(containsText(unversioned, 'Defer'), true)
  const implemented = renderPage({ 7: 'focus', 8: 'rail', 9: 'fixture-implemented' })
  assert.equal(containsText(implemented, 'Reject'), true)
  assert.equal(containsText(implemented, 'Defer'), true)
  const rejectButton = findButton(implemented, 'Reject')
  assert.ok(rejectButton)
  assert.match(rejectButton.props.className, /\bbtn-gate\b/)
  assert.equal(containsClass(implemented, 'approved'), false)
  const finalized = renderPage({ 7: 'focus', 8: 'rail', 9: 'fixture-final' })
  assert.equal(containsText(finalized, 'Reject'), false)
  assert.equal(containsText(finalized, 'Defer'), false)
  assert.equal(containsClass(finalized, 'approved'), true)
})

test('the Methods experiments tab offers the design gate for a ready experiment', () => {
  const tree = renderPage({ 7: 'methods', 10: 'fixture-root', 11: 'experiments' })
  const html = collectHtml(tree).join('\n')
  assert.match(html, /Design review ready/)
  assert.match(html, /data-action="approve-design"/)
  assert.match(html, /End design loop/)
  assert.equal(containsText(tree, 'Finalize change'), false)
})

test('the design-loop dialog names the experiment and allows an optional note', () => {
  const tree = renderPage({
    15: {
      kind: 'approve-design',
      experiment: {
        id: 'fixture-exp-pending',
        title: 'Fixture pending experiment',
        designReview: { verdict: 'ready', reviewer: 'fixture-reviewer' },
      },
    },
  })
  assert.equal(containsText(tree, 'End the design loop for Fixture pending experiment?'), true)
  assert.equal(containsText(tree, 'Design review complete'), true)
  assert.equal(containsText(tree, 'End design loop'), true)
})

test('the Focus context offers finalization for an implemented change and the dialog explains evidence', () => {
  const tree = renderPage({ 7: 'focus', 8: 'rail', 9: 'fixture-implemented' })
  assert.equal(containsText(tree, 'Finalize change'), true)

  const dialogTree = renderPage({
    7: 'focus',
    8: 'rail',
    9: 'fixture-implemented',
    15: {
      kind: 'finalize',
      change: {
        id: 'fixture-implemented',
        changeClass: 'method',
        activeVersion: {
          id: 'v1',
          evidence: ['exp-example'],
          evidence_waiver: null,
        },
        finalizationReview: { verdict: 'ready', reviewer: 'fixture-reviewer' },
      },
    },
  })
  assert.equal(containsText(dialogTree, 'Finalize method change v1?'), true)
  assert.equal(containsText(dialogTree, 'Finalization review complete'), true)
  assert.equal(containsText(dialogTree, 'Analysed evidence: exp-example'), true)
  assert.equal(containsText(dialogTree, 'Finalize change'), true)
})

test('the page rejection dialog requires a reason and publishes the terminal state', () => {
  const tree = renderPage({
    15: {
      kind: 'reject',
      change: {
        id: 'fixture-wait',
        activeVersion: { id: 'v2', summary: 'Waiting candidate version' },
      },
    },
  })
  assert.equal(containsText(tree, 'Reject method change v2?'), true)
  assert.equal(containsText(tree, 'Reason (required)'), true)
  assert.equal(containsText(tree, 'Reject change'), true)
  assert.equal(containsClass(tree, 'close-reason'), true)
})

test('the page approval confirmation dialog names the candidate gate', () => {
  const tree = renderPage({
    15: {
      kind: 'only',
      change: {
        id: 'fixture-wait',
        activeVersion: { id: 'v2', summary: 'Waiting candidate version' },
      },
    },
  })
  assert.equal(containsText(tree, 'Approve method change v2 only?'), true)
  assert.equal(containsText(tree, 'This records your approval of fixture-wait v2 without starting method implementation.'), true)
})



test('the Methods header exposes the top-right refresh control with a refresh glyph', () => {
  const html = collectHtml(renderPage({ 7: 'methods' })).join('\n')
  assert.match(html, /class="icon-btn home-head-refresh"/)
  assert.match(html, /data-action="refresh"/)
  assert.match(html, /M20 11a8 8 0 1 0-2\.3 5\.7/)
})

test('the rail keeps refresh and leaves maximize/minimize to DSH', () => {
  const tree = renderPage()
  assert.equal(containsText(tree, 'Refresh'), true)
  assert.equal(containsText(tree, 'Minimize'), false)
})

test('the page shell shows a loading state before the first view arrives', () => {
  const tree = renderPage({ 1: null, 4: true })
  assert.equal(containsText(tree, 'Loading workflow records…'), true)
})

test('the page shell remains usable when no method or change is recorded', () => {
  const empty = {
    schema_version: 3,
    methods: [],
    changes: [],
    experiments: [],
    claims: [],
    wip_warnings: [],
    source_paths: [],
  }
  const tree = renderPage({ 1: empty, 7: 'work', 9: null, 10: null })
  const html = collectHtml(tree).join('\n')
  assert.match(html, /No methods recorded/)
  assert.match(html, /No change in flight/)
  assert.match(html, /No completed changes yet/)
  assert.equal(html.includes('undefined'), false)
})
