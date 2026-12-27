"use strict"

const plugin = require("@opencode/plugin")
const ui = require("@opencode/ui")

const { buildWorkflowModel } = require("./view-model.js")
const { buildPanel } = require("./views.js")

const RPC_ID = "mlproject-workflows"
const PANEL_ID = "workflows"
const DEFAULT_VIEW = "work"

function responseError(response) {
  const body = response?.json
  if (body !== null && typeof body === "object") {
    if (typeof body.message === "string") {
      return body.message
    }
    if (
      body.data !== null &&
      typeof body.data === "object" &&
      typeof body.data.message === "string"
    ) {
      return body.data.message
    }
  }
  return response?.error || response?.text || "The workflow RPC failed."
}

function rpcOutput(response) {
  const body = response?.json
  if (
    body !== null &&
    typeof body === "object" &&
    body.output !== null &&
    typeof body.output === "object"
  ) {
    return body.output
  }
  return body
}

function errorMessage(error) {
  return error instanceof Error ? error.message : String(error)
}

module.exports = plugin.defineWindow((ctx) => {
  const Server = ctx.GetService("Server")
  const Workspace = ctx.GetService("Workspace")
  const Dialog = ctx.GetService("Dialog")
  const Toast = ctx.GetService("Toast")
  const changed = ctx.CreateSignal()
  const states = new Map()
  const queued = new Set()
  let selected = DEFAULT_VIEW
  let selectedChangeId = null
  let actionBusy = false

  function requestLoad(directory) {
    if (typeof directory !== "string" || directory === "") {
      return
    }
    if (states.has(directory) || queued.has(directory)) {
      return
    }
    queued.add(directory)
    task.defer(() => {
      queued.delete(directory)
      if (!states.has(directory)) {
        load(directory)
      }
    })
  }

  function load(directory) {
    if (typeof directory !== "string" || directory === "") {
      return
    }
    const previous = states.get(directory)
    const attempt = (previous?.attempt ?? 0) + 1
    states.set(directory, {
      attempt,
      status: "loading",
      model: previous?.model ?? null,
      repository: previous?.repository ?? directory,
      error: "",
    })
    changed.Fire()

    task.spawn(async () => {
      let next
      try {
        const response = await Server.RpcAsync(RPC_ID, "workflow", {
          directory,
        })
        if (!response?.ok) {
          next = {
            status: "error",
            error: responseError(response),
          }
        } else {
          const payload = rpcOutput(response)
          if (
            payload === null ||
            typeof payload !== "object" ||
            payload.workflow === null ||
            typeof payload.workflow !== "object"
          ) {
            throw new Error("The workflow RPC returned an unexpected payload.")
          }
          next = {
            status: "ready",
            error: "",
            model: buildWorkflowModel(payload.workflow),
            repository: typeof payload.repository === "string"
              ? payload.repository
              : directory,
          }
        }
      } catch (error) {
        next = {
          status: "error",
          error: error instanceof Error ? error.message : String(error),
        }
      }

      const current = states.get(directory)
      if (current === undefined || current.attempt !== attempt) {
        return
      }
      states.set(directory, { ...current, ...next, attempt })
      changed.Fire()
    })
  }

  function changeIdentity(change) {
    return {
      change: change.id,
      ...(change.activeVersion === null
        ? {}
        : { version: change.activeVersion }),
    }
  }

  async function recordTransition(directory, input) {
    const response = await Server.RpcAsync(RPC_ID, "transition", {
      directory,
      ...input,
    })
    if (!response?.ok) {
      throw new Error(responseError(response))
    }
    const payload = rpcOutput(response)
    if (
      payload === null ||
      typeof payload !== "object" ||
      payload.transition === null ||
      typeof payload.transition !== "object"
    ) {
      throw new Error("The workflow transition returned an unexpected payload.")
    }
    return payload.transition
  }

  function runAction(directory, failureTitle, successTitle, work) {
    if (actionBusy) {
      return
    }
    actionBusy = true
    changed.Fire()
    task.spawn(async () => {
      try {
        const result = await work()
        if (result === false) {
          return
        }
        Toast.Success(
          successTitle,
          typeof result === "string" ? result : undefined,
        )
        load(directory)
      } catch (error) {
        Toast.Error(failureTitle, errorMessage(error))
      } finally {
        actionBusy = false
        changed.Fire()
      }
    })
  }

  function approveChange(directory, change) {
    runAction(
      directory,
      "Could not approve the change",
      "Approval recorded",
      async () => {
        const confirmed = await Dialog.ConfirmAsync({
          title: `Approve ${change.id}?`,
          body: `Record the method-change approval gate for ${change.activeVersion ?? "this change"}. This records the gate only; ask the agent to begin implementation afterward.`,
          confirmLabel: "Approve",
        })
        if (!confirmed) {
          return false
        }
        await recordTransition(directory, {
          action: "approve",
          ...changeIdentity(change),
        })
        return "Ask the agent to begin implementation."
      },
    )
  }

  function rejectChange(directory, change) {
    runAction(
      directory,
      "Could not reject the change",
      "Change rejected",
      async () => {
        const note = await Dialog.PromptAsync({
          title: `Reject ${change.id}?`,
          body: "This marks the change rejected. The decision is terminal and the current method view stays unchanged. Give a reason:",
          placeholder: "Why is this change being rejected?",
          confirmLabel: "Reject",
        })
        if (note === null || note === undefined) {
          return false
        }
        const reason = note.trim()
        if (reason === "") {
          throw new Error("A rejection reason is required.")
        }
        await recordTransition(directory, {
          action: "reject",
          ...changeIdentity(change),
          note: reason,
        })
        return "The current method view was not changed."
      },
    )
  }

  function deferChange(directory, change) {
    runAction(
      directory,
      "Could not defer the change",
      "Change deferred",
      async () => {
        const note = await Dialog.PromptAsync({
          title: `Defer ${change.id}?`,
          body: "This defers the change. The decision is terminal, and a later attempt needs a new version or change. The current method view stays unchanged. Give a reason:",
          placeholder: "Why is this change being deferred?",
          confirmLabel: "Defer",
        })
        if (note === null || note === undefined) {
          return false
        }
        const reason = note.trim()
        if (reason === "") {
          throw new Error("A deferral reason is required.")
        }
        await recordTransition(directory, {
          action: "defer",
          ...changeIdentity(change),
          note: reason,
        })
        return "The current method view was not changed."
      },
    )
  }

  function finalizeChange(directory, change) {
    runAction(
      directory,
      "Could not finalize the change",
      "Change finalized",
      async () => {
        const activeVersion = change.versions.find(
          (version) => version.active,
        ) ?? null
        const needsWaiver = activeVersion !== null &&
          ["method", "design", "analysis"].includes(
            activeVersion.changeClass,
          ) &&
          activeVersion.evidence.length === 0 &&
          activeVersion.evidenceWaiver === null
        let evidenceWaiver
        if (needsWaiver) {
          const waiver = await Dialog.PromptAsync({
            title: `Finalize ${change.id}?`,
            body: "This change class needs at least one analysed experiment evidence entry or an explicit evidence waiver. Explain why finalization may proceed without analysed evidence:",
            placeholder: "Evidence waiver",
            confirmLabel: "Finalize",
          })
          if (waiver === null || waiver === undefined) {
            return false
          }
          evidenceWaiver = waiver.trim()
          if (evidenceWaiver === "") {
            throw new Error(
              "An evidence waiver is required for this change class.",
            )
          }
        } else {
          const confirmed = await Dialog.ConfirmAsync({
            title: `Finalize ${change.id}?`,
            body: "Record the finalization gate and point the affected methods at this version. The current-view prose is not rewritten; ask the agent to synchronize it afterward.",
            confirmLabel: "Finalize",
          })
          if (!confirmed) {
            return false
          }
        }
        await recordTransition(directory, {
          action: "finalize",
          ...changeIdentity(change),
          ...(evidenceWaiver === undefined ? {} : { evidenceWaiver }),
        })
        return "Ask the agent to synchronize the current method view."
      },
    )
  }

  function approveDesign(directory, experiment) {
    runAction(
      directory,
      "Could not end the design loop",
      "Design loop ended",
      async () => {
        const confirmed = await Dialog.ConfirmAsync({
          title: `End design loop for ${experiment.id}?`,
          body: "This records the user decision ending the experiment design loop. It approves the design only; implementation and execution require separate user requests.",
          confirmLabel: "End design loop",
        })
        if (!confirmed) {
          return false
        }
        await recordTransition(directory, {
          action: "approve-design",
          experiment: experiment.id,
        })
        return "Implementation and execution still need separate user requests."
      },
    )
  }

  ctx.AddPanel({
    id: PANEL_ID,
    title: "Method workflows",
    description: "Read-only view of method changes, decisions, and methods",
    icon: "checklist",
    order: 40,
    mobile: {
      title: "Workflows",
      order: 40,
      kind: "tab",
      icon: "checklist",
    },
    onFocus: (props) => {
      requestLoad(props.directory)
    },
    render: (view, props) => {
      requestLoad(props.directory)
      const state = states.get(props.directory) ?? {
        attempt: 0,
        status: "idle",
        model: null,
        repository: props.directory,
        error: "",
      }
      const version = [
        props.sessionId,
        props.directory,
        selected,
        selectedChangeId ?? "",
        actionBusy,
        state.attempt,
        state.status,
        changed.Version(),
      ].join("|")
      return view.Memo("mlproject-workflows-panel", version, () =>
        buildPanel({
          ui,
          view,
          state,
          directory: props.directory,
          selected,
          selectedChangeId,
          busy: actionBusy,
          actions: {
            approve: (change) => approveChange(props.directory, change),
            reject: (change) => rejectChange(props.directory, change),
            defer: (change) => deferChange(props.directory, change),
            finalize: (change) => finalizeChange(props.directory, change),
            approveDesign: (experiment) =>
              approveDesign(props.directory, experiment),
          },
          onSelect: (next) => {
            if (next === selected) {
              return
            }
            selected = next
            changed.Fire()
          },
          onFocusChange: (changeId) => {
            selectedChangeId = changeId
            selected = "focus"
            changed.Fire()
          },
          onOpenFile: (path) => {
            Workspace.OpenFile(props.sessionId, path)
          },
          onRefresh: () => load(props.directory),
        }),
      )
    },
  })
})
