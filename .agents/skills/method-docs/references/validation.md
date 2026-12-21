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
  `current_change` / `current_version` consistency;
- the claim register and experiment references;
- change methods, brief ids, brief claims, reports, and finalized changes;
- change primary claim/decision and secondary-claim consistency;
- version manifests, commit pins, active-version state, version reviews, and
  finalization evidence/waivers;
- experiment change, change version, brief identity, claim and method subsets, change state,
  commands, and report-manifest files and run ids;
- review-summary shape and required presence for approved-or-later changes,
  approved-or-later experiments, executed/analysed experiments, and finalized
  changes;
- matching review body sections and `### Author response` when a summary exists;
- allowed change and experiment lifecycle transitions, including design
  re-entry;
- local Markdown links.

The loader validates review summaries but does not require `verdict: ready`; the
user remains the final approver. It does not yet resolve citation keys against
the bibliography.

Version manifests are loaded from every `versions.yaml` below the docs root.
Version commits are checked against Git when the repository has a `.git`
directory. A finalized version needs analysed evidence or an explicit waiver. A
method current view must name a finalized version. The one-active-change-per-method
rule is reported as a WIP warning in `context`; it is not a validation error for
historical records.

The tests are in `scripts/tests/`:

```bash
python -m pytest .agents/skills/method-docs/scripts/tests
```
