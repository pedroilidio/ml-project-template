# Method unit

File: `docs/methods/<method-id>/description.md`

The method unit is the canonical description of one method or method component.

| Field | Requirement |
| --- | --- |
| `type` | `method_unit` |
| `kind` | `method` or `component` |
| `current_change` | Optional change id that defines the current view |
| `current_version` | Version id of that change; required once the change has a version manifest |
| `composed_of` | Optional list of method-unit ids |
| `implementation` | Optional list of `{path, symbols}` code references |

`current_change` points to the finalized change that produced the current
description. A new method unit starts without it while its first change is
provisional.

`composed_of` records composition. The referenced units must exist, and the
loader rejects composition cycles. `implementation.path` is repository-relative
and uses forward slashes; the loader checks that referenced files exist.

The body states the method's assumptions, inputs, computation, outputs, and
limits at the level needed for a manuscript. A change that would change this
description is not applied until the change is finalized.
