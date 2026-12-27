import { execFile } from "node:child_process"
import { existsSync, statSync } from "node:fs"
import { join, resolve } from "node:path"
import { promisify } from "node:util"

const execFileAsync = promisify(execFile)

const CLI_RELATIVE_PATH = join(
  ".agents",
  "skills",
  "method-docs",
  "scripts",
  "method_docs_cli.py",
)
const WORKFLOW_SCHEMA_VERSION = 3
const MAX_OUTPUT_BYTES = 8 * 1024 * 1024
const COMMAND_TIMEOUT_MS = 20_000
const TRANSITION_TEXT_MAX = 2000
const IDENTIFIER_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/u
const TRANSITION_ACTIONS = new Set([
  "approve",
  "reject",
  "defer",
  "approve-design",
  "finalize",
])

function isNonEmptyString(value) {
  return typeof value === "string" && value !== ""
}

export function resolveRepository(directory) {
  if (!isNonEmptyString(directory)) {
    throw new Error("A repository directory is required.")
  }
  const root = resolve(directory)
  if (!existsSync(root) || !statSync(root).isDirectory()) {
    throw new Error(`The repository directory does not exist: ${directory}`)
  }
  const cliPath = join(root, CLI_RELATIVE_PATH)
  if (!existsSync(cliPath)) {
    throw new Error(
      `This repository has no method-docs CLI at ${CLI_RELATIVE_PATH}.`,
    )
  }
  return {
    root,
    cliPath,
    pythonPath: resolvePython(root),
  }
}

function resolvePython(root) {
  const configured = process.env["OPENCODE_WORKFLOW_PYTHON"]
  if (isNonEmptyString(configured)) {
    return configured
  }
  const candidates = [
    join(root, ".venv", "bin", "python"),
    join(root, ".venv", "Scripts", "python.exe"),
  ]
  return candidates.find((candidate) => existsSync(candidate)) ??
    (process.platform === "win32" ? "python" : "python3")
}

export function parseWorkflowOutput(stdout) {
  let workflow
  try {
    workflow = JSON.parse(stdout)
  } catch {
    throw new Error("The method-docs workflow command returned invalid JSON.")
  }
  if (workflow === null || typeof workflow !== "object" || Array.isArray(workflow)) {
    throw new Error("The method-docs workflow command returned an unexpected value.")
  }
  if (workflow.schema_version !== WORKFLOW_SCHEMA_VERSION) {
    throw new Error(
      `Unsupported workflow view schema version ${String(workflow.schema_version)}; expected ${WORKFLOW_SCHEMA_VERSION}.`,
    )
  }
  for (const key of ["methods", "changes", "experiments", "claims", "source_paths"]) {
    if (!Array.isArray(workflow[key])) {
      throw new Error(`The workflow view is missing the ${key} list.`)
    }
  }
  if (!Array.isArray(workflow["wip_warnings"])) {
    throw new Error("The workflow view is missing the wip_warnings list.")
  }
  return workflow
}

async function runMethodDocsArgs(repository, args, signal) {
  try {
    const { stdout } = await execFileAsync(
      repository.pythonPath,
      [repository.cliPath, ...args],
      {
        cwd: repository.root,
        signal,
        timeout: COMMAND_TIMEOUT_MS,
        maxBuffer: MAX_OUTPUT_BYTES,
        env: {
          ...process.env,
          PYTHONDONTWRITEBYTECODE: "1",
        },
      },
    )
    return stdout
  } catch (error) {
    throw new Error(commandErrorMessage(error), { cause: error })
  }
}

function commandErrorMessage(error) {
  if (error !== null && typeof error === "object") {
    if (error.killed || error.signal) {
      return "The method-docs command did not finish in time."
    }
    const stderr = typeof error.stderr === "string" ? error.stderr.trim() : ""
    if (stderr !== "") {
      return stderr
    }
    if (typeof error.message === "string" && error.message !== "") {
      return error.message
    }
  }
  return String(error)
}

export async function readWorkflow(directory, options = {}) {
  const repository = resolveRepository(directory)
  const run = options.run ?? runWorkflowCommand
  const stdout = await run(repository, "workflow", options.signal)
  return {
    repository: repository.root,
    workflow: parseWorkflowOutput(stdout),
  }
}

export async function runWorkflowCommand(repository, command, signal) {
  return runMethodDocsArgs(repository, [command, "--json"], signal)
}

export function validateTransitionInput(input) {
  if (input === null || typeof input !== "object" || Array.isArray(input)) {
    throw new Error("A workflow transition requires an object input.")
  }
  const action = input.action
  if (!TRANSITION_ACTIONS.has(action)) {
    throw new Error(`Unknown workflow transition action: ${String(action)}`)
  }
  const note = typeof input.note === "string" ? input.note.trim() : ""
  if (note.length > TRANSITION_TEXT_MAX) {
    throw new Error("The transition note is too long.")
  }
  const evidenceWaiver = typeof input.evidenceWaiver === "string"
    ? input.evidenceWaiver.trim()
    : ""
  if (evidenceWaiver.length > TRANSITION_TEXT_MAX) {
    throw new Error("The evidence waiver is too long.")
  }
  if (action === "approve-design") {
    if (
      typeof input.experiment !== "string" ||
      !IDENTIFIER_PATTERN.test(input.experiment)
    ) {
      throw new Error("A valid experiment id is required for approve-design.")
    }
    if (input.change !== undefined && input.change !== null) {
      throw new Error("approve-design is scoped to an experiment, not a change.")
    }
    if (input.version !== undefined && input.version !== null) {
      throw new Error("approve-design is scoped to an experiment, not a version.")
    }
    if (evidenceWaiver !== "") {
      throw new Error("An evidence waiver is only valid for finalize.")
    }
    return {
      action,
      experiment: input.experiment,
      ...(note === "" ? {} : { note }),
    }
  }
  if (
    typeof input.change !== "string" ||
    !IDENTIFIER_PATTERN.test(input.change)
  ) {
    throw new Error(`A valid change id is required for ${action}.`)
  }
  if (input.experiment !== undefined && input.experiment !== null) {
    throw new Error("Only approve-design accepts an experiment id.")
  }
  if (input.version !== undefined && input.version !== null) {
    if (
      typeof input.version !== "string" ||
      !IDENTIFIER_PATTERN.test(input.version)
    ) {
      throw new Error(`A valid version id is required for ${action}.`)
    }
  }
  if (evidenceWaiver !== "" && action !== "finalize") {
    throw new Error("An evidence waiver is only valid for finalize.")
  }
  if ((action === "reject" || action === "defer") && note === "") {
    throw new Error(`A reason is required to ${action} a change.`)
  }
  return {
    action,
    change: input.change,
    ...(typeof input.version === "string" ? { version: input.version } : {}),
    ...(note === "" ? {} : { note }),
    ...(evidenceWaiver === "" ? {} : { evidenceWaiver }),
  }
}

function transitionArgs(transition, repository) {
  const args = [
    "--repo-root",
    repository.root,
    "transition",
    transition.action,
  ]
  if (transition.action === "approve-design") {
    args.push("--experiment", transition.experiment)
  } else {
    args.push("--change", transition.change)
    if (transition.version !== undefined) {
      args.push("--version", transition.version)
    }
  }
  if (transition.note !== undefined) {
    args.push("--note", transition.note)
  }
  if (
    transition.action === "finalize" &&
    transition.evidenceWaiver !== undefined
  ) {
    args.push("--evidence-waiver", transition.evidenceWaiver)
  }
  args.push("--json")
  return args
}

function parseTransitionOutput(stdout, action) {
  let transition
  try {
    transition = JSON.parse(stdout)
  } catch {
    throw new Error("The method-docs transition returned invalid JSON.")
  }
  if (
    transition === null ||
    typeof transition !== "object" ||
    Array.isArray(transition) ||
    transition.action !== action
  ) {
    throw new Error("The method-docs transition returned an unexpected response.")
  }
  return transition
}

export async function runTransition(directory, input, options = {}) {
  const transition = validateTransitionInput(input)
  const repository = resolveRepository(directory)
  const run = options.run ?? runMethodDocsArgs
  const stdout = await run(
    repository,
    transitionArgs(transition, repository),
    options.signal,
  )
  return {
    repository: repository.root,
    transition: parseTransitionOutput(stdout, transition.action),
  }
}
