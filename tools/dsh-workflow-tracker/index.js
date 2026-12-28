/** Host half of the workflow tracker bundle. */

import { execFile } from 'node:child_process'
import { existsSync } from 'node:fs'
import { basename, dirname, isAbsolute, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'
import { createRequire } from 'node:module'

const execFileAsync = promisify(execFile)

const STATUS_ROUTE = '/api/mlproject-workflows/status'
const SOURCE_ROUTE = '/api/mlproject-workflows/source'
const WORKSPACES_ROUTE = '/api/mlproject-workflows/workspaces'
const TRANSITIONS_ROUTE = '/api/mlproject-workflows/transitions'
const CLI_PATH = '.agents/skills/method-docs/scripts/method_docs_cli.py'
const READER_TIMEOUT_MS = 20_000
const READER_MAX_BUFFER = 4 * 1024 * 1024
const TRANSITION_BODY_MAX = 16 * 1024
const SOURCE_PATH_MAX = 4_096
const WORKSPACE_ID_MAX = 256
const SESSION_ID_MAX = 256
const IDENTIFIER_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/u

export const inject = ['webServer']

/**
 * A linked local bundle sits outside the profile, so it cannot resolve a
 * DSH-shipped package from its own checkout. Prefer a normal import and fall
 * back to the running installation without adding a package dependency.
 */
async function loadSchemastery() {
  try {
    return (await import('@deepseek-ai/schemastery')).default
  } catch (directError) {
    const candidates = []
    if (process.env.DSH_INSTALL_DIR) {
      candidates.push(join(process.env.DSH_INSTALL_DIR, 'package.json'))
    }
    if (process.argv[1] && isAbsolute(process.argv[1])) {
      candidates.push(process.argv[1])
    }
    for (const candidate of candidates) {
      try {
        return createRequire(candidate)('@deepseek-ai/schemastery')
      } catch {
        // Try the next anchor.
      }
    }
    throw directError
  }
}

const z = await loadSchemastery()

export const Config = z.object({
  repoRoot: z
    .string()
    .description(
      'Absolute path to the default repository. Leave blank to use the repository containing this bundle.',
    ),
  python: z
    .string()
    .description(
      'Python interpreter for the workflow reader and workflow decision transition. Leave blank to use each repository\'s .venv interpreter.',
    ),
})

function configuredString(config, key) {
  const value = config?.[key]
  if (value === undefined || value === null) return undefined
  if (typeof value !== 'string') {
    throw new Error(`mlproject-workflows: config.${key} must be a string`)
  }
  const trimmed = value.trim()
  return trimmed === '' ? undefined : trimmed
}

function repositoryRootOf(config) {
  const configured = configuredString(config, 'repoRoot')
  if (configured !== undefined) {
    if (!isAbsolute(configured)) {
      throw new Error('mlproject-workflows: config.repoRoot must be an absolute path')
    }
    return resolve(configured)
  }
  return resolve(dirname(fileURLToPath(import.meta.url)), '../..')
}

function pythonOf(config, repoRoot) {
  const configured = configuredString(config, 'python')
  if (configured === undefined) {
    return process.platform === 'win32'
      ? join(repoRoot, '.venv', 'Scripts', 'python.exe')
      : join(repoRoot, '.venv', 'bin', 'python')
  }
  if (isAbsolute(configured)) return configured
  if (configured.includes('/') || configured.includes('\\')) {
    return resolve(repoRoot, configured)
  }
  return configured
}

function readerFor(config, repoRoot) {
  return {
    repoRoot,
    python: pythonOf(config, repoRoot),
    cliPath: join(repoRoot, CLI_PATH),
  }
}

function readerAvailable(reader) {
  if (!existsSync(reader.cliPath)) return false
  if (isAbsolute(reader.python) && !existsSync(reader.python)) return false
  return true
}

function jsonResponse(status, payload) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff',
    },
  })
}

function failure(status, code, message) {
  return jsonResponse(status, { error: { code, message } })
}

function textOf(error) {
  const value = error?.stderr
  if (typeof value === 'string') return value.trim()
  if (Buffer.isBuffer(value)) return value.toString('utf8').trim()
  return ''
}

async function runReader({ repoRoot, python, cliPath }, args) {
  if (!existsSync(cliPath)) {
    return {
      ok: false,
      status: 503,
      code: 'reader-unavailable',
      message: `The method-docs CLI was not found at ${CLI_PATH}.`,
    }
  }
  if (isAbsolute(python) && !existsSync(python)) {
    return {
      ok: false,
      status: 503,
      code: 'reader-unavailable',
      message: `The configured Python interpreter was not found: ${python}`,
    }
  }

  try {
    const result = await execFileAsync(
      python,
      [cliPath, '--repo-root', repoRoot, ...args],
      {
        cwd: repoRoot,
        encoding: 'utf8',
        timeout: READER_TIMEOUT_MS,
        maxBuffer: READER_MAX_BUFFER,
        env: { ...process.env, PYTHONDONTWRITEBYTECODE: '1' },
      },
    )
    return { ok: true, stdout: result.stdout }
  } catch (error) {
    if (error?.killed || error?.signal) {
      return {
        ok: false,
        status: 504,
        code: 'reader-timeout',
        message: 'The workflow reader did not finish in time.',
      }
    }
    if (error?.code === 2) {
      return {
        ok: false,
        status: 422,
        code: 'invalid-records',
        message: textOf(error) || 'The workflow records did not validate.',
      }
    }
    if (error?.code === 3) {
      return {
        ok: false,
        status: 400,
        code: 'source-rejected',
        message: textOf(error) || 'The requested source file is not available.',
      }
    }
    if (error?.code === 'ENOENT') {
      return {
        ok: false,
        status: 503,
        code: 'reader-unavailable',
        message: `The configured Python interpreter could not be started: ${python}`,
      }
    }
    return {
      ok: false,
      status: 503,
      code: 'reader-failed',
      message:
        typeof error?.code === 'number'
          ? `The workflow reader stopped unexpectedly (exit ${error.code}).`
          : 'The workflow reader could not be started.',
    }
  }
}

function readerFailure(result) {
  return failure(result.status, result.code, result.message)
}

async function readWorkflow(reader, metadata = {}) {
  const result = await runReader(reader, ['workflow', '--json'])
  if (!result.ok) return readerFailure(result)

  try {
    const view = JSON.parse(result.stdout)
    return jsonResponse(200, {
      fetched_at: new Date().toISOString(),
      repository: basename(reader.repoRoot),
      view,
      ...metadata,
    })
  } catch {
    return failure(
      502,
      'invalid-reader-output',
      'The workflow reader returned an unreadable response.',
    )
  }
}

async function readSource(reader, sourcePath) {
  const result = await runReader(reader, [
    'source',
    '--path',
    sourcePath,
    '--json',
  ])
  if (!result.ok) return readerFailure(result)

  try {
    const source = JSON.parse(result.stdout)
    if (
      typeof source?.path !== 'string' ||
      typeof source?.content !== 'string'
    ) {
      throw new TypeError('unexpected source result')
    }
    return jsonResponse(200, {
      path: source.path,
      content: source.content,
    })
  } catch {
    return failure(
      502,
      'invalid-reader-output',
      'The source reader returned an unreadable response.',
    )
  }
}

/**
 * Run a guarded user-decision transition through the same CLI that owns
 * validation and writes. The reader route remains read-only; this route is the
 * only host path that mutates workflow records.
 */
async function runTransition({ repoRoot, python, cliPath }, transition) {
  if (!existsSync(cliPath)) {
    return {
      ok: false,
      status: 503,
      code: 'transition-unavailable',
      message: `The method-docs CLI was not found at ${CLI_PATH}.`,
    }
  }
  if (isAbsolute(python) && !existsSync(python)) {
    return {
      ok: false,
      status: 503,
      code: 'transition-unavailable',
      message: `The configured Python interpreter was not found: ${python}`,
    }
  }
  const args = [
    cliPath,
    '--repo-root',
    repoRoot,
    'transition',
    transition.action,
  ]
  if (transition.action === 'approve-design') {
    args.push('--experiment', transition.experiment)
  } else {
    args.push('--change', transition.change)
    if (transition.version !== undefined) {
      args.push('--version', transition.version)
    }
  }
  if (typeof transition.note === 'string' && transition.note !== '') {
    args.push('--note', transition.note)
  }
  if (
    transition.action === 'finalize' &&
    typeof transition.evidence_waiver === 'string' &&
    transition.evidence_waiver !== ''
  ) {
    args.push('--evidence-waiver', transition.evidence_waiver)
  }
  args.push('--json')

  try {
    const result = await execFileAsync(python, args, {
      cwd: repoRoot,
      encoding: 'utf8',
      timeout: READER_TIMEOUT_MS,
      maxBuffer: READER_MAX_BUFFER,
      env: { ...process.env, PYTHONDONTWRITEBYTECODE: '1' },
    })
    return { ok: true, stdout: result.stdout }
  } catch (error) {
    if (error?.killed || error?.signal) {
      return {
        ok: false,
        status: 504,
        code: 'transition-timeout',
        message: 'The workflow transition did not finish in time.',
      }
    }
    if (error?.code === 2) {
      return {
        ok: false,
        status: 422,
        code: 'transition-rejected',
        message: textOf(error) || 'The workflow transition was rejected.',
      }
    }
    if (error?.code === 'ENOENT') {
      return {
        ok: false,
        status: 503,
        code: 'transition-unavailable',
        message: `The configured Python interpreter could not be started: ${python}`,
      }
    }
    return {
      ok: false,
      status: 503,
      code: 'transition-failed',
      message:
        typeof error?.code === 'number'
          ? `The workflow transition stopped unexpectedly (exit ${error.code}).`
          : 'The workflow transition could not be started.',
    }
  }
}

function sendNodeJson(response, status, payload, headers = {}) {
  response.statusCode = status
  response.setHeader('content-type', 'application/json; charset=utf-8')
  response.setHeader('cache-control', 'no-store')
  response.setHeader('x-content-type-options', 'nosniff')
  for (const [name, value] of Object.entries(headers)) {
    response.setHeader(name, value)
  }
  response.end(JSON.stringify(payload))
}

function sendNodeFailure(response, status, code, message) {
  sendNodeJson(response, status, { error: { code, message } })
}

function sendNodeMethodNotAllowed(response, allow) {
  response.statusCode = 405
  response.setHeader('allow', allow)
  response.end()
}

async function readTransitionBody(request) {
  const chunks = []
  let size = 0
  for await (const chunk of request) {
    size += chunk.length
    if (size > TRANSITION_BODY_MAX) {
      request.resume()
      return null
    }
    chunks.push(chunk)
  }
  return Buffer.concat(chunks, size).toString('utf8')
}

function parseTransitionBody(text) {
  let body
  try {
    body = JSON.parse(text)
  } catch {
    return null
  }
  if (body === null || typeof body !== 'object' || Array.isArray(body)) return null
  if (
    Object.keys(body).some(
      (key) => !['action', 'change', 'version', 'note', 'experiment', 'evidence_waiver'].includes(key),
    )
  ) {
    return null
  }
  const actions = ['approve', 'reject', 'defer', 'approve-design', 'finalize']
  if (!actions.includes(body.action)) return null
  const rawVersion = body.version
  if (rawVersion !== undefined && rawVersion !== null && typeof rawVersion !== 'string') {
    return null
  }
  const rawNote = body.note
  if (rawNote !== undefined && rawNote !== null && typeof rawNote !== 'string') {
    return null
  }
  const rawExperiment = body.experiment
  if (rawExperiment !== undefined && rawExperiment !== null && typeof rawExperiment !== 'string') {
    return null
  }
  const rawWaiver = body.evidence_waiver
  if (rawWaiver !== undefined && rawWaiver !== null && typeof rawWaiver !== 'string') {
    return null
  }
  const note = typeof rawNote === 'string' ? rawNote.trim() : ''
  if (note.length > 2000) return null
  const waiver = typeof rawWaiver === 'string' ? rawWaiver.trim() : ''
  if (waiver.length > 2000) return null
  // Reject, defer, and finalization are change-scoped.
  if (body.action !== 'approve-design') {
    if (typeof body.change !== 'string' || !IDENTIFIER_PATTERN.test(body.change)) return null
    if (rawExperiment !== undefined && rawExperiment !== null) return null
  }
  if (rawVersion !== undefined && rawVersion !== null) {
    if (body.action === 'approve-design') return null
    if (!IDENTIFIER_PATTERN.test(rawVersion)) return null
  }
  if (waiver !== '' && body.action !== 'finalize') return null
  if (body.action === 'reject' || body.action === 'defer') {
    if (note === '') return null
  }
  if (body.action === 'approve-design') {
    if (body.change !== undefined && body.change !== null) return null
    if (typeof rawExperiment !== 'string' || !IDENTIFIER_PATTERN.test(rawExperiment)) {
      return null
    }
    return {
      action: 'approve-design',
      experiment: rawExperiment,
      ...(note !== '' ? { note } : {}),
    }
  }
  return {
    action: body.action,
    change: body.change,
    ...(typeof rawVersion === 'string' ? { version: rawVersion } : {}),
    ...(note !== '' ? { note } : {}),
    ...(waiver !== '' ? { evidence_waiver: waiver } : {}),
  }
}

async function queryFailure(response, selected) {
  let payload
  try {
    payload = await selected.response.json()
  } catch {
    payload = { error: { code: 'invalid-request', message: 'The request was invalid.' } }
  }
  sendNodeJson(response, selected.response.status, payload)
}

function methodNotAllowed() {
  return new Response(JSON.stringify({ error: { code: 'method-not-allowed' } }), {
    status: 405,
    headers: {
      allow: 'GET',
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
    },
  })
}

function workspaceQueryOf(request) {
  const values = new URL(request.url).searchParams.getAll('workspace')
  if (values.length === 0) return { ok: true, workspaceId: null }
  if (
    values.length !== 1 ||
    values[0] === '' ||
    values[0].length > WORKSPACE_ID_MAX
  ) {
    return {
      ok: false,
      response: failure(
        400,
        'invalid-workspace-request',
        'A single workspace id may be selected.',
      ),
    }
  }
  return { ok: true, workspaceId: values[0] }
}

function sessionQueryOf(request) {
  const values = new URL(request.url).searchParams.getAll('session')
  if (values.length === 0) return { ok: true, sessionId: null }
  if (values.length !== 1 || values[0] === '' || values[0].length > SESSION_ID_MAX) {
    return {
      ok: false,
      response: failure(
        400,
        'invalid-session-request',
        'A single session id may be selected.',
      ),
    }
  }
  return { ok: true, sessionId: values[0] }
}

/**
 * DSH 0.4 stores a workspace's directories on its default environment instead
 * of exposing one path on the workspace. Return the environment's main
 * directory, or undefined when that environment is no longer available.
 */
function mainDirectoryOfWorkspace(registry, workspace) {
  const environments = registry.environments
  if (environments === undefined || typeof environments.mainDirectory !== 'function') {
    return undefined
  }
  try {
    const directory = environments.mainDirectory(workspace.defaultEnvironmentId)
    return typeof directory === 'string' && directory !== '' ? directory : undefined
  } catch {
    return undefined
  }
}

function readerForWorkspace(config, workspaceId, getWorkspaceRegistry) {
  const registry = getWorkspaceRegistry()
  if (registry === undefined) {
    return {
      ok: false,
      status: 503,
      code: 'workspace-unavailable',
      message: 'The DSH workspace registry is not available in this profile.',
    }
  }
  const workspace = registry.get(workspaceId)
  if (workspace === undefined) {
    return {
      ok: false,
      status: 404,
      code: 'unknown-workspace',
      message: 'The selected DSH workspace is no longer registered.',
    }
  }
  const directory = mainDirectoryOfWorkspace(registry, workspace)
  if (directory === undefined) {
    return {
      ok: false,
      status: 503,
      code: 'workspace-unavailable',
      message: 'The selected DSH workspace has no readable environment.',
    }
  }
  return { ok: true, reader: readerFor(config, directory), workspaceId: workspace.id }
}

/**
 * Resolve the repository behind a Session. Workspace membership covers cold and
 * live Sessions; the live header's cwd is the fallback for an Ungrouped
 * Session. These routes remain readers; the guarded transition route is the
 * only writer.
 */
async function readerForSession(
  config,
  sessionId,
  getWorkspaceRegistry,
  getSessions,
) {
  const registry = getWorkspaceRegistry()
  if (registry !== undefined) {
    for (const workspace of registry.list()) {
      if (!workspace.sessionIds.includes(sessionId)) continue
      const directory = mainDirectoryOfWorkspace(registry, workspace)
      if (directory === undefined) continue
      return {
        ok: true,
        reader: readerFor(config, directory),
        workspaceId: workspace.id,
      }
    }
  }
  const session = getSessions()?.get(sessionId)
  const cwd = session?.header?.cwd
  if (typeof cwd === 'string' && cwd !== '') {
    if (registry !== undefined && typeof registry.resolveByPath === 'function') {
      try {
        const workspace = await registry.resolveByPath(cwd)
        if (workspace !== undefined && workspace !== null) {
          const directory = mainDirectoryOfWorkspace(registry, workspace)
          if (directory !== undefined) {
            return {
              ok: true,
              reader: readerFor(config, directory),
              workspaceId: workspace.id,
            }
          }
        }
      } catch {
        // Fall through to the Session's own directory.
      }
    }
    return { ok: true, reader: readerFor(config, cwd) }
  }
  return {
    ok: false,
    status: 404,
    code: 'unknown-session',
    message: 'The DSH session is not attached to a readable repository.',
  }
}

function statusRoute({ config, defaultReader, getWorkspaceRegistry, getSessions }) {
  return {
    kind: 'exact',
    path: STATUS_ROUTE,
    auth: 'required',
    async resource(request) {
      if (request.method !== 'GET') return methodNotAllowed()
      const selected = workspaceQueryOf(request)
      if (!selected.ok) return selected.response
      const selectedSession = sessionQueryOf(request)
      if (!selectedSession.ok) return selectedSession.response
      if (selected.workspaceId !== null && selectedSession.sessionId !== null) {
        return failure(
          400,
          'invalid-reader-selection',
          'Select either a workspace or a session, not both.',
        )
      }
      if (selectedSession.sessionId !== null) {
        const resolved = await readerForSession(
          config,
          selectedSession.sessionId,
          getWorkspaceRegistry,
          getSessions,
        )
        if (!resolved.ok) return readerFailure(resolved)
        const metadata = { session_id: selectedSession.sessionId }
        // The page's default option is the configured repository. Name a
        // non-default registered workspace so the page can select it without
        // showing a blank value for the default one. A Session whose directory
        // is not registered cannot be represented by the page's workspace
        // selector; tell the Client so it does not open the wrong repository.
        let pageRepository = 'unregistered'
        if (resolved.workspaceId !== undefined) {
          const registry = getWorkspaceRegistry()
          let defaultWorkspaceId = null
          if (registry !== undefined && typeof registry.resolveByPath === 'function') {
            try {
              defaultWorkspaceId = (await registry.resolveByPath(defaultReader.repoRoot))?.id ?? null
            } catch {
              defaultWorkspaceId = null
            }
          }
          pageRepository = resolved.workspaceId === defaultWorkspaceId
            ? 'default'
            : 'workspace'
          if (pageRepository === 'workspace') {
            metadata.workspace_id = resolved.workspaceId
          }
        } else if (resolved.reader.repoRoot === defaultReader.repoRoot) {
          pageRepository = 'default'
        }
        metadata.page_repository = pageRepository
        return readWorkflow(resolved.reader, metadata)
      }
      if (selected.workspaceId === null) return readWorkflow(defaultReader)
      const resolved = readerForWorkspace(
        config,
        selected.workspaceId,
        getWorkspaceRegistry,
      )
      if (!resolved.ok) return readerFailure(resolved)
      return readWorkflow(resolved.reader, {
        ...(resolved.workspaceId === undefined
          ? {}
          : { workspace_id: resolved.workspaceId }),
      })
    },
  }
}

function sourceRoute({
  config,
  defaultReader,
  getWorkspaceRegistry,
  getSessions,
}) {
  return {
    kind: 'exact',
    path: SOURCE_ROUTE,
    auth: 'required',
    async resource(request) {
      if (request.method !== 'GET') return methodNotAllowed()
      const values = new URL(request.url).searchParams.getAll('path')
      if (
        values.length !== 1 ||
        values[0] === '' ||
        values[0].length > SOURCE_PATH_MAX ||
        values[0].includes('\0')
      ) {
        return failure(
          400,
          'invalid-source-request',
          'A single repository-relative source path is required.',
        )
      }
      const selected = workspaceQueryOf(request)
      if (!selected.ok) return selected.response
      const selectedSession = sessionQueryOf(request)
      if (!selectedSession.ok) return selectedSession.response
      if (selected.workspaceId !== null && selectedSession.sessionId !== null) {
        return failure(
          400,
          'invalid-source-selection',
          'Select either a workspace or a session, not both.',
        )
      }
      if (selectedSession.sessionId !== null) {
        const resolved = await readerForSession(
          config,
          selectedSession.sessionId,
          getWorkspaceRegistry,
          getSessions,
        )
        if (!resolved.ok) return readerFailure(resolved)
        return readSource(resolved.reader, values[0])
      }
      if (selected.workspaceId === null) {
        return readSource(defaultReader, values[0])
      }
      const resolved = readerForWorkspace(
        config,
        selected.workspaceId,
        getWorkspaceRegistry,
      )
      if (!resolved.ok) return readerFailure(resolved)
      return readSource(resolved.reader, values[0])
    },
  }
}

function transitionsRoute({
  config,
  defaultReader,
  getWorkspaceRegistry,
  getSessions,
}) {
  return {
    kind: 'exact',
    path: TRANSITIONS_ROUTE,
    auth: 'required',
    async handler(request, response, peer) {
      if (peer?.principal?.kind !== 'owner') {
        sendNodeFailure(
          response,
          403,
          'forbidden',
          'Only the DSH owner can record a workflow decision.',
        )
        return
      }
      if (request.method !== 'POST') {
        sendNodeMethodNotAllowed(response, 'POST')
        return
      }
      const mediaType = String(request.headers['content-type'] ?? '')
        .split(';', 1)[0]
        .trim()
        .toLowerCase()
      if (mediaType !== 'application/json') {
        sendNodeFailure(
          response,
          415,
          'unsupported-media-type',
          'The transition request must use application/json.',
        )
        return
      }
      let bodyText
      try {
        bodyText = await readTransitionBody(request)
      } catch {
        sendNodeFailure(
          response,
          400,
          'invalid-transition-request',
          'The transition request body could not be read.',
        )
        return
      }
      if (bodyText === null) {
        sendNodeFailure(
          response,
          413,
          'payload-too-large',
          'The transition request body is too large.',
        )
        return
      }
      const transition = parseTransitionBody(bodyText)
      if (transition === null) {
        sendNodeFailure(
          response,
          400,
          'invalid-transition-request',
          'A JSON body with a valid workflow action and its required change or experiment id is required.',
        )
        return
      }

      const requestUrl = new URL(String(request.url), 'http://localhost')
      const queryRequest = { url: requestUrl.href }
      const selected = workspaceQueryOf(queryRequest)
      if (!selected.ok) {
        await queryFailure(response, selected)
        return
      }
      const selectedSession = sessionQueryOf(queryRequest)
      if (!selectedSession.ok) {
        await queryFailure(response, selectedSession)
        return
      }
      if (selected.workspaceId !== null && selectedSession.sessionId !== null) {
        sendNodeFailure(
          response,
          400,
          'invalid-transition-selection',
          'Select either a workspace or a session, not both.',
        )
        return
      }

      let reader = defaultReader
      if (selectedSession.sessionId !== null) {
        const resolved = await readerForSession(
          config,
          selectedSession.sessionId,
          getWorkspaceRegistry,
          getSessions,
        )
        if (!resolved.ok) {
          sendNodeFailure(response, resolved.status, resolved.code, resolved.message)
          return
        }
        reader = resolved.reader
      } else if (selected.workspaceId !== null) {
        const resolved = readerForWorkspace(
          config,
          selected.workspaceId,
          getWorkspaceRegistry,
        )
        if (!resolved.ok) {
          sendNodeFailure(response, resolved.status, resolved.code, resolved.message)
          return
        }
        reader = resolved.reader
      }

      const result = await runTransition(reader, transition)
      if (!result.ok) {
        sendNodeFailure(response, result.status, result.code, result.message)
        return
      }
      let receipt
      try {
        receipt = JSON.parse(result.stdout)
        if (
          receipt === null ||
          typeof receipt !== 'object' ||
          receipt.action !== transition.action
        ) {
          throw new TypeError('unexpected transition result')
        }
      } catch {
        sendNodeFailure(
          response,
          502,
          'invalid-transition-output',
          'The workflow transition returned an unreadable response.',
        )
        return
      }
      sendNodeJson(response, 200, { transition: receipt })
    },
  }
}

function workspacesRoute({ config, defaultReader, getWorkspaceRegistry }) {
  return {
    kind: 'exact',
    path: WORKSPACES_ROUTE,
    auth: 'required',
    async resource(request) {
      if (request.method !== 'GET') return methodNotAllowed()
      const registry = getWorkspaceRegistry()
      let defaultWorkspaceId = null
      if (registry !== undefined) {
        try {
          defaultWorkspaceId =
            (await registry.resolveByPath(defaultReader.repoRoot))?.id ?? null
        } catch {
          // The configured repository need not be a registered workspace.
        }
      }
      const workspaces = []
      if (registry !== undefined) {
        for (const workspace of registry.list()) {
          if (workspace.id === defaultWorkspaceId) continue
          const directory = mainDirectoryOfWorkspace(registry, workspace)
          workspaces.push({
            workspace_id: workspace.id,
            title: workspace.title,
            available:
              directory !== undefined && readerAvailable(readerFor(config, directory)),
          })
        }
      }
      return jsonResponse(200, {
        configured: {
          repository: basename(defaultReader.repoRoot),
          available: readerAvailable(defaultReader),
        },
        workspaces,
      })
    },
  }
}

export function apply(ctx, config = {}) {
  const defaultReader = readerFor(config, repositoryRootOf(config))
  const getWorkspaceRegistry = () => ctx.get('workspaceRegistry')
  const getSessions = () => ctx.get('sessions')
  const routeContext = {
    config,
    defaultReader,
    getWorkspaceRegistry,
    getSessions,
  }
  ctx.effect(
    () => ctx.webServer.register(statusRoute(routeContext)),
    'mlproject-workflows: status route',
  )
  ctx.effect(
    () => ctx.webServer.register(sourceRoute(routeContext)),
    'mlproject-workflows: source route',
  )
  ctx.effect(
    () => ctx.webServer.register(workspacesRoute(routeContext)),
    'mlproject-workflows: workspaces route',
  )
  ctx.effect(
    () => ctx.webServer.register(transitionsRoute(routeContext)),
    'mlproject-workflows: transitions route',
  )
}
