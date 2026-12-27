import assert from "node:assert/strict"
import test from "node:test"
import { createRequire } from "node:module"

import { workflowFixture } from "./fixture.mjs"

const require = createRequire(import.meta.url)
const { buildPanel } = require("../gui/views.js")
const { buildWorkflowModel } = require("../gui/view-model.js")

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
  if (node.type === "button" && typeof node.props.text === "string") {
    return node.props.text
  }
  return (node.children ?? [])
    .map((child) => textOf(child))
    .join(" ")
}

function render(selected, selectedChangeId = null) {
  const ui = fakeUi()
  const opened = []
  const focused = []
  const actionCalls = []
  const view = {
    Memo: (_key, _version, build) => build(),
    Handler: (callback) => callback,
  }
  const model = buildWorkflowModel(workflowFixture())
  const node = buildPanel({
    ui,
    view,
    state: {
      status: "ready",
      error: "",
      repository: "/repo",
      model,
    },
    directory: "/repo",
    selected,
    selectedChangeId,
    actions: {
      approve: (change) => actionCalls.push(["approve", change.id]),
      reject: (change) => actionCalls.push(["reject", change.id]),
      defer: (change) => actionCalls.push(["defer", change.id]),
      finalize: (change) => actionCalls.push(["finalize", change.id]),
      approveDesign: (experiment) =>
        actionCalls.push(["approve-design", experiment.id]),
    },
    busy: false,
    onSelect: () => {},
    onFocusChange: (changeId) => {
      focused.push(changeId)
    },
    onOpenFile: (path) => {
      opened.push(path)
    },
    onRefresh: () => {},
  })
  return { ui, opened, focused, actionCalls, text: textOf(node) }
}

test("the Work view renders counts, in-flight changes, and methods", () => {
  const { ui, focused, text } = render("work")
  assert.match(text, /Method workflows/)
  assert.match(text, /Waiting change/)
  assert.match(text, /Fixture method/)
  assert.match(text, /Rejected change/)
  const segmented = ui.nodes.find((node) => node.type === "segmented")
  assert.deepEqual(
    segmented.props.items.map((item) => item.label),
    ["Work (3)", "Decisions (1)", "Focus", "Methods"],
  )
  const card = ui.nodes.find(
    (node) => node.type === "frame" && node.props.key === "change-wait",
  )
  assert.ok(card)
  card.props.onPress()
  assert.deepEqual(focused, ["change-wait"])
})

test("the Decisions view labels its first-gate scope", () => {
  const { text } = render("decisions")
  assert.match(text, /First-gate \(pre-approval\) decisions/)
  assert.match(text, /Waiting on you/)
  assert.match(text, /Waiting change/)
  assert.match(text, /Other in-flight/)
  assert.match(text, /Approved change/)
})

test("the Focus view renders change detail and opens linked files", () => {
  const { ui, opened, actionCalls, text } = render("focus", "change-wait")

  assert.match(text, /Selected change/)
  assert.match(text, /Waiting change/)
  assert.match(text, /Versions/)
  assert.match(text, /Active version reviews/)
  assert.match(text, /Status history/)
  assert.match(text, /Change record/)
  assert.match(text, /docs\/changes\/change-wait\/change\.md/)

  const openButtons = ui.nodes.filter(
    (node) => node.type === "button" && node.props.text === "Open",
  )
  assert.ok(openButtons.length > 0)
  openButtons[0].props.onPress()
  assert.deepEqual(opened, ["docs/changes/change-wait/change.md"])

  const approve = ui.nodes.find(
    (node) => node.type === "button" && node.props.text === "Approve",
  )
  assert.ok(approve)
  approve.props.onPress()
  assert.deepEqual(actionCalls, [["approve", "change-wait"]])
})

test("the Methods view renders candidates, experiments, and files", () => {
  const { text } = render("methods")

  assert.match(text, /Fixture method/)
  assert.match(text, /In flight/)
  assert.match(text, /Waiting change/)
  assert.match(text, /Fixture experiment/)
  assert.match(text, /Designing experiment/)
  assert.match(text, /End design loop/)
  assert.match(text, /docs\/experiments\/exp-one\.md/)
  assert.match(text, /Files/)
})
