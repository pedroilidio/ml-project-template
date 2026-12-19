# Record field reference

> Generated from the Pydantic record models by `generate_reference.py`.
> Do not edit by hand. From the repository root, regenerate with:
>
> `python .agents/skills/method-docs/scripts/generate_reference.py`
>
> Check with `--check`.

This page lists the field shapes of the record types and their embedded objects. For the conceptual model and relationships, see [records.md](records.md). The generated JSON Schema is [record-schema.json](record-schema.json). The tables reflect Pydantic types, defaults, and field constraints; cross-field rules such as status history ordering, required review sections, lifecycle transitions, and referential checks are additional validation in the method-docs loader. See the [validation reference](../../.agents/skills/method-docs/references/validation.md).

## Shared document header

Every Markdown-backed record also has these fields. The individual record tables below list only the additional fields.

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `id` | string | yes | Pattern: `^[a-z0-9]+(?:-[a-z0-9]+)*$` |
| `title` | string | yes |  |
| `created` | datetime | yes | Format: `date-time` |
| `aliases` | string[] | yes |  |
| `tags` | string[] | no | Default: `[]` |
| `cssclasses` | string[] | no | Default: `[]` |

## Record types

### ProjectContext

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `type` | literal `project_context` | yes | Literal: `project_context` |

### MethodUnit

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `type` | literal `method_unit` | yes | Literal: `method_unit` |
| `kind` | enum | yes | Enum: `method`, `component` |
| `current_revision` | string \| null | no | Default: `null`; Pattern: `^[a-z0-9]+(?:-[a-z0-9]+)*$` |
| `composed_of` | string[] | no | Default: `[]` |
| `implementation` | CodeReference[] | no | Default: `[]` |

### MethodMotivation

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `method` | string | yes | Pattern: `^[a-z0-9]+(?:-[a-z0-9]+)*$` |
| `type` | literal `method_motivation` | yes | Literal: `method_motivation` |
| `items` | ClaimItem[] | yes |  |

### LiteraturePositioning

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `method` | string | yes | Pattern: `^[a-z0-9]+(?:-[a-z0-9]+)*$` |
| `type` | literal `literature_positioning` | yes | Literal: `literature_positioning` |

### MethodResults

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `method` | string | yes | Pattern: `^[a-z0-9]+(?:-[a-z0-9]+)*$` |
| `type` | literal `method_results` | yes | Literal: `method_results` |

### Experiment

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `type` | literal `experiment` | yes | Literal: `experiment` |
| `revision` | string | yes | Pattern: `^[a-z0-9]+(?:-[a-z0-9]+)*$` |
| `status` | enum | yes | Enum: `designing`, `approved`, `implemented`, `executed`, `analysed`, `failed`, `abandoned` |
| `status_history` | ExperimentStatusEvent[] | yes |  |
| `run_command` | string \| null | no | Default: `null` |
| `analysis_command` | string \| null | no | Default: `null` |
| `report_manifest` | string \| null | no | Default: `null` |
| `config` | string \| null | no | Default: `null` |
| `methods` | string[] | no | Default: `[]` |
| `claims` | string[] | no | Default: `[]` |
| `mlflow_runs` | string[] | no | Default: `[]` |
| `design_review` | ReviewSummary \| null | no | Default: `null` |
| `code_review` | ReviewSummary \| null | no | Default: `null` |

### MethodRevision

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `type` | literal `method_revision` | yes | Literal: `method_revision` |
| `methods` | string[] | yes |  |
| `status` | enum | yes | Enum: `proposed`, `approved`, `implemented`, `finalized`, `rejected`, `deferred` |
| `status_history` | RevisionStatusEvent[] | yes |  |
| `experiment_briefs` | ExperimentBrief[] | no | Default: `[]` |
| `pre_approval_review` | ReviewSummary \| null | no | Default: `null` |

### RevisionReport

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `type` | literal `revision_report` | yes | Literal: `revision_report` |
| `revision` | string | yes | Pattern: `^[a-z0-9]+(?:-[a-z0-9]+)*$` |
| `finalization_review` | ReviewSummary \| null | no | Default: `null` |

## Embedded object types

### ClaimItem

A gap, limitation, research question, or objective.

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `id` | string | yes | Pattern: `^[a-z0-9]+(?:-[a-z0-9]+)*$` |
| `kind` | enum | yes | Enum: `gap`, `limitation`, `research_question`, `objective` |
| `statement` | string | yes |  |
| `status` | enum | yes | Enum: `open`, `proposed`, `under_analysis`, `tested`, `retired` |
| `evidence` | enum | yes | Enum: `none`, `supports`, `partially_supports`, `contradicts`, `inconclusive` |
| `status_history` | ClaimStatusEvent[] | yes |  |
| `contribution` | string \| null | no | Default: `null` |
| `expected_solution` | string \| null | no | Default: `null` |
| `addressed_by` | string[] | no | Default: `[]` |

### ClaimStatusEvent

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `at` | datetime | yes | Format: `date-time` |
| `note` | string \| null | no | Default: `null` |
| `status` | enum | yes | Enum: `open`, `proposed`, `under_analysis`, `tested`, `retired` |
| `evidence` | enum | yes | Enum: `none`, `supports`, `partially_supports`, `contradicts`, `inconclusive` |
| `experiments` | string[] | no | Default: `[]` |

### CodeReference

A code path, optionally narrowed to named symbols.

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `path` | string | yes |  |
| `symbols` | string[] | no | Default: `[]` |

### ExperimentBrief

A short, stable experiment summary embedded in a method revision.

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `id` | string | yes | Pattern: `^[a-z0-9]+(?:-[a-z0-9]+)*$` |
| `title` | string | yes |  |
| `claims` | string[] | yes |  |
| `question` | string | yes |  |
| `expected_evidence` | string | yes |  |

### ExperimentStatusEvent

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `at` | datetime | yes | Format: `date-time` |
| `note` | string \| null | no | Default: `null` |
| `status` | enum | yes | Enum: `designing`, `approved`, `implemented`, `executed`, `analysed`, `failed`, `abandoned` |

### ReviewSummary

Structured header for a review whose findings live in the body.

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `reviewer` | string | yes |  |
| `verdict` | enum | yes | Enum: `ready`, `revise` |
| `reviewed_at` | datetime | yes | Format: `date-time` |

### RevisionStatusEvent

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `at` | datetime | yes | Format: `date-time` |
| `note` | string \| null | no | Default: `null` |
| `status` | enum | yes | Enum: `proposed`, `approved`, `implemented`, `finalized`, `rejected`, `deferred` |
