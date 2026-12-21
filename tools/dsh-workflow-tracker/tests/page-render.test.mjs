import assert from 'node:assert/strict'
import test from 'node:test'
import { pathToFileURL } from 'node:url'

const Fragment = Symbol('Fragment')
const hookStore = new Map()
let currentPath = ''

const loadedStates = [
  {
    schema_version: 3,
    project_context: { id: 'project', path: 'docs/project_context.md' },
    methods: [{
      id: 'demo',
      kind: 'method',
      title: 'Demo method',
      summary: null,
      current_change: null,
      current_version: null,
      path: 'docs/methods/demo/description.md',
      created: '2026-12-20T00:00:00.000Z',
      current_view_paths: ['docs/methods/demo/description.md'],
      composed_of: [],
      implementation: [],
    }],
    changes: [],
    experiments: [],
    claims: [],
    source_paths: ['docs/project_context.md'],
    wip_warnings: [],
  },
  'demo-repository',
  '2026-12-20T00:00:00.000Z',
  false,
  null,
  false,
  '',
  null,
  new Set(),
  new Set(),
  new Set(),
  null,
  { status: 'idle', content: '', error: null },
  null,
  true,
  false,
  0,
  0,
  { configured: { repository: 'demo-repository', available: true }, workspaces: [] },
  null,
]

function entryFor(path) {
  let entry = hookStore.get(path)
  if (!entry) {
    entry = { stateIndex: 0, states: path === 'root' ? loadedStates : null }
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

let page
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
      if (options?.name === 'main' && options.key === 'mlproject-workflows') {
        page = component
      }
      return () => {}
    },
  },
  layout: {
    selectPanel() {},
    closeRightbar() {},
  },
  sidebarRight: {
    openResource() {},
    openTab() {},
  },
  sessions: {
    scope() {
      return { get: () => ({ send: async () => {} }) }
    },
  },
}
plugin.apply(ctx)
assert.equal(typeof page, 'function', 'the workflow page component should be registered')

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

const tree = render(React.createElement(page, { t: (key) => key }), 'root')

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

test('the full workflow page renders loaded method records and source links', () => {
  assert.equal(containsText(tree, 'Demo method'), true)
  assert.equal(containsClass(tree, 'mlwt-source-link'), true)
})
