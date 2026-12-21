# Status values

> Generated from the Pydantic literal types by `generate_reference.py`.
> Do not edit by hand. Regenerate with the script and `--check`.

The allowed lifecycle transitions are hand-written in [glossary.md](glossary.md). The values here are the model values.

| Type | Values | Used by |
| --- | --- | --- |
| `MethodKind` | `method`, `component` | MethodUnit.kind |
| `ClaimKind` | `gap`, `limitation`, `research_question`, `objective` | ClaimItem.kind |
| `ClaimStatus` | `open`, `proposed`, `under_analysis`, `tested`, `retired` | ClaimItem.status and claim status events |
| `EvidenceOutcome` | `none`, `supports`, `partially_supports`, `contradicts`, `inconclusive` | ClaimItem.evidence and claim status events |
| `ExperimentStatus` | `designing`, `approved`, `implemented`, `executed`, `analysed`, `failed`, `abandoned` | Experiment.status and experiment status events |
| `ChangeStatus` | `proposed`, `approved`, `implemented`, `finalized`, `rejected`, `deferred` | MethodChange.status and change status events |
| `ReviewVerdict` | `ready`, `revise` | ReviewSummary.verdict |
| `ChangeClass` | `method`, `design`, `analysis`, `implementation`, `presentation` | VersionEntry.change_class |
| `VersionState` | `candidate`, `approved`, `implemented`, `finalized`, `superseded`, `rejected`, `deferred` | VersionEntry.state |
| `ReviewGate` | `pre-approval`, `design`, `code`, `finalization` | VersionReview.gate |
