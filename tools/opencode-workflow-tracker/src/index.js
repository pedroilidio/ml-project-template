import { Plugin } from "@opencode/plugin"

import { readWorkflow, runTransition } from "./method-docs.js"
import { WorkflowRpc } from "./rpc.js"

const RPC_ID = "mlproject-workflows"

function errorMessage(error) {
  return error instanceof Error ? error.message : String(error)
}

export default Plugin.define({
  id: RPC_ID,
  async setup(ctx) {
    const fallbackDirectory = ctx.location?.directory
    const registration = await ctx.rpc.register(WorkflowRpc, {
      workflow: async (input, call) => {
        const directory = typeof input?.directory === "string" && input.directory !== ""
          ? input.directory
          : fallbackDirectory
        try {
          return await readWorkflow(directory, { signal: call.signal })
        } catch (error) {
          const message = errorMessage(error)
          return call.error("workflow_unavailable", message, { message })
        }
      },
      transition: async (input, call) => {
        const directory = typeof input?.directory === "string" && input.directory !== ""
          ? input.directory
          : fallbackDirectory
        try {
          return await runTransition(directory, input, { signal: call.signal })
        } catch (error) {
          const message = errorMessage(error)
          return call.error("transition_rejected", message, { message })
        }
      },
    })
    return async () => {
      await registration.dispose()
    }
  },
})
