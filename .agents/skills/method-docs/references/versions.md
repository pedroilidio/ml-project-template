# Change versions

File: `docs/changes/<change-id>/versions.yaml`

The version manifest is a YAML sidecar for one method change. A formal version
is a snapshot of method, design, code, and evidence at a Git commit. Draft
iterations are unnumbered and do not appear here. A version is recorded only
when it becomes a candidate for an independent review or user gate.

The manifest contains `change`, `active_version`, and a non-empty `versions`
list. The active version is the change's current candidate. Version ids are
unique identifiers; parents must appear before their children.

| Field | Requirement |
| --- | --- |
| `change` | Change id this manifest belongs to |
| `active_version` | Version id of the active candidate |
| `versions` | Non-empty ordered list of version entries |

Each version entry records:

| Field | Requirement |
| --- | --- |
| `id` | Version id; unique within the change |
| `parent` | Optional previous version id |
| `commit` | Full Git commit hash containing the version content |
| `state` | `candidate`, `approved`, `implemented`, `finalized`, `superseded`, `rejected`, or `deferred` |
| `change_class` | `method`, `design`, `analysis`, `implementation`, or `presentation` |
| `summary` | Short navigation summary; at most 200 characters |
| `created_at` | Timezone-aware timestamp |
| `approved_at` | Optional timezone-aware timestamp |
| `finalized_at` | Optional timezone-aware timestamp |
| `advisory_checks` | Optional list of peer checks; never gate reviews |
| `reviews` | Optional list of independent review events |
| `evidence` | Experiment ids tied to this version |
| `evidence_waiver` | Optional explicit user waiver for a method-only finalization |
| `notes` | Optional short notes |

An advisory check is a non-independent peer check:

| Field | Requirement |
| --- | --- |
| `reviewer` | Peer agent or person |
| `checked_at` | Timezone-aware timestamp |
| `summary` | Short finding summary; never an approval |

An independent review event records:

| Field | Requirement |
| --- | --- |
| `gate` | `pre-approval`, `design`, `code`, or `finalization` |
| `round` | Positive review round number for this version and gate |
| `reviewer` | Fresh independent reviewer |
| `verdict` | `ready` or `revise` |
| `reviewed_at` | Timezone-aware timestamp |
| `note` | Optional short note |

The full review findings and author responses remain in the change, report, or
experiment record. The manifest stores the versioned outcome.

The Git commit is the immutable content. The manifest entry and subsequent
review/gate records are committed separately and refer back to that commit.
Results stay tied to the version that produced them. A version changing the
approved method, design, or confirmatory analysis requires re-review and
re-approval. A change's primary claim or decision remains fixed across versions.
