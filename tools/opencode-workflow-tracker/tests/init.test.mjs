import assert from "node:assert/strict"
import test from "node:test"
import Module, { createRequire } from "node:module"

import { workflowFixture } from "./fixture.mjs"

const require = createRequire(import.meta.url)

function fakeUi() {
  const nodes = []
  const record = (type) => (first, second) => {
    const leaf = type === "text" || type === "icon"
    const node = {
      type,
      props: leaf ? second : first,
      content: leaf ? first : undefined,
      children: leaf ? undefined : second,
    }
    nodes.push(node)
    return node
  }
  return {
    nodes,
    text: record("text"),
    col: record("col"),
    row: record("row"),
    frame: record("frame"),
    divider: record("divider"),
    icon: record("icon"),
    badge: record("badge"),
    button: record("button"),
    segmented: record("segmented"),
    loader: record("loader"),
  }
}

function textOf(node) {
  if (node === null || node === undefined) {
    return ""
  }
  if (node.type === "text") {
    return String(node.content)
  }
  return (node.children ?? [])
    .map((child) => textOf(child))
    .join(" ")
}

const ui = fakeUi()
const originalLoad = Module._load
let plugin

Module._load = function (request, parent, isMain) {
  if (request === "@opencode/plugin") {
    return {
      defineWindow: (setup) => ({ setup }),
    }
  }
  if (request === "@opencode/ui") {
    return ui
  }
  return originalLoad.call(this, request, parent, isMain)
}
try {
  plugin = require("../gui/init.js")
} finally {
  Module._load = originalLoad
}

function setupPanel() {
  const originalTask = globalThis.task
  const requests = []
  const transitions = []
  const dialogs = []
  const toasts = []
  const openedFiles = []
  let panel
  let version = 0
  let confirmResult = true
  let promptResult = "Test note"
  const tasks = []
  const changed = {
    Version: () => version,
    Fire: () => {
      version += 1
    },
  }

  globalThis.task = {
    spawn(callback) {
      tasks.push(callback())
    },
    defer(callback) {
      callback()
    },
  }

  plugin.setup({
    GetService(name) {
      if (name === "Server") {
        return {
          RpcAsync: async (rpcId, method, input) => {
            requests.push({ rpcId, method, input })
            if (method === "transition") {
              transitions.push(input)
              return {
                ok: true,
                json: {
                  output: {
                    repository: "/repo",
                    transition: { action: input.action },
                  },
                },
              }
            }
            return {
              ok: true,
              json: {
                output: {
                  repository: "/repo",
                  workflow: workflowFixture(),
                },
              },
            }
          },
        }
      }
      if (name === "Workspace") {
        return {
          OpenFile: (sessionId, path) => {
            openedFiles.push({ sessionId, path })
          },
        }
      }
      if (name === "Dialog") {
        return {
          ConfirmAsync: async (spec) => {
            dialogs.push({ kind: "confirm", spec })
            return confirmResult
          },
          PromptAsync: async (spec) => {
            dialogs.push({ kind: "prompt", spec })
            return promptResult
          },
        }
      }
      if (name === "Toast") {
        return {
          Success: (title, description) => {
            toasts.push({ kind: "success", title, description })
          },
          Error: (title, description) => {
            toasts.push({ kind: "error", title, description })
          },
        }
      }
      throw new Error(`unexpected service ${name}`)
    },
    CreateSignal: () => changed,
    AddPanel: (spec) => {
      panel = spec
    },
  })

  assert.ok(panel)
  const view = {
    Memo: (_key, _version, build) => build(),
    Handler: (callback) => callback,
  }
  return {
    panel,
    requests,
    transitions,
    dialogs,
    toasts,
    openedFiles,
    view,
    setConfirmResult(value) {
      confirmResult = value
    },
    setPromptResult(value) {
      promptResult = value
    },
    async settle() {
      while (tasks.length > 0) {
        const task = tasks.shift()
        if (task && typeof task.then === "function") {
          await task
        }
      }
    },
    cleanup() {
      globalThis.task = originalTask
    },
  }
}

function render(harness) {
  return harness.panel.render(harness.view, {
    sessionId: "session-1",
    directory: "/repo",
    active: true,
  })
}

function findButton(text) {
  const button = ui.nodes.find(
    (node) => node.type === "button" && node.props.text === text,
  )
  assert.ok(button, `missing button ${text}`)
  return button
}

async function load(harness) {
  ui.nodes.length = 0
  await render(harness)
  await harness.settle()
}

async function showView(harness, viewId) {
  await load(harness)
  const segmented = ui.nodes.find((node) => node.type === "segmented")
  assert.ok(segmented)
  segmented.props.onChange({ value: viewId })
  ui.nodes.length = 0
  const tree = render(harness)
  await harness.settle()
  return tree
}

async function focusChange(harness, changeId) {
  await showView(harness, "work")
  const card = ui.nodes.find(
    (node) => node.type === "frame" && node.props.key === changeId,
  )
  assert.ok(card, `missing change card ${changeId}`)
  card.props.onPress()
  ui.nodes.length = 0
  const tree = render(harness)
  await harness.settle()
  return tree
}

test("rendering the panel requests the workflow and draws the loaded view", async () => {
  const harness = setupPanel()
  try {
    const tree = render(harness)
    await harness.settle()

    assert.deepEqual(harness.requests, [
      {
        rpcId: "mlproject-workflows",
        method: "workflow",
        input: { directory: "/repo" },
      },
    ])
    assert.match(textOf(tree), /Method workflows/)

    const loaded = render(harness)
    assert.match(textOf(loaded), /Waiting change/)
  } finally {
    harness.cleanup()
  }
})

test("onFocus loads the workflow before the panel is first rendered", async () => {
  const harness = setupPanel()
  try {
    harness.panel.onFocus({ directory: "/repo" })
    await harness.settle()
    const tree = render(harness)
    assert.deepEqual(harness.requests, [
      {
        rpcId: "mlproject-workflows",
        method: "workflow",
        input: { directory: "/repo" },
      },
    ])
    assert.match(textOf(tree), /Waiting change/)
  } finally {
    harness.cleanup()
  }
})

test("opening a linked file uses the Workspace service", async () => {
  const harness = setupPanel()
  try {
    await showView(harness, "focus")
    const openButton = findButton("Open")
    openButton.props.onPress()

    assert.deepEqual(harness.openedFiles, [
      {
        sessionId: "session-1",
        path: "docs/changes/change-wait/change.md",
      },
    ])
  } finally {
    harness.cleanup()
  }
})

test("approving a waiting change records the first gate", async () => {
  const harness = setupPanel()
  try {
    await focusChange(harness, "change-wait")
    findButton("Approve").props.onPress()
    await harness.settle()

    assert.deepEqual(harness.transitions, [
      {
        directory: "/repo",
        action: "approve",
        change: "change-wait",
        version: "v1",
      },
    ])
    assert.equal(harness.dialogs[0].kind, "confirm")
    assert.equal(harness.toasts.at(-1).kind, "success")
  } finally {
    harness.cleanup()
  }
})

test("rejecting a change sends the required reason", async () => {
  const harness = setupPanel()
  try {
    harness.setPromptResult("Not pursued")
    await focusChange(harness, "change-wait")
    findButton("Reject").props.onPress()
    await harness.settle()

    assert.deepEqual(harness.transitions, [
      {
        directory: "/repo",
        action: "reject",
        change: "change-wait",
        version: "v1",
        note: "Not pursued",
      },
    ])
    assert.equal(harness.dialogs[0].kind, "prompt")
    assert.equal(harness.toasts.at(-1).kind, "success")
  } finally {
    harness.cleanup()
  }
})

test("finalizing an implemented change prompts for an evidence waiver", async () => {
  const harness = setupPanel()
  try {
    harness.setPromptResult("No analysed evidence available")
    await focusChange(harness, "change-implemented")
    findButton("Finalize").props.onPress()
    await harness.settle()

    assert.deepEqual(harness.transitions, [
      {
        directory: "/repo",
        action: "finalize",
        change: "change-implemented",
        version: "v1",
        evidenceWaiver: "No analysed evidence available",
      },
    ])
    assert.equal(harness.dialogs[0].kind, "prompt")
    assert.equal(harness.toasts.at(-1).kind, "success")
  } finally {
    harness.cleanup()
  }
})

test("ending the design loop records the design gate", async () => {
  const harness = setupPanel()
  try {
    await showView(harness, "methods")
    findButton("End design loop").props.onPress()
    await harness.settle()

    assert.deepEqual(harness.transitions, [
      {
        directory: "/repo",
        action: "approve-design",
        experiment: "exp-design",
      },
    ])
    assert.equal(harness.dialogs[0].kind, "confirm")
    assert.equal(harness.toasts.at(-1).kind, "success")
  } finally {
    harness.cleanup()
  }
})
