"use strict"

const CHANGE_CLASSES_WITH_VERSION_REVIEW = new Set(["method", "design", "analysis"])

function listOf(value) {
  return Array.isArray(value) ? value : []
}

function stringOrNull(value) {
  return typeof value === "string" && value !== "" ? value : null
}

function reviewOf(change, activeVersion) {
  if (activeVersion === null || activeVersion === undefined) {
    return null
  }
  const headerReview = change.pre_approval_review ?? null
  let versionReview = null
  if (Array.isArray(activeVersion.reviews)) {
    const reviews = activeVersion.reviews
      .filter((review) => review !== null && review.gate === "pre-approval")
      .sort((left, right) => {
        const round = (right.round ?? 0) - (left.round ?? 0)
        if (round !== 0) {
          return round
        }
        const leftTime = Date.parse(left.reviewed_at ?? "")
        const rightTime = Date.parse(right.reviewed_at ?? "")
        return (Number.isFinite(rightTime) ? rightTime : 0) -
          (Number.isFinite(leftTime) ? leftTime : 0)
      })
    versionReview = reviews[0] ?? null
  }
  const chosen = versionReview ?? headerReview
  if (chosen === null) {
    return null
  }
  const versionRequired = CHANGE_CLASSES_WITH_VERSION_REVIEW.has(
    activeVersion.change_class,
  )
  const versionRecorded = versionReview !== null
  const gateReady =
    chosen.verdict === "ready" &&
    headerReview?.verdict === "ready" &&
    (versionRecorded ? versionReview.verdict === "ready" : !versionRequired)
  return {
    verdict: chosen.verdict,
    reviewer: chosen.reviewer,
    reviewedAt: chosen.reviewed_at ?? null,
    round: versionReview?.round ?? null,
    note: versionReview?.note ?? null,
    versionRecorded,
    versionRequired,
    gateReady,
  }
}

function stateOf(change, review, activeVersion) {
  if (change.status === "implemented" || activeVersion?.state === "implemented") {
    return "implemented"
  }
  if (change.status === "finalized" || activeVersion?.state === "finalized") {
    return "finalized"
  }
  if (
    activeVersion?.state === "superseded" ||
    activeVersion?.state === "rejected" ||
    activeVersion?.state === "deferred"
  ) {
    return "closed"
  }
  if (change.status === "approved" || activeVersion?.state === "approved") {
    return "approved"
  }
  if (change.status === "proposed") {
    if (review === null) {
      return "review-pending"
    }
    if (review.verdict === "revise") {
      return "needs-revision"
    }
    if (review.verdict === "ready") {
      return review.gateReady ? "pending-gate" : "review-pending"
    }
    return "review-pending"
  }
  return "closed"
}

function lastActiveStatusOf(history) {
  const activeStatuses = new Set(["proposed", "approved", "implemented"])
  const active = listOf(history).filter(
    (event) => activeStatuses.has(event?.status),
  )
  return active.length === 0
    ? "proposed"
    : (active[active.length - 1].status ?? "proposed")
}

function stageStatesOf(change) {
  const future = { design: "future", execution: "future", finalization: "future" }
  if (change.inFlight) {
    if (
      change.phase === "unversioned" ||
      change.phase === "needs-revision" ||
      change.phase === "review-pending"
    ) {
      return {
        draft: "done",
        preapproval: "current",
        approval: "future",
        implementation: "future",
        ...future,
      }
    }
    if (change.phase === "approved") {
      return {
        draft: "done",
        preapproval: "done",
        approval: "approved",
        implementation: "current",
        ...future,
      }
    }
    return {
      draft: "done",
      preapproval: "done",
      approval: "current",
      implementation: "future",
      ...future,
    }
  }
  if (change.status === "finalized") {
    return {
      draft: "done",
      preapproval: "done",
      approval: "approved",
      implementation: "done",
      design: "done",
      execution: "done",
      finalization: "done",
    }
  }
  if (change.status === "implemented") {
    return {
      draft: "done",
      preapproval: "done",
      approval: "approved",
      implementation: "done",
      design: "current",
      execution: "future",
      finalization: "future",
    }
  }
  if (change.closed) {
    if (change.lastActiveStatus === "implemented") {
      return {
        draft: "done",
        preapproval: "done",
        approval: "approved",
        implementation: "done",
        design: "current",
        execution: "future",
        finalization: "future",
      }
    }
    if (change.lastActiveStatus === "approved") {
      return {
        draft: "done",
        preapproval: "done",
        approval: "approved",
        implementation: "current",
        ...future,
      }
    }
    return {
      draft: "done",
      preapproval: "done",
      approval: "future",
      implementation: "future",
      ...future,
    }
  }
  return {
    draft: "done",
    preapproval: "future",
    approval: "future",
    implementation: "future",
    ...future,
  }
}

function buildWorkflowModel(workflow) {
  const methods = listOf(workflow?.methods)
  const changes = listOf(workflow?.changes)
  const experiments = listOf(workflow?.experiments)
  const claims = listOf(workflow?.claims)
  const methodsById = new Map(methods.map((method) => [method.id, method]))
  const claimsById = new Map(claims.map((claim) => [claim.id, claim]))

  const modeledChanges = changes.map((change) => {
    const activeVersion = listOf(change.versions).find(
      (version) => version.id === change.active_version,
    ) ?? null
    const review = reviewOf(change, activeVersion)
    const state = stateOf(change, review, activeVersion)
    const inFlight = change.status === "proposed" || change.status === "approved"
    const completed = change.status === "implemented" || change.status === "finalized"
    const closed = !inFlight && !completed
    const gateable = inFlight && activeVersion !== null
    const waiting = inFlight && gateable && state === "pending-gate"
    const methodIds = listOf(change.methods)
    const methodTitles = methodIds
      .map((methodId) => methodsById.get(methodId)?.title)
      .filter((title) => typeof title === "string" && title !== "")
    const primaryClaim = change.primary_claim
      ? claimsById.get(change.primary_claim)
      : null
    const primaryStatement = change.primary_claim
      ? (primaryClaim?.statement ?? "")
      : (change.primary_decision ?? "")
    const versions = listOf(change.versions).map((version) => ({
      id: version.id,
      state: version.state,
      summary: version.summary ?? "",
      changeClass: version.change_class ?? "",
      commit: version.commit ?? null,
      reviewCount: version.review_count ?? listOf(version.reviews).length,
      evidence: listOf(version.evidence),
      evidenceWaiver: stringOrNull(version.evidence_waiver),
      active: version.id === change.active_version,
      current: methodIds.some((methodId) => {
        const method = methodsById.get(methodId)
        return method?.current_change === change.id &&
          method?.current_version === version.id
      }),
      reviews: listOf(version.reviews),
    }))
    const phase = inFlight && activeVersion === null ? "unversioned" : state
    const lastActiveStatus = lastActiveStatusOf(change.status_history)
    const entry = {
      id: change.id,
      title: change.title ?? change.id,
      summary: change.summary ?? activeVersion?.summary ?? "",
      status: change.status ?? "",
      state,
      phase,
      inFlight,
      gateable,
      waiting,
      completed,
      closed,
      lastActiveStatus,
      activeVersion: activeVersion?.id ?? null,
      activeVersionState: activeVersion?.state ?? null,
      gateReview: review,
      versions,
      methodIds,
      methodLabel: methodTitles.length > 0
        ? methodTitles.join(" · ")
        : "Unassigned method",
      primaryLabel: change.primary_claim
        ? "Primary claim"
        : (change.primary_decision ? "Primary decision" : ""),
      primaryStatement,
      preApprovalReview: change.pre_approval_review ?? null,
      finalizationReview: change.finalization_review ?? null,
      statusHistory: listOf(change.status_history),
      structuralNotes: listOf(change.structural_notes),
      experimentBriefs: listOf(change.experiment_briefs).map((brief) => ({
        id: brief.id,
        title: brief.title,
        question: brief.question,
        claims: listOf(brief.claims),
        expectedEvidence: brief.expected_evidence ?? "",
      })),
      recordPath: stringOrNull(change.path),
      versionsPath: stringOrNull(change.versions_path),
      reportPath: stringOrNull(change.report),
      created: change.created ?? null,
    }
    entry.stageStates = stageStatesOf(entry)
    return entry
  })

  const modeledExperiments = experiments.map((experiment) => {
    const methodIds = listOf(experiment.methods)
    const methodTitles = methodIds
      .map((methodId) => methodsById.get(methodId)?.title)
      .filter((title) => typeof title === "string" && title !== "")
    return {
      id: experiment.id,
      title: experiment.title ?? experiment.id,
      status: experiment.status ?? "",
      change: experiment.change ?? null,
      changeVersion: experiment.change_version ?? null,
      methods: methodIds,
      methodLabel: methodTitles.length > 0
        ? methodTitles.join(" · ")
        : "Unassigned method",
      claims: listOf(experiment.claims),
      designReview: experiment.design_review ?? null,
      codeReview: experiment.code_review ?? null,
      statusHistory: listOf(experiment.status_history),
      path: stringOrNull(experiment.path),
      created: experiment.created ?? null,
    }
  })

  const composedBy = new Map()
  for (const method of methods) {
    for (const childId of listOf(method.composed_of)) {
      if (!methodsById.has(childId)) {
        continue
      }
      const parents = composedBy.get(childId) ?? []
      parents.push(method.title ?? method.id)
      composedBy.set(childId, parents)
    }
  }

  const modeledMethods = methods.map((method) => {
    const currentViewPaths = listOf(method.current_view_paths)
      .filter((path) => typeof path === "string" && path !== "")
    const implementationPaths = listOf(method.implementation)
      .map((reference) => reference?.path)
      .filter((path) => typeof path === "string" && path !== "")
    const descriptionPath = stringOrNull(method.path)
    const files = Array.from(new Set([
      ...(descriptionPath === null ? [] : [descriptionPath]),
      ...currentViewPaths,
      ...implementationPaths,
    ]))
    const candidateChanges = modeledChanges
      .filter((change) => change.inFlight && change.methodIds.includes(method.id))
      .map((change) => ({
        id: change.id,
        title: change.title,
        waiting: change.waiting,
        state: change.state,
        status: change.status,
      }))
    return {
      id: method.id,
      title: method.title ?? method.id,
      kind: method.kind ?? "method",
      summary: method.summary ?? "",
      currentChange: method.current_change ?? null,
      currentVersion: method.current_version ?? null,
      path: descriptionPath,
      currentViewPaths,
      implementationPaths,
      files,
      composedOf: listOf(method.composed_of)
        .filter((childId) => methodsById.has(childId)),
      composedOfTitles: listOf(method.composed_of)
        .map((childId) => methodsById.get(childId)?.title)
        .filter((title) => typeof title === "string" && title !== ""),
      usedByTitles: composedBy.get(method.id) ?? [],
      candidateChanges,
      experiments: modeledExperiments.filter(
        (experiment) => experiment.methods.includes(method.id),
      ),
      created: method.created ?? null,
    }
  })

  const waiting = modeledChanges.filter((change) => change.waiting)
  const inFlight = modeledChanges.filter((change) => change.inFlight)
  const completed = modeledChanges.filter((change) => change.completed)
  const closed = modeledChanges.filter(
    (change) => !change.inFlight && !change.completed,
  )
  const focusChange = waiting[0] ?? inFlight[0] ?? completed[0] ?? closed[0] ??
    modeledChanges[0] ?? null

  return {
    schemaVersion: workflow?.schema_version ?? null,
    wipWarnings: listOf(workflow?.wip_warnings),
    counts: {
      methods: modeledMethods.length,
      inFlight: inFlight.length,
      waiting: waiting.length,
      completed: completed.length,
    },
    changes: modeledChanges,
    inFlight,
    waiting,
    otherInFlight: inFlight.filter((change) => !change.waiting),
    completed,
    closed,
    experiments: modeledExperiments,
    methods: modeledMethods,
    focusId: focusChange?.id ?? null,
  }
}

module.exports = {
  buildWorkflowModel,
}
