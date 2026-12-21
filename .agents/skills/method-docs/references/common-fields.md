# Common record fields

Every documentation record is a Markdown file with YAML frontmatter. The parser
uses a strict schema and rejects unknown fields, duplicate YAML keys, and naive
timestamps.

All records share:

| Field | Requirement |
| --- | --- |
| `id` | Lowercase identifier matching `^[a-z0-9]+(?:-[a-z0-9]+)*$`; globally unique |
| `type` | Discriminator selecting the record kind |
| `title` | Non-empty human-readable title |
| `created` | Timezone-aware ISO timestamp |
| `aliases` | Non-empty list; must include `id`; globally unique |
| `summary` | Optional short navigation summary; at most 200 characters |
| `tags` | Optional list of non-empty strings |
| `cssclasses` | Optional list of non-empty strings |

The `id` is stable. References use it directly; aliases are for navigation only.
The loader validates global id and alias uniqueness and the type-specific rules.

The body is ordinary Markdown. It carries the rationale, evidence, and links the
typed frontmatter cannot express. Use relative Markdown links for repository
files, change reports, experiment records, manifests, and curated assets.

Review sections are body content rather than new record types. See
`review-sections.md`.

## Status-history events

Every status-history event records `at`, an optional `note`, and the resulting
`status`. A claim event also records `evidence` and may cite `experiments`.
