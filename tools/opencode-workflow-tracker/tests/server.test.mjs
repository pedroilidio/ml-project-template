import assert from "node:assert/strict"
import test from "node:test"
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"

import {
  parseWorkflowOutput,
  readWorkflow,
  runTransition,
  validateTransitionInput,
} from "../src/method-docs.js"

const CLI_RELATIVE_PATH = join(
  ".agents",
  "skills",
  "method-docs",
  "scripts",
  "method_docs_cli.py",
)

function workflowOutput(overrides = {}) {
  return JSON.stringify({
    schema_version: 3,
    project_context: null,
    wip_warnings: [],
    methods: [],
    changes: [],
    experiments: [],
    claims: [],
    source_paths: [],
    ...overrides,
  })
}

test("parses a valid workflow view", () => {
  const workflow = parseWorkflowOutput(workflowOutput())
  assert.equal(workflow.schema_version, 3)
  assert.deepEqual(workflow.methods, [])
})

test("rejects invalid JSON and unsupported schema versions", () => {
  assert.throws(
    () => parseWorkflowOutput("not json"),
    /invalid JSON/,
  )
  assert.throws(
    () => parseWorkflowOutput(workflowOutput({ schema_version: 2 })),
    /Unsupported workflow view schema version/,
  )
  assert.throws(
    () => parseWorkflowOutput(workflowOutput({ changes: undefined })),
    /missing the changes list/,
  )
})

test("runs the repository workflow command through an injected runner", async () => {
  const repository = await mkdtemp(join(tmpdir(), "mlproject-opencode-"))
  try {
    const cliPath = join(repository, CLI_RELATIVE_PATH)
    await mkdir(join(repository, ".agents", "skills", "method-docs", "scripts"), {
      recursive: true,
    })
    await writeFile(cliPath, "# test stub\n")

    const calls = []
    const result = await readWorkflow(repository, {
      run: async (resolved, command) => {
        calls.push({ resolved, command })
        return workflowOutput({
          wip_warnings: ["fixture warning"],
        })
      },
    })

    assert.equal(result.repository, repository)
    assert.equal(result.workflow.schema_version, 3)
    assert.deepEqual(result.workflow.wip_warnings, ["fixture warning"])
    assert.equal(calls.length, 1)
    assert.equal(calls[0].command, "workflow")
    assert.equal(calls[0].resolved.cliPath, cliPath)
  } finally {
    await rm(repository, { recursive: true, force: true })
  }
})

test("reports a missing method-docs CLI", async () => {
  const repository = await mkdtemp(join(tmpdir(), "mlproject-opencode-"))
  try {
    await assert.rejects(
      readWorkflow(repository),
      /no method-docs CLI/,
    )
  } finally {
    await rm(repository, { recursive: true, force: true })
  }
})

test("validates transition inputs", () => {
  assert.equal(
    validateTransitionInput({
      action: "approve",
      change: "change-one",
      version: "v1",
    }).action,
    "approve",
  )
  assert.equal(
    validateTransitionInput({
      action: "approve-design",
      experiment: "exp-one",
    }).experiment,
    "exp-one",
  )
  assert.throws(
    () => validateTransitionInput({ action: "reject", change: "change-one" }),
    /reason is required/,
  )
  assert.throws(
    () => validateTransitionInput({ action: "approve", change: "bad id" }),
    /valid change id/,
  )
  assert.throws(
    () => validateTransitionInput({
      action: "approve-design",
      experiment: "exp-one",
      change: "change-one",
    }),
    /experiment, not a change/,
  )
})

test("builds the transition command and parses its receipt", async () => {
  const repository = await mkdtemp(join(tmpdir(), "mlproject-opencode-"))
  try {
    const cliPath = join(repository, CLI_RELATIVE_PATH)
    await mkdir(join(repository, ".agents", "skills", "method-docs", "scripts"), {
      recursive: true,
    })
    await writeFile(cliPath, "# test stub\n")

    const calls = []
    const result = await runTransition(
      repository,
      {
        action: "finalize",
        change: "change-one",
        version: "v1",
        evidenceWaiver: "No analysed evidence",
      },
      {
        run: async (resolved, args) => {
          calls.push({ resolved, args })
          return JSON.stringify({
            action: "finalize",
            change: "change-one",
          })
        },
      },
    )

    assert.equal(result.repository, repository)
    assert.equal(result.transition.action, "finalize")
    assert.deepEqual(calls[0].args, [
      "--repo-root",
      repository,
      "transition",
      "finalize",
      "--change",
      "change-one",
      "--version",
      "v1",
      "--evidence-waiver",
      "No analysed evidence",
      "--json",
    ])
  } finally {
    await rm(repository, { recursive: true, force: true })
  }
})

test("rejects a transition receipt for a different action", async () => {
  const repository = await mkdtemp(join(tmpdir(), "mlproject-opencode-"))
  try {
    const cliPath = join(repository, CLI_RELATIVE_PATH)
    await mkdir(join(repository, ".agents", "skills", "method-docs", "scripts"), {
      recursive: true,
    })
    await writeFile(cliPath, "# test stub\n")

    await assert.rejects(
      runTransition(
        repository,
        { action: "approve", change: "change-one" },
        {
          run: async () => JSON.stringify({ action: "reject" }),
        },
      ),
      /unexpected response/,
    )
  } finally {
    await rm(repository, { recursive: true, force: true })
  }
})
