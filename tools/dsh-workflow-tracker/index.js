/** Host half of the read-only workflow tracker bundle. */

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
const CLI_PATH = '.agents/skills/method-docs/scripts/method_docs_cli.py'
const READER_TIMEOUT_MS = 20_000
const READER_MAX_BUFFER = 4 * 1024 * 1024
const SOURCE_PATH_MAX = 4_096
const WORKSPACE_ID_MAX = 256
const SESSION_ID_MAX = 256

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
      'Python interpreter for the reader. Leave blank to use each repository\'s .venv interpreter.',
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
  return { ok: true, reader: readerFor(config, workspace.path), workspaceId: workspace.id }
}

/**
 * Resolve the repository behind a Session. Workspace membership covers cold and
 * live Sessions; the live header's cwd is the fallback for an Ungrouped
 * Session. Neither path authorizes a write: this remains a reader.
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
      return {
        ok: true,
        reader: readerFor(config, workspace.path),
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
          return {
            ok: true,
            reader: readerFor(config, workspace.path),
            workspaceId: workspace.id,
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

function sourceRoute({ config, defaultReader, getWorkspaceRegistry }) {
  return {
    kind: 'exact',
    path: SOURCE_ROUTE,
    auth: 'required',
    resource(request) {
      if (request.method !== 'GET') return Promise.resolve(methodNotAllowed())
      const values = new URL(request.url).searchParams.getAll('path')
      if (
        values.length !== 1 ||
        values[0] === '' ||
        values[0].length > SOURCE_PATH_MAX ||
        values[0].includes('\0')
      ) {
        return Promise.resolve(
          failure(
            400,
            'invalid-source-request',
            'A single repository-relative source path is required.',
          ),
        )
      }
      const selected = workspaceQueryOf(request)
      if (!selected.ok) return Promise.resolve(selected.response)
      if (selected.workspaceId === null) {
        return readSource(defaultReader, values[0])
      }
      const resolved = readerForWorkspace(
        config,
        selected.workspaceId,
        getWorkspaceRegistry,
      )
      if (!resolved.ok) return Promise.resolve(readerFailure(resolved))
      return readSource(resolved.reader, values[0])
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
          workspaces.push({
            workspace_id: workspace.id,
            title: workspace.title,
            available: readerAvailable(readerFor(config, workspace.path)),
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
}
