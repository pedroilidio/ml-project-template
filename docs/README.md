# Project documentation

This is the entry point for understanding the method workflow, the record model,
and the project's current and historical knowledge.

The repository [README](../README.md) is the quick start; the
[usage guides](usage/README.md) cover detailed configuration and operation.

> [!NOTE]
> This branch is a template. Empty project-context prompts and placeholder
> research content are intentional; fill them when the project starts. The
> documentation structure and record validation are already active.

## Using the template

The repository [README](../README.md) is the quick start. These guides cover the
operating details of the template:

- [Using the template](usage/README.md) — index and full repository layout.
- [Configuration](usage/configuration.md) — TOML model, component options,
  configuration roots, and project-specific code.
- [Running experiments](usage/running.md) — runner flags, outputs, examples, and
  development commands.
- [Tracking](usage/tracking.md) — MLflow logging, local and shared tracking, CI, and
  hosted-server compatibility notes.
- [Tuning and plotting](usage/tuning-and-plotting.md) — custom tuning objectives and
  declarative figures and tables.
- [Method-docs tooling](usage/method-docs.md) — read, scaffold, version, edit, and
  validate workflow records.

The rest of this page maps the method workflow and its records.

## Start here

If you only read one page, read [How a method change moves](guide/workflow.md).
It gives the end-to-end picture and the shortest path through the system.

Recommended reading order:

1. [How a method change moves](guide/workflow.md) — the workflow overview.
2. [Reviews and gates](guide/reviews.md) — independent reviews and user approval.
3. [Change versions](guide/versions.md) — versions, review layers, and version
   evidence.
4. [Lazy reading and section edits](guide/reading-and-editing.md) — summaries,
   navigation handles, and safe edits.
5. [Worked example](guide/worked-example.md) — the workflow on one illustrative
   change.
6. [Positioning and borrowed practices](guide/positioning.md) — why the workflow
   looks as it does, what it borrows, and what it deliberately does not do.
7. [Glossary and statuses](reference/glossary.md) — terms and lifecycle rules;
   exact [status values](reference/status-values.md).
8. [Records and data model](reference/records.md) — what the workflow writes.
9. [Skills and ownership](reference/skills.md) — which skill owns which part.
10. [Record field reference](reference/record-fields.md) — exact fields, generated
   from the typed models. The machine-readable form is
   [record-schema.json](reference/record-schema.json).
11. The project records: [project context](project_context.md), the
   [method index](methods/README.md), and the
   [benchmark example](examples/benchmark.md).

Stop at any level. The first four pages introduce the workflow, reviews,
versions, and the lazy tooling; the reference pages are for looking up details;
the records are the evidence.

## Documentation map

Use this table to choose a guide, reference page, or record entry point.

| Layer | What it answers | Begin with |
| --- | --- | --- |
| Guide | Why the workflow exists and what happens at each stage. | [Workflow](guide/workflow.md) |
| Guide | Who reviews, who approves, and how findings are recorded. | [Reviews and gates](guide/reviews.md) |
| Guide | How versions, peer checks, and review rounds work. | [Change versions](guide/versions.md) |
| Guide | How to read sections lazily and append safely. | [Reading and editing](guide/reading-and-editing.md) |
| Guide | The workflow applied to one illustrative change. | [Worked example](guide/worked-example.md) |
| Guide | Why the workflow looks as it does, what it borrows, and what it does not do. | [Positioning and borrowed practices](guide/positioning.md) |
| Reference | Terms, statuses, and allowed transitions. | [Glossary](reference/glossary.md) |
| Reference | Exact status constants. | [Status values](reference/status-values.md) |
| Reference | Which records exist, how they relate, and where they live. | [Records](reference/records.md) |
| Reference | Which skill owns which artifact and procedure. | [Skills](reference/skills.md) |
| Reference | Exact field shapes, defaults, and allowed values. | [Field reference](reference/record-fields.md) |
| Records | The project context, current method view, changes, and experiments. | [Project context](project_context.md) |

## The research records

The current method views, formal changes and experiments, and exploratory notes live in these locations.

- [Project context](project_context.md) is the singleton scientific context.
- `methods/<method-id>/` holds the current method view: description, literature
  positioning, and results. It also holds `motivation.md`, the method's live
  claim register. The generated [method index](methods/README.md) lists the
  methods and their current changes.
- `changes/<change-id>/` holds global change records and their living
  reports, plus `versions.yaml` for formal version snapshots. A method's history
  is the changes whose `methods` list includes it. See the generated
  [change index](changes/README.md).
- `experiments/<experiment-id>.md` holds formal experiments. Their id is the
  experiment-brief id from the change. See the generated
  [experiment index](experiments/README.md).
- [Examples](examples/benchmark.md) are illustrative notes, not formal records.
- [Bibliography](bibliography.bib) is the shared verified bibliography.

The current method view changes only at change finalization. Claim status and
evidence in `motivation.md` update after an analysed experiment. Change,
report, and experiment records preserve the path that led there.

## How to read the depth

The documentation layers differ in authority and depth; read only as far as the task requires.

- **Usage pages** in [usage/](usage/README.md) explain how to configure and run the
  template; they are not research records.
- **Guide pages** are hand-written and explain intent, sequence, and responsibility.
  They link to the exact contract when a detail matters.
- **Reference pages** describe the record model and ownership. The field page is
  generated from the Pydantic models; the relationship diagram is preserved by
  hand because it records meaning the field types do not.
- **Record files** have frontmatter and are validated. Guide and reference pages
  have no frontmatter, so the method-docs loader ignores them.

The exact procedural contract lives in the
[method-docs references](../.agents/skills/method-docs/references/layout.md) and
the templates under
[method-docs templates](../.agents/skills/method-docs/assets/templates/).

For agent instructions, see [AGENTS.md](../AGENTS.md).
