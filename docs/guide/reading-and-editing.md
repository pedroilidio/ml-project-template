# Lazy reading and section edits

The workflow records are long. The method-docs tools expose a Markdown outline
and fetch one section at a time so agents do not need to read and re-emit whole
records.

## Summaries and the outline

Markdown headings form a navigation tree; the first paragraph after each heading is its section summary.

The file frontmatter `summary` is the file-level summary. The first paragraph
after each heading is the section summary. No callout markup is required. If a
section starts with a list, table, code block, blockquote, or child heading, it
has no summary until one is added.

Lists are leaves and are not summarized item by item. Keep summaries to one or
two sentences. The reader caps a returned summary at 200 characters, marks it
truncated, and offers the full section path.

## Reading progressively

These commands list the outline and fetch only the sections needed.

```bash
python .agents/skills/method-docs/scripts/method_docs_cli.py outline docs/changes/<id>/change.md
python .agents/skills/method-docs/scripts/method_docs_cli.py show docs/changes/<id>/change.md
python .agents/skills/method-docs/scripts/method_docs_cli.py show docs/changes/<id>/change.md \
  --section 1.3 --content
python .agents/skills/method-docs/scripts/method_docs_cli.py recent --limit 10
```

`outline` lists the immediate children of a file or the files in a directory.
`show` lists a document's immediate sections; `--section` follows one branch and
`--content` returns that section's text. The default output is structured JSON;
use `--markdown` for a human tree.

Each child has a numeric path (`1.3.2`), a stable slug path, a shortest unique
prefix, line spans, child count, and the document fingerprint. Numeric paths are
ephemeral: they shift when sections are inserted or removed. Use a stable slug
path for durable references, or pin a version for a review. An edit or read that
uses a stale handle must fail rather than silently resolve a different section.

## Editing safely

The edit command appends to one section after checking the current fingerprint.

```bash
python .agents/skills/method-docs/scripts/method_docs_cli.py edit append \
  docs/changes/<id>/change.md --section literature-rationale \
  --text "A new paragraph." --if-match <fingerprint>
```

`edit append` appends paragraphs to the section's own body, before its first
child heading. It requires the current fingerprint, writes atomically, validates
recognized records, and rolls back on failure. Add `--dry-run` to preview the
insertion without writing. It does not edit frontmatter, review or gate fields,
statuses, Git history, or frozen version commits.

The peer check, independent review, and user gate are still required. An edit
does not approve a change or version.

## Review packets and recency

Review packets reuse the outline, and recency comes from Git history.

`packet` uses the same outline and gate-scoped sections; pass `--version` to tie
the packet to a candidate commit. `recent` reports Git commits affecting `docs`;
there is no manual `last_changed` field. Full version state is in
[Change versions](versions.md).

The field-level rules are in [the summaries and edits reference](../../.agents/skills/method-docs/references/summaries-and-edits.md).

## Go deeper

These links point to the workflow guides and the record model.

- [How a method change moves](workflow.md)
- [Change versions](versions.md)
- [Reviews and gates](reviews.md)
- [Records and data model](../reference/records.md)
