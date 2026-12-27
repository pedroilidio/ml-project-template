import assert from "node:assert/strict"
import test from "node:test"
import { createRequire } from "node:module"

import { workflowFixture } from "./fixture.mjs"

const require = createRequire(import.meta.url)
const { buildWorkflowModel } = require("../gui/view-model.js")

test("classifies a reviewed proposed candidate as waiting on the user", () => {
  const model = buildWorkflowModel(workflowFixture())
  const change = model.inFlight.find((item) => item.id === "change-wait")

  assert.equal(change.waiting, true)
  assert.equal(change.state, "pending-gate")
  assert.equal(change.activeVersion, "v1")
  assert.equal(change.primaryLabel, "Primary claim")
  assert.equal(change.primaryStatement, "Does the fixture method work?")
})

test("does not call an unversioned proposal gateable or waiting", () => {
  const model = buildWorkflowModel(workflowFixture())
  const change = model.inFlight.find(
    (item) => item.id === "change-unversioned",
  )

  assert.equal(change.gateable, false)
  assert.equal(change.waiting, false)
  assert.equal(change.state, "review-pending")
})

test("requires a version-scoped review before a method change can wait", () => {
  const workflow = workflowFixture()
  const change = workflow.changes.find((item) => item.id === "change-wait")
  change.versions[0].reviews = []

  const model = buildWorkflowModel(workflow)
  const updated = model.inFlight.find((item) => item.id === "change-wait")

  assert.equal(updated.state, "review-pending")
  assert.equal(updated.waiting, false)
})

test("counts methods, in-flight changes, waiting changes, and completed changes", () => {
  const model = buildWorkflowModel(workflowFixture())

  assert.deepEqual(model.counts, {
    methods: 1,
    inFlight: 3,
    waiting: 1,
    completed: 2,
  })
  assert.deepEqual(
    model.waiting.map((change) => change.id),
    ["change-wait"],
  )
  assert.deepEqual(
    model.otherInFlight.map((change) => change.id),
    ["change-approved", "change-unversioned"],
  )
  assert.equal(model.wipWarnings.length, 1)
  assert.equal(model.methods[0].currentVersion, "v1")
})

test("exposes closed history, the default focus, change details, and methods", () => {
  const model = buildWorkflowModel(workflowFixture())

  assert.deepEqual(
    model.closed.map((change) => change.id),
    ["change-closed"],
  )
  assert.equal(model.focusId, "change-wait")

  const change = model.changes.find((item) => item.id === "change-wait")
  assert.equal(change.versions.length, 1)
  assert.equal(change.versions[0].active, true)
  assert.equal(change.versions[0].reviewCount, 1)
  assert.equal(change.versions[0].reviews.length, 1)
  assert.equal(change.statusHistory.length, 1)
  assert.equal(change.gateReview.gateReady, true)
  assert.equal(change.stageStates.draft, "done")
  assert.equal(change.stageStates.preapproval, "done")
  assert.equal(change.stageStates.approval, "current")

  const method = model.methods[0]
  assert.deepEqual(method.files, [
    "docs/methods/method-one/description.md",
  ])
  assert.deepEqual(
    method.candidateChanges.map((candidate) => candidate.id),
    ["change-wait", "change-approved", "change-unversioned"],
  )
  assert.equal(method.experiments.length, 2)
  assert.equal(model.experiments[0].designReview.verdict, "ready")
  assert.equal(model.experiments[1].status, "designing")

  const implemented = model.changes.find(
    (item) => item.id === "change-implemented",
  )
  assert.equal(implemented.stageStates.implementation, "done")
  assert.equal(implemented.stageStates.design, "current")
  const finalized = model.changes.find(
    (item) => item.id === "change-finalized",
  )
  assert.equal(finalized.stageStates.finalization, "done")
})
