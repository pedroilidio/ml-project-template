"use strict"

const STATE_LABELS = {
  "pending-gate": "Waiting on you",
  "review-pending": "Review pending",
  "needs-revision": "Needs revision",
  approved: "Approved",
  implemented: "Implemented",
  finalized: "Finalized",
  closed: "Closed",
}

function stateLabel(state) {
  return STATE_LABELS[state] ?? state
}

function humanize(value) {
  if (typeof value !== "string" || value === "") {
    return ""
  }
  return value
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase())
}

function changeStateText(change) {
  if (change.state === "closed") {
    return humanize(change.status)
  }
  return stateLabel(change.state)
}

const TONE_SURFACES = {
  info: { fill: "status-info-bg", color: "status-info", badge: "accent" },
  warning: { fill: "status-warning-bg", color: "status-warning", badge: "warning" },
  success: { fill: "status-success-bg", color: "status-success", badge: "success" },
  danger: { fill: "status-danger-bg", color: "status-danger", badge: "danger" },
  neutral: { fill: "surface-2", color: "text-weak", badge: "neutral" },
}

function toneSurface(tone) {
  return TONE_SURFACES[tone] ?? TONE_SURFACES.neutral
}

function iconTile(ui, icon, tone = "info", size = 32) {
  const surface = toneSurface(tone)
  return ui.frame(
    {
      w: size,
      h: size,
      radius: Math.max(8, Math.round(size * 0.32)),
      fill: surface.fill,
      border: "border-weak",
      align: "center",
      justify: "center",
      shrink: false,
    },
    [
      ui.icon(icon, {
        size: Math.max(12, Math.round(size * 0.55)),
        color: surface.color,
      }),
    ],
  )
}

function countChip(ui, count, tone = "neutral") {
  const surface = toneSurface(tone)
  return ui.frame(
    {
      px: 7,
      py: 1,
      radius: 999,
      fill: surface.fill,
      border: "border-weak",
      align: "center",
      justify: "center",
    },
    [
      ui.text(String(count), {
        size: 10,
        weight: "semibold",
        color: surface.color,
      }),
    ],
  )
}

function infoChip(ui, text, icon) {
  const surface = toneSurface("info")
  return ui.frame(
    {
      px: 7,
      py: 2,
      radius: 999,
      fill: surface.fill,
      border: "border-weak",
      align: "center",
      gap: 4,
    },
    [
      icon === undefined
        ? null
        : ui.icon(icon, { size: 10, color: surface.color }),
      ui.text(text, {
        size: 10,
        weight: "medium",
        color: "text-base",
      }),
    ],
  )
}

const SECTION_VISUALS = {
  "In flight": { icon: "branch", tone: "info" },
  Completed: { icon: "circle-check", tone: "success" },
  Closed: { icon: "circle-x", tone: "danger" },
  Methods: { icon: "cube", tone: "info" },
  "Waiting on you": { icon: "shield", tone: "warning" },
  "Other in-flight": { icon: "clock", tone: "info" },
  Versions: { icon: "branch-out", tone: "info" },
  "Active version reviews": { icon: "review", tone: "info" },
  "Review records": { icon: "review", tone: "info" },
  "Status history": { icon: "clock", tone: "neutral" },
  "Experiment briefs": { icon: "flask", tone: "info" },
  Files: { icon: "file-document", tone: "neutral" },
  Lifecycle: { icon: "branch", tone: "info" },
}

function changeVisual(change) {
  if (change.waiting) {
    return {
      icon: "shield",
      tone: "warning",
      border: "status-warning",
      badgeIcon: "clock",
    }
  }
  if (change.state === "approved") {
    return {
      icon: "circle-check",
      tone: "success",
      border: "status-success",
      badgeIcon: "check",
    }
  }
  if (change.completed) {
    return {
      icon: "checklist",
      tone: "success",
      border: "border-weak",
      badgeIcon: "check",
    }
  }
  if (change.status === "rejected") {
    return {
      icon: "circle-x",
      tone: "danger",
      border: "status-danger",
      badgeIcon: "circle-x",
    }
  }
  if (change.status === "deferred") {
    return {
      icon: "clock",
      tone: "warning",
      border: "status-warning",
      badgeIcon: "clock",
    }
  }
  if (change.state === "needs-revision") {
    return {
      icon: "review",
      tone: "warning",
      border: "border-weak",
      badgeIcon: "review",
    }
  }
  if (change.state === "review-pending") {
    return {
      icon: "review",
      tone: "info",
      border: "border-weak",
      badgeIcon: "clock",
    }
  }
  if (!change.gateable) {
    return {
      icon: "file-document",
      tone: "neutral",
      border: "border-weak",
      badgeIcon: "clock",
    }
  }
  return {
    icon: "branch",
    tone: "info",
    border: "border-weak",
    badgeIcon: "branch",
  }
}

function metric(ui, label, value, icon, tone) {
  const surface = toneSurface(tone)
  return ui.frame(
    {
      grow: 1,
      minW: 138,
      pad: 12,
      gap: 10,
      radius: 14,
      fill: "surface-1",
      border: "border-weak",
      gradient: ["surface-1", surface.fill],
      angle: 135,
    },
    [
      ui.row({ w: "full", gap: 10, align: "center" }, [
        iconTile(ui, icon, tone, 32),
        ui.col({ grow: 1, gap: 0 }, [
          ui.text(String(value), { size: 22, weight: "semibold" }),
          ui.text(label, { size: 10, color: "text-weak" }),
        ]),
      ]),
    ],
  )
}

function changeBadge(ui, change) {
  const visual = changeVisual(change)
  const surface = toneSurface(visual.tone)
  if (change.waiting) {
    return ui.badge({
      text: "Waiting on you",
      variant: "warning",
      icon: "clock",
    })
  }
  if (change.state === "approved") {
    return ui.badge({
      text: "Approved",
      variant: "success",
      icon: "check",
    })
  }
  if (change.completed) {
    return ui.badge({
      text: "Completed",
      variant: "neutral",
      icon: "checklist",
    })
  }
  if (change.status === "rejected") {
    return ui.badge({
      text: "Rejected",
      variant: "danger",
      icon: "circle-x",
    })
  }
  if (change.status === "deferred") {
    return ui.badge({
      text: "Deferred",
      variant: "warning",
      icon: "clock",
    })
  }
  if (surface.badge === "accent") {
    return infoChip(ui, changeStateText(change), visual.badgeIcon)
  }
  return ui.badge({
    text: changeStateText(change),
    variant: "neutral",
    icon: visual.badgeIcon,
  })
}

function changeCard(ui, view, change, onFocusChange) {
  const focusable = typeof onFocusChange === "function"
  const visual = changeVisual(change)
  const surface = toneSurface(visual.tone)
  const props = {
    key: change.id,
    w: "full",
    pad: 12,
    gap: 10,
    radius: 14,
    fill: "surface-1",
    border: visual.border,
    gradient: ["surface-1", surface.fill],
    angle: 135,
  }
  if (focusable) {
    props.cursor = "pointer"
    props.hover = "surface-hover"
    props.onPress = view.Handler(() => onFocusChange(change.id))
  }
  return ui.frame(props, [
    ui.row({ w: "full", gap: 10, align: "start" }, [
      iconTile(ui, visual.icon, visual.tone, 36),
      ui.col({ grow: 1, gap: 5 }, [
        ui.row({ w: "full", gap: 8, align: "center" }, [
          ui.text(change.title, {
            size: 13,
            weight: "semibold",
            grow: 1,
          }),
          changeBadge(ui, change),
        ]),
        ui.text(change.id, { size: 10, mono: true, color: "text-weaker" }),
        change.summary === ""
          ? null
          : ui.text(change.summary, { size: 12, color: "text-weak" }),
        ui.text(
          `${change.methodLabel} · ${change.activeVersion ?? "unversioned"} · ${changeStateText(change)}`,
          { size: 10, color: "text-weak" },
        ),
        change.primaryStatement === ""
          ? null
          : ui.text(`${change.primaryLabel}: ${change.primaryStatement}`, {
              size: 11,
              color: "text-weak",
            }),
        change.recordPath === null
          ? null
          : ui.text(change.recordPath, {
              size: 10,
              mono: true,
              color: "text-weaker",
              truncate: true,
            }),
        focusable
          ? ui.row({ w: "full", gap: 4, align: "center" }, [
              ui.icon("arrow-right", {
                size: 10,
                color: "text-interactive",
              }),
              ui.text("Open Focus", { size: 10, color: "text-interactive" }),
            ])
          : null,
      ]),
    ]),
  ])
}

function emptyState(ui, title, copy) {
  return ui.frame(
    {
      w: "full",
      pad: 14,
      gap: 10,
      radius: 14,
      fill: "surface-1",
      border: "border-weak",
      gradient: ["surface-1", "surface-2"],
      angle: 135,
    },
    [
      ui.row({ w: "full", gap: 10, align: "center" }, [
        iconTile(ui, "info", "neutral", 30),
        ui.col({ grow: 1, gap: 2 }, [
          ui.text(title, { size: 13, weight: "semibold" }),
          ui.text(copy, { size: 12, color: "text-weak" }),
        ]),
      ]),
    ],
  )
}

function section(ui, title, count, children) {
  const visual = SECTION_VISUALS[title] ?? { icon: "branch", tone: "neutral" }
  const surface = toneSurface(visual.tone)
  return ui.col({ w: "full", gap: 8 }, [
    ui.row({ w: "full", align: "center", gap: 6 }, [
      ui.icon(visual.icon, { size: 12, color: surface.color }),
      ui.text(title, {
        size: 11,
        weight: "semibold",
        color: "text-weak",
        grow: 1,
      }),
      countChip(ui, count, visual.tone),
    ]),
    ...children,
  ])
}

function warningStrip(ui, title, lines) {
  return ui.frame(
    {
      w: "full",
      pad: 12,
      gap: 8,
      radius: 12,
      fill: "status-warning-bg",
      border: "status-warning",
      gradient: ["status-warning-bg", "surface-1"],
      angle: 135,
    },
    [
      ui.row({ w: "full", gap: 10, align: "start" }, [
        iconTile(ui, "warning", "warning", 30),
        ui.col({ grow: 1, gap: 3 }, [
          ui.text(title, { size: 11, weight: "semibold" }),
          ...lines.map((line, index) =>
            ui.text(line, {
              key: `warning-${index}`,
              size: 11,
              color: "text-weak",
            }),
          ),
        ]),
      ]),
    ],
  )
}

function errorBox(ui, message) {
  return ui.frame(
    {
      w: "full",
      pad: 12,
      gap: 8,
      radius: 12,
      fill: "status-danger-bg",
      border: "status-danger",
      gradient: ["status-danger-bg", "surface-1"],
      angle: 135,
    },
    [
      ui.row({ w: "full", gap: 10, align: "center" }, [
        iconTile(ui, "circle-exclamation", "danger", 30),
        ui.col({ grow: 1, gap: 2 }, [
          ui.text("Could not load the workflow", {
            size: 13,
            weight: "semibold",
          }),
          ui.text(message, { size: 11, color: "text-weak" }),
        ]),
      ]),
    ],
  )
}

function dateLabel(value) {
  if (typeof value !== "string" || value === "") {
    return ""
  }
  return value.slice(0, 16).replace("T", " ")
}

function fileRow(ui, view, label, path, onOpenFile) {
  if (typeof path !== "string" || path === "") {
    return null
  }
  return ui.row({ w: "full", gap: 8, align: "center" }, [
    ui.icon("file-document", { size: 14, color: "text-weaker" }),
    ui.col({ grow: 1, gap: 1 }, [
      ui.text(label, { size: 10, color: "text-weaker" }),
      ui.text(path, {
        size: 10,
        mono: true,
        color: "text-weak",
        truncate: true,
      }),
    ]),
    typeof onOpenFile === "function"
      ? ui.button({
          text: "Open",
          icon: "open-file",
          size: "small",
          variant: "ghost",
          onPress: view.Handler(() => onOpenFile(path)),
        })
      : null,
  ])
}

function actionButton(ui, view, label, variant, busy, run) {
  const icon = label === "Approve"
    ? "shield"
    : (label === "Reject"
      ? "circle-x"
      : (label === "Defer"
        ? "clock"
        : (label === "Finalize"
          ? "checklist"
          : (label === "End design loop" ? "flask" : undefined))))
  return ui.button({
    text: label,
    icon,
    size: "small",
    variant,
    disabled: busy,
    onPress: view.Handler(run),
  })
}

function focusActionBar(ui, view, change, actions, busy) {
  if (actions === null || typeof actions !== "object") {
    return null
  }
  const buttons = []
  if (change.waiting && typeof actions.approve === "function") {
    buttons.push(
      actionButton(ui, view, "Approve", "primary", busy, () =>
        actions.approve(change),
      ),
    )
  }
  if (
    change.inFlight &&
    change.state !== "approved" &&
    typeof actions.reject === "function"
  ) {
    buttons.push(
      actionButton(ui, view, "Reject", "danger", busy, () =>
        actions.reject(change),
      ),
    )
  }
  if (
    change.inFlight &&
    change.state !== "approved" &&
    typeof actions.defer === "function"
  ) {
    buttons.push(
      actionButton(ui, view, "Defer", "outline", busy, () =>
        actions.defer(change),
      ),
    )
  }
  if (change.status === "implemented" && typeof actions.finalize === "function") {
    buttons.push(
      actionButton(ui, view, "Finalize", "primary", busy, () =>
        actions.finalize(change),
      ),
    )
  }
  if (buttons.length === 0) {
    return null
  }
  return ui.frame(
    {
      w: "full",
      pad: 12,
      gap: 8,
      radius: 14,
      fill: "surface-1",
      border: "border-weak",
      gradient: ["surface-1", "status-warning-bg"],
      angle: 135,
    },
    [
      ui.row({ w: "full", gap: 10, align: "center" }, [
        iconTile(ui, "shield", "warning", 30),
        ui.col({ grow: 1, gap: 6 }, [
          ui.text("Your decision", {
            size: 11,
            weight: "semibold",
            color: "text-weak",
          }),
          ui.row({ w: "full", gap: 8, wrap: true }, buttons),
        ]),
      ]),
    ],
  )
}

function reviewRow(ui, review) {
  const verdict = review.verdict ?? "unknown"
  const variant = verdict === "ready"
    ? "success"
    : (verdict === "revise" ? "warning" : "neutral")
  const tone = verdict === "ready"
    ? "success"
    : (verdict === "revise" ? "warning" : "neutral")
  const icon = verdict === "ready"
    ? "circle-check"
    : (verdict === "revise" ? "circle-exclamation" : "review")
  const reviewer = review.reviewer ?? "Unknown reviewer"
  const date = dateLabel(review.reviewed_at)
  const gate = humanize(review.gate ?? "review")
  const round = typeof review.round === "number" ? ` · round ${review.round}` : ""
  return ui.frame(
    {
      w: "full",
      pad: 10,
      gap: 8,
      radius: 12,
      fill: "surface-1",
      border: "border-weak",
      gradient: ["surface-1", toneSurface(tone).fill],
      angle: 135,
    },
    [
      ui.row({ w: "full", gap: 10, align: "start" }, [
        iconTile(ui, icon, tone, 28),
        ui.col({ grow: 1, gap: 3 }, [
          ui.row({ w: "full", gap: 8, align: "center" }, [
            ui.badge({ text: humanize(verdict), variant }),
            ui.text(`${gate}${round}`, {
              size: 10,
              color: "text-weak",
              grow: 1,
            }),
          ]),
          ui.text(date === "" ? reviewer : `${reviewer} · ${date}`, {
            size: 10,
            color: "text-weaker",
          }),
          typeof review.note === "string" && review.note !== ""
            ? ui.text(review.note, { size: 11, color: "text-weak" })
            : null,
        ]),
      ]),
    ],
  )
}

function versionRow(ui, version) {
  const badges = []
  if (version.active) {
    badges.push(infoChip(ui, "Active", "branch"))
  }
  if (version.current) {
    badges.push(ui.badge({
      text: "Current",
      variant: "success",
      icon: "check",
    }))
  }
  badges.push(ui.badge({
    text: humanize(version.state ?? "unknown"),
    variant: "neutral",
  }))
  const commit = version.commit
  const fill = version.current
    ? "status-success-bg"
    : (version.active ? "status-warning-bg" : "surface-2")
  const border = version.current
    ? "status-success"
    : (version.active ? "status-warning" : "border-weak")
  return ui.frame(
    {
      key: version.id,
      grow: 1,
      minW: 160,
      pad: 10,
      gap: 4,
      radius: 12,
      fill: "surface-1",
      border,
      gradient: ["surface-1", fill],
      angle: 135,
    },
    [
      ui.row({ w: "full", gap: 6, align: "center", wrap: true }, [
        ui.icon("branch-out", { size: 12, color: "text-weaker" }),
        ui.text(version.id, {
          size: 12,
          weight: "semibold",
          mono: true,
        }),
        ...badges,
      ]),
      version.summary === ""
        ? null
        : ui.text(version.summary, { size: 11, color: "text-weak" }),
      ui.text(
        `${humanize(version.changeClass || "change")} · ${version.reviewCount} review(s) · ${commit === null ? "no commit" : commit.slice(0, 8)}`,
        { size: 10, color: "text-weaker" },
      ),
    ],
  )
}

function versionTrail(ui, versions) {
  const children = []
  versions.forEach((version, index) => {
    if (index > 0) {
      children.push(
        ui.icon("arrow-right", { size: 12, color: "text-weaker" }),
      )
    }
    children.push(versionRow(ui, version))
  })
  return ui.row(
    { w: "full", gap: 6, wrap: true, align: "stretch" },
    children,
  )
}

function historyRow(ui, event) {
  const status = event.status ?? ""
  const visual = status === "approved" || status === "finalized"
    ? { icon: "circle-check", tone: "success" }
    : (status === "rejected"
      ? { icon: "circle-x", tone: "danger" }
      : (status === "deferred"
        ? { icon: "clock", tone: "warning" }
        : (status === "implemented"
          ? { icon: "code", tone: "info" }
          : { icon: "file-document", tone: "info" })))
  return ui.frame(
    {
      w: "full",
      pad: 10,
      gap: 8,
      radius: 12,
      fill: "surface-1",
      border: "border-weak",
      gradient: ["surface-1", toneSurface(visual.tone).fill],
      angle: 135,
    },
    [
      ui.row({ w: "full", gap: 10, align: "start" }, [
        iconTile(ui, visual.icon, visual.tone, 26),
        ui.col({ grow: 1, gap: 3 }, [
          ui.row({ w: "full", gap: 8, align: "center" }, [
            ui.badge({ text: humanize(event.status), variant: "neutral" }),
            ui.text(dateLabel(event.at), { size: 10, color: "text-weaker" }),
          ]),
          typeof event.note === "string" && event.note !== ""
            ? ui.text(event.note, { size: 11, color: "text-weak" })
            : null,
        ]),
      ]),
    ],
  )
}

const STAGES = [
  {
    key: "draft",
    label: "Draft",
    note: "Change record",
    icon: "file-document",
  },
  {
    key: "preapproval",
    label: "Pre-approval review",
    note: "Independent review",
    icon: "review",
  },
  {
    key: "approval",
    label: "Approve method change",
    note: "User gate",
    icon: "shield",
  },
  {
    key: "implementation",
    label: "Method implementation",
    note: "Method code",
    icon: "code",
  },
  {
    key: "design",
    label: "Design",
    note: "Experiment design",
    icon: "flask",
    markers: [["review", "Design review"], ["gate", "End design loop"]],
  },
  {
    key: "execution",
    label: "Execution",
    note: "Experiments and analysis",
    icon: "terminal",
    markers: [
      ["request", "Experiment implementation request"],
      ["review", "Code review"],
      ["request", "Run request"],
    ],
  },
  {
    key: "finalization",
    label: "Finalization",
    note: "Report and current view",
    icon: "checklist",
    markers: [
      ["review", "Finalization review"],
      ["gate", "Finalize change"],
    ],
  },
]

function stageNote(change, stage) {
  let note = stage.note
  if (stage.key === "preapproval" && change.inFlight) {
    if (change.phase === "unversioned") {
      note = "No candidate version"
    } else if (change.state === "needs-revision") {
      note = "Next version in progress"
    } else if (change.state === "review-pending") {
      note = "Review pending"
    }
  }
  if (stage.key === "approval") {
    if (change.phase === "unversioned") {
      note = "Unavailable until versioned"
    } else if (change.waiting) {
      note = "Pending your approval"
    } else if (change.state === "approved") {
      note = "Recorded"
    } else if (change.state === "needs-revision") {
      note = "Pending after re-review"
    } else if (change.state === "review-pending") {
      note = "Pending after review"
    } else if (change.closed) {
      note = change.stageStates.approval === "future"
        ? "Not reached"
        : "Recorded"
    } else {
      note = "Recorded"
    }
  }
  if (stage.key === "implementation") {
    if (change.state === "approved") {
      note = "Awaiting your request"
    } else if (
      change.status === "implemented" ||
      change.status === "finalized"
    ) {
      note = "Complete"
    } else if (change.closed) {
      note = change.stageStates.implementation === "future"
        ? "Not reached"
        : "Complete"
    }
  }
  if (stage.key === "design" && change.status === "implemented") {
    note = "Next stage"
  }
  if (
    ["design", "execution", "finalization"].includes(stage.key) &&
    change.status === "finalized"
  ) {
    note = "Complete"
  }
  if (
    change.closed &&
    change.stageStates[stage.key] === "future" &&
    stage.key !== "approval" &&
    stage.key !== "implementation"
  ) {
    note = "Not reached"
  }
  if (
    change.closed &&
    change.stageStates[stage.key] === "current" &&
    stage.key === "design"
  ) {
    note = "Closed while in progress"
  }
  return note
}

function stageVisual(change, stage) {
  const status = change.stageStates[stage.key] ?? "future"
  if (status === "done" || status === "approved") {
    return { status, icon: "check", tone: "success" }
  }
  if (status === "current") {
    if (stage.key === "approval") {
      return { status, icon: "shield", tone: "warning" }
    }
    if (stage.key === "preapproval") {
      return { status, icon: "clock", tone: "warning" }
    }
    return { status, icon: stage.icon, tone: "info" }
  }
  return { status, icon: stage.icon, tone: "neutral" }
}

function lifecycleRail(ui, change) {
  return ui.col(
    { w: "full", gap: 0 },
    STAGES.map((stage, index) => {
      const visual = stageVisual(change, stage)
      const surface = toneSurface(visual.tone)
      const future = visual.status === "future"
      const markers = visual.status === "done" || visual.status === "approved"
        ? []
        : (stage.markers ?? [])
      return ui.row(
        {
          key: stage.key,
          w: "full",
          gap: 10,
          align: "stretch",
        },
        [
          ui.col({ w: 22, align: "center", gap: 0 }, [
            ui.frame(
              {
                w: 20,
                h: 20,
                radius: 999,
                fill: future ? "surface-2" : surface.fill,
                border: future ? "border-weak" : surface.color,
                align: "center",
                justify: "center",
              },
              [
                ui.icon(visual.icon, {
                  size: 11,
                  color: future ? "text-weaker" : surface.color,
                }),
              ],
            ),
            index === STAGES.length - 1
              ? null
              : ui.frame({
                  w: 1,
                  grow: 1,
                  minH: 8,
                  fill: "border-weak",
                }),
          ]),
          ui.col(
            {
              grow: 1,
              gap: 2,
              pb: index === STAGES.length - 1 ? 0 : 8,
            },
            [
              ui.text(stage.label, {
                size: 12,
                weight: visual.status === "current" ? "semibold" : "medium",
                color: future ? "text-weak" : "text-base",
              }),
              ui.text(stageNote(change, stage), {
                size: 10,
                color: "text-weaker",
              }),
              markers.length === 0
                ? null
                : ui.row({ w: "full", gap: 6, wrap: true }, markers.map(
                    ([kind, label]) =>
                      ui.badge({
                        text: label,
                        variant: "subtle",
                        icon: kind === "review"
                          ? "check"
                          : (kind === "gate" ? "shield" : "arrow-right"),
                      }),
                  )),
            ],
          ),
        ],
      )
    }),
  )
}

function lifecycleSection(ui, change) {
  const completed = Object.values(change.stageStates).filter(
    (status) => status === "done" || status === "approved",
  ).length
  return section(
    ui,
    "Lifecycle",
    `${completed}/${STAGES.length}`,
    [lifecycleRail(ui, change)],
  )
}

function focusView(
  ui,
  view,
  model,
  selectedChangeId,
  onOpenFile,
  actions,
  busy,
) {
  const change = model.changes.find((item) => item.id === selectedChangeId) ??
    model.changes.find((item) => item.id === model.focusId) ?? null
  if (change === null) {
    return [
      emptyState(
        ui,
        "No change to focus",
        "A change appears here after the repository records one.",
      ),
    ]
  }

  const activeVersion = change.versions.find((version) => version.active) ?? null
  const activeVersionReviews = activeVersion === null
    ? []
    : activeVersion.reviews
  const reviewRecords = []
  if (change.preApprovalReview !== null) {
    reviewRecords.push({ ...change.preApprovalReview, gate: "pre-approval" })
  }
  if (change.finalizationReview !== null) {
    reviewRecords.push({ ...change.finalizationReview, gate: "finalization" })
  }
  const files = []
  if (change.recordPath !== null) {
    files.push({ label: "Change record", path: change.recordPath })
  }
  if (change.versionsPath !== null) {
    files.push({ label: "Version manifest", path: change.versionsPath })
  }
  if (change.reportPath !== null) {
    files.push({ label: "Change report", path: change.reportPath })
  }
  for (const methodId of change.methodIds) {
    const method = model.methods.find((item) => item.id === methodId)
    if (method !== undefined && method.path !== null) {
      files.push({ label: `Method: ${method.title}`, path: method.path })
    }
  }

  const visual = changeVisual(change)
  const surface = toneSurface(visual.tone)
  const body = [
    ui.text("Selected change", { size: 10, color: "text-weaker" }),
    ui.frame(
      {
        w: "full",
        pad: 14,
        gap: 10,
        radius: 16,
        fill: "surface-1",
        border: visual.border,
        gradient: ["surface-1", surface.fill],
        angle: 135,
        shadow: "raised",
      },
      [
        ui.row({ w: "full", gap: 12, align: "start" }, [
          iconTile(ui, visual.icon, visual.tone, 42),
          ui.col({ grow: 1, gap: 4 }, [
            ui.row({ w: "full", gap: 8, align: "center" }, [
              ui.text(change.title, {
                size: 16,
                weight: "semibold",
                grow: 1,
              }),
              changeBadge(ui, change),
            ]),
            ui.text(change.id, { size: 10, mono: true, color: "text-weaker" }),
            change.summary === ""
              ? null
              : ui.text(change.summary, { size: 12, color: "text-weak" }),
            ui.text(
              `${change.methodLabel} · ${change.activeVersion ?? "unversioned"} · ${changeStateText(change)}`,
              { size: 10, color: "text-weak" },
            ),
            change.primaryStatement === ""
              ? null
              : ui.text(`${change.primaryLabel}: ${change.primaryStatement}`, {
                  size: 11,
                  color: "text-weak",
                }),
          ]),
        ]),
      ],
    ),
  ]

  const actionBar = focusActionBar(ui, view, change, actions, busy)
  if (actionBar !== null) {
    body.push(actionBar)
  }

  body.push(lifecycleSection(ui, change))

  if (change.structuralNotes.length > 0) {
    body.push(warningStrip(ui, "Structural notes", change.structuralNotes))
  }

  body.push(
    section(
      ui,
      "Versions",
      change.versions.length,
      change.versions.length === 0
        ? [
            emptyState(
              ui,
              "No versions recorded",
              "An unversioned proposal has no version trail yet.",
            ),
          ]
        : [versionTrail(ui, change.versions)],
    ),
    section(
      ui,
      "Active version reviews",
      activeVersionReviews.length,
      activeVersionReviews.length === 0
        ? [
            emptyState(
              ui,
              "No version reviews",
              "The active version has no recorded review events.",
            ),
          ]
        : activeVersionReviews.map((review) => reviewRow(ui, review)),
    ),
    section(
      ui,
      "Review records",
      reviewRecords.length,
      reviewRecords.length === 0
        ? [
            emptyState(
              ui,
              "No review summary",
              "The change record has no pre-approval or finalization summary.",
            ),
          ]
        : reviewRecords.map((review) => reviewRow(ui, review)),
    ),
    section(
      ui,
      "Status history",
      change.statusHistory.length,
      change.statusHistory.length === 0
        ? [
            emptyState(
              ui,
              "No status history",
              "The change has no recorded status events.",
            ),
          ]
        : change.statusHistory.map((event) => historyRow(ui, event)),
    ),
  )

  if (change.experimentBriefs.length > 0) {
    body.push(
      section(
        ui,
        "Experiment briefs",
        change.experimentBriefs.length,
        change.experimentBriefs.map((brief) =>
          ui.frame(
            {
              key: brief.id,
              w: "full",
              pad: 10,
              gap: 4,
              radius: 10,
              fill: "surface-1",
              border: "border-weak",
            },
            [
              ui.text(brief.title ?? brief.id, { size: 12, weight: "semibold" }),
              brief.question === ""
                ? null
                : ui.text(brief.question, { size: 11, color: "text-weak" }),
              brief.expectedEvidence === ""
                ? null
                : ui.text(`Expected evidence: ${brief.expectedEvidence}`, {
                    size: 10,
                    color: "text-weaker",
                  }),
            ],
          ),
        ),
      ),
    )
  }

  body.push(
    section(
      ui,
      "Files",
      files.length,
      files.length === 0
        ? [
            emptyState(
              ui,
              "No linked files",
              "The change has no recorded file links.",
            ),
          ]
        : files.map((file) =>
            fileRow(ui, view, file.label, file.path, onOpenFile),
          ),
    ),
  )

  return body
}

function experimentCard(ui, view, experiment, onOpenFile, actions, busy) {
  const designReady = experiment.designReview !== null &&
    experiment.designReview !== undefined &&
    experiment.designReview.verdict === "ready"
  const tone = experiment.status === "designing"
    ? "warning"
    : (["analysed", "executed", "implemented", "tested", "finalized"].includes(
        experiment.status,
      )
      ? "success"
      : "info")
  const details = [
    ui.row({ w: "full", gap: 8, align: "center" }, [
      ui.text(experiment.title, {
        size: 11,
        weight: "semibold",
        grow: 1,
      }),
      tone === "info"
        ? infoChip(ui, humanize(experiment.status))
        : ui.badge({
            text: humanize(experiment.status),
            variant: toneSurface(tone).badge,
          }),
    ]),
    experiment.change === null
      ? null
      : ui.text(
          `Change ${experiment.change}${experiment.changeVersion === null ? "" : ` @ ${experiment.changeVersion}`}`,
          { size: 10, color: "text-weaker" },
        ),
    fileRow(ui, view, "Experiment record", experiment.path, onOpenFile),
  ]
  if (experiment.status === "designing") {
    if (designReady) {
      if (
        actions !== null &&
        typeof actions === "object" &&
        typeof actions.approveDesign === "function"
      ) {
        details.push(
          ui.row({ w: "full", gap: 8, wrap: true }, [
            actionButton(ui, view, "End design loop", "primary", busy, () =>
              actions.approveDesign(experiment),
            ),
          ]),
        )
      }
    } else {
      details.push(
        ui.text("Design review not ready.", {
          size: 10,
          color: "text-weaker",
        }),
      )
    }
  }
  return ui.frame(
    {
      key: experiment.id,
      w: "full",
      pad: 10,
      gap: 8,
      radius: 12,
      fill: "surface-1",
      border: "border-weak",
      gradient: ["surface-1", toneSurface(tone).fill],
      angle: 135,
    },
    [
      ui.row({ w: "full", gap: 10, align: "start" }, [
        iconTile(ui, "flask", tone, 28),
        ui.col({ grow: 1, gap: 3 }, details),
      ]),
    ],
  )
}

function methodCard(ui, view, method, onOpenFile, onFocusChange, actions, busy) {
  const details = [
    ui.row({ w: "full", gap: 8, align: "center" }, [
      ui.text(method.title, {
        size: 13,
        weight: "semibold",
        grow: 1,
      }),
      ui.badge({
        text: method.kind,
        variant: "neutral",
        icon: "cube",
      }),
    ]),
    ui.text(method.id, { size: 10, mono: true, color: "text-weaker" }),
    method.summary === ""
      ? null
      : ui.text(method.summary, { size: 12, color: "text-weak" }),
    ui.text(
      `Current version ${method.currentVersion ?? "not recorded"} · current change ${method.currentChange ?? "not recorded"}`,
      { size: 10, color: "text-weak" },
    ),
  ]
  const children = [
    ui.row({ w: "full", gap: 12, align: "start" }, [
      iconTile(ui, "cube", "info", 40),
      ui.col({ grow: 1, gap: 3 }, details),
    ]),
  ]

  if (method.composedOfTitles.length > 0) {
    children.push(ui.text(`Composed of: ${method.composedOfTitles.join(", ")}`, {
      size: 10,
      color: "text-weaker",
    }))
  }
  if (method.usedByTitles.length > 0) {
    children.push(ui.text(`Shared by: ${method.usedByTitles.join(", ")}`, {
      size: 10,
      color: "text-weaker",
    }))
  }

  if (method.candidateChanges.length > 0) {
    children.push(
      ui.row({ w: "full", gap: 6, align: "center" }, [
        ui.icon("branch", { size: 12, color: "text-weaker" }),
        ui.text("In flight", {
          size: 11,
          weight: "semibold",
          color: "text-weak",
          grow: 1,
        }),
        ui.badge({
          text: String(method.candidateChanges.length),
          variant: "neutral",
        }),
      ]),
      ...method.candidateChanges.map((change) => {
        const waiting = change.waiting === true
        const tone = waiting
          ? "warning"
          : (change.state === "approved" ? "success" : "info")
        return ui.row(
          { key: change.id, w: "full", gap: 8, align: "center" },
          [
            ui.icon(
              waiting
                ? "shield"
                : (change.state === "approved" ? "circle-check" : "branch"),
              { size: 12, color: toneSurface(tone).color },
            ),
            ui.text(change.title, { size: 11, grow: 1 }),
            tone === "info"
              ? infoChip(ui, waiting ? "Waiting" : humanize(change.state))
              : ui.badge({
                  text: waiting ? "Waiting" : humanize(change.state),
                  variant: toneSurface(tone).badge,
                }),
            ui.button({
              text: "Focus",
              size: "small",
              variant: "ghost",
              onPress: view.Handler(() => onFocusChange(change.id)),
            }),
          ],
        )
      }),
    )
  }

  if (method.experiments.length > 0) {
    children.push(
      ui.row({ w: "full", gap: 6, align: "center" }, [
        ui.icon("flask", { size: 12, color: "text-weaker" }),
        ui.text("Experiments", {
          size: 11,
          weight: "semibold",
          color: "text-weak",
          grow: 1,
        }),
        ui.badge({
          text: String(method.experiments.length),
          variant: "neutral",
        }),
      ]),
      ...method.experiments.map((experiment) =>
        experimentCard(
          ui,
          view,
          experiment,
          onOpenFile,
          actions,
          busy,
        ),
      ),
    )
  }

  const fileRows = []
  if (method.path !== null) {
    fileRows.push(fileRow(ui, view, "Description", method.path, onOpenFile))
  }
  for (const path of method.currentViewPaths) {
    if (path !== method.path) {
      fileRows.push(fileRow(ui, view, "Current view", path, onOpenFile))
    }
  }
  for (const path of method.implementationPaths) {
    fileRows.push(fileRow(ui, view, "Implementation", path, onOpenFile))
  }
  if (fileRows.length > 0) {
    children.push(
      ui.row({ w: "full", gap: 6, align: "center" }, [
        ui.icon("file-document", { size: 12, color: "text-weaker" }),
        ui.text("Files", {
          size: 11,
          weight: "semibold",
          color: "text-weak",
          grow: 1,
        }),
        ui.badge({
          text: String(fileRows.length),
          variant: "neutral",
        }),
      ]),
      ...fileRows,
    )
  }

  return ui.frame(
    {
      key: method.id,
      w: "full",
      pad: 14,
      gap: 10,
      radius: 16,
      fill: "surface-1",
      border: "border-weak",
      gradient: ["surface-1", "status-info-bg"],
      angle: 135,
    },
    children,
  )
}

function methodsView(
  ui,
  view,
  model,
  onOpenFile,
  onFocusChange,
  actions,
  busy,
) {
  return [
    ui.frame(
      {
        w: "full",
        pad: 12,
        gap: 8,
        radius: 16,
        fill: "surface-1",
        border: "border-weak",
        gradient: ["surface-1", "status-info-bg"],
        angle: 135,
      },
      [
        ui.row({ w: "full", gap: 10, align: "center" }, [
          iconTile(ui, "cube", "info", 34),
          ui.col({ grow: 1, gap: 2 }, [
            ui.text("Methods", {
              size: 13,
              weight: "semibold",
            }),
            ui.text(
              "Each method's current version, candidates, experiments, and linked files.",
              { size: 11, color: "text-weak" },
            ),
          ]),
        ]),
      ],
    ),
    section(
      ui,
      "Methods",
      model.methods.length,
      model.methods.length === 0
        ? [
            emptyState(
              ui,
              "No methods recorded",
              "The method view is empty in this repository.",
            ),
          ]
        : model.methods.map((method) =>
            methodCard(
              ui,
              view,
              method,
              onOpenFile,
              onFocusChange,
              actions,
              busy,
            ),
          ),
    ),
  ]
}

function workView(ui, view, model, select, onFocusChange) {
  const waiting = model.counts.waiting > 0
  const callout = waiting
    ? ui.frame(
        {
          w: "full",
          pad: 14,
          radius: 16,
          fill: "status-warning-bg",
          border: "status-warning",
          gradient: ["status-warning-bg", "surface-1"],
          angle: 135,
          shadow: "raised",
          onPress: view.Handler(() => select("decisions")),
        },
        [
          ui.row({ w: "full", gap: 12, align: "center" }, [
            iconTile(ui, "shield", "warning", 40),
            ui.col({ grow: 1, gap: 2 }, [
              ui.text("Your next decision", {
                size: 10,
                weight: "semibold",
                color: "text-weaker",
              }),
              ui.text(
                model.counts.waiting === 1
                  ? "1 change is waiting on your first-gate decision"
                  : `${model.counts.waiting} changes are waiting on your first-gate decision`,
                { size: 13, weight: "semibold" },
              ),
              ui.text("Open Decisions to inspect them.", {
                size: 11,
                color: "text-weak",
              }),
            ]),
            ui.icon("chevron-right", { size: 16, color: "text-weaker" }),
          ]),
        ],
      )
    : ui.frame(
        {
          w: "full",
          pad: 14,
          radius: 16,
          fill: "surface-1",
          border: "border-weak",
          gradient: ["surface-1", "status-success-bg"],
          angle: 135,
        },
        [
          ui.row({ w: "full", gap: 12, align: "center" }, [
            iconTile(ui, "circle-check", "success", 40),
            ui.col({ grow: 1, gap: 2 }, [
              ui.text("Work", {
                size: 10,
                weight: "semibold",
                color: "text-weaker",
              }),
              ui.text("Nothing waiting on you", {
                size: 13,
                weight: "semibold",
              }),
              ui.text("Completed changes and methods stay visible below.", {
                size: 11,
                color: "text-weak",
              }),
            ]),
          ]),
        ],
      )

  return [
    callout,
    ui.row({ w: "full", gap: 8, wrap: true }, [
      metric(ui, "Methods", model.counts.methods, "cube", "info"),
      metric(ui, "In flight", model.counts.inFlight, "branch", "info"),
      metric(ui, "Waiting on you", model.counts.waiting, "shield", "warning"),
      metric(ui, "Completed", model.counts.completed, "circle-check", "success"),
    ]),
    model.wipWarnings.length === 0
      ? null
      : warningStrip(ui, "Work-in-progress warnings", model.wipWarnings),
    section(
      ui,
      "In flight",
      model.inFlight.length,
      model.inFlight.length === 0
        ? [
            emptyState(
              ui,
              "No changes in flight",
              "Proposed and approved changes appear here.",
            ),
          ]
        : model.inFlight.map((change) =>
            changeCard(ui, view, change, onFocusChange),
          ),
    ),
    section(
      ui,
      "Completed",
      model.completed.length,
      model.completed.length === 0
        ? [
            emptyState(
              ui,
              "No completed changes",
              "Implemented and finalized changes appear here.",
            ),
          ]
        : model.completed.map((change) =>
            changeCard(ui, view, change, onFocusChange),
          ),
    ),
    section(
      ui,
      "Closed",
      model.closed.length,
      model.closed.length === 0
        ? [
            emptyState(
              ui,
              "No closed changes",
              "Rejected and deferred changes appear here.",
            ),
          ]
        : model.closed.map((change) =>
            changeCard(ui, view, change, onFocusChange),
          ),
    ),
    section(
      ui,
      "Methods",
      model.methods.length,
      model.methods.length === 0
        ? [
            emptyState(
              ui,
              "No methods recorded",
              "The method view is empty in this repository.",
            ),
          ]
        : model.methods.map((method) =>
            ui.frame(
              {
                key: method.id,
                w: "full",
                pad: 10,
                gap: 3,
                radius: 10,
                fill: "surface-1",
                border: "border-weak",
              },
              [
                ui.row({ w: "full", gap: 8, align: "center" }, [
                  ui.text(method.title, {
                    size: 12,
                    weight: "semibold",
                    grow: 1,
                  }),
                  ui.badge({ text: method.kind, variant: "neutral" }),
                ]),
                ui.text(
                  `${method.id} · current version ${method.currentVersion ?? "not recorded"}`,
                  { size: 10, color: "text-weaker" },
                ),
              ],
            ),
          ),
    ),
  ]
}

function decisionsView(ui, view, model, onFocusChange) {
  return [
    ui.frame(
      {
        w: "full",
        pad: 12,
        gap: 8,
        radius: 16,
        fill: "surface-1",
        border: "border-weak",
        gradient: ["surface-1", "status-warning-bg"],
        angle: 135,
      },
      [
        ui.row({ w: "full", gap: 10, align: "center" }, [
          iconTile(ui, "shield", "warning", 34),
          ui.col({ grow: 1, gap: 2 }, [
            ui.text("First-gate (pre-approval) decisions", {
              size: 13,
              weight: "semibold",
            }),
            ui.text(
              "Open Focus to approve, reject, or defer a change. Design gates are in Methods; finalization gates are in Focus.",
              { size: 11, color: "text-weak" },
            ),
          ]),
        ]),
      ],
    ),
    section(
      ui,
      "Waiting on you",
      model.waiting.length,
      model.waiting.length === 0
        ? [
            emptyState(
              ui,
              "Nothing waiting on you",
              "A proposed change appears here after its candidate version has a ready pre-approval review.",
            ),
          ]
        : model.waiting.map((change) =>
            changeCard(ui, view, change, onFocusChange),
          ),
    ),
    section(
      ui,
      "Other in-flight",
      model.otherInFlight.length,
      model.otherInFlight.length === 0
        ? [
            emptyState(
              ui,
              "No other in-flight changes",
              "Approved, unversioned, and review-pending changes appear here.",
            ),
          ]
        : model.otherInFlight.map((change) =>
            changeCard(ui, view, change, onFocusChange),
          ),
    ),
  ]
}

function buildPanel({
  ui,
  view,
  state,
  directory,
  selected,
  selectedChangeId,
  actions,
  busy,
  onSelect,
  onFocusChange,
  onOpenFile,
  onRefresh,
}) {
  const model = state?.model ?? null
  const counts = model?.counts
  const activeView = ["work", "decisions", "focus", "methods"].includes(selected)
    ? selected
    : "work"
  const body = []

  if (state?.error) {
    body.push(errorBox(ui, state.error))
  }

  if (model === null) {
    if (state?.status === "loading") {
      body.push(
        ui.row({ w: "full", gap: 8, align: "center" }, [
          ui.loader({}),
          ui.text("Loading workflow records…", {
            size: 12,
            color: "text-weak",
          }),
        ]),
      )
    } else {
      body.push(
        emptyState(
          ui,
          "Workflow records not loaded",
          "Open this panel from a session, or press Refresh to read the repository.",
        ),
      )
    }
  } else if (activeView === "decisions") {
    body.push(...decisionsView(ui, view, model, onFocusChange))
  } else if (activeView === "focus") {
    body.push(
      ...focusView(
        ui,
        view,
        model,
        selectedChangeId,
        onOpenFile,
        actions,
        busy,
      ),
    )
  } else if (activeView === "methods") {
    body.push(
      ...methodsView(
        ui,
        view,
        model,
        onOpenFile,
        onFocusChange,
        actions,
        busy,
      ),
    )
  } else {
    body.push(...workView(ui, view, model, onSelect, onFocusChange))
  }

  return ui.col(
    {
      w: "full",
      h: "full",
      scrollY: true,
      fill: "bg-base",
      pad: 14,
      gap: 12,
    },
    [
      ui.row({ w: "full", gap: 10, align: "center" }, [
        iconTile(ui, "checklist", "info", 34),
        ui.col({ grow: 1, gap: 2, shrink: true, minW: 0 }, [
          ui.text("Method workflows", { size: 17, weight: "semibold" }),
          ui.text(state?.repository || directory || "Unknown repository", {
            size: 10,
            color: "text-weaker",
            mono: true,
            truncate: true,
          }),
        ]),
        ui.button({
          text: state?.status === "loading" ? "Refreshing…" : "Refresh",
          icon: "refresh",
          size: "small",
          variant: "outline",
          loading: state?.status === "loading",
          onPress: view.Handler(() => onRefresh()),
        }),
      ]),
      ui.segmented({
        w: "full",
        items: [
          {
            id: "work",
            icon: "checklist",
            label: counts === undefined ? "Work" : `Work (${counts.inFlight})`,
          },
          {
            id: "decisions",
            icon: "shield",
            label: counts === undefined
              ? "Decisions"
              : `Decisions (${counts.waiting})`,
          },
          { id: "focus", icon: "eye", label: "Focus" },
          { id: "methods", icon: "cube", label: "Methods" },
        ],
        value: activeView,
        showLabels: true,
        onChange: view.Handler((event) => {
          onSelect(
            ["work", "decisions", "focus", "methods"].includes(event.value)
              ? event.value
              : "work",
          )
        }),
      }),
      ui.divider(),
      ...body,
    ],
  )
}

module.exports = {
  buildPanel,
  stateLabel,
}
