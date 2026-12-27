# Method-docs tooling

The method-docs CLI reads, validates, and assists the method workflow. It does
not approve a change, version, gate, or experiment. The workflow skills own the
decisions.

```bash
python .agents/skills/method-docs/scripts/method_docs_cli.py <command>
```

`--repo-root` defaults to the checkout containing the skill. Use it when working
against another repository.

## Read state

These commands print workflow state, review packets, outlines, and recent changes.

```bash
... context --method <method-id>
... context --change <change-id> --json
... packet <record-id> --gate pre-approval|design|code|finalization \
  [--version <version-id>] --request "<scope>"
... outline docs/changes/<id>/change.md
... show docs/changes/<id>/change.md --section 1.3 --content
... version list --json
... version show <change-id> v1
... version diff <change-id> v1 v2
... recent --limit 10 --json
... bib --check
... schema method_change
```

- `context` is the compact state view; `--json` is suitable for tooling.
- `packet` writes an ephemeral gate-scoped review packet and reviewer prompt.
  It is not a record. Use `--version` for a candidate commit.
- `outline` and `show` are lazy reads; see
  [Reading and editing](../guide/reading-and-editing.md).
- `version` is the formal version index; see
  [Change versions](../guide/versions.md).
- `bib` checks duplicate or unknown keys and basic BibTeX fields; it does not
  verify bibliographic truth.
- `schema` prints fields or JSON Schema from the typed models.

## Scaffold and update

These commands create shells, record versions, and append to sections.

```bash
... new change --id <change-id> --method <method-id> \
  --title "<title>" --primary-claim <claim-id>
... new change --id <change-id> --method <method-id> \
  --title "<title>" --primary-decision "<decision>"
... new experiment --from-brief <brief-id> [--version <version-id>]
... version record --change <change-id> --id v2 --commit HEAD \
  --change-class method --summary "<short summary>"
... edit append docs/changes/<id>/change.md --section <selector> \
  --text "<paragraph>" --if-match <fingerprint>
```

- `new change` creates `change.md` and its paired `report.md` at status
  `proposed`. Provide exactly one primary claim or primary decision.
- `new experiment` reuses the brief id and requires an implemented or finalized
  change (and a ready version when the change is versioned).
- `version record` requires the change to be `proposed` and the candidate
  `change.md` to match the named commit. It never approves a gate.
- `edit append` requires the current fingerprint, writes atomically, validates,
  and rolls back on failure. Use `--dry-run` to preview. It does not edit
  frontmatter, review/gate fields, statuses, Git history, or frozen commits.

## Validate and regenerate

These commands validate the documentation tree and regenerate derived pages.

```bash
python .agents/skills/method-docs/scripts/validate_docs.py docs --repo-root .
python .agents/skills/method-docs/scripts/generate_reference.py
python .agents/skills/method-docs/scripts/generate_indexes.py
```

The generators support `--check`. Do not edit generated reference or index
pages by hand.

## DSH viewer

The workflow and source commands feed the optional DSH Method workflows page.

```bash
... workflow --json
... source --path <repository-relative-path> --json
```

These are the read-only feeds for the DSH Method workflows page. The viewer's
installation and refresh behavior are described in
[the DSH workflow tracker](../../tools/dsh-workflow-tracker/README.md).

## Safety

The CLI cannot approve a change or replace the human gates and independent reviews.

The CLI never turns a proposed change or version into an approved one. User
gates, independent reviews, and the finalization evidence check remain the
workflow contract. The detailed fields and review rules are in the
[method-docs skill](../../.agents/skills/method-docs/SKILL.md); the human
workflow is in [How a method change moves](../guide/workflow.md).
