# Validation

Install runtime dependencies from `scripts/requirements.txt` and run:

```bash
python .agents/skills/method-docs/scripts/validate_docs.py docs --repo-root .
```

The loader scans Markdown files with frontmatter below the supplied root. Plain
Markdown is ignored. The root may also be a single file.

It checks:

- frontmatter syntax, strict fields, duplicate YAML keys, timestamps, ids, and
  aliases;
- global id and alias uniqueness;
- method references, composition cycles, implementation paths, and
  `current_revision` consistency;
- the claim register and experiment references;
- revision methods, brief ids, brief claims, reports, and finalized revisions;
- experiment revision, brief identity, claim and method subsets, revision state,
  commands, and report-manifest files and run ids;
- review-summary shape and required presence for approved-or-later revisions,
  approved-or-later experiments, executed/analysed experiments, and finalized
  revisions;
- matching review body sections and `### Author response` when a summary exists;
- allowed revision and experiment lifecycle transitions, including design
  re-entry;
- local Markdown links.

The loader validates review summaries but does not require `verdict: ready`; the
user remains the final approver. It does not yet resolve citation keys against
the bibliography.

The tests are in `scripts/tests/`:

```bash
python -m pytest .agents/skills/method-docs/scripts/tests
```
