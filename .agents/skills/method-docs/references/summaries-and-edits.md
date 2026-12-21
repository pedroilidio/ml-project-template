# Summaries, navigation, and edits

The lazy reader treats Markdown structure as a navigation tree. The file
frontmatter `summary` is the file-level summary. The **first paragraph after
each heading** is the section summary; no callout is required. If a section
starts with a list, table, code block, blockquote, or child heading, it has no
summary until one is added.

- Summaries are one or two sentences. The reader caps each returned summary at
  `SUMMARY_MAX_LENGTH` (200 characters), marks truncation, and offers the full
  section path.
- Lists are leaves. Do not summarize each list item.
- `method-docs outline <path>` lists immediate child summaries. `show <path>
  --section <selector>` lists a section's immediate children; add `--content`
  for the section text. `show <path> --section ... --markdown` gives the human
  tree.
- Child handles include the numeric path, stable slug path, and shortest unique
  prefix. Numeric paths shift when sections are inserted or removed. Pin a
  version or use a stable slug for reusable references; a changed tree must not
  silently resolve an old numeric path to a different section.
- `recent` is derived from Git and report commits; there is no `last_changed`
  frontmatter field.
- `edit append <path> --section <selector> --text ... --if-match <fingerprint>`
  appends paragraphs to the section's own body before its first child heading.
  It requires the current fingerprint, is atomic, validates recognized records,
  and rolls back on failure. It does not edit frontmatter, reviews, statuses,
  gates, Git history, or frozen version commits.
- Numeric and prefix handles are ephemeral convenience handles. Use the stable
  slug path for durable edits, and always pass the current fingerprint.
