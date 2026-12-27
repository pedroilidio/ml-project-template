import { Rpc } from "@opencode/plugin/rpc"

const messageError = {
  type: "object",
  properties: {
    message: { type: "string" },
  },
  required: ["message"],
  additionalProperties: false,
}

export const WorkflowRpc = Rpc.define({
  id: "mlproject-workflows",
  methods: {
    workflow: {
      input: {
        type: "object",
        properties: {
          directory: { type: "string" },
        },
        required: ["directory"],
        additionalProperties: false,
      },
      output: {
        type: "object",
        properties: {
          repository: { type: "string" },
          workflow: { type: "object" },
        },
        required: ["repository", "workflow"],
        additionalProperties: false,
      },
      errors: {
        workflow_unavailable: messageError,
      },
    },
    transition: {
      input: {
        type: "object",
        properties: {
          directory: { type: "string" },
          action: {
            type: "string",
            enum: [
              "approve",
              "reject",
              "defer",
              "approve-design",
              "finalize",
            ],
          },
          change: { type: "string" },
          version: { type: "string" },
          experiment: { type: "string" },
          note: { type: "string" },
          evidenceWaiver: { type: "string" },
        },
        required: ["directory", "action"],
        additionalProperties: false,
      },
      output: {
        type: "object",
        properties: {
          repository: { type: "string" },
          transition: { type: "object" },
        },
        required: ["repository", "transition"],
        additionalProperties: false,
      },
      errors: {
        transition_rejected: messageError,
      },
    },
  },
  events: {},
})
