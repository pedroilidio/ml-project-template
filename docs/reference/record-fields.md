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
| `summary` | string \| null | no | Default: `null` |
| `tags` | string[] | no | Default: `[]` |
| `cssclasses` | string[] | no | Default: `[]` |

## Record types

The record types below define the validated frontmatter of each workflow document.

### ProjectContext

This table lists the fields of `ProjectContext`.

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `type` | literal `project_context` | yes | Literal: `project_context` |

### MethodUnit

This table lists the fields of `MethodUnit`.

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `type` | literal `method_unit` | yes | Literal: `method_unit` |
| `kind` | enum | yes | Enum: `method`, `component` |
| `current_change` | string \| null | no | Default: `null`; Pattern: `^[a-z0-9]+(?:-[a-z0-9]+)*$` |
| `current_version` | string \| null | no | Default: `null`; Pattern: `^[a-z0-9]+(?:-[a-z0-9]+)*$` |
| `composed_of` | string[] | no | Default: `[]` |
| `implementation` | CodeReference[] | no | Default: `[]` |

### MethodMotivation

This table lists the fields of `MethodMotivation`.

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `method` | string | yes | Pattern: `^[a-z0-9]+(?:-[a-z0-9]+)*$` |
| `type` | literal `method_motivation` | yes | Literal: `method_motivation` |
| `items` | ClaimItem[] | yes |  |

### LiteraturePositioning

This table lists the fields of `LiteraturePositioning`.

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `method` | string | yes | Pattern: `^[a-z0-9]+(?:-[a-z0-9]+)*$` |
| `type` | literal `literature_positioning` | yes | Literal: `literature_positioning` |

### MethodResults

This table lists the fields of `MethodResults`.

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `method` | string | yes | Pattern: `^[a-z0-9]+(?:-[a-z0-9]+)*$` |
| `type` | literal `method_results` | yes | Literal: `method_results` |

### Experiment

This table lists the fields of `Experiment`.

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `type` | literal `experiment` | yes | Literal: `experiment` |
| `change` | string | yes | Pattern: `^[a-z0-9]+(?:-[a-z0-9]+)*$` |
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
| `change_version` | string \| null | no | Default: `null`; Pattern: `^[a-z0-9]+(?:-[a-z0-9]+)*$` |

### MethodChange

This table lists the fields of `MethodChange`.

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `type` | literal `method_change` | yes | Literal: `method_change` |
| `methods` | string[] | yes |  |
| `status` | enum | yes | Enum: `proposed`, `approved`, `implemented`, `finalized`, `rejected`, `deferred` |
| `status_history` | ChangeStatusEvent[] | yes |  |
| `experiment_briefs` | ExperimentBrief[] | no | Default: `[]` |
| `pre_approval_review` | ReviewSummary \| null | no | Default: `null` |
| `primary_claim` | string \| null | no | Default: `null`; Pattern: `^[a-z0-9]+(?:-[a-z0-9]+)*$` |
| `primary_decision` | string \| null | no | Default: `null` |
| `secondary_claims` | string[] | no | Default: `[]` |

### ChangeReport

This table lists the fields of `ChangeReport`.

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `type` | literal `change_report` | yes | Literal: `change_report` |
| `change` | string | yes | Pattern: `^[a-z0-9]+(?:-[a-z0-9]+)*$` |
| `version` | string \| null | no | Default: `null`; Pattern: `^[a-z0-9]+(?:-[a-z0-9]+)*$` |
| `finalization_review` | ReviewSummary \| null | no | Default: `null` |

## Version sidecar types

The version sidecar types define the entries in a change's versions.yaml manifest.

### VersionManifest

The versions.yaml sidecar for one method change.

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `change` | string | yes | Pattern: `^[a-z0-9]+(?:-[a-z0-9]+)*$` |
| `active_version` | string | yes | Pattern: `^[a-z0-9]+(?:-[a-z0-9]+)*$` |
| `versions` | VersionEntry[] | yes |  |

### VersionEntry

One formal snapshot recorded in a change's versions.yaml manifest.

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `id` | string | yes | Pattern: `^[a-z0-9]+(?:-[a-z0-9]+)*$` |
| `commit` | string | yes | Pattern: `^[0-9a-f]{40}(?:[0-9a-f]{24})?$` |
| `state` | enum | yes | Enum: `candidate`, `approved`, `implemented`, `finalized`, `superseded`, `rejected`, `deferred` |
| `change_class` | enum | yes | Enum: `method`, `design`, `analysis`, `implementation`, `presentation` |
| `summary` | string | yes |  |
| `created_at` | datetime | yes | Format: `date-time` |
| `parent` | string \| null | no | Default: `null`; Pattern: `^[a-z0-9]+(?:-[a-z0-9]+)*$` |
| `approved_at` | datetime \| null | no | Default: `null`; Format: `date-time` |
| `finalized_at` | datetime \| null | no | Default: `null`; Format: `date-time` |
| `advisory_checks` | AdvisoryCheck[] | no | Default: `[]` |
| `reviews` | VersionReview[] | no | Default: `[]` |
| `evidence` | string[] | no | Default: `[]` |
| `evidence_waiver` | string \| null | no | Default: `null` |
| `notes` | string \| null | no | Default: `null` |

### VersionReview

One independent review event attached to a version.

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `gate` | enum | yes | Enum: `pre-approval`, `design`, `code`, `finalization` |
| `round` | integer | yes |  |
| `reviewer` | string | yes |  |
| `verdict` | enum | yes | Enum: `ready`, `revise` |
| `reviewed_at` | datetime | yes | Format: `date-time` |
| `note` | string \| null | no | Default: `null` |

### AdvisoryCheck

A non-independent peer check; it is never a gate or official review.

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `reviewer` | string | yes |  |
| `checked_at` | datetime | yes | Format: `date-time` |
| `summary` | string | yes |  |

## Embedded object types

The embedded types define nested field shapes used inside the records above.

### ChangeStatusEvent

This table lists the fields of `ChangeStatusEvent`.

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `at` | datetime | yes | Format: `date-time` |
| `note` | string \| null | no | Default: `null` |
| `status` | enum | yes | Enum: `proposed`, `approved`, `implemented`, `finalized`, `rejected`, `deferred` |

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

This table lists the fields of `ClaimStatusEvent`.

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

A short, stable experiment summary embedded in a method change.

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `id` | string | yes | Pattern: `^[a-z0-9]+(?:-[a-z0-9]+)*$` |
| `title` | string | yes |  |
| `claims` | string[] | yes |  |
| `question` | string | yes |  |
| `expected_evidence` | string | yes |  |

### ExperimentStatusEvent

This table lists the fields of `ExperimentStatusEvent`.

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
