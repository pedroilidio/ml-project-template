window.__ModuleLoader__.load({
  id: '@local/mlproject-workflow-tracker',
  factory(require) {
    const React = require('react')
    const {
      useCallback,
      useEffect,
      useId,
      useMemo,
      useRef,
      useState,
      useSyncExternalStore,
    } = React
    const h = React.createElement

    const NS = 'mlproject.workflows'
    const API_PATH = '/api/mlproject-workflows/status'
    const SOURCE_PATH = '/api/mlproject-workflows/source'
    const WORKSPACES_PATH = '/api/mlproject-workflows/workspaces'
    const TRANSITIONS_PATH = '/api/mlproject-workflows/transitions'
    const SCHEMA_VERSION = 3
    const COMPACT_WIDTH = 900

    const en = {
      'panel.label': 'Method workflows',
      'page.label': 'Method workflows',
      'page.title': 'Method workflows',
      'page.description': 'A read-only explorer of method changes and experiments in this repository.',
      'repository': 'Repository: {name}',
      'workspace.label': 'Workspace',
      'workspace.configured': 'Configured repository — {name}',
      'workspace.unavailable': 'method docs unavailable',
      'readonly': 'Read-only',
      'refresh.action': 'Refresh',
      'refresh.busy': 'Refreshing…',
      'loaded.at': 'Last loaded {time}',
      'loaded.never': 'Not loaded yet',
      'loading': 'Loading workflow records…',
      'error.title': 'Could not load workflow records',
      'error.retry': 'Retry',
      'error.reader': 'The workflow reader reported:',
      'error.network': 'The workflow reader could not be reached.',
      'error.schema': 'The workflow view uses an unsupported schema version.',
      'error.auth': 'This page is not authorized. Sign in to DSH again and retry.',
      'error.route': 'The workflow route is unavailable. Reload DSH and try again.',
      'error.workspaceMissing': 'This DSH workspace is no longer registered. Select another workspace and retry.',
      'error.workspaceUnavailable': 'The selected workspace cannot be read in this DSH profile. Select another workspace or check the method-docs setup.',
      'error.sessionMissing': 'This DSH session is not attached to a readable repository.',
      'error.sessionInvalid': 'The workflow request named an invalid session.',
      'error.host': 'DSH could not serve the workflow view. Try again.',
      'stale.title': 'Showing an earlier view',
      'stale.body': 'The last refresh failed. The page still shows the records loaded {time}.',
      'nav.label': 'Method navigation',
      'nav.title': 'Method tree',
      'nav.show': 'Browse methods',
      'nav.hide': 'Hide methods',
      'nav.methods': 'Methods: {count}',
      'nav.overview': 'Overview',
      'nav.empty': 'No methods have been recorded yet.',
      'tree.expand': 'Expand {name}',
      'tree.collapse': 'Collapse {name}',
      'tree.shared': 'Shared',
      'tree.currentChange': 'Current change:',
      'tree.noChange': 'No current change',
      'overview.title': 'Overview',
      'overview.description': 'Repository totals and every recorded change.',
      'overview.totals': 'Repository totals',
      'overview.methods': 'Methods',
      'overview.status': 'Status',
      'overview.changesByStatus': 'Changes',
      'overview.experimentsByStatus': 'Experiments',
      'overview.projectContext': 'Project context',
      'overview.noChanges': 'No changes have been recorded yet.',
      'overview.noExperimentsByStatus': 'No experiments have been recorded yet.',
      'method.currentChange': 'Current change:',
      'method.noCurrent': 'No current change',
      'method.description': 'Method record, changes, and claims.',
      'method.composedOf': 'Composed of:',
      'method.usedBy': 'Used by:',
      'method.implementation': 'Implementation',
      'method.noImplementation': 'No implementation references are recorded.',
      'method.viewFiles': 'Current method view',
      'method.noViewFiles': 'No current view files are recorded.',
      'method.id': 'ID:',
      'method.kind': 'Kind:',
      'methods.label': 'Methods:',
      'changes.title': 'Changes',
      'changes.empty': 'No changes have been recorded for this method.',
      'changes.filterNoMatch': 'No changes match this filter.',
      'changes.current': 'Current change',
      'changes.experimentCount': 'Experiment entries: {count}',
      'changes.methods': 'Methods:',
      'changes.report': 'Report:',
      'changes.sourceHistory': 'Status history and source',
      'versions.title': 'Versions',
      'versions.empty': 'No formal versions are recorded.',
      'versions.active': 'Active version:',
      'versions.commit': 'Commit:',
      'versions.changeClass': 'Class:',
      'versions.manifest': 'Version manifest:',
      'experiments.title': 'Experiments',
      'experiments.empty': 'No experiment records or briefs are recorded for this change.',
      'experiments.details': 'Experiment details',
      'experiments.methods': 'Methods:',
      'experiments.claims': 'Claims:',
      'experiments.recordBadge': 'Experiment record',
      'experiments.briefBadge': 'Experiment brief',
      'experiments.noRecord': 'No experiment record yet.',
      'claims.title': 'Claims',
      'claims.empty': 'No claims are recorded for this method.',
      'claims.noneMatch': 'No claims match this filter.',
      'claims.status': 'Status:',
      'claims.evidence': 'Evidence:',
      'claims.record': 'Record claims:',
      'claims.brief': 'Brief claims:',
      'brief.question': 'Question:',
      'brief.expected': 'Expected evidence:',
      'brief.noRecord': 'No experiment record yet.',
      'filter.label': 'Filter records',
      'filter.placeholder': 'Filter by id or title',
      'filter.all': 'Showing all records.',
      'filter.allMethod': 'Showing all records for this method.',
      'filter.changes': 'Showing {shown} of {total} changes.',
      'filter.changesAndClaims': 'Showing {shown} of {total} changes and {claims} of {totalClaims} claims.',
      'review.preApproval': 'Pre-approval review:',
      'review.finalization': 'Finalization review:',
      'review.design': 'Design review:',
      'review.code': 'Code review:',
      'review.badge': '{kind}: {verdict}',
      'review.preApprovalShort': 'Pre-approval',
      'review.finalizationShort': 'Finalization',
      'review.designShort': 'Design',
      'review.codeShort': 'Code',
      'latest.change': 'Last status change:',
      'history.title': 'Status history',
      'history.empty': 'No status history is recorded.',
      'source.label': 'Source:',
      'transitions.label': 'Allowed transitions (record schema):',
      'transitions.none': 'None',
      'commands.run': 'Run command:',
      'commands.analysis': 'Analysis command:',
      'manifest.label': 'Report manifest:',
      'file.open': 'Open source file {path}',
      'file.openAria': 'Open source file {path}',
      'notes.title': 'Record notes',
      'none': 'None recorded',
      'source.title': 'Source',
      'source.breadcrumb': 'Source location',
      'source.back': 'Back',
      'source.loading': 'Loading source…',
      'source.refreshing': 'Refreshing source…',
      'source.error': 'Could not load this source file.',
      'source.staleTitle': 'Showing an earlier source',
      'source.staleBody': 'The last source refresh failed. The previously loaded file is still shown.',
      'source.empty': 'This file is empty.',
      'source.lines': 'Lines: {count}',
      'source.readonly': 'Read-only source',
      'notice.selectionGone': 'The selected method is no longer in the validated view. Showing the overview.',
      'notice.sourceGone': 'The source file is no longer referenced by the validated view. Returning to the record.',
      'announce.overview': 'Showing the workflow overview.',
      'announce.method': 'Showing method {name}.',
    }

    const STYLES = `
      .mlwt-page {
        width: 100%;
        height: 100%;
        min-width: 0;
        min-height: 0;
        overflow: auto;
        container-name: mlwt-pane;
        container-type: inline-size;
        color: var(--dsw-alias-label-primary);
        background: var(--dsw-alias-bg-base);
        font-size: 14px;
        line-height: 1.55;
      }
      .mlwt-shell {
        display: flex;
        flex-direction: column;
        gap: 16px;
        width: 100%;
        max-width: 1200px;
        height: 100%;
        min-height: 0;
        margin: 0 auto;
        box-sizing: border-box;
        padding: calc(28px + var(--dsh-frame-top-clearance, 0px)) clamp(20px, 3vw, 32px) 24px;
      }
      .mlwt-header {
        display: flex;
        flex-wrap: wrap;
        align-items: flex-start;
        justify-content: space-between;
        gap: 16px;
      }
      .mlwt-heading {
        min-width: 0;
      }
      .mlwt-title {
        margin: 0;
        font-size: 20px;
        line-height: 28px;
        font-weight: 500;
      }
      .mlwt-subtitle,
      .mlwt-repo {
        margin: 4px 0 0;
        color: var(--dsw-alias-label-secondary);
        font-size: 13px;
      }
      .mlwt-repo {
        margin-top: 2px;
        font-size: 12px;
      }
      .mlwt-actions {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px;
      }
      .mlwt-workspace {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        min-width: 0;
      }
      .mlwt-workspace-label {
        color: var(--dsw-alias-label-secondary);
        font-size: 12px;
        white-space: nowrap;
      }
      .mlwt-select {
        box-sizing: border-box;
        min-width: 160px;
        max-width: 300px;
        padding: 5px 8px;
        border: 1px solid var(--dsw-alias-border-l2);
        border-radius: 8px;
        background: var(--dsw-alias-bg-layer-1);
        color: var(--dsw-alias-label-primary);
        font: inherit;
        font-size: 13px;
        cursor: pointer;
      }
      .mlwt-select:disabled {
        opacity: 0.55;
        cursor: default;
      }
      .mlwt-meta {
        margin: 0;
        color: var(--dsw-alias-label-secondary);
        font-size: 12px;
      }
      .mlwt-button {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 6px 12px;
        border: 1px solid var(--dsw-alias-border-l2);
        border-radius: 8px;
        background: var(--dsw-alias-bg-layer-1);
        color: var(--dsw-alias-label-primary);
        font: inherit;
        font-size: 13px;
        cursor: pointer;
      }
      .mlwt-button:hover:not(:disabled) {
        background: var(--dsw-alias-bg-layer-2);
      }
      .mlwt-button:disabled {
        opacity: 0.55;
        cursor: default;
      }
      .mlwt-refresh .mlwt-icon,
      .mlwt-back-button .mlwt-icon {
        color: var(--dsw-alias-label-secondary);
      }
      .mlwt-icon {
        flex: none;
      }
      .mlwt-block {
        display: block;
      }
      .mlwt-sr-only {
        position: absolute;
        width: 1px;
        height: 1px;
        padding: 0;
        margin: -1px;
        overflow: hidden;
        clip: rect(0, 0, 0, 0);
        white-space: nowrap;
        border: 0;
      }
      .mlwt-notice {
        margin: 0;
        padding: 9px 12px;
        border: 1px solid var(--dsw-alias-border-l1);
        border-inline-start: 3px solid var(--dsw-alias-state-warn-primary);
        border-radius: 8px;
        background: var(--dsw-alias-bg-layer-2);
        font-size: 13px;
      }
      .mlwt-badge {
        --mlwt-tone: var(--dsw-alias-label-secondary);
        display: inline-flex;
        align-items: center;
        gap: 4px;
        padding: 2px 8px;
        border: 1px solid color-mix(in srgb, var(--mlwt-tone) 30%, transparent);
        border-radius: 999px;
        background: color-mix(in srgb, var(--mlwt-tone) 12%, transparent);
        color: var(--dsw-alias-label-primary);
        font-size: 12px;
        line-height: 1.5;
        white-space: nowrap;
      }
      .mlwt-badge .mlwt-icon {
        color: var(--mlwt-tone);
      }
      .mlwt-inline-badge {
        font-size: 11px;
        padding: 1px 7px;
      }
      .mlwt-tone-active { --mlwt-tone: var(--dsw-alias-brand-primary); }
      .mlwt-tone-positive { --mlwt-tone: var(--dsw-alias-state-success-primary); }
      .mlwt-tone-caution { --mlwt-tone: var(--dsw-alias-state-warn-primary); }
      .mlwt-tone-problem { --mlwt-tone: var(--dsw-alias-state-error-primary); }
      .mlwt-tone-quiet { --mlwt-tone: var(--dsw-alias-state-idle-primary); }
      .mlwt-chip {
        padding: 1px 7px;
        border: 1px solid var(--dsw-alias-border-l1);
        border-radius: 6px;
        color: var(--dsw-alias-label-secondary);
        font-size: 12px;
      }
      .mlwt-chip-button {
        padding: 2px 8px;
        border: 1px solid var(--dsw-alias-border-l1);
        border-radius: 999px;
        background: var(--dsw-alias-bg-layer-2);
        color: var(--dsw-alias-label-secondary);
        font: inherit;
        font-size: 12px;
        cursor: pointer;
      }
      .mlwt-chip-button:hover {
        background: color-mix(in srgb, var(--dsw-alias-label-primary) 6%, transparent);
      }
      .mlwt-layout {
        display: grid;
        flex: 1;
        grid-template-columns: minmax(250px, 300px) minmax(0, 1fr);
        gap: 24px;
        min-height: 0;
      }
      .mlwt-mobile-toggle {
        display: none;
        align-items: center;
        align-self: flex-start;
        gap: 6px;
        padding: 6px 10px;
        border: 1px solid var(--dsw-alias-border-l2);
        border-radius: 8px;
        background: var(--dsw-alias-bg-layer-1);
        color: var(--dsw-alias-label-primary);
        font: inherit;
        font-size: 13px;
        cursor: pointer;
      }
      .mlwt-nav {
        min-height: 0;
        overflow: auto;
        padding: 12px;
        border: 1px solid var(--dsw-alias-border-l1);
        border-radius: 12px;
        background: var(--dsw-alias-bg-layer-1);
        scrollbar-gutter: stable;
      }
      .mlwt-nav-head {
        display: flex;
        align-items: baseline;
        justify-content: space-between;
        gap: 8px;
        margin-bottom: 10px;
      }
      .mlwt-nav-title {
        margin: 0;
        font-size: 13px;
        font-weight: 600;
      }
      .mlwt-nav-count {
        color: var(--dsw-alias-label-secondary);
        font-size: 11px;
      }
      .mlwt-overview-row,
      .mlwt-tree-select {
        display: flex;
        align-items: flex-start;
        gap: 8px;
        width: 100%;
        min-width: 0;
        padding: 7px 8px;
        border: none;
        border-radius: 8px;
        background: transparent;
        color: var(--dsw-alias-label-primary);
        font: inherit;
        text-align: left;
        cursor: pointer;
      }
      .mlwt-overview-row {
        align-items: center;
        font-size: 13px;
      }
      .mlwt-overview-row:hover,
      .mlwt-tree-select:hover,
      .mlwt-tree-caret:hover,
      .mlwt-record-summary:hover,
      .mlwt-experiment-summary:hover {
        background: color-mix(in srgb, var(--dsw-alias-label-primary) 5%, transparent);
      }
      .mlwt-overview-row[aria-current="true"],
      .mlwt-tree-select[aria-current="true"] {
        background: color-mix(in srgb, var(--dsw-alias-brand-primary) 11%, transparent);
        box-shadow: inset 3px 0 0 var(--dsw-alias-brand-primary);
      }
      .mlwt-nav-divider {
        height: 1px;
        margin: 10px 0;
        background: var(--dsw-alias-border-l1);
      }
      .mlwt-tree-list,
      .mlwt-tree-children {
        margin: 0;
        padding: 0;
        list-style: none;
      }
      .mlwt-tree-item {
        min-width: 0;
      }
      .mlwt-tree-row {
        display: flex;
        align-items: flex-start;
        gap: 2px;
      }
      .mlwt-tree-caret,
      .mlwt-tree-caret-space {
        flex: none;
        width: 22px;
        height: 24px;
      }
      .mlwt-tree-caret {
        display: grid;
        place-items: center;
        padding: 0;
        border: none;
        border-radius: 6px;
        background: transparent;
        color: var(--dsw-alias-label-secondary);
        cursor: pointer;
      }
      .mlwt-chevron {
        transition: transform 0.15s ease;
      }
      .mlwt-tree-caret[aria-expanded="true"] .mlwt-chevron,
      .mlwt-chevron-open {
        transform: rotate(90deg);
      }
      .mlwt-tree-select {
        flex: 1;
        min-width: 0;
      }
      .mlwt-tree-type {
        margin-top: 1px;
        color: var(--dsw-alias-label-secondary);
      }
      .mlwt-tree-text {
        display: flex;
        flex-direction: column;
        gap: 2px;
        min-width: 0;
      }
      .mlwt-tree-title {
        min-width: 0;
        font-size: 13px;
        line-height: 1.35;
        overflow-wrap: anywhere;
      }
      .mlwt-tree-meta {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 5px;
        color: var(--dsw-alias-label-secondary);
        font-size: 11px;
      }
      .mlwt-tree-current-label {
        color: var(--dsw-alias-label-secondary);
      }
      .mlwt-tree-none {
        color: var(--dsw-alias-label-secondary);
      }
      .mlwt-shared {
        padding: 0 5px;
        border: 1px solid var(--dsw-alias-border-l1);
        border-radius: 999px;
        color: var(--dsw-alias-label-secondary);
        font-size: 10px;
      }
      .mlwt-tree-children {
        margin: 3px 0 2px 12px;
        padding-left: 9px;
        border-left: 1px solid var(--dsw-alias-border-l1);
      }
      .mlwt-detail {
        min-height: 0;
        overflow: auto;
        padding: 0 2px 24px 0;
        scrollbar-gutter: stable;
      }
      .mlwt-detail-record {
        min-width: 0;
      }
      .mlwt-detail-head {
        margin-bottom: 14px;
      }
      .mlwt-breadcrumb {
        display: flex;
        flex-wrap: wrap;
        gap: 4px;
        margin-bottom: 4px;
        color: var(--dsw-alias-label-secondary);
        font-size: 11px;
      }
      .mlwt-detail-title {
        margin: 0;
        font-size: 18px;
        line-height: 1.3;
        font-weight: 600;
        overflow-wrap: anywhere;
      }
      .mlwt-eyebrow {
        margin: 0 0 4px;
        color: var(--dsw-alias-label-secondary);
        font-size: 11px;
        font-weight: 600;
        letter-spacing: 0.08em;
        text-transform: uppercase;
      }
      .mlwt-id {
        margin: 2px 0 0;
        color: var(--dsw-alias-label-secondary);
        font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
        font-size: 12px;
        overflow-wrap: anywhere;
      }
      .mlwt-code {
        font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
        font-size: 12px;
        overflow-wrap: anywhere;
      }
      .mlwt-detail-top {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        margin-bottom: 14px;
      }
      .mlwt-filter {
        display: flex;
        flex-direction: column;
        gap: 6px;
        max-width: 440px;
        margin: 16px 0 20px;
        color: var(--dsw-alias-label-secondary);
        font-size: 12px;
      }
      .mlwt-search {
        position: relative;
      }
      .mlwt-search > .mlwt-icon {
        position: absolute;
        top: 50%;
        left: 9px;
        color: var(--dsw-alias-label-secondary);
        transform: translateY(-50%);
        pointer-events: none;
      }
      .mlwt-input {
        box-sizing: border-box;
        width: 100%;
        padding: 8px 10px 8px 29px;
        border: 1px solid var(--dsw-alias-border-l2);
        border-radius: 8px;
        background: var(--dsw-alias-bg-base);
        color: var(--dsw-alias-label-primary);
        font: inherit;
        font-size: 14px;
      }
      .mlwt-detail-meta {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px;
        margin-bottom: 12px;
      }
      .mlwt-fact {
        margin: 0;
        font-size: 13px;
        overflow-wrap: anywhere;
      }
      .mlwt-fact-label {
        color: var(--dsw-alias-label-secondary);
      }
      .mlwt-relations {
        display: flex;
        flex-direction: column;
        gap: 6px;
        margin: 12px 0 0;
      }
      .mlwt-relation-row {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 6px;
        font-size: 12px;
      }
      .mlwt-file-group {
        margin-top: 18px;
      }
      .mlwt-file-group-title {
        display: flex;
        align-items: center;
        gap: 6px;
        margin: 0 0 8px;
        color: var(--dsw-alias-label-secondary);
        font-size: 12px;
        font-weight: 600;
      }
      .mlwt-file-list {
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .mlwt-file-row {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px;
        min-width: 0;
      }
      .mlwt-symbols {
        color: var(--dsw-alias-label-secondary);
        font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
        font-size: 11px;
        overflow-wrap: anywhere;
      }
      .mlwt-source-link {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        max-width: 100%;
        padding: 2px 6px;
        border: 1px solid var(--dsw-alias-border-l1);
        border-radius: 6px;
        background: var(--dsw-alias-bg-layer-2);
        color: var(--dsw-alias-label-secondary);
        font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
        font-size: 12px;
        text-align: left;
        cursor: pointer;
      }
      .mlwt-source-link:hover {
        background: color-mix(in srgb, var(--dsw-alias-label-primary) 6%, transparent);
      }
      .mlwt-source-link .mlwt-icon {
        color: var(--dsw-alias-label-secondary);
      }
      .mlwt-source-path {
        min-width: 0;
        overflow-wrap: anywhere;
      }
      .mlwt-section {
        display: flex;
        flex-direction: column;
        gap: 10px;
        margin-top: 24px;
      }
      .mlwt-section-title {
        display: flex;
        align-items: center;
        gap: 7px;
        margin: 0;
        font-size: 16px;
        font-weight: 600;
      }
      .mlwt-section-title .mlwt-icon {
        color: var(--dsw-alias-label-secondary);
      }
      .mlwt-subheading {
        display: flex;
        align-items: center;
        gap: 6px;
        margin: 0 0 8px;
        font-size: 13px;
        font-weight: 600;
      }
      .mlwt-subheading .mlwt-icon {
        color: var(--dsw-alias-label-secondary);
      }
      .mlwt-record-card {
        overflow: hidden;
        border: 1px solid var(--dsw-alias-border-l1);
        border-left: 3px solid var(--mlwt-tone, var(--dsw-alias-border-l1));
        border-radius: 10px;
        background: var(--dsw-alias-bg-layer-1);
      }
      .mlwt-record-summary,
      .mlwt-experiment-summary {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 10px;
        width: 100%;
        border: none;
        background: transparent;
        color: var(--dsw-alias-label-primary);
        font: inherit;
        text-align: left;
        cursor: pointer;
      }
      .mlwt-record-summary {
        padding: 14px 16px;
      }
      .mlwt-summary-main {
        display: flex;
        flex: 1;
        flex-direction: column;
        gap: 5px;
        min-width: 0;
      }
      .mlwt-summary-title-row {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 7px;
      }
      .mlwt-summary-title {
        font-size: 15px;
        line-height: 1.35;
        font-weight: 600;
        overflow-wrap: anywhere;
      }
      .mlwt-summary-meta {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 6px;
        color: var(--dsw-alias-label-secondary);
        font-size: 12px;
      }
      .mlwt-badges {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 6px;
      }
      .mlwt-summary-chevron {
        flex: none;
        margin-top: 2px;
        color: var(--dsw-alias-label-secondary);
        transition: transform 0.15s ease;
      }
      .mlwt-record-summary[aria-expanded="true"] .mlwt-summary-chevron,
      .mlwt-experiment-summary[aria-expanded="true"] .mlwt-summary-chevron {
        transform: rotate(90deg);
      }
      .mlwt-card-body {
        display: flex;
        flex-direction: column;
        gap: 8px;
        padding: 12px 16px 16px;
        border-top: 1px solid var(--dsw-alias-border-l1);
      }
      .mlwt-card-section {
        margin-top: 8px;
      }
      .mlwt-experiment {
        overflow: hidden;
        border: 1px solid var(--dsw-alias-border-l1);
        border-left: 3px solid var(--mlwt-tone, var(--dsw-alias-border-l1));
        border-radius: 8px;
        background: var(--dsw-alias-bg-layer-2);
      }
      .mlwt-experiment-summary {
        padding: 10px 12px;
      }
      .mlwt-experiment-title {
        font-size: 13.5px;
        line-height: 1.35;
        font-weight: 600;
        overflow-wrap: anywhere;
      }
      .mlwt-experiment-body {
        display: flex;
        flex-direction: column;
        gap: 8px;
        padding: 10px 12px 12px;
        border-top: 1px solid var(--dsw-alias-border-l1);
      }
      .mlwt-claim {
        display: flex;
        flex-direction: column;
        gap: 8px;
        padding: 12px 14px;
        border: 1px solid var(--dsw-alias-border-l1);
        border-radius: 8px;
        background: var(--dsw-alias-bg-layer-1);
      }
      .mlwt-claim-statement {
        margin: 0;
        font-size: 14px;
        line-height: 1.45;
        font-weight: 600;
        overflow-wrap: anywhere;
      }
      .mlwt-claim-source {
        margin: 0;
        font-size: 12px;
        overflow-wrap: anywhere;
      }
      .mlwt-tile-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
        gap: 10px;
      }
      .mlwt-tile {
        display: grid;
        grid-template-columns: auto minmax(0, 1fr);
        grid-template-rows: auto auto;
        column-gap: 10px;
        row-gap: 1px;
        align-items: center;
        padding: 14px;
        border: 1px solid var(--dsw-alias-border-l1);
        border-radius: 10px;
        background: var(--dsw-alias-bg-layer-1);
      }
      .mlwt-tile-icon {
        display: grid;
        grid-row: 1 / span 2;
        place-items: center;
        width: 36px;
        height: 36px;
        border-radius: 9px;
        background: color-mix(in srgb, var(--dsw-alias-brand-primary) 12%, transparent);
        color: var(--dsw-alias-brand-primary);
      }
      .mlwt-tile-value {
        font-size: 22px;
        line-height: 1.1;
        font-weight: 600;
      }
      .mlwt-tile-label {
        color: var(--dsw-alias-label-secondary);
        font-size: 12px;
      }
      .mlwt-overview-status {
        display: flex;
        flex-direction: column;
        gap: 10px;
        margin-top: 22px;
      }
      .mlwt-status-group {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px;
        font-size: 12px;
      }
      .mlwt-project-context {
        margin: 16px 0 0;
        font-size: 12px;
        overflow-wrap: anywhere;
      }
      .mlwt-overview-summary .mlwt-section-title {
        margin-bottom: 10px;
      }
      .mlwt-timeline {
        display: flex;
        flex-direction: column;
        gap: 7px;
        margin: 0;
        padding: 0;
        list-style: none;
      }
      .mlwt-timeline-head {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 7px;
      }
      .mlwt-subtle {
        color: var(--dsw-alias-label-secondary);
        font-size: 12px;
      }
      .mlwt-note {
        margin: 2px 0 0;
        font-size: 13px;
      }
      .mlwt-notes {
        padding: 9px 12px;
        border: 1px solid var(--dsw-alias-border-l1);
        border-inline-start: 3px solid var(--dsw-alias-state-warn-primary);
        border-radius: 8px;
        background: var(--dsw-alias-bg-layer-2);
      }
      .mlwt-notes-title {
        margin: 0 0 4px;
        color: var(--dsw-alias-label-secondary);
        font-size: 12px;
        font-weight: 600;
      }
      .mlwt-note-list {
        margin: 0;
        padding-inline-start: 18px;
        font-size: 13px;
      }
      .mlwt-dl {
        display: grid;
        grid-template-columns: max-content minmax(0, 1fr);
        gap: 4px 12px;
        margin: 0;
        font-size: 13px;
      }
      .mlwt-dl dt {
        color: var(--dsw-alias-label-secondary);
      }
      .mlwt-dl dd {
        min-width: 0;
        margin: 0;
        overflow-wrap: anywhere;
      }
      .mlwt-empty {
        margin: 0;
        color: var(--dsw-alias-label-secondary);
        font-size: 13px;
      }
      .mlwt-banner {
        display: flex;
        flex-direction: column;
        gap: 7px;
        padding: 13px 15px;
        border: 1px solid var(--dsw-alias-border-l1);
        border-inline-start: 3px solid var(--dsw-alias-state-warn-primary);
        border-radius: 8px;
        background: var(--dsw-alias-bg-layer-2);
      }
      .mlwt-banner-error {
        border-inline-start-color: var(--dsw-alias-state-error-primary);
      }
      .mlwt-banner-title {
        margin: 0;
        font-size: 15px;
        font-weight: 600;
      }
      .mlwt-banner-text {
        margin: 0;
        font-size: 13px;
      }
      .mlwt-diagnostic {
        margin: 0;
        max-height: 220px;
        overflow: auto;
        color: var(--dsw-alias-label-secondary);
        font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
        font-size: 12px;
        white-space: pre-wrap;
        overflow-wrap: anywhere;
      }
      .mlwt-source-code {
        margin-top: 12px;
        border: 1px solid var(--dsw-alias-border-l1);
        border-radius: 10px;
        background: var(--dsw-alias-bg-layer-1);
        overflow: auto;
        font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
        font-size: 12px;
        line-height: 1.55;
        tab-size: 4;
      }
      .mlwt-source-pane {
        min-width: 0;
      }
      .mlwt-source-line {
        display: flex;
        min-width: max-content;
      }
      .mlwt-src-gutter {
        flex: none;
        min-width: 4ch;
        padding: 1px 10px 1px 8px;
        border-inline-end: 1px solid var(--dsw-alias-border-l1);
        color: var(--dsw-alias-label-secondary);
        text-align: right;
        user-select: none;
      }
      .mlwt-src-text {
        padding: 1px 12px;
        white-space: pre;
      }
      .mlwt-src-frontmatter {
        background: color-mix(in srgb, var(--dsw-alias-brand-primary) 7%, transparent);
      }
      .mlwt-src-heading .mlwt-src-text {
        font-weight: 600;
      }
      .mlwt-button:focus-visible,
      .mlwt-input:focus-visible,
      .mlwt-select:focus-visible,
      .mlwt-tree-caret:focus-visible,
      .mlwt-tree-select:focus-visible,
      .mlwt-overview-row:focus-visible,
      .mlwt-chip-button:focus-visible,
      .mlwt-source-link:focus-visible,
      .mlwt-mobile-toggle:focus-visible,
      .mlwt-record-summary:focus-visible,
      .mlwt-experiment-summary:focus-visible {
        outline: 2px solid var(--dsw-alias-brand-primary);
        outline-offset: 2px;
      }
      .mlwt-record-summary:focus-visible,
      .mlwt-experiment-summary:focus-visible {
        outline-offset: -2px;
      }
      @container mlwt-pane (max-width: 899px) {
        .mlwt-shell {
          height: auto;
          min-height: 100%;
          overflow: visible;
          padding-top: calc(20px + var(--dsh-frame-top-clearance, 0px));
        }
        .mlwt-layout {
          display: flex;
          flex: 1 0 auto;
          flex-direction: column;
          gap: 16px;
        }
        .mlwt-nav {
          overflow: visible;
        }
        .mlwt-nav-closed {
          display: none;
        }
        .mlwt-detail {
          overflow: visible;
          padding-right: 0;
        }
        .mlwt-mobile-toggle {
          display: inline-flex;
        }
      }
      @container mlwt-pane (max-width: 520px) {
        .mlwt-workspace {
          flex-wrap: wrap;
          max-width: 100%;
        }
        .mlwt-select {
          flex: 1 1 100%;
          max-width: 100%;
        }
      }
      @media (prefers-reduced-motion: reduce) {
        .mlwt-chevron,
        .mlwt-summary-chevron {
          transition: none;
        }
      }
      @media (pointer: coarse) {
        .mlwt-input,
        .mlwt-select {
          font-size: 16px;
        }
      }
    `

    function cx(...values) {
      return values.filter(Boolean).join(' ')
    }

    function humanStatus(value) {
      if (value === null || value === undefined || value === '') return ''
      const text = String(value).replaceAll('_', ' ')
      return text.charAt(0).toUpperCase() + text.slice(1)
    }

    const dateFormatter = new Intl.DateTimeFormat(undefined, {
      dateStyle: 'medium',
      timeStyle: 'short',
    })

    function formatDate(value) {
      if (value === null || value === undefined || value === '') return ''
      const date = new Date(value)
      if (Number.isNaN(date.getTime())) return String(value)
      return dateFormatter.format(date)
    }

    function latestTimestamp(record) {
      const history = Array.isArray(record?.status_history) ? record.status_history : []
      const times = history
        .map((event) => Date.parse(event.at))
        .filter((time) => Number.isFinite(time))
      if (times.length > 0) return Math.max(...times)
      const created = Date.parse(record?.created ?? '')
      return Number.isFinite(created) ? created : 0
    }

    function sortRecent(records) {
      return [...records].sort((left, right) => {
        const byTime = latestTimestamp(right) - latestTimestamp(left)
        return byTime !== 0 ? byTime : String(left.id).localeCompare(String(right.id))
      })
    }

    function statusCounts(records) {
      const counts = new Map()
      for (const record of records) {
        counts.set(record.status, (counts.get(record.status) ?? 0) + 1)
      }
      return [...counts.entries()]
        .sort((left, right) => humanStatus(left[0]).localeCompare(humanStatus(right[0])))
        .map(([status, count]) => ({ status, count }))
    }

    function normalizeQuery(value) {
      return String(value ?? '').trim().toLowerCase()
    }

    function matchesQuery(query, values) {
      const needle = normalizeQuery(query)
      if (needle === '') return true
      return values.some((value) => String(value ?? '').toLowerCase().includes(needle))
    }

    function makeUiError(key, message) {
      const error = new Error(message ?? key)
      error.workflowKey = key
      return error
    }

    function fileBase(path) {
      const parts = String(path ?? '').split('/')
      return parts[parts.length - 1] || path
    }

    function statusTone(value) {
      switch (value) {
        case 'finalized':
        case 'analysed':
          return 'positive'
        case 'rejected':
        case 'failed':
          return 'problem'
        case 'deferred':
        case 'superseded':
        case 'abandoned':
        case 'retired':
          return 'quiet'
        case 'candidate':
        case 'proposed':
        case 'approved':
        case 'implemented':
        case 'designing':
        case 'executed':
        case 'open':
        case 'under_analysis':
        case 'tested':
          return 'active'
        default:
          return 'quiet'
      }
    }

    function lifecycleStatusVisual(value) {
      switch (value) {
        case 'finalized':
          return { tone: 'success', icon: 'check' }
        case 'implemented':
          return { tone: 'info', icon: 'spark' }
        case 'approved':
          return { tone: 'info', icon: 'shield' }
        case 'rejected':
          return { tone: 'error', icon: 'close' }
        case 'deferred':
          return { tone: 'idle', icon: 'clock' }
        case 'proposed':
        case 'designing':
          return { tone: 'idle', icon: 'clock' }
        case 'executed':
          return { tone: 'info', icon: 'arrowRight' }
        case 'analysed':
          return { tone: 'success', icon: 'check' }
        case 'failed':
          return { tone: 'error', icon: 'warning' }
        case 'abandoned':
          return { tone: 'idle', icon: 'close' }
        default:
          return { tone: 'idle', icon: 'dot' }
      }
    }

    function evidenceTone(value) {
      switch (value) {
        case 'supports':
          return 'positive'
        case 'partially_supports':
        case 'inconclusive':
          return 'caution'
        case 'contradicts':
          return 'problem'
        case 'none':
          return 'quiet'
        default:
          return 'quiet'
      }
    }

    function verdictTone(value) {
      if (value === 'ready') return 'positive'
      if (value === 'revise') return 'caution'
      return 'quiet'
    }

    function toneIcon(tone) {
      switch (tone) {
        case 'positive':
          return 'check'
        case 'caution':
          return 'alert'
        case 'problem':
          return 'x'
        case 'active':
          return 'dot'
        case 'quiet':
        default:
          return 'minus'
      }
    }

    function methodParentsOf(methods) {
      const parents = new Map(methods.map((method) => [method.id, []]))
      for (const method of methods) {
        for (const childId of method.composed_of ?? []) {
          const entries = parents.get(childId)
          if (entries !== undefined) entries.push(method.id)
        }
      }
      return parents
    }

    function methodPathsTo(methodId, parents, memo = new Map()) {
      const cached = memo.get(methodId)
      if (cached !== undefined) return cached
      const parentIds = parents.get(methodId) ?? []
      let paths
      if (parentIds.length === 0) {
        paths = [[methodId]]
      } else {
        paths = parentIds.flatMap((parentId) =>
          methodPathsTo(parentId, parents, memo).map((path) => [...path, methodId]),
        )
      }
      memo.set(methodId, paths)
      return paths
    }

    function ancestorOccurrenceKeys(methodId, parents) {
      const keys = new Set()
      for (const path of methodPathsTo(methodId, parents)) {
        for (let end = 1; end < path.length; end += 1) {
          keys.add(path.slice(0, end).join('/'))
        }
      }
      return [...keys]
    }

    function itemTime(item) {
      return item.record === null || item.record === undefined
        ? 0
        : latestTimestamp(item.record)
    }

    function sortExperimentItems(items) {
      return [...items].sort((left, right) => {
        const byTime = itemTime(right) - itemTime(left)
        if (byTime !== 0) return byTime
        const leftName = left.record?.title ?? left.brief?.title ?? left.record?.id ?? left.brief?.id ?? ''
        const rightName = right.record?.title ?? right.brief?.title ?? right.record?.id ?? right.brief?.id ?? ''
        return String(leftName).localeCompare(String(rightName))
      })
    }

    function combineExperimentItems(change, records) {
      const briefs = Array.isArray(change.experiment_briefs)
        ? change.experiment_briefs
        : []
      const byId = new Map(records.map((record) => [record.id, record]))
      const seen = new Set()
      const items = []
      for (const brief of briefs) {
        items.push({ brief, record: byId.get(brief.id) ?? null })
        seen.add(brief.id)
      }
      for (const record of records) {
        if (!seen.has(record.id)) items.push({ brief: null, record })
      }
      return sortExperimentItems(items)
    }

    function changeCardFor(change, records, methodsById, query) {
      const allItems = combineExperimentItems(change, records)
      if (normalizeQuery(query) === '') {
        return { change, items: allItems, autoOpen: false }
      }
      const changeValues = [
        change.id,
        change.title,
        ...(change.methods ?? []).flatMap((methodId) => [
          methodId,
          methodsById.get(methodId)?.title,
        ]),
      ]
      if (matchesQuery(query, changeValues)) {
        return { change, items: allItems, autoOpen: false }
      }
      const matchingItems = allItems.filter(({ brief, record }) =>
        matchesQuery(query, [
          brief?.id,
          brief?.title,
          record?.id,
          record?.title,
        ]),
      )
      if (matchingItems.length === 0) return null
      return { change, items: matchingItems, autoOpen: true }
    }

    function buildScope({
      view,
      selectedMethodId,
      query,
      methodsById,
      experimentsByChange,
    }) {
      const selectedMethod =
        selectedMethodId !== null ? methodsById.get(selectedMethodId) ?? null : null
      const allChanges = sortRecent(
        selectedMethod === null
          ? view.changes
          : view.changes.filter((change) => (change.methods ?? []).includes(selectedMethod.id)),
      )
      const changes = []
      for (const change of allChanges) {
        const card = changeCardFor(
          change,
          sortRecent(experimentsByChange.get(change.id) ?? []),
          methodsById,
          query,
        )
        if (card !== null) changes.push(card)
      }
      const allClaims =
        selectedMethod === null
          ? []
          : view.claims.filter((claim) => claim.method === selectedMethod.id)
      const claims =
        normalizeQuery(query) === ''
          ? allClaims
          : allClaims.filter((claim) =>
              matchesQuery(query, [
                claim.id,
                claim.statement,
                claim.status,
                claim.evidence,
                humanStatus(claim.status),
                humanStatus(claim.evidence),
              ]),
            )
      return {
        method: selectedMethod,
        changes,
        claims,
        totalChanges: allChanges.length,
        totalClaims: allClaims.length,
        autoOpenIds: changes
          .filter((card) => card.autoOpen)
          .map((card) => card.change.id),
        hasQuery: normalizeQuery(query) !== '',
      }
    }

    function classifyFailure(response, body) {
      const code = typeof body?.error?.code === 'string' ? body.error.code : ''
      const message = typeof body?.error?.message === 'string' ? body.error.message : ''
      if (response.status === 401 || response.status === 403) return { key: 'auth' }
      if (code === 'unknown-workspace') return { key: 'workspaceMissing', message }
      if (code === 'unknown-session') {
        return { key: 'sessionMissing', message }
      }
      if (code === 'invalid-session-request') {
        return { key: 'sessionInvalid', message }
      }
      if (
        code === 'workspace-unavailable' ||
        code === 'invalid-workspace-request'
      ) {
        return { key: 'workspaceUnavailable', message }
      }
      if (response.status === 404 || response.status === 405) return { key: 'route' }
      if (code === 'invalid-source-request' || code === 'source-rejected') {
        return { key: 'source', message }
      }
      if (
        code === 'invalid-records' ||
        code === 'invalid-reader-output' ||
        code.startsWith('reader-')
      ) {
        return { key: 'reader', message }
      }
      return { key: 'host', message: message || `HTTP ${response.status}` }
    }

    async function fetchJson(url, signal) {
      const response = await fetch(url, {
        cache: 'no-store',
        credentials: 'same-origin',
        headers: { accept: 'application/json' },
        signal,
      })
      let body = null
      try {
        body = await response.json()
      } catch {
        body = null
      }
      return { response, body }
    }

    function describeError(error, t) {
      if (!error) return t('error.network')
      if (error.key === 'schema') return t('error.schema')
      if (error.key === 'auth') return t('error.auth')
      if (error.key === 'route') return t('error.route')
      if (error.key === 'workspaceMissing') return t('error.workspaceMissing')
      if (error.key === 'workspaceUnavailable') {
        return t('error.workspaceUnavailable')
      }
      if (error.key === 'sessionMissing') return t('error.sessionMissing')
      if (error.key === 'sessionInvalid') return t('error.sessionInvalid')
      if (error.key === 'host') return t('error.host')
      if (error.key === 'reader') return t('error.reader')
      if (error.key === 'source') return t('source.error')
      return t('error.network')
    }

    const ICON_SHAPES = {
      overview: [
        ['rect', { x: 3, y: 3, width: 7, height: 7, rx: 1.5 }],
        ['rect', { x: 14, y: 3, width: 7, height: 7, rx: 1.5 }],
        ['rect', { x: 3, y: 14, width: 7, height: 7, rx: 1.5 }],
        ['rect', { x: 14, y: 14, width: 7, height: 7, rx: 1.5 }],
      ],
      method: [
        ['path', { d: 'M12 3 4 7.5v9L12 21l8-4.5v-9L12 3Z' }],
        ['path', { d: 'M4 7.5 12 12l8-4.5M12 12v9' }],
      ],
      component: [
        ['rect', { x: 4, y: 4, width: 7, height: 7, rx: 1.5 }],
        ['rect', { x: 13, y: 13, width: 7, height: 7, rx: 1.5 }],
        ['path', { d: 'M11 7.5h2a2 2 0 0 1 2 2V13M7.5 11v2a2 2 0 0 0 2 2H13' }],
      ],
      change: [
        ['path', { d: 'M4 12a8 8 0 1 0 2.4-5.7' }],
        ['path', { d: 'M4 4v4h4' }],
        ['path', { d: 'M12 8v4l3 2' }],
      ],
      experiment: [
        ['path', { d: 'M9 3h6' }],
        ['path', { d: 'M10 3v6l-5 8a2 2 0 0 0 1.7 3h10.6a2 2 0 0 0 1.7-3l-5-8V3' }],
        ['path', { d: 'M8 15h8' }],
      ],
      brief: [
        ['path', { d: 'M6 3h8l4 4v14H6z' }],
        ['path', { d: 'M14 3v4h4' }],
        ['path', { d: 'M9 12h6M9 16h6' }],
      ],
      claim: [
        ['path', { d: 'M4 5h16v11H9l-5 4z' }],
        ['path', { d: 'M8 9h8M8 12h5' }],
      ],
      file: [
        ['path', { d: 'M6 3h8l4 4v14H6z' }],
        ['path', { d: 'M14 3v4h4' }],
      ],
      report: [
        ['path', { d: 'M6 3h8l4 4v14H6z' }],
        ['path', { d: 'M14 3v4h4' }],
        ['path', { d: 'M9 12h6M9 16h4' }],
      ],
      review: [
        ['path', { d: 'M5 4h14v16H5z' }],
        ['path', { d: 'm8 12 4 4 4-6' }],
      ],
      search: [
        ['circle', { cx: 11, cy: 11, r: 6 }],
        ['path', { d: 'm16 16 4 4' }],
      ],
      refresh: [
        ['path', { d: 'M20 12a8 8 0 0 1-14 5' }],
        ['path', { d: 'M4 12a8 8 0 0 1 14-5' }],
        ['path', { d: 'M18 3v4h-4M6 21v-4h4' }],
      ],
      back: [
        ['path', { d: 'M19 12H5' }],
        ['path', { d: 'm11 6-6 6 6 6' }],
      ],
      chevron: [['path', { d: 'm9 6 6 6-6 6' }]],
      check: [['path', { d: 'm5 12 4 4 10-10' }]],
      alert: [
        ['path', { d: 'M12 4 3.5 19h17z' }],
        ['path', { d: 'M12 9v5M12 17h.01' }],
      ],
      x: [['path', { d: 'm6 6 12 12M18 6 6 18' }]],
      minus: [['path', { d: 'M5 12h14' }]],
      dot: [
        ['circle', { cx: 12, cy: 12, r: 3.5 }],
        ['circle', { cx: 12, cy: 12, r: 1, fill: 'currentColor', stroke: 'none' }],
      ],
    }

    function Icon({ name, size = 16, className = '' }) {
      const shapes = ICON_SHAPES[name] ?? []
      return h(
        'svg',
        {
          viewBox: '0 0 24 24',
          width: size,
          height: size,
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 1.7,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          'aria-hidden': true,
          focusable: 'false',
          className: cx('mlwt-icon', className),
        },
        shapes.map(([tag, props], index) => h(tag, { key: index, ...props })),
      )
    }

    function Badge({ label, icon, tone, title, className = '' }) {
      return h(
        'span',
        {
          className: cx('mlwt-badge', tone ? `mlwt-tone-${tone}` : '', className),
          title,
        },
        icon ? h(Icon, { name: icon, size: 12 }) : null,
        h('span', null, label),
      )
    }

    function StatusBadge({ status, className = '' }) {
      const tone = statusTone(status)
      return h(Badge, {
        label: humanStatus(status),
        tone,
        icon: toneIcon(tone),
        className,
      })
    }

    function EvidenceBadge({ evidence, className = '' }) {
      const tone = evidenceTone(evidence)
      return h(Badge, {
        label: humanStatus(evidence),
        tone,
        icon: toneIcon(tone),
        className,
      })
    }

    function ReviewBadge({ kind, verdict, className = '' }) {
      const tone = verdictTone(verdict)
      return h(Badge, {
        label: `${kind}: ${humanStatus(verdict)}`,
        tone,
        icon: toneIcon(tone),
        className,
      })
    }

    function Fact({ label, children }) {
      return h(
        'p',
        { className: 'mlwt-fact' },
        h('span', { className: 'mlwt-fact-label' }, label),
        ' ',
        children,
      )
    }

    function ReviewFact({ label, review }) {
      if (!review) return null
      return h(
        Fact,
        { label },
        humanStatus(review.verdict),
        ' · ',
        review.reviewer,
        ' · ',
        h('time', { dateTime: review.reviewed_at }, formatDate(review.reviewed_at)),
      )
    }

    function LatestChange({ label, record }) {
      const history = Array.isArray(record.status_history) ? record.status_history : []
      const latest = history.length > 0 ? history[history.length - 1] : null
      if (latest === null) return null
      return h(
        Fact,
        { label },
        h('time', { dateTime: latest.at }, formatDate(latest.at)),
      )
    }

    function Notes({ title, notes }) {
      if (!Array.isArray(notes) || notes.length === 0) return null
      return h(
        'div',
        { className: 'mlwt-notes' },
        h('p', { className: 'mlwt-notes-title' }, title),
        h(
          'ul',
          { className: 'mlwt-note-list' },
          notes.map((note, index) => h('li', { key: `${index}-${note}` }, note)),
        ),
      )
    }

    function StatusTimeline({ t, history }) {
      if (!Array.isArray(history) || history.length === 0) {
        return h('p', { className: 'mlwt-empty' }, t('history.empty'))
      }
      return h(
        'ol',
        { className: 'mlwt-timeline' },
        history.map((event, index) =>
          h(
            'li',
            { key: `${event.at}-${event.status}-${index}` },
            h(
              'div',
              { className: 'mlwt-timeline-head' },
              h(StatusBadge, { status: event.status }),
              h('time', { dateTime: event.at, className: 'mlwt-subtle' }, formatDate(event.at)),
            ),
            event.note ? h('p', { className: 'mlwt-note' }, event.note) : null,
          ),
        ),
      )
    }

    function DefinitionGrid({ rows }) {
      return h(
        'dl',
        { className: 'mlwt-dl' },
        rows.flatMap(([label, value], index) => [
          h('dt', { key: `label-${index}` }, label),
          h('dd', { key: `value-${index}` }, value),
        ]),
      )
    }

    function transitionLabel(record) {
      const allowed = Array.isArray(record.allowed_next) ? record.allowed_next : []
      return allowed.length === 0 ? null : allowed.map(humanStatus).join(', ')
    }

    function SourceLink({ t, path, canOpen, onOpen, className = '' }) {
      if (!path) return null
      if (!canOpen) {
        return h('code', { className: cx('mlwt-code', className) }, path)
      }
      return h(
        'button',
        {
          type: 'button',
          className: cx('mlwt-source-link', className),
          title: t('file.open', { path }),
          'aria-label': t('file.openAria', { path }),
          onClick: (event) => onOpen(path, event.currentTarget),
        },
        h(Icon, { name: 'file', size: 14 }),
        h('span', { className: 'mlwt-source-path' }, path),
      )
    }

    function fileLines(content) {
      if (content === '') return []
      const text = content.endsWith('\n') ? content.slice(0, -1) : content
      return text.split('\n')
    }

    function SourceContent({ t, content }) {
      const lines = fileLines(content)
      if (lines.length === 0) {
        return h('p', { className: 'mlwt-empty' }, t('source.empty'))
      }
      let frontmatterEnd = -1
      if (lines[0].trim() === '---') {
        const close = lines.findIndex(
          (line, index) => index > 0 && (line.trim() === '---' || line.trim() === '...'),
        )
        if (close !== -1) frontmatterEnd = close
      }
      return h(
        'div',
        { className: 'mlwt-source-code' },
        lines.map((line, index) => {
          const inFrontmatter = frontmatterEnd >= 0 && index <= frontmatterEnd
          const isHeading =
            !inFrontmatter && /^#{1,6}\s/.test(line.trimStart())
          return h(
            'div',
            {
              key: index,
              className: cx(
                'mlwt-source-line',
                inFrontmatter && 'mlwt-src-frontmatter',
                isHeading && 'mlwt-src-heading',
              ),
            },
            h('span', { className: 'mlwt-src-gutter', 'aria-hidden': true }, String(index + 1)),
            h('span', { className: 'mlwt-src-text' }, line === '' ? ' ' : line),
          )
        }),
      )
    }

    function SourcePane({
      t,
      sourcePath,
      sourceState,
      contextLabel,
      onBack,
      onRetry,
      headingRef,
    }) {
      const lines = fileLines(sourceState.content)
      const hasContent =
        sourceState.status === 'ready' || sourceState.content !== ''
      const error = sourceState.error
      const description =
        error?.key === 'source' ? null : describeError(error, t)
      return h(
        'section',
        { className: 'mlwt-source-pane', 'aria-label': t('source.title') },
        h(
          'div',
          { className: 'mlwt-detail-top' },
          h(
            'button',
            { type: 'button', className: 'mlwt-button mlwt-back-button', onClick: onBack },
            h(Icon, { name: 'back', size: 14 }),
            t('source.back'),
          ),
          h('span', { className: 'mlwt-badge mlwt-tone-quiet' }, t('source.readonly')),
        ),
        h(
          'header',
          { className: 'mlwt-detail-head' },
          h(
            'nav',
            { className: 'mlwt-breadcrumb', 'aria-label': t('source.breadcrumb') },
            h('span', null, contextLabel),
            h('span', { 'aria-hidden': true }, ' / '),
            h('span', { 'aria-current': 'page' }, t('source.title')),
          ),
          h(
            'h2',
            {
              className: 'mlwt-detail-title',
              tabIndex: -1,
              ref: headingRef,
            },
            fileBase(sourcePath),
          ),
          h('p', { className: 'mlwt-id' }, sourcePath),
          hasContent
            ? h('p', { className: 'mlwt-meta' }, t('source.lines', { count: lines.length }))
            : null,
        ),
        sourceState.status === 'loading' && !hasContent
          ? h('p', { className: 'mlwt-empty', role: 'status' }, t('source.loading'))
          : null,
        sourceState.status === 'loading' && hasContent
          ? h(
              'p',
              { className: 'mlwt-meta', role: 'status' },
              t('source.refreshing'),
            )
          : null,
        sourceState.status === 'error' && !hasContent
          ? h(
              'div',
              { className: 'mlwt-banner mlwt-banner-error', role: 'alert' },
              h('h3', { className: 'mlwt-banner-title' }, t('source.error')),
              description
                ? h('p', { className: 'mlwt-banner-text' }, description)
                : null,
              error?.message
                ? h('pre', { className: 'mlwt-diagnostic' }, error.message)
                : null,
              h(
                'button',
                { type: 'button', className: 'mlwt-button', onClick: onRetry },
                t('error.retry'),
              ),
            )
          : null,
        sourceState.status === 'error' && hasContent
          ? h(
              'div',
              { className: 'mlwt-banner', role: 'alert' },
              h('h3', { className: 'mlwt-banner-title' }, t('source.staleTitle')),
              h('p', { className: 'mlwt-banner-text' }, t('source.staleBody')),
              error?.message
                ? h('pre', { className: 'mlwt-diagnostic' }, error.message)
                : h('p', { className: 'mlwt-banner-text' }, description),
              h(
                'button',
                { type: 'button', className: 'mlwt-button', onClick: onRetry },
                t('error.retry'),
              ),
            )
          : null,
        hasContent
          ? h(SourceContent, { t, content: sourceState.content })
          : null,
      )
    }

    function reviewBadgeNodes(t, entries) {
      return entries
        .filter(([, review]) => review !== null && review !== undefined)
        .map(([kindKey, review], index) =>
          h(ReviewBadge, {
            key: `${kindKey}-${index}`,
            kind: t(kindKey),
            verdict: review.verdict,
          }),
        )
    }

    function methodNames(ids, methodsById) {
      return (ids ?? []).map((methodId) => methodsById.get(methodId)?.title ?? methodId)
    }

    function MethodTree({
      t,
      methods,
      methodsById,
      parents,
      changeById,
      selectedMethodId,
      expanded,
      navOpen,
      onToggle,
      onSelectMethod,
      onSelectOverview,
    }) {
      const roots = [...methods]
        .filter((method) => (parents.get(method.id) ?? []).length === 0)
        .sort(
          (left, right) =>
            String(left.title).localeCompare(String(right.title)) ||
            String(left.id).localeCompare(String(right.id)),
        )

      function renderMethod(method, path) {
        const occurrenceKey = path.join('/')
        const children = (method.composed_of ?? [])
          .map((methodId) => methodsById.get(methodId))
          .filter(Boolean)
          .sort(
            (left, right) =>
              String(left.title).localeCompare(String(right.title)) ||
              String(left.id).localeCompare(String(right.id)),
          )
        const isExpanded = expanded.has(occurrenceKey)
        const current =
          method.current_change !== null
            ? changeById.get(method.current_change) ?? null
            : null
        const shared = (parents.get(method.id) ?? []).length > 1
        const childrenId = `mlwt-tree-children-${occurrenceKey.replaceAll('/', '__')}`
        return h(
          'li',
          { key: occurrenceKey, className: 'mlwt-tree-item' },
          h(
            'div',
            { className: 'mlwt-tree-row' },
            children.length > 0
              ? h(
                  'button',
                  {
                    type: 'button',
                    className: 'mlwt-tree-caret',
                    'aria-expanded': isExpanded,
                    'aria-controls': isExpanded ? childrenId : undefined,
                    'aria-label': t(isExpanded ? 'tree.collapse' : 'tree.expand', {
                      name: method.title,
                    }),
                    onClick: () => onToggle(occurrenceKey),
                  },
                  h(Icon, { name: 'chevron', size: 14, className: 'mlwt-chevron' }),
                )
              : h('span', { className: 'mlwt-tree-caret-space', 'aria-hidden': true }),
            h(
              'button',
              {
                type: 'button',
                className: 'mlwt-tree-select',
                'aria-current': selectedMethodId === method.id ? 'true' : undefined,
                onClick: () => onSelectMethod(method.id),
              },
              h(Icon, {
                name: method.kind === 'component' ? 'component' : 'method',
                size: 16,
                className: 'mlwt-tree-type',
              }),
              h('span', { className: 'mlwt-sr-only' }, humanStatus(method.kind)),
              h(
                'span',
                { className: 'mlwt-tree-text' },
                h('span', { className: 'mlwt-tree-title' }, method.title),
                h(
                  'span',
                  { className: 'mlwt-tree-meta' },
                  shared ? h('span', { className: 'mlwt-shared' }, t('tree.shared')) : null,
                  h('span', { className: 'mlwt-tree-current-label' }, t('tree.currentChange')),
                  current !== null
                    ? h(StatusBadge, { status: current.status })
                    : h('span', { className: 'mlwt-tree-none' }, t('tree.noChange')),
                ),
              ),
            ),
          ),
          children.length > 0 && isExpanded
            ? h(
                'ul',
                { id: childrenId, className: 'mlwt-tree-children' },
                children.map((child) => renderMethod(child, [...path, child.id])),
              )
            : null,
        )
      }

      return h(
        'nav',
        {
          id: 'mlwt-method-nav',
          className: cx('mlwt-nav', !navOpen && 'mlwt-nav-closed'),
          'aria-label': t('nav.label'),
        },
        h(
          'div',
          { className: 'mlwt-nav-head' },
          h('h2', { className: 'mlwt-nav-title' }, t('nav.title')),
          h('span', { className: 'mlwt-nav-count' }, t('nav.methods', { count: methods.length })),
        ),
        h(
          'button',
          {
            type: 'button',
            className: 'mlwt-overview-row',
            'aria-current': selectedMethodId === null ? 'true' : undefined,
            onClick: onSelectOverview,
          },
          h(Icon, { name: 'overview', size: 16, className: 'mlwt-tree-type' }),
          h('span', { className: 'mlwt-tree-title' }, t('nav.overview')),
        ),
        h('div', { className: 'mlwt-nav-divider', 'aria-hidden': true }),
        roots.length === 0
          ? h('p', { className: 'mlwt-empty' }, t('nav.empty'))
          : h(
              'ul',
              { className: 'mlwt-tree-list' },
              roots.map((root) => renderMethod(root, [root.id])),
            ),
      )
    }

    function ChangeCard({
      t,
      change,
      items,
      methodsById,
      canOpenFile,
      onOpenSource,
      expanded,
      onToggle,
      expandedExperiments,
      onToggleExperiment,
      current,
    }) {
      const bodyId = `mlwt-change-content-${change.id}`
      const names = methodNames(change.methods, methodsById)
      const reviewBadges = reviewBadgeNodes(t, [
        ['review.preApprovalShort', change.pre_approval_review],
        ['review.finalizationShort', change.finalization_review],
      ])
      const allowed = transitionLabel(change)

      return h(
        'article',
        {
          className: `mlwt-record-card mlwt-change-card mlwt-tone-${statusTone(change.status)}`,
        },
        h(
          'button',
          {
            type: 'button',
            className: 'mlwt-record-summary',
            'aria-expanded': expanded,
            'aria-controls': expanded ? bodyId : undefined,
            onClick: onToggle,
          },
          h(
            'span',
            { className: 'mlwt-summary-main' },
            h(
              'span',
              { className: 'mlwt-summary-title-row' },
              h('span', { className: 'mlwt-summary-title' }, change.title),
              current
                ? h(Badge, {
                    icon: 'change',
                    label: t('changes.current'),
                    className: 'mlwt-inline-badge',
                  })
                : null,
              h(StatusBadge, { status: change.status }),
            ),
            h('span', { className: 'mlwt-id mlwt-block' }, change.id),
            names.length > 0
              ? h(
                  'span',
                  { className: 'mlwt-summary-meta' },
                  h('span', { className: 'mlwt-fact-label' }, t('methods.label')),
                  names.map((name, index) =>
                    h(
                      'span',
                      { key: `${name}-${index}`, className: 'mlwt-chip' },
                      name,
                    ),
                  ),
                )
              : null,
            h(
              'span',
              { className: 'mlwt-summary-meta' },
              reviewBadges.length > 0 ? h('span', { className: 'mlwt-badges' }, reviewBadges) : null,
              h(
                'span',
                { className: 'mlwt-meta' },
                t('changes.experimentCount', { count: items.length }),
              ),
            ),
          ),
          h(Icon, { name: 'chevron', size: 16, className: 'mlwt-summary-chevron' }),
        ),
        expanded
          ? h(
              'div',
              { id: bodyId, className: 'mlwt-card-body' },
              h(ReviewFact, {
                label: t('review.preApproval'),
                review: change.pre_approval_review,
              }),
              h(ReviewFact, {
                label: t('review.finalization'),
                review: change.finalization_review,
              }),
              h(Fact, {
                label: t('versions.active'),
              }, change.active_version ?? t('none')),
              h(
                'div',
                { className: 'mlwt-card-section' },
                h(
                  'h4',
                  { className: 'mlwt-subheading' },
                  h(Icon, { name: 'change', size: 14 }),
                  t('versions.title'),
                ),
                (change.versions ?? []).length === 0
                  ? h('p', { className: 'mlwt-empty' }, t('versions.empty'))
                  : (change.versions ?? []).map((version) =>
                      h(
                        'div',
                        { key: version.id, className: 'mlwt-meta' },
                        h(
                          'span',
                          { className: 'mlwt-inline-badge' },
                          version.id,
                        ),
                        ' ',
                        h(StatusBadge, { status: version.state }),
                        ' ',
                        t('versions.changeClass'),
                        ' ',
                        version.change_class,
                        ' · ',
                        version.summary,
                      ),
                    ),
              ),
              change.versions_path
                ? h(
                    Fact,
                    { label: t('versions.manifest') },
                    h(SourceLink, {
                      t,
                      path: change.versions_path,
                      canOpen: canOpenFile(change.versions_path),
                      onOpen: onOpenSource,
                    }),
                  )
                : null,
              h(LatestChange, { label: t('latest.change'), record: change }),
              change.report
                ? h(
                    Fact,
                    { label: t('changes.report') },
                    h(SourceLink, {
                      t,
                      path: change.report,
                      canOpen: canOpenFile(change.report),
                      onOpen: onOpenSource,
                    }),
                  )
                : null,
              h(Notes, { title: t('notes.title'), notes: change.structural_notes }),
              h(
                'div',
                { className: 'mlwt-card-section' },
                h(
                  'h4',
                  { className: 'mlwt-subheading' },
                  h(Icon, { name: 'experiment', size: 14 }),
                  t('experiments.title'),
                ),
                items.length === 0
                  ? h('p', { className: 'mlwt-empty' }, t('experiments.empty'))
                  : items.map(({ brief, record }) => {
                      const itemId = record?.id ?? brief?.id
                      const expansionId = `${change.id}__${itemId}`
                      return h(ExperimentItem, {
                        key: expansionId,
                        t,
                        brief,
                        record,
                        methodsById,
                        canOpenFile,
                        onOpenSource,
                        expansionId,
                        expanded: expandedExperiments.has(expansionId),
                        onToggle: () => onToggleExperiment(expansionId),
                      })
                    }),
              ),
              h(
                'div',
                { className: 'mlwt-card-section' },
                h(
                  'h4',
                  { className: 'mlwt-subheading' },
                  h(Icon, { name: 'change', size: 14 }),
                  t('history.title'),
                ),
                h(StatusTimeline, { t, history: change.status_history }),
                h(DefinitionGrid, {
                  rows: [
                    [
                      t('source.label'),
                      h(SourceLink, {
                        t,
                        path: change.path,
                        canOpen: canOpenFile(change.path),
                        onOpen: onOpenSource,
                      }),
                    ],
                    [t('transitions.label'), allowed ?? t('transitions.none')],
                  ],
                }),
              ),
            )
          : null,
      )
    }

    function ExperimentItem({
      t,
      brief,
      record,
      methodsById,
      canOpenFile,
      onOpenSource,
      expansionId,
      expanded,
      onToggle,
    }) {
      const itemId = record?.id ?? brief?.id ?? ''
      const title = record?.title ?? brief?.title ?? itemId
      const bodyId = `mlwt-experiment-content-${expansionId}`
      const reviewBadges = record
        ? reviewBadgeNodes(t, [
            ['review.designShort', record.design_review],
            ['review.codeShort', record.code_review],
          ])
        : []
      const allowed = record ? transitionLabel(record) : null
      const names = methodNames(record?.methods, methodsById)

      return h(
        'article',
        {
          className: cx(
            'mlwt-experiment',
            record ? `mlwt-tone-${statusTone(record.status)}` : 'mlwt-tone-quiet',
          ),
        },
        h(
          'button',
          {
            type: 'button',
            className: 'mlwt-experiment-summary',
            'aria-expanded': expanded,
            'aria-controls': expanded ? bodyId : undefined,
            onClick: onToggle,
          },
          h(
            'span',
            { className: 'mlwt-summary-main' },
            h(
              'span',
              { className: 'mlwt-summary-title-row' },
              h('span', { className: 'mlwt-experiment-title' }, title),
              record !== null
                ? h(StatusBadge, { status: record.status })
                : h(Badge, {
                    icon: 'brief',
                    label: t('experiments.briefBadge'),
                    className: 'mlwt-inline-badge',
                  }),
              record !== null
                ? h(Badge, {
                    icon: 'experiment',
                    label: t('experiments.recordBadge'),
                    className: 'mlwt-inline-badge',
                  })
                : null,
            ),
            h('span', { className: 'mlwt-id mlwt-block' }, itemId),
            reviewBadges.length > 0
              ? h('span', { className: 'mlwt-badges' }, reviewBadges)
              : null,
          ),
          h(Icon, { name: 'chevron', size: 16, className: 'mlwt-summary-chevron' }),
        ),
        expanded
          ? h(
              'div',
              { id: bodyId, className: 'mlwt-experiment-body' },
              brief && record === null
                ? h(
                    React.Fragment,
                    null,
                    h('p', { className: 'mlwt-empty' }, t('experiments.noRecord')),
                    h(Fact, { label: t('brief.question') }, brief.question),
                    h(Fact, { label: t('brief.expected') }, brief.expected_evidence),
                    h(
                      Fact,
                      { label: t('claims.brief') },
                      (brief.claims ?? []).join(', '),
                    ),
                  )
                : null,
              record !== null
                ? h(
                    React.Fragment,
                    null,
                    h(ReviewFact, { label: t('review.design'), review: record.design_review }),
                    h(ReviewFact, { label: t('review.code'), review: record.code_review }),
                    h(LatestChange, { label: t('latest.change'), record }),
                    h(Notes, { title: t('notes.title'), notes: record.structural_notes }),
                    h(DefinitionGrid, {
                      rows: [
                        names.length > 0
                          ? [t('experiments.methods'), names.join(', ')]
                          : null,
                        record.claims?.length
                          ? [t('claims.record'), record.claims.join(', ')]
                          : null,
                        brief?.claims?.length
                          ? [t('claims.brief'), brief.claims.join(', ')]
                          : null,
                        record.run_command
                          ? [
                              t('commands.run'),
                              h('code', { className: 'mlwt-code' }, record.run_command),
                            ]
                          : null,
                        record.analysis_command
                          ? [
                              t('commands.analysis'),
                              h('code', { className: 'mlwt-code' }, record.analysis_command),
                            ]
                          : null,
                        record.report_manifest
                          ? [
                              t('manifest.label'),
                              h(SourceLink, {
                                t,
                                path: record.report_manifest,
                                canOpen: canOpenFile(record.report_manifest),
                                onOpen: onOpenSource,
                              }),
                            ]
                          : null,
                        [
                          t('source.label'),
                          h(SourceLink, {
                            t,
                            path: record.path,
                            canOpen: canOpenFile(record.path),
                            onOpen: onOpenSource,
                          }),
                        ],
                        [t('transitions.label'), allowed ?? t('transitions.none')],
                        brief
                          ? [t('brief.question'), brief.question]
                          : null,
                        brief
                          ? [t('brief.expected'), brief.expected_evidence]
                          : null,
                      ].filter(Boolean),
                    }),
                    h(StatusTimeline, { t, history: record.status_history }),
                  )
                : null,
            )
          : null,
      )
    }

    function ClaimItem({ t, claim, canOpenFile, onOpenSource }) {
      return h(
        'article',
        { className: 'mlwt-claim' },
        h('h4', { className: 'mlwt-claim-statement' }, claim.statement),
        h('p', { className: 'mlwt-id' }, claim.id),
        h(
          'div',
          { className: 'mlwt-badges' },
          h(StatusBadge, { status: claim.status }),
          h(EvidenceBadge, { evidence: claim.evidence }),
        ),
        h(
          'p',
          { className: 'mlwt-claim-source' },
          h('span', { className: 'mlwt-fact-label' }, t('source.label')),
          ' ',
          h(SourceLink, {
            t,
            path: claim.path,
            canOpen: canOpenFile(claim.path),
            onOpen: onOpenSource,
          }),
        ),
      )
    }

    function FileGroup({ t, title, icon, empty, rows }) {
      return h(
        'section',
        { className: 'mlwt-file-group' },
        h(
          'h3',
          { className: 'mlwt-file-group-title' },
          h(Icon, { name: icon, size: 14 }),
          title,
        ),
        rows.length === 0
          ? h('p', { className: 'mlwt-empty' }, empty)
          : h('div', { className: 'mlwt-file-list' }, rows),
      )
    }

    function RelationRow({ t, label, methods, methodsById, onSelectMethod }) {
      if (methods.length === 0) return null
      return h(
        'div',
        { className: 'mlwt-relation-row' },
        h('span', { className: 'mlwt-fact-label' }, label),
        methods.map((methodId) => {
          const method = methodsById.get(methodId)
          return h(
            'button',
            {
              key: methodId,
              type: 'button',
              className: 'mlwt-chip-button',
              onClick: () => onSelectMethod(methodId),
            },
            method?.title ?? methodId,
          )
        }),
      )
    }

    function MethodDetail({
      t,
      method,
      methodsById,
      parents,
      changeById,
      scope,
      canOpenFile,
      onOpenSource,
      onSelectMethod,
      expandedChanges,
      onToggleChange,
      expandedExperiments,
      onToggleExperiment,
    }) {
      const current =
        method.current_change !== null
          ? changeById.get(method.current_change) ?? null
          : null
      const implementation = Array.isArray(method.implementation)
        ? method.implementation
        : []
      const viewPaths = Array.isArray(method.current_view_paths)
        ? method.current_view_paths
        : []
      const composed = (method.composed_of ?? []).filter((methodId) =>
        methodsById.has(methodId),
      )
      const usedBy = (parents.get(method.id) ?? []).filter((methodId) =>
        methodsById.has(methodId),
      )
      const implementationRows = implementation.map((reference) =>
        h(
          'div',
          { key: reference.path, className: 'mlwt-file-row' },
          h(SourceLink, {
            t,
            path: reference.path,
            canOpen: canOpenFile(reference.path),
            onOpen: onOpenSource,
          }),
          reference.symbols?.length > 0
            ? h(
                'span',
                { className: 'mlwt-symbols' },
                reference.symbols.join(', '),
              )
            : null,
        ),
      )
      const viewRows = viewPaths.map((path) =>
        h(
          'div',
          { key: path, className: 'mlwt-file-row' },
          h(SourceLink, {
            t,
            path,
            canOpen: canOpenFile(path),
            onOpen: onOpenSource,
          }),
        ),
      )

      return h(
        React.Fragment,
        null,
        h(
          'div',
          { className: 'mlwt-detail-meta' },
          h(Badge, {
            icon: method.kind === 'component' ? 'component' : 'method',
            label: humanStatus(method.kind),
          }),
          h('span', { className: 'mlwt-id' }, method.id),
        ),
        current !== null
          ? h(
              Fact,
              { label: t('method.currentChange') },
              current.title,
              ' ',
              h(StatusBadge, { status: current.status }),
            )
          : h('p', { className: 'mlwt-empty' }, t('method.noCurrent')),
        composed.length > 0 || usedBy.length > 0
          ? h(
              'div',
              { className: 'mlwt-relations' },
              h(RelationRow, {
                t,
                label: t('method.composedOf'),
                methods: composed,
                methodsById,
                onSelectMethod,
              }),
              h(RelationRow, {
                t,
                label: t('method.usedBy'),
                methods: usedBy,
                methodsById,
                onSelectMethod,
              }),
            )
          : null,
        h(FileGroup, {
          t,
          title: t('method.implementation'),
          icon: 'file',
          empty: t('method.noImplementation'),
          rows: implementationRows,
        }),
        h(FileGroup, {
          t,
          title: t('method.viewFiles'),
          icon: 'file',
          empty: t('method.noViewFiles'),
          rows: viewRows,
        }),
        h(
          'section',
          { className: 'mlwt-section' },
          h(
            'h3',
            { className: 'mlwt-section-title' },
            h(Icon, { name: 'change', size: 16 }),
            t('changes.title'),
          ),
          scope.totalChanges === 0
            ? h('p', { className: 'mlwt-empty' }, t('changes.empty'))
            : scope.changes.length === 0 && scope.hasQuery
              ? h('p', { className: 'mlwt-empty' }, t('changes.filterNoMatch'))
              : scope.changes.map(({ change, items }) =>
                  h(ChangeCard, {
                    key: change.id,
                    t,
                    change,
                    items,
                    methodsById,
                    canOpenFile,
                    onOpenSource,
                    expanded: expandedChanges.has(change.id),
                    onToggle: () => onToggleChange(change.id),
                    expandedExperiments,
                    onToggleExperiment,
                    current: method.current_change === change.id,
                  }),
                ),
        ),
        h(
          'section',
          { className: 'mlwt-section' },
          h(
            'h3',
            { className: 'mlwt-section-title' },
            h(Icon, { name: 'claim', size: 16 }),
            t('claims.title'),
          ),
          scope.totalClaims === 0
            ? h('p', { className: 'mlwt-empty' }, t('claims.empty'))
            : scope.claims.length === 0 && scope.hasQuery
              ? h('p', { className: 'mlwt-empty' }, t('claims.noneMatch'))
              : scope.claims.map((claim) =>
                  h(ClaimItem, {
                    key: claim.id,
                    t,
                    claim,
                    canOpenFile,
                    onOpenSource,
                  }),
                ),
        ),
      )
    }

    function SummaryTile({ icon, label, value }) {
      return h(
        'div',
        { className: 'mlwt-tile' },
        h('span', { className: 'mlwt-tile-icon' }, h(Icon, { name: icon, size: 18 })),
        h('span', { className: 'mlwt-tile-value' }, value),
        h('span', { className: 'mlwt-tile-label' }, label),
      )
    }

    function StatusCounts({ t, label, records }) {
      const counts = statusCounts(records)
      if (counts.length === 0) return null
      return h(
        'div',
        { className: 'mlwt-status-group' },
        h('span', { className: 'mlwt-fact-label' }, label),
        h(
          'div',
          { className: 'mlwt-badges' },
          counts.map(({ status, count }) => {
            const tone = statusTone(status)
            return h(Badge, {
              key: status,
              tone,
              icon: toneIcon(tone),
              label: `${humanStatus(status)} · ${count}`,
            })
          }),
        ),
      )
    }

    function Overview({
      t,
      view,
      scope,
      methodsById,
      canOpenFile,
      onOpenSource,
      expandedChanges,
      onToggleChange,
      expandedExperiments,
      onToggleExperiment,
    }) {
      return h(
        React.Fragment,
        null,
        h(
          'section',
          { className: 'mlwt-overview-summary' },
          h('h3', { className: 'mlwt-section-title' }, t('overview.totals')),
          h(
            'div',
            { className: 'mlwt-tile-grid' },
            h(SummaryTile, {
              icon: 'method',
              label: t('overview.methods'),
              value: view.methods.length,
            }),
            h(SummaryTile, {
              icon: 'change',
              label: t('overview.changesByStatus'),
              value: view.changes.length,
            }),
            h(SummaryTile, {
              icon: 'experiment',
              label: t('overview.experimentsByStatus'),
              value: view.experiments.length,
            }),
            h(SummaryTile, {
              icon: 'claim',
              label: t('claims.title'),
              value: view.claims.length,
            }),
          ),
        ),
        view.changes.length > 0 || view.experiments.length > 0
          ? h(
              'section',
              { className: 'mlwt-overview-status' },
              h('h3', { className: 'mlwt-section-title' }, t('overview.status')),
              h(StatusCounts, {
                t,
                label: t('overview.changesByStatus'),
                records: view.changes,
              }),
              h(StatusCounts, {
                t,
                label: t('overview.experimentsByStatus'),
                records: view.experiments,
              }),
            )
          : null,
        view.project_context
          ? h(
              'p',
              { className: 'mlwt-project-context' },
              h('span', { className: 'mlwt-fact-label' }, t('overview.projectContext')),
              ' ',
              h(SourceLink, {
                t,
                path: view.project_context.path,
                canOpen: canOpenFile(view.project_context.path),
                onOpen: onOpenSource,
              }),
            )
          : null,
        h(
          'section',
          { className: 'mlwt-section' },
          h(
            'h3',
            { className: 'mlwt-section-title' },
            h(Icon, { name: 'change', size: 16 }),
            t('changes.title'),
          ),
          scope.totalChanges === 0
            ? h('p', { className: 'mlwt-empty' }, t('overview.noChanges'))
            : scope.changes.length === 0 && scope.hasQuery
              ? h('p', { className: 'mlwt-empty' }, t('changes.filterNoMatch'))
              : scope.changes.map(({ change, items }) =>
                  h(ChangeCard, {
                    key: change.id,
                    t,
                    change,
                    items,
                    methodsById,
                    canOpenFile,
                    onOpenSource,
                    expanded: expandedChanges.has(change.id),
                    onToggle: () => onToggleChange(change.id),
                    expandedExperiments,
                    onToggleExperiment,
                    current: false,
                  }),
                ),
        ),
      )
    }

    function RecordFilter({ t, query, onChange, liveText }) {
      return h(
        'div',
        { className: 'mlwt-filter' },
        h('label', { htmlFor: 'mlwt-record-filter' }, t('filter.label')),
        h(
          'div',
          { className: 'mlwt-search' },
          h(Icon, { name: 'search', size: 14 }),
          h('input', {
            id: 'mlwt-record-filter',
            className: 'mlwt-input',
            type: 'search',
            value: query,
            placeholder: t('filter.placeholder'),
            onChange: (event) => onChange(event.currentTarget.value),
          }),
        ),
        h(
          'p',
          { className: 'mlwt-meta', role: 'status', 'aria-live': 'polite' },
          liveText,
        ),
      )
    }

    function ErrorCard({ t, error, loading, onRetry }) {
      return h(
        'div',
        { className: 'mlwt-banner mlwt-banner-error', role: 'alert' },
        h('h2', { className: 'mlwt-banner-title' }, t('error.title')),
        h('p', { className: 'mlwt-banner-text' }, describeError(error, t)),
        error?.key === 'reader' && error.message
          ? h('pre', { className: 'mlwt-diagnostic' }, error.message)
          : null,
        h(
          'button',
          {
            className: 'mlwt-button',
            type: 'button',
            onClick: onRetry,
            disabled: loading,
          },
          loading ? t('refresh.busy') : t('error.retry'),
        ),
      )
    }

    function StaleBanner({ t, error, fetchedAt, loading, onRetry }) {
      return h(
        'div',
        { className: 'mlwt-banner', role: 'alert' },
        h('h2', { className: 'mlwt-banner-title' }, t('stale.title')),
        h(
          'p',
          { className: 'mlwt-banner-text' },
          t('stale.body', { time: formatDate(fetchedAt) }),
        ),
        error?.key === 'reader' && error.message
          ? h('pre', { className: 'mlwt-diagnostic' }, error.message)
          : h('p', { className: 'mlwt-banner-text' }, describeError(error, t)),
        h(
          'button',
          {
            className: 'mlwt-button',
            type: 'button',
            onClick: onRetry,
            disabled: loading,
          },
          loading ? t('refresh.busy') : t('error.retry'),
        ),
      )
    }

    // __PAGE__

    function WorkflowPage({ t }) {
      const [view, setView] = useState(null)
      const [repository, setRepository] = useState(null)
      const [fetchedAt, setFetchedAt] = useState(null)
      const [loading, setLoading] = useState(true)
      const [error, setError] = useState(null)
      const [stale, setStale] = useState(false)
      const [query, setQuery] = useState('')
      const [selectedMethodId, setSelectedMethodId] = useState(null)
      const [expandedTree, setExpandedTree] = useState(() => new Set())
      const [expandedChanges, setExpandedChanges] = useState(() => new Set())
      const [expandedExperiments, setExpandedExperiments] = useState(() => new Set())
      const [sourceTarget, setSourceTarget] = useState(null)
      const [sourceState, setSourceState] = useState({
        status: 'idle',
        content: '',
        error: null,
      })
      const [notice, setNotice] = useState(null)
      const [navOpen, setNavOpen] = useState(true)
      const [compact, setCompact] = useState(false)
      const [focusDetailTick, setFocusDetailTick] = useState(0)
      const [sourceReloadNonce, setSourceReloadNonce] = useState(0)
      const [workspaceChoices, setWorkspaceChoices] = useState(null)
      const [selectedWorkspaceId, setSelectedWorkspaceId] = useState(() =>
        chatPeekPendingWorkspace(),
      )

      const controllerRef = useRef(null)
      const inFlightWorkspaceRef = useRef(null)
      const mountedRef = useRef(true)
      const sequenceRef = useRef(0)
      const hasViewRef = useRef(false)
      const lastSuccessRef = useRef(0)
      const openerRef = useRef(null)
      const restoreSourceFocusRef = useRef(false)
      const previousSourceRef = useRef(null)
      const sourceHeadingRef = useRef(null)
      const detailRef = useRef(null)
      const detailHeadingRef = useRef(null)
      const containerRef = useRef(null)
      const savedSourceScrollRef = useRef(0)
      const focusDetailOnSourceCloseRef = useRef(false)
      const lastSourceTargetRef = useRef(null)
      const ancestorSelectionRef = useRef(null)
      const autoOpenKeyRef = useRef(null)
      const workspaceIdRef = useRef(selectedWorkspaceId)

      useEffect(() => {
        mountedRef.current = true
        chatClearPendingWorkspace()
        return () => {
          mountedRef.current = false
          sequenceRef.current += 1
          const controller = controllerRef.current
          controllerRef.current = null
          controller?.abort()
        }
      }, [])

      useEffect(() => {
        const node = containerRef.current
        if (node === null) return
        const update = () => {
          setCompact(node.getBoundingClientRect().width < COMPACT_WIDTH)
        }
        update()
        if (typeof ResizeObserver === 'undefined') {
          window.addEventListener('resize', update)
          return () => window.removeEventListener('resize', update)
        }
        const observer = new ResizeObserver(update)
        observer.observe(node)
        return () => observer.disconnect()
      }, [])

      useEffect(() => {
        if (focusDetailTick === 0) return
        const heading = detailHeadingRef.current
        if (heading !== null) heading.focus()
      }, [focusDetailTick])

      const refresh = useCallback(async (options = {}) => {
        const workspaceId =
          options.workspaceId !== undefined
            ? options.workspaceId
            : workspaceIdRef.current
        const requestKey = workspaceId ?? ''
        if (controllerRef.current !== null) {
          if (inFlightWorkspaceRef.current === requestKey && options.reset !== true) {
            return
          }
          controllerRef.current.abort()
          controllerRef.current = null
          inFlightWorkspaceRef.current = null
        }
        const controller = new AbortController()
        controllerRef.current = controller
        inFlightWorkspaceRef.current = requestKey
        workspaceIdRef.current = workspaceId
        sequenceRef.current += 1
        const sequence = sequenceRef.current
        if (mountedRef.current) setLoading(true)

        try {
          const url =
            workspaceId === null
              ? API_PATH
              : `${API_PATH}?${new URLSearchParams({ workspace: workspaceId })}`
          const { response, body } = await fetchJson(url, controller.signal)
          if (!response.ok) {
            const failure = classifyFailure(response, body)
            throw makeUiError(failure.key, failure.message)
          }
          if (
            body === null ||
            typeof body !== 'object' ||
            body.view === null ||
            typeof body.view !== 'object' ||
            body.view.schema_version !== SCHEMA_VERSION
          ) {
            throw makeUiError('schema')
          }
          if (!mountedRef.current || sequenceRef.current !== sequence) return
          setView(body.view)
          setRepository(typeof body.repository === 'string' ? body.repository : null)
          setFetchedAt(typeof body.fetched_at === 'string' ? body.fetched_at : null)
          setError(null)
          setStale(false)
          setNotice(null)
          hasViewRef.current = true
          lastSuccessRef.current = Date.now()
        } catch (cause) {
          if (cause?.name === 'AbortError') return
          if (!mountedRef.current || sequenceRef.current !== sequence) return
          setError({
            key: cause?.workflowKey ?? 'network',
            message: cause instanceof Error ? cause.message : String(cause),
          })
          setStale(hasViewRef.current)
        } finally {
          if (controllerRef.current === controller) {
            controllerRef.current = null
            inFlightWorkspaceRef.current = null
          }
          if (mountedRef.current && sequenceRef.current === sequence) setLoading(false)
        }
      }, [])

      useEffect(() => {
        void refresh()
      }, [refresh])

      useEffect(() => {
        const handle = (event) => {
          const workspaceId = event?.detail?.workspaceId ?? null
          chatTakePendingWorkspace()
          if (workspaceId === selectedWorkspaceId && workspaceIdRef.current === workspaceId) {
            return
          }
          setSelectedWorkspaceId(workspaceId)
          workspaceIdRef.current = workspaceId
          void refresh({ workspaceId, reset: true })
        }
        window.addEventListener('mlwf-request-workspace', handle)
        return () => window.removeEventListener('mlwf-request-workspace', handle)
      }, [refresh, selectedWorkspaceId])

      useEffect(() => {
        const controller = new AbortController()
        let cancelled = false
        void (async () => {
          try {
            const { response, body } = await fetchJson(
              WORKSPACES_PATH,
              controller.signal,
            )
            if (
              cancelled ||
              !mountedRef.current ||
              !response.ok ||
              body === null ||
              typeof body !== 'object'
            ) {
              return
            }
            const workspaces = Array.isArray(body.workspaces)
              ? body.workspaces.filter(
                  (workspace) =>
                    typeof workspace?.workspace_id === 'string' &&
                    workspace.workspace_id !== '' &&
                    typeof workspace?.title === 'string',
                )
              : []
            setWorkspaceChoices({
              configured: {
                repository:
                  typeof body.configured?.repository === 'string'
                    ? body.configured.repository
                    : '',
                available: body.configured?.available !== false,
              },
              workspaces,
            })
          } catch {
            // The configured repository remains usable without the selector.
          }
        })()
        return () => {
          cancelled = true
          controller.abort()
        }
      }, [])

      useEffect(() => {
        const maybeRefresh = () => {
          if (document.visibilityState !== 'visible') return
          if (!hasViewRef.current) return
          if (Date.now() - lastSuccessRef.current < 30_000) return
          void refresh()
        }
        window.addEventListener('focus', maybeRefresh)
        document.addEventListener('visibilitychange', maybeRefresh)
        return () => {
          window.removeEventListener('focus', maybeRefresh)
          document.removeEventListener('visibilitychange', maybeRefresh)
        }
      }, [refresh])

      const methodsById = useMemo(
        () => new Map((view?.methods ?? []).map((method) => [method.id, method])),
        [view],
      )
      const changeById = useMemo(
        () => new Map((view?.changes ?? []).map((change) => [change.id, change])),
        [view],
      )
      const parents = useMemo(
        () => methodParentsOf(view?.methods ?? []),
        [view],
      )
      const experimentsByChange = useMemo(() => {
        const result = new Map()
        for (const experiment of view?.experiments ?? []) {
          const records = result.get(experiment.change) ?? []
          records.push(experiment)
          result.set(experiment.change, records)
        }
        return result
      }, [view])
      const sourcePaths = useMemo(
        () => new Set(view?.source_paths ?? []),
        [view],
      )
      const scope = useMemo(
        () =>
          view === null
            ? null
            : buildScope({
                view,
                selectedMethodId,
                query,
                methodsById,
                experimentsByChange,
              }),
        [view, selectedMethodId, query, methodsById, experimentsByChange],
      )
      const selectedMethod = scope?.method ?? null
      const effectiveSelectedMethodId = selectedMethod?.id ?? null
      const filterKey = JSON.stringify([effectiveSelectedMethodId, query])

      useEffect(() => {
        if (ancestorSelectionRef.current === effectiveSelectedMethodId) return
        ancestorSelectionRef.current = effectiveSelectedMethodId
        if (effectiveSelectedMethodId === null) return
        const keys = ancestorOccurrenceKeys(effectiveSelectedMethodId, parents)
        if (keys.length === 0) return
        setExpandedTree((previous) => {
          let changed = false
          const next = new Set(previous)
          for (const key of keys) {
            if (!next.has(key)) {
              next.add(key)
              changed = true
            }
          }
          return changed ? next : previous
        })
      }, [effectiveSelectedMethodId, parents])

      useEffect(() => {
        if (scope === null || autoOpenKeyRef.current === filterKey) return
        autoOpenKeyRef.current = filterKey
        if (scope.autoOpenIds.length === 0) return
        setExpandedChanges((previous) => {
          let changed = false
          const next = new Set(previous)
          for (const changeId of scope.autoOpenIds) {
            if (!next.has(changeId)) {
              next.add(changeId)
              changed = true
            }
          }
          return changed ? next : previous
        })
      }, [scope, filterKey])

      useEffect(() => {
        if (!view) return
        if (selectedMethodId !== null && !methodsById.has(selectedMethodId)) {
          const hadSource = sourceTarget !== null
          setSelectedMethodId(null)
          setSourceTarget(null)
          setExpandedChanges(new Set())
          setExpandedExperiments(new Set())
          setNotice('notice.selectionGone')
          restoreSourceFocusRef.current = false
          focusDetailOnSourceCloseRef.current = hadSource
          lastSourceTargetRef.current = null
          return
        }
        if (sourceTarget === null) {
          lastSourceTargetRef.current = null
          return
        }
        if (!sourcePaths.has(sourceTarget)) {
          setSourceTarget(null)
          setNotice('notice.sourceGone')
          restoreSourceFocusRef.current = false
          focusDetailOnSourceCloseRef.current = true
          lastSourceTargetRef.current = null
          return
        }

        const isReload = lastSourceTargetRef.current === sourceTarget
        lastSourceTargetRef.current = sourceTarget
        const controller = new AbortController()
        let cancelled = false
        setSourceState((previous) => ({
          status: 'loading',
          content: isReload ? previous.content : '',
          error: null,
        }))
        void (async () => {
          try {
            const sourceQuery = new URLSearchParams({ path: sourceTarget })
            if (selectedWorkspaceId !== null) {
              sourceQuery.set('workspace', selectedWorkspaceId)
            }
            const { response, body } = await fetchJson(
              `${SOURCE_PATH}?${sourceQuery}`,
              controller.signal,
            )
            if (cancelled) return
            if (!response.ok) {
              setSourceState((previous) => ({
                status: 'error',
                content: previous.content,
                error: classifyFailure(response, body),
              }))
              return
            }
            if (typeof body?.path !== 'string' || typeof body?.content !== 'string') {
              setSourceState((previous) => ({
                status: 'error',
                content: previous.content,
                error: { key: 'host', message: '' },
              }))
              return
            }
            setSourceState({
              status: 'ready',
              content: body.content,
              error: null,
            })
          } catch (cause) {
            if (cancelled || cause?.name === 'AbortError') return
            setSourceState((previous) => ({
              status: 'error',
              content: previous.content,
              error: {
                key: cause?.workflowKey ?? 'network',
                message: cause instanceof Error ? cause.message : String(cause),
              },
            }))
          }
        })()
        return () => {
          cancelled = true
          controller.abort()
        }
      }, [
        view,
        selectedMethodId,
        sourceTarget,
        methodsById,
        sourcePaths,
        sourceReloadNonce,
        selectedWorkspaceId,
      ])

      useEffect(() => {
        if (sourceReloadNonce === 0) return
        const heading = sourceHeadingRef.current
        if (heading !== null) heading.focus({ preventScroll: true })
      }, [sourceReloadNonce])

      useEffect(() => {
        const previous = previousSourceRef.current
        previousSourceRef.current = sourceTarget
        if (sourceTarget !== null) {
          if (previous !== sourceTarget) {
            const heading = sourceHeadingRef.current
            const detail = detailRef.current
            if (detail !== null) detail.scrollTop = 0
            if (heading !== null) heading.focus({ preventScroll: true })
          }
          return
        }
        if (restoreSourceFocusRef.current) {
          restoreSourceFocusRef.current = false
          const opener = openerRef.current
          if (opener?.isConnected) {
            opener.focus()
            const detail = detailRef.current
            if (detail !== null) detail.scrollTop = savedSourceScrollRef.current
          } else if (detailHeadingRef.current !== null) {
            detailHeadingRef.current.focus()
          }
          return
        }
        if (focusDetailOnSourceCloseRef.current) {
          focusDetailOnSourceCloseRef.current = false
          const heading = detailHeadingRef.current
          if (heading !== null) heading.focus()
        }
      }, [sourceTarget])

      useEffect(() => {
        const detail = detailRef.current
        if (detail !== null) detail.scrollTop = 0
      }, [effectiveSelectedMethodId])

      function selectMethod(methodId, options = {}) {
        const shouldFocusDetail = options.focusDetail === true || compact
        if (sourceTarget !== null && detailRef.current !== null) {
          detailRef.current.scrollTop = 0
        }
        if (selectedMethodId === methodId) {
          if (sourceTarget !== null) {
            setSourceTarget(null)
            setNotice(null)
            restoreSourceFocusRef.current = false
            focusDetailOnSourceCloseRef.current = false
          }
          if (compact) setNavOpen(false)
          if (shouldFocusDetail) setFocusDetailTick((tick) => tick + 1)
          return
        }
        const method = methodsById.get(methodId)
        setSelectedMethodId(methodId)
        setSourceTarget(null)
        setExpandedChanges(
          new Set(method?.current_change ? [method.current_change] : []),
        )
        setExpandedExperiments(new Set())
        setNotice(null)
        restoreSourceFocusRef.current = false
        focusDetailOnSourceCloseRef.current = false
        if (compact) setNavOpen(false)
        if (shouldFocusDetail) setFocusDetailTick((tick) => tick + 1)
      }

      function selectOverview() {
        if (sourceTarget !== null && detailRef.current !== null) {
          detailRef.current.scrollTop = 0
        }
        if (selectedMethodId === null) {
          if (sourceTarget !== null) {
            setSourceTarget(null)
            setNotice(null)
          }
          if (compact) {
            setNavOpen(false)
            setFocusDetailTick((tick) => tick + 1)
          }
          return
        }
        setSelectedMethodId(null)
        setSourceTarget(null)
        setExpandedChanges(new Set())
        setExpandedExperiments(new Set())
        setNotice(null)
        restoreSourceFocusRef.current = false
        focusDetailOnSourceCloseRef.current = false
        if (compact) {
          setNavOpen(false)
          setFocusDetailTick((tick) => tick + 1)
        }
      }

      function switchWorkspace(value) {
        const workspaceId = value === '' ? null : value
        if (workspaceId === selectedWorkspaceId) return
        setSelectedWorkspaceId(workspaceId)
        workspaceIdRef.current = workspaceId
        setView(null)
        setRepository(null)
        setFetchedAt(null)
        setError(null)
        setStale(false)
        setQuery('')
        setSelectedMethodId(null)
        setExpandedTree(new Set())
        setExpandedChanges(new Set())
        setExpandedExperiments(new Set())
        setSourceTarget(null)
        setSourceState({ status: 'idle', content: '', error: null })
        setNotice(null)
        setNavOpen(true)
        hasViewRef.current = false
        lastSuccessRef.current = 0
        lastSourceTargetRef.current = null
        previousSourceRef.current = null
        ancestorSelectionRef.current = null
        autoOpenKeyRef.current = null
        restoreSourceFocusRef.current = false
        focusDetailOnSourceCloseRef.current = false
        void refresh({ workspaceId, reset: true })
      }

      function toggleTree(key) {
        setExpandedTree((previous) => {
          const next = new Set(previous)
          if (next.has(key)) next.delete(key)
          else next.add(key)
          return next
        })
      }

      function toggleChange(changeId) {
        setExpandedChanges((previous) => {
          const next = new Set(previous)
          if (next.has(changeId)) next.delete(changeId)
          else next.add(changeId)
          return next
        })
      }

      function toggleExperiment(itemId) {
        setExpandedExperiments((previous) => {
          const next = new Set(previous)
          if (next.has(itemId)) next.delete(itemId)
          else next.add(itemId)
          return next
        })
      }

      function openSource(path, opener) {
        if (!sourcePaths.has(path)) return
        openerRef.current = opener ?? null
        savedSourceScrollRef.current = detailRef.current?.scrollTop ?? 0
        if (detailRef.current !== null) detailRef.current.scrollTop = 0
        restoreSourceFocusRef.current = false
        focusDetailOnSourceCloseRef.current = false
        setNotice(null)
        setSourceState({ status: 'loading', content: '', error: null })
        setSourceTarget(path)
      }

      function backFromSource() {
        restoreSourceFocusRef.current = true
        focusDetailOnSourceCloseRef.current = false
        setSourceTarget(null)
      }

      function canOpenFile(path) {
        return sourcePaths.has(path)
      }

      let filterLiveText = ''
      if (scope !== null) {
        if (!scope.hasQuery) {
          filterLiveText =
            selectedMethod !== null ? t('filter.allMethod') : t('filter.all')
        } else if (selectedMethod !== null) {
          filterLiveText = t('filter.changesAndClaims', {
            shown: scope.changes.length,
            total: scope.totalChanges,
            claims: scope.claims.length,
            totalClaims: scope.totalClaims,
          })
        } else {
          filterLiveText = t('filter.changes', {
            shown: scope.changes.length,
            total: scope.totalChanges,
          })
        }
      }

      const selectionAnnouncement =
        selectedMethod !== null
          ? t('announce.method', { name: selectedMethod.title })
          : t('announce.overview')
      const showWorkspacePicker =
        workspaceChoices !== null && workspaceChoices.workspaces.length > 0

      return h(
        'section',
        {
          className: 'mlwt-page',
          'aria-label': t('page.label'),
          'aria-busy': loading,
          ref: containerRef,
        },
        h('style', null, STYLES),
        h(
          'div',
          { className: 'mlwt-shell' },
          h(
            'header',
            { className: 'mlwt-header' },
            h(
              'div',
              { className: 'mlwt-heading' },
              h('h1', { className: 'mlwt-title' }, t('page.title')),
              h('p', { className: 'mlwt-subtitle' }, t('page.description')),
              repository
                ? h('p', { className: 'mlwt-repo' }, t('repository', { name: repository }))
                : null,
            ),
            h(
              'div',
              { className: 'mlwt-actions' },
              showWorkspacePicker
                ? h(
                    'label',
                    { className: 'mlwt-workspace' },
                    h(
                      'span',
                      { className: 'mlwt-workspace-label' },
                      t('workspace.label'),
                    ),
                    h(
                      'select',
                      {
                        className: 'mlwt-select',
                        value: selectedWorkspaceId ?? '',
                        'aria-label': t('workspace.label'),
                        onChange: (event) =>
                          switchWorkspace(event.currentTarget.value),
                      },
                      h(
                        'option',
                        { value: '' },
                        `${t('workspace.configured', {
                          name: workspaceChoices.configured.repository,
                        })}${workspaceChoices.configured.available === false
                          ? ` (${t('workspace.unavailable')})`
                          : ''}`,
                      ),
                      workspaceChoices.workspaces.map((workspace) =>
                        h(
                          'option',
                          {
                            key: workspace.workspace_id,
                            value: workspace.workspace_id,
                            disabled: workspace.available === false,
                          },
                          workspace.available === false
                            ? `${workspace.title} (${t('workspace.unavailable')})`
                            : workspace.title,
                        ),
                      ),
                    ),
                  )
                : null,
              h('span', { className: 'mlwt-badge' }, t('readonly')),
              h(
                'span',
                { className: 'mlwt-meta' },
                fetchedAt
                  ? t('loaded.at', { time: formatDate(fetchedAt) })
                  : t('loaded.never'),
              ),
              h(
                'button',
                {
                  className: 'mlwt-button mlwt-refresh',
                  type: 'button',
                  onClick: () => {
                    void refresh()
                  },
                  disabled: loading,
                },
                h(Icon, { name: 'refresh', size: 14 }),
                loading ? t('refresh.busy') : t('refresh.action'),
              ),
            ),
          ),
          view && error && stale
            ? h(StaleBanner, {
                t,
                error,
                fetchedAt,
                loading,
                onRetry: () => {
                  void refresh()
                },
              })
            : null,
          h(
            'p',
            {
              className: notice ? 'mlwt-notice' : 'mlwt-sr-only',
              role: 'status',
            },
            notice ? t(notice) : '',
          ),
          h(
            'p',
            {
              className: 'mlwt-sr-only',
              role: 'status',
              'aria-live': 'polite',
            },
            view ? selectionAnnouncement : '',
          ),
          !view && loading
            ? h('p', { className: 'mlwt-empty', role: 'status' }, t('loading'))
            : null,
          !view && !loading && error
            ? h(ErrorCard, {
                t,
                error,
                loading,
                onRetry: () => {
                  void refresh()
                },
              })
            : null,
          view
            ? h(
                React.Fragment,
                null,
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'mlwt-mobile-toggle',
                    'aria-expanded': navOpen,
                    'aria-controls': 'mlwt-method-nav',
                    onClick: () => setNavOpen((open) => !open),
                  },
                  h(Icon, {
                    name: 'chevron',
                    size: 14,
                    className: navOpen ? 'mlwt-chevron-open' : '',
                  }),
                  navOpen ? t('nav.hide') : t('nav.show'),
                ),
                h(
                  'div',
                  { className: 'mlwt-layout' },
                  h(MethodTree, {
                    t,
                    methods: view.methods,
                    methodsById,
                    parents,
                    changeById,
                    selectedMethodId: effectiveSelectedMethodId,
                    expanded: expandedTree,
                    navOpen,
                    onToggle: toggleTree,
                    onSelectMethod: selectMethod,
                    onSelectOverview: selectOverview,
                  }),
                  h(
                    'section',
                    { className: 'mlwt-detail', ref: detailRef },
                    sourceTarget !== null
                      ? h(SourcePane, {
                          t,
                          sourcePath: sourceTarget,
                          sourceState,
                          contextLabel:
                            selectedMethod !== null
                              ? selectedMethod.title
                              : t('overview.title'),
                          onBack: backFromSource,
                          onRetry: () =>
                            setSourceReloadNonce((nonce) => nonce + 1),
                          headingRef: sourceHeadingRef,
                        })
                      : null,
                    h(
                      'div',
                      {
                        className: 'mlwt-detail-record',
                        hidden: sourceTarget !== null,
                      },
                      h(
                        'header',
                        { className: 'mlwt-detail-head' },
                        h(
                          'h2',
                          {
                            className: 'mlwt-detail-title',
                            tabIndex: -1,
                            ref: detailHeadingRef,
                          },
                          selectedMethod !== null
                            ? selectedMethod.title
                            : t('overview.title'),
                        ),
                        h(
                          'p',
                          { className: 'mlwt-subtitle' },
                          selectedMethod !== null
                            ? t('method.description')
                            : t('overview.description'),
                        ),
                      ),
                      h(RecordFilter, {
                        t,
                        query,
                        onChange: setQuery,
                        liveText: filterLiveText,
                      }),
                      selectedMethod !== null
                        ? h(MethodDetail, {
                            t,
                            method: selectedMethod,
                            methodsById,
                            parents,
                            changeById,
                            scope,
                            canOpenFile,
                            onOpenSource: openSource,
                            onSelectMethod: (methodId) =>
                              selectMethod(methodId, { focusDetail: true }),
                            expandedChanges,
                            onToggleChange: toggleChange,
                            expandedExperiments,
                            onToggleExperiment: toggleExperiment,
                          })
                        : h(Overview, {
                            t,
                            view,
                            scope,
                            methodsById,
                            canOpenFile,
                            onOpenSource: openSource,
                            expandedChanges,
                            onToggleChange: toggleChange,
                            expandedExperiments,
                            onToggleExperiment: toggleExperiment,
                          }),
                    ),
                  ),
                ),
              )
            : null,
        ),
      )
    }

    /* ---------- Versioned workflow in chat ---------- */

    const CHAT_TAB_ID = '@local/mlproject-workflow-tracker/workflow'
    const CHAT_TAB_KIND = 'mlproject-workflow'
    let chatPendingWorkspaceId = null
    let chatPendingSessionId = null

    function chatRequestWorkspace(workspaceId, sessionId = null) {
      chatPendingWorkspaceId = typeof workspaceId === 'string' && workspaceId !== ''
        ? workspaceId
        : null
      chatPendingSessionId = typeof sessionId === 'string' && sessionId !== ''
        ? sessionId
        : null
      if (typeof window !== 'undefined') {
        window.dispatchEvent(
          new CustomEvent('mlwf-request-workspace', {
            detail: {
              workspaceId: chatPendingWorkspaceId,
              sessionId: chatPendingSessionId,
            },
          }),
        )
      }
    }

    function chatTakePendingWorkspace() {
      const workspaceId = chatPendingWorkspaceId
      chatPendingWorkspaceId = null
      return workspaceId
    }

    function chatPeekPendingWorkspace() {
      return chatPendingWorkspaceId
    }

    function chatClearPendingWorkspace() {
      chatPendingWorkspaceId = null
    }

    function chatTakePendingSession() {
      const sessionId = chatPendingSessionId
      chatPendingSessionId = null
      return sessionId
    }

    function chatPeekPendingSession() {
      return chatPendingSessionId
    }

    function chatClearPendingSession() {
      chatPendingSessionId = null
    }

    const CHAT_STYLES = "\n.mlwf-root {\n  --success: var(--dsw-alias-state-success-primary);\n  --warn: var(--dsw-alias-state-warn-primary);\n  --error: var(--dsw-alias-state-error-primary);\n  --idle: var(--dsw-alias-state-idle-primary);\n  --info: var(--dsw-alias-brand-primary);\n  --success-bg: color-mix(in srgb, var(--success) 11%, transparent);\n  --warn-bg: color-mix(in srgb, var(--warn) 12%, transparent);\n  --error-bg: color-mix(in srgb, var(--error) 11%, transparent);\n  --idle-bg: color-mix(in srgb, var(--idle) 12%, transparent);\n  --info-bg: color-mix(in srgb, var(--info) 12%, transparent);\n  --cta-bg: var(--dsw-alias-brand-primary);\n  --cta-label: var(--dsw-alias-bg-base);\n  --focus-ring: var(--dsw-alias-brand-primary);\n  --mono: ui-monospace, SFMono-Regular, Consolas, \"Liberation Mono\", Menlo, monospace;\n  --sans: -apple-system, BlinkMacSystemFont, \"Segoe UI\", \"Helvetica Neue\", Arial, sans-serif;\n  --shadow-card: none;\n  --shadow-pop: 0 20px 60px color-mix(in srgb, var(--dsw-alias-label-primary) 18%, transparent);\n  --side-fill: var(--dsw-specific-sidebar-fill);\n  --chat-fill: var(--dsw-alias-bg-base);\n  --rail-fill: var(--dsw-alias-bg-base);\n  --page-bg: var(--dsw-alias-bg-base);\n  --page-glow: transparent;\n  --user-bubble: var(--dsw-alias-bg-layer-2);\n  --composer-fill: var(--dsw-alias-bg-layer-1);\n  --input-border: var(--dsw-alias-border-l2);\n  --avatar-fill: var(--dsw-alias-bg-layer-2);\n  color: var(--dsw-alias-label-primary);\n  font-family: var(--sans);\n  font-size: 13px;\n  line-height: 1.5;\n}\n.mlwf-root *{ box-sizing: border-box; }\n.mlwf-root button{ font: inherit; color: inherit; }\n.mlwf-root button, .mlwf-root [role=\"button\"]{ -webkit-tap-highlight-color: transparent; }\n.mlwf-root button:focus-visible, .mlwf-root [tabindex]:focus-visible{\n      outline: 2px solid var(--focus-ring);\n      outline-offset: 2px;\n    }\n.mlwf-root .icon{ flex: 0 0 auto; display: block; }\n.mlwf-root .mono{ font-family: var(--mono); font-size: 0.93em; letter-spacing: -0.01em; }\n.mlwf-root .muted{ color: var(--dsw-alias-label-secondary); }\n.mlwf-root .tertiary{ color: var(--dsw-alias-label-tertiary); }\n.mlwf-root .sr-only{\n      position: absolute;\n      width: 1px;\n      height: 1px;\n      padding: 0;\n      margin: -1px;\n      overflow: hidden;\n      clip: rect(0, 0, 0, 0);\n      white-space: nowrap;\n      border: 0;\n    }\n.mlwf-root .mock-page{\n      width: 100%;\n      max-width: 1500px;\n      margin: 0 auto;\n      padding: 18px clamp(16px, 2.5vw, 32px) 42px;\n    }\n.mlwf-root .mock-top{\n      display: flex;\n      flex-wrap: wrap;\n      align-items: center;\n      justify-content: space-between;\n      gap: 14px 22px;\n      margin-bottom: 8px;\n    }\n.mlwf-root .brand-lockup{ display: flex; align-items: center; gap: 11px; min-width: 0; }\n.mlwf-root .brand-mark{\n      display: grid;\n      place-items: center;\n      width: 36px;\n      height: 36px;\n      border: 1px solid var(--dsw-alias-border-l2);\n      border-radius: 12px;\n      background: var(--dsw-alias-bg-layer-1);\n      color: var(--dsw-alias-label-primary);\n      box-shadow: 0 8px 22px rgba(0, 0, 0, 0.12);\n    }\n.mlwf-root .brand-copy{ display: flex; flex-direction: column; gap: 1px; min-width: 0; }\n.mlwf-root .brand-title{ display: inline-flex; flex-wrap: wrap; align-items: center; gap: 8px; font-size: 14px; font-weight: 600; }\n.mlwf-root .brand-sub{ color: var(--dsw-alias-label-secondary); font-size: 12px; }\n.mlwf-root .mock-pill{\n      display: inline-flex;\n      align-items: center;\n      padding: 1px 7px;\n      border: 1px solid var(--dsw-alias-border-l1);\n      border-radius: 999px;\n      background: var(--dsw-alias-bg-layer-1);\n      color: var(--dsw-alias-label-secondary);\n      font-size: 10.5px;\n      font-weight: 500;\n      letter-spacing: 0.02em;\n    }\n.mlwf-root .top-controls{ display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }\n.mlwf-root .concept-switch{\n      display: flex;\n      gap: 2px;\n      padding: 3px;\n      border: 1px solid var(--dsw-alias-border-l1);\n      border-radius: 11px;\n      background: var(--dsw-alias-bg-layer-1);\n    }\n.mlwf-root .concept-btn{\n      display: inline-flex;\n      align-items: center;\n      gap: 6px;\n      padding: 6px 9px;\n      border: 0;\n      border-radius: 8px;\n      background: transparent;\n      color: var(--dsw-alias-label-secondary);\n      font-size: 12px;\n      line-height: 1.35;\n      white-space: nowrap;\n      cursor: pointer;\n    }\n.mlwf-root .concept-btn.is-active{\n      background: var(--dsw-alias-bg-layer-2);\n      color: var(--dsw-alias-label-primary);\n      box-shadow: inset 0 0 0 1px var(--dsw-alias-border-l1);\n    }\n.mlwf-root .concept-letter{\n      display: inline-grid;\n      place-items: center;\n      width: 17px;\n      height: 17px;\n      border-radius: 5px;\n      background: var(--dsw-alias-bg-layer-2);\n      color: var(--dsw-alias-label-secondary);\n      font-size: 10px;\n      font-weight: 700;\n    }\n.mlwf-root .concept-btn.is-active .concept-letter{ background: var(--cta-bg); color: var(--cta-label); }\n.mlwf-root .control-btn{\n      display: inline-flex;\n      align-items: center;\n      gap: 6px;\n      height: 32px;\n      padding: 0 10px;\n      border: 1px solid var(--dsw-alias-border-l1);\n      border-radius: 9px;\n      background: transparent;\n      color: var(--dsw-alias-label-secondary);\n      font-size: 12px;\n      cursor: pointer;\n    }\n.mlwf-root .control-btn .icon{ color: currentColor; }\n.mlwf-root .concept-note{\n      display: flex;\n      flex-wrap: wrap;\n      align-items: center;\n      gap: 8px;\n      min-height: 22px;\n      margin: 4px 2px 16px;\n      color: var(--dsw-alias-label-secondary);\n      font-size: 12.5px;\n    }\n.mlwf-root .guardrail{\n      display: inline-flex;\n      align-items: center;\n      gap: 5px;\n      padding: 2px 7px;\n      border: 1px solid color-mix(in srgb, var(--warn) 28%, transparent);\n      border-radius: 999px;\n      background: var(--warn-bg);\n      color: var(--dsw-alias-label-primary);\n      font-size: 10.5px;\n      white-space: nowrap;\n    }\n.mlwf-root .guardrail .icon{ color: var(--warn); }\n.mlwf-root .app-shell{\n      display: grid;\n      grid-template-columns: 52px minmax(0, 1fr) 380px;\n      width: 100%;\n      height: clamp(640px, calc(100vh - 172px), 870px);\n      margin: 0 auto;\n      overflow: hidden;\n      border: 1px solid var(--dsw-alias-border-l2);\n      border-radius: 20px;\n      background: var(--chat-fill);\n      box-shadow: var(--shadow-card);\n    }\n.mlwf-root .rail{\n      display: flex;\n      flex-direction: column;\n      align-items: center;\n      gap: 7px;\n      padding: 12px 0;\n      border-right: 1px solid var(--dsw-alias-border-l1);\n      background: var(--rail-fill);\n    }\n.mlwf-root .rail-logo{\n      display: grid;\n      place-items: center;\n      width: 30px;\n      height: 30px;\n      margin-bottom: 2px;\n      border: 1px solid var(--dsw-alias-border-l1);\n      border-radius: 10px;\n      background: var(--dsw-alias-bg-layer-1);\n      color: var(--dsw-alias-label-primary);\n    }\n.mlwf-root .rail-rule{ width: 23px; height: 1px; margin: 5px 0; background: var(--dsw-alias-border-l1); }\n.mlwf-root .rail-item{\n      display: grid;\n      place-items: center;\n      width: 32px;\n      height: 32px;\n      border-radius: 9px;\n      color: var(--dsw-alias-label-tertiary);\n    }\n.mlwf-root .rail-item.is-active{ background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); }\n.mlwf-root .rail-avatar{\n      display: grid;\n      place-items: center;\n      width: 26px;\n      height: 26px;\n      margin-top: auto;\n      border: 1px solid var(--dsw-alias-border-l2);\n      border-radius: 50%;\n      background: var(--dsw-alias-bg-layer-2);\n      color: var(--dsw-alias-label-secondary);\n      font-size: 10px;\n      font-weight: 600;\n    }\n.mlwf-root .chat{\n      display: flex;\n      flex-direction: column;\n      min-width: 0;\n      min-height: 0;\n      background: var(--chat-fill);\n    }\n.mlwf-root .chat-head{\n      display: flex;\n      align-items: center;\n      justify-content: space-between;\n      gap: 12px;\n      padding: 14px 26px;\n      border-bottom: 1px solid var(--dsw-alias-border-l1);\n    }\n.mlwf-root .chat-head-copy{ min-width: 0; }\n.mlwf-root .chat-title{ overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 13.5px; font-weight: 600; }\n.mlwf-root .chat-sub{\n      display: flex;\n      align-items: center;\n      gap: 5px;\n      margin-top: 2px;\n      overflow: hidden;\n      color: var(--dsw-alias-label-tertiary);\n      font-size: 11.5px;\n      text-overflow: ellipsis;\n      white-space: nowrap;\n    }\n.mlwf-root .chat-head-actions{ display: flex; align-items: center; gap: 7px; flex: 0 0 auto; }\n.mlwf-root .chat-scroll{\n      display: flex;\n      flex: 1;\n      flex-direction: column;\n      gap: 18px;\n      overflow: auto;\n      padding: 26px 32px 14px;\n      scrollbar-color: var(--dsw-alias-border-l2) transparent;\n    }\n.mlwf-root .chat-scroll::-webkit-scrollbar, .mlwf-root .side-scroll::-webkit-scrollbar{ width: 8px; }\n.mlwf-root .chat-scroll::-webkit-scrollbar-thumb, .mlwf-root .side-scroll::-webkit-scrollbar-thumb{\n      border: 2px solid transparent;\n      border-radius: 999px;\n      background: var(--dsw-alias-border-l2);\n      background-clip: content-box;\n    }\n.mlwf-root .msg-user{ display: flex; flex-direction: column; align-items: flex-end; align-self: flex-end; gap: 5px; max-width: min(580px, 82%); }\n.mlwf-root .msg-label{ color: var(--dsw-alias-label-tertiary); font-size: 10.5px; font-weight: 600; letter-spacing: 0.07em; text-transform: uppercase; }\n.mlwf-root .user-bubble{\n      padding: 10px 14px;\n      border: 1px solid var(--dsw-alias-border-l1);\n      border-radius: 16px 16px 6px 16px;\n      background: var(--user-bubble);\n      color: var(--dsw-alias-label-primary);\n      font-size: 13.5px;\n      line-height: 1.55;\n    }\n.mlwf-root .msg-assistant{ display: grid; grid-template-columns: 30px minmax(0, 1fr); gap: 11px; align-items: start; }\n.mlwf-root .assistant-avatar{\n      display: grid;\n      place-items: center;\n      width: 28px;\n      height: 28px;\n      border: 1px solid var(--dsw-alias-border-l1);\n      border-radius: 9px;\n      background: var(--avatar-fill);\n      color: var(--dsw-alias-label-primary);\n    }\n.mlwf-root .assistant-copy{ min-width: 0; }\n.mlwf-root .assistant-name{ margin-bottom: 4px; color: var(--dsw-alias-label-tertiary); font-size: 10.5px; font-weight: 600; letter-spacing: 0.07em; text-transform: uppercase; }\n.mlwf-root .assistant-text{ max-width: 760px; }\n.mlwf-root .assistant-text p{ margin: 0 0 10px; font-size: 13.5px; line-height: 1.65; }\n.mlwf-root .assistant-text p:last-child{ margin-bottom: 0; }\n.mlwf-root .assistant-text strong{ font-weight: 600; }\n.mlwf-root .turn-tail{ display: flex; flex-direction: column; gap: 12px; margin-left: 41px; min-width: 0; }\n.mlwf-root .composer-wrap{\n      padding: 12px 26px 16px;\n      border-top: 1px solid var(--dsw-alias-border-l1);\n      background: var(--chat-fill);\n    }\n.mlwf-root .composer{\n      display: flex;\n      align-items: center;\n      gap: 9px;\n      min-height: 44px;\n      padding: 7px 8px 7px 10px;\n      border: 1px solid var(--input-border);\n      border-radius: 15px;\n      background: var(--composer-fill);\n    }\n.mlwf-root .composer-plus{\n      display: grid;\n      place-items: center;\n      width: 26px;\n      height: 26px;\n      border-radius: 8px;\n      color: var(--dsw-alias-label-tertiary);\n    }\n.mlwf-root .composer-placeholder{ flex: 1; color: var(--dsw-alias-label-tertiary); font-size: 12.5px; }\n.mlwf-root .send-btn{\n      display: grid;\n      place-items: center;\n      width: 28px;\n      height: 28px;\n      border: 0;\n      border-radius: 8px;\n      background: var(--cta-bg);\n      color: var(--cta-label);\n      opacity: 0.55;\n      cursor: default;\n    }\n.mlwf-root .composer-note{ margin-top: 6px; color: var(--dsw-alias-label-tertiary); font-size: 10.5px; text-align: center; }\n.mlwf-root .side{\n      display: flex;\n      flex-direction: column;\n      min-width: 0;\n      min-height: 0;\n      border-left: 1px solid var(--dsw-alias-border-l1);\n      background: var(--side-fill);\n    }\n.mlwf-root .side-head{\n      display: flex;\n      align-items: center;\n      justify-content: space-between;\n      gap: 8px;\n      height: 51px;\n      padding: 0 13px;\n      border-bottom: 1px solid var(--dsw-alias-border-l1);\n    }\n.mlwf-root .side-tab{\n      display: inline-flex;\n      align-items: center;\n      gap: 7px;\n      padding: 5px 8px;\n      border: 1px solid var(--dsw-alias-border-l1);\n      border-radius: 8px;\n      background: var(--dsw-alias-bg-layer-1);\n      color: var(--dsw-alias-label-primary);\n      font-size: 12px;\n      font-weight: 600;\n      outline-offset: 2px;\n    }\n.mlwf-root .side-tab > .icon{ color: var(--dsw-alias-label-secondary); }\n.mlwf-root .tab-count{\n      display: inline-grid;\n      place-items: center;\n      min-width: 17px;\n      height: 17px;\n      padding: 0 5px;\n      border-radius: 999px;\n      background: var(--warn-bg);\n      color: var(--warn);\n      font-size: 10.5px;\n      font-weight: 650;\n      line-height: 1;\n    }\n.mlwf-root .icon-btn{\n      display: grid;\n      place-items: center;\n      width: 28px;\n      height: 28px;\n      border: 0;\n      border-radius: 8px;\n      background: transparent;\n      color: var(--dsw-alias-label-secondary);\n      cursor: pointer;\n    }\n.mlwf-root .side-scroll{\n      display: flex;\n      flex: 1;\n      flex-direction: column;\n      gap: 18px;\n      overflow: auto;\n      padding: 16px 14px 24px;\n      scrollbar-color: var(--dsw-alias-border-l2) transparent;\n    }\n.mlwf-root .side-section{ min-width: 0; }\n.mlwf-root .section-label{\n      display: flex;\n      align-items: center;\n      gap: 6px;\n      margin: 0 0 8px;\n      color: var(--dsw-alias-label-secondary);\n      font-size: 10.5px;\n      font-weight: 650;\n      letter-spacing: 0.085em;\n      line-height: 1.4;\n      text-transform: uppercase;\n    }\n.mlwf-root .section-label .section-count{\n      display: inline-grid;\n      place-items: center;\n      min-width: 15px;\n      height: 15px;\n      border-radius: 999px;\n      background: var(--warn-bg);\n      color: var(--warn);\n      font-size: 9.5px;\n      letter-spacing: 0;\n    }\n.mlwf-root .side-card{\n      min-width: 0;\n      padding: 12px;\n      border: 1px solid var(--dsw-alias-border-l1);\n      border-radius: 14px;\n      background: var(--dsw-alias-bg-layer-1);\n    }\n.mlwf-root .side-card + .side-card{ margin-top: 8px; }\n.mlwf-root .side-card.gate{ border-color: color-mix(in srgb, var(--warn) 32%, var(--dsw-alias-border-l1)); }\n.mlwf-root .side-card.approved{ border-color: color-mix(in srgb, var(--success) 28%, var(--dsw-alias-border-l1)); }\n.mlwf-root .review-gate-card{ margin-top: 17px; }\n.mlwf-root .gate-head{ display: flex; align-items: flex-start; gap: 10px; }\n.mlwf-root .gate-icon{\n      display: grid;\n      flex: 0 0 auto;\n      place-items: center;\n      width: 33px;\n      height: 33px;\n      border-radius: 10px;\n      background: var(--warn-bg);\n      color: var(--warn);\n    }\n.mlwf-root .gate-icon.success{ background: var(--success-bg); color: var(--success); }\n.mlwf-root .gate-copy{ min-width: 0; }\n.mlwf-root .gate-kicker{ color: var(--dsw-alias-label-secondary); font-size: 10.5px; font-weight: 650; letter-spacing: 0.075em; text-transform: uppercase; }\n.mlwf-root .gate-title{ margin-top: 1px; font-size: 13.5px; font-weight: 600; line-height: 1.4; }\n.mlwf-root .gate-meta{ margin-top: 3px; color: var(--dsw-alias-label-secondary); font-size: 11.5px; line-height: 1.45; overflow-wrap: anywhere; }\n.mlwf-root .side-copy{ margin: 10px 0 0; color: var(--dsw-alias-label-secondary); font-size: 12.5px; line-height: 1.55; }\n.mlwf-root .small-copy{ margin: 6px 0 0; color: var(--dsw-alias-label-secondary); font-size: 11.5px; line-height: 1.5; }\n.mlwf-root .chip-row{ display: flex; flex-wrap: wrap; align-items: center; gap: 5px; margin-top: 10px; }\n.mlwf-root .badge{\n      --tone: var(--idle);\n      display: inline-flex;\n      align-items: center;\n      gap: 4px;\n      max-width: 100%;\n      padding: 2px 7px;\n      border: 1px solid color-mix(in srgb, var(--tone) 30%, transparent);\n      border-radius: 999px;\n      background: color-mix(in srgb, var(--tone) 11%, transparent);\n      color: var(--dsw-alias-label-primary);\n      font-size: 10.5px;\n      font-weight: 500;\n      line-height: 1.55;\n      white-space: nowrap;\n    }\n.mlwf-root .badge .icon{ color: var(--tone); }\n.mlwf-root .badge-success{ --tone: var(--success); }\n.mlwf-root .badge-warn{ --tone: var(--warn); }\n.mlwf-root .badge-info{ --tone: var(--info); }\n.mlwf-root .badge-idle{ --tone: var(--idle); }\n.mlwf-root .badge-error{ --tone: var(--error); }\n.mlwf-root .actions{ display: flex; flex-wrap: wrap; align-items: center; gap: 7px; margin-top: 12px; }\n.mlwf-root .btn{\n      display: inline-flex;\n      align-items: center;\n      justify-content: center;\n      gap: 6px;\n      height: 31px;\n      padding: 0 10px;\n      border: 1px solid transparent;\n      border-radius: 8px;\n      font-size: 12px;\n      font-weight: 550;\n      line-height: 1;\n      white-space: nowrap;\n      cursor: pointer;\n    }\n.mlwf-root .btn .icon{ color: currentColor; }\n.mlwf-root .btn-primary{ background: var(--cta-bg); color: var(--cta-label); }\n.mlwf-root .btn-secondary{ border-color: var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); }\n.mlwf-root .btn-ghost{ border-color: transparent; background: transparent; color: var(--dsw-alias-label-secondary); }\n.mlwf-root .btn[disabled]{ opacity: 0.44; cursor: default; }\n.mlwf-root .btn-gate{\n      border-color: color-mix(in srgb, var(--warn) 30%, transparent);\n      background: color-mix(in srgb, var(--warn) 11%, transparent);\n      color: var(--dsw-alias-label-primary);\n    }\n.mlwf-root .btn-gate .icon{ color: var(--warn); }\n.mlwf-root .text-btn{\n      display: inline-flex;\n      align-items: center;\n      gap: 4px;\n      padding: 0;\n      border: 0;\n      background: transparent;\n      color: var(--dsw-alias-label-secondary);\n      font-size: 11.5px;\n      line-height: 1.4;\n      cursor: pointer;\n    }\n.mlwf-root .text-btn:hover{ color: var(--dsw-alias-label-primary); }\n.mlwf-root .link-row{ display: flex; flex-wrap: wrap; align-items: center; gap: 12px; margin-top: 10px; }\n.mlwf-root .object-row{ display: flex; align-items: flex-start; gap: 10px; min-width: 0; }\n.mlwf-root .object-icon{\n      display: grid;\n      flex: 0 0 auto;\n      place-items: center;\n      width: 31px;\n      height: 31px;\n      border: 1px solid var(--dsw-alias-border-l1);\n      border-radius: 10px;\n      background: var(--dsw-alias-bg-layer-2);\n      color: var(--dsw-alias-label-secondary);\n    }\n.mlwf-root .object-icon.method{ color: var(--info); background: var(--info-bg); border-color: color-mix(in srgb, var(--info) 24%, transparent); }\n.mlwf-root .object-main{ min-width: 0; }\n.mlwf-root .object-title{ color: var(--dsw-alias-label-primary); font-size: 12.5px; font-weight: 600; line-height: 1.45; overflow-wrap: anywhere; }\n.mlwf-root .object-meta{ display: flex; flex-wrap: wrap; align-items: center; gap: 5px; margin-top: 4px; color: var(--dsw-alias-label-secondary); font-size: 10.5px; line-height: 1.4; }\n.mlwf-root .kind-pill{\n      padding: 0 5px;\n      border: 1px solid var(--dsw-alias-border-l1);\n      border-radius: 5px;\n      color: var(--dsw-alias-label-secondary);\n      font-size: 10px;\n      letter-spacing: 0.02em;\n    }\n.mlwf-root .side-card.compact{ padding: 10px; }\n.mlwf-root .side-card.compact .object-icon{ width: 28px; height: 28px; border-radius: 9px; }\n.mlwf-root .side-card.compact .object-title{ font-size: 12px; }\n.mlwf-root .working{\n      display: flex;\n      align-items: flex-start;\n      gap: 7px;\n      margin-top: 10px;\n      color: var(--dsw-alias-label-secondary);\n      font-size: 11.5px;\n      line-height: 1.5;\n      outline-offset: 3px;\n    }\n.mlwf-root .working .spinner{\n      flex: 0 0 auto;\n      width: 12px;\n      height: 12px;\n      margin-top: 2px;\n      border: 1.5px solid color-mix(in srgb, var(--info) 28%, transparent);\n      border-top-color: var(--info);\n      border-radius: 50%;\n      animation: mlwf-spin 0.9s linear infinite;\n    }\n.mlwf-root .working.is-done .icon{ color: var(--success); margin-top: 2px; }\n@keyframes mlwf-spin{ to { transform: rotate(360deg); } }\n.mlwf-root .attention-intro{ display: flex; align-items: flex-end; justify-content: space-between; gap: 10px; margin-bottom: 10px; }\n.mlwf-root .attention-intro .side-title{ font-size: 18px; }\n.mlwf-root .attention-intro .kicker{ margin-bottom: 2px; color: var(--dsw-alias-label-secondary); font-size: 10.5px; font-weight: 650; letter-spacing: 0.08em; text-transform: uppercase; }\n.mlwf-root .side-title{ margin: 0; font-size: 18px; font-weight: 600; letter-spacing: -0.015em; line-height: 1.25; }\n.mlwf-root .attention-intro .side-copy{ margin: 0; max-width: 230px; font-size: 11.5px; }\n.mlwf-root .verdict-strip{\n      display: flex;\n      align-items: center;\n      gap: 9px;\n      margin-top: 11px;\n      padding: 9px;\n      border: 1px solid var(--dsw-alias-border-l1);\n      border-radius: 11px;\n      background: var(--dsw-alias-bg-layer-2);\n    }\n.mlwf-root .verdict-seal{\n      display: grid;\n      flex: 0 0 auto;\n      place-items: center;\n      width: 28px;\n      height: 28px;\n      border-radius: 50%;\n      background: var(--success-bg);\n      color: var(--success);\n    }\n.mlwf-root .verdict-seal.warn{ background: var(--warn-bg); color: var(--warn); }\n.mlwf-root .verdict-strip.warn{\n      border-color: color-mix(in srgb, var(--warn) 24%, var(--dsw-alias-border-l1));\n      background: color-mix(in srgb, var(--warn-bg) 50%, var(--dsw-alias-bg-layer-2));\n    }\n.mlwf-root .verdict-name{ font-size: 11.5px; font-weight: 600; line-height: 1.35; }\n.mlwf-root .verdict-detail{ color: var(--dsw-alias-label-secondary); font-size: 10.5px; line-height: 1.4; }\n.mlwf-root .approved-card .gate-head{ align-items: center; }\n.mlwf-root .approved-copy{ margin: 9px 0 0; color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 1.5; }\n.mlwf-root .rail-card{ min-width: 0; padding: 12px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 14px; background: var(--dsw-alias-bg-layer-1); }\n.mlwf-root .rail-card-head{ display: flex; align-items: flex-start; justify-content: space-between; gap: 8px; }\n.mlwf-root .rail-card-kicker{ color: var(--dsw-alias-label-secondary); font-size: 10.5px; font-weight: 650; letter-spacing: 0.08em; text-transform: uppercase; }\n.mlwf-root .rail-card-title{ margin-top: 2px; font-size: 13px; font-weight: 600; line-height: 1.4; }\n.mlwf-root .stage-rail{ display: flex; flex-direction: column; gap: 0; margin: 14px 0 0; padding: 0; list-style: none; }\n.mlwf-root .stage-item{ position: relative; display: grid; grid-template-columns: 20px minmax(0, 1fr); column-gap: 9px; min-height: 37px; }\n.mlwf-root .stage-item::before{\n      content: \"\";\n      position: absolute;\n      top: 18px;\n      bottom: 0;\n      left: 9px;\n      width: 1px;\n      background: var(--dsw-alias-border-l2);\n    }\n.mlwf-root .stage-item:last-child::before{ display: none; }\n.mlwf-root .stage-dot{\n      position: relative;\n      z-index: 1;\n      display: grid;\n      place-items: center;\n      width: 19px;\n      height: 19px;\n      border: 1px solid var(--dsw-alias-border-l2);\n      border-radius: 50%;\n      background: var(--side-fill);\n      color: var(--dsw-alias-label-tertiary);\n    }\n.mlwf-root .stage-item.done .stage-dot{ border-color: color-mix(in srgb, var(--success) 40%, transparent); background: var(--success-bg); color: var(--success); }\n.mlwf-root .stage-item.current .stage-dot{ border-color: color-mix(in srgb, var(--warn) 60%, transparent); background: var(--warn-bg); color: var(--warn); box-shadow: 0 0 0 3px color-mix(in srgb, var(--warn) 10%, transparent); }\n.mlwf-root .stage-item.approved .stage-dot{ border-color: color-mix(in srgb, var(--success) 55%, transparent); background: var(--success-bg); color: var(--success); }\n.mlwf-root .stage-label{ padding-top: 1px; font-size: 12px; font-weight: 550; line-height: 1.4; }\n.mlwf-root .stage-note{ margin-top: 1px; color: var(--dsw-alias-label-tertiary); font-size: 10.5px; line-height: 1.35; }\n.mlwf-root .stage-item.current .stage-label{ color: var(--dsw-alias-label-primary); font-weight: 600; }\n.mlwf-root .stage-item.done .stage-label, .mlwf-root .stage-item.approved .stage-label{ color: var(--dsw-alias-label-secondary); }\n.mlwf-root .stage-next{ margin-top: 4px; padding-top: 12px; border-top: 1px solid var(--dsw-alias-border-l1); }\n.mlwf-root .stage-next p{ margin: 0; color: var(--dsw-alias-label-secondary); font-size: 11.5px; line-height: 1.5; }\n.mlwf-root .stage-rail-footnote{ margin: 12px 0 0; color: var(--dsw-alias-label-tertiary); font-size: 10.5px; line-height: 1.45; }\n.mlwf-root .workflow-card{\n      min-width: 0;\n      padding: 15px 17px 16px;\n      border: 1px solid var(--dsw-alias-border-l2);\n      border-radius: 16px;\n      background: var(--dsw-alias-bg-layer-1);\n      box-shadow: 0 10px 26px rgba(0, 0, 0, 0.10);\n    }\n.mlwf-root .workflow-card.decision{ border-color: color-mix(in srgb, var(--warn) 26%, var(--dsw-alias-border-l2)); }\n.mlwf-root .workflow-card.stage{ border-color: color-mix(in srgb, var(--info) 22%, var(--dsw-alias-border-l2)); }\n.mlwf-root .card-topline{ display: flex; align-items: center; justify-content: space-between; gap: 12px; }\n.mlwf-root .card-kicker{ display: inline-flex; align-items: center; gap: 6px; color: var(--dsw-alias-label-secondary); font-size: 10.5px; font-weight: 650; letter-spacing: 0.08em; text-transform: uppercase; }\n.mlwf-root .card-kicker .icon{ color: var(--dsw-alias-label-secondary); }\n.mlwf-root .not-now{ border: 0; background: transparent; color: var(--dsw-alias-label-secondary); font-size: 11.5px; cursor: pointer; padding: 2px 0; }\n.mlwf-root .not-now:hover{ color: var(--dsw-alias-label-primary); }\n.mlwf-root .card-title{ margin: 10px 0 0; color: var(--dsw-alias-label-primary); font-size: 15px; font-weight: 600; line-height: 1.4; letter-spacing: -0.01em; }\n.mlwf-root .card-copy{ margin: 5px 0 0; color: var(--dsw-alias-label-secondary); font-size: 12.5px; line-height: 1.6; }\n.mlwf-root .card-delta{ display: flex; align-items: center; gap: 6px; margin-top: 10px; color: var(--dsw-alias-label-secondary); font-size: 11.5px; line-height: 1.45; }\n.mlwf-root .card-delta .icon{ color: var(--success); }\n.mlwf-root .card-delta.warn .icon{ color: var(--warn); }\n.mlwf-root .card-footer{ display: flex; flex-wrap: wrap; align-items: center; gap: 9px 8px; margin-top: 13px; }\n.mlwf-root .card-footer .not-now{ margin-left: auto; }\n.mlwf-root .decision-verdict{\n      display: flex;\n      align-items: center;\n      gap: 10px;\n      margin-top: 11px;\n      padding: 10px 11px;\n      border: 1px solid var(--dsw-alias-border-l1);\n      border-radius: 11px;\n      background: var(--dsw-alias-bg-layer-2);\n    }\n.mlwf-root .decision-verdict .verdict-seal{ width: 30px; height: 30px; }\n.mlwf-root .decision-verdict.warn{\n      border-color: color-mix(in srgb, var(--warn) 24%, var(--dsw-alias-border-l1));\n      background: color-mix(in srgb, var(--warn-bg) 50%, var(--dsw-alias-bg-layer-2));\n    }\n.mlwf-root .decision-verdict-name{ font-size: 12px; font-weight: 600; line-height: 1.35; }\n.mlwf-root .decision-verdict-detail{ margin-top: 1px; color: var(--dsw-alias-label-secondary); font-size: 11px; line-height: 1.4; }\n.mlwf-root .decision-verdict .badge{ margin-left: auto; }\n.mlwf-root .stage-change{\n      display: inline-flex;\n      align-items: center;\n      gap: 6px;\n      margin-top: 10px;\n      padding: 4px 8px;\n      border: 1px solid color-mix(in srgb, var(--info) 22%, transparent);\n      border-radius: 7px;\n      background: var(--info-bg);\n      color: var(--dsw-alias-label-primary);\n      font-size: 10.5px;\n      line-height: 1.4;\n    }\n.mlwf-root .stage-change .icon{ color: var(--info); }\n.mlwf-root .card-working{ margin-top: 10px; padding-top: 10px; border-top: 1px solid var(--dsw-alias-border-l1); }\n.mlwf-root .changed-card{\n      min-width: 0;\n      padding: 10px 12px;\n      border: 1px solid var(--dsw-alias-border-l1);\n      border-radius: 13px;\n      background: color-mix(in srgb, var(--dsw-alias-bg-layer-1) 66%, transparent);\n    }\n.mlwf-root .changed-head{ display: flex; align-items: center; gap: 7px; color: var(--dsw-alias-label-secondary); font-size: 11.5px; }\n.mlwf-root .changed-head .count{ color: var(--dsw-alias-label-primary); font-weight: 550; }\n.mlwf-root .changed-head .add{ margin-left: auto; color: var(--success); font-variant-numeric: tabular-nums; }\n.mlwf-root .changed-head .del{ color: var(--error); font-variant-numeric: tabular-nums; }\n.mlwf-root .changed-list{ display: flex; flex-direction: column; gap: 5px; margin: 8px 0 0; padding: 0; list-style: none; }\n.mlwf-root .changed-row{ display: flex; align-items: center; gap: 7px; min-width: 0; color: var(--dsw-alias-label-secondary); font-size: 10.5px; }\n.mlwf-root .changed-row .icon{ color: var(--dsw-alias-label-tertiary); }\n.mlwf-root .changed-path{ min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-family: var(--mono); font-size: 10.5px; }\n.mlwf-root .changed-row .add{ margin-left: auto; color: var(--success); font-variant-numeric: tabular-nums; }\n.mlwf-root .changed-row .del{ color: var(--error); font-variant-numeric: tabular-nums; }\n.mlwf-root .detail-back{ display: inline-flex; align-items: center; gap: 3px; margin: 0 0 13px; padding: 0; border: 0; background: transparent; color: var(--dsw-alias-label-secondary); font-size: 11.5px; cursor: pointer; }\n.mlwf-root .detail-back:hover{ color: var(--dsw-alias-label-primary); }\n.mlwf-root .detail-kicker{ display: flex; align-items: center; gap: 6px; color: var(--dsw-alias-label-secondary); font-size: 10.5px; font-weight: 650; letter-spacing: 0.08em; text-transform: uppercase; }\n.mlwf-root .detail-kicker .icon{ color: var(--warn); }\n.mlwf-root .detail-title{ margin: 6px 0 0; color: var(--dsw-alias-label-primary); font-size: 18px; font-weight: 600; line-height: 1.3; letter-spacing: -0.015em; outline-offset: 3px; }\n.mlwf-root .detail-subtitle{ margin: 4px 0 0; color: var(--dsw-alias-label-secondary); font-size: 12.5px; line-height: 1.5; }\n.mlwf-root .review-verdict-card{\n      display: flex;\n      align-items: flex-start;\n      gap: 10px;\n      margin-top: 14px;\n      padding: 11px;\n      border: 1px solid color-mix(in srgb, var(--success) 25%, var(--dsw-alias-border-l1));\n      border-radius: 13px;\n      background: color-mix(in srgb, var(--success-bg) 55%, var(--dsw-alias-bg-layer-1));\n    }\n.mlwf-root .review-verdict-card .verdict-seal{ width: 30px; height: 30px; }\n.mlwf-root .review-verdict-card.recorded{\n      border-color: color-mix(in srgb, var(--warn) 26%, var(--dsw-alias-border-l1));\n      background: color-mix(in srgb, var(--warn-bg) 45%, var(--dsw-alias-bg-layer-1));\n    }\n.mlwf-root .review-verdict-main{ min-width: 0; }\n.mlwf-root .review-verdict-title{ font-size: 12.5px; font-weight: 600; line-height: 1.35; }\n.mlwf-root .review-verdict-meta{ margin-top: 2px; color: var(--dsw-alias-label-secondary); font-size: 10.5px; line-height: 1.45; }\n.mlwf-root .detail-section{ margin-top: 17px; }\n.mlwf-root .detail-section h3{ margin: 0 0 6px; color: var(--dsw-alias-label-secondary); font-size: 10.5px; font-weight: 650; letter-spacing: 0.08em; text-transform: uppercase; }\n.mlwf-root .detail-section p{ margin: 0; color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 1.6; }\n.mlwf-root .review-notes{ margin: 0; padding-left: 17px; color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 1.55; }\n.mlwf-root .review-notes li + li{ margin-top: 4px; }\n.mlwf-root .detail-meta-list{ display: flex; flex-direction: column; gap: 8px; margin: 0; }\n.mlwf-root .detail-meta-row{ display: grid; grid-template-columns: 78px minmax(0, 1fr); gap: 8px; font-size: 11.5px; line-height: 1.45; }\n.mlwf-root .detail-meta-row dt{ color: var(--dsw-alias-label-tertiary); }\n.mlwf-root .detail-meta-row dd{ margin: 0; color: var(--dsw-alias-label-secondary); overflow-wrap: anywhere; }\n.mlwf-root .detail-actions{ display: flex; flex-wrap: wrap; align-items: center; gap: 7px; margin-top: 16px; }\n.mlwf-root .modal-layer{\n      position: fixed;\n      inset: 0;\n      z-index: 100;\n      display: grid;\n      place-items: center;\n      padding: 20px;\n      background: rgba(4, 6, 10, 0.62);\n      backdrop-filter: blur(3px);\n    }\n.mlwf-root .dialog{\n      position: relative;\n      width: min(450px, 100%);\n      max-height: min(620px, calc(100vh - 40px));\n      overflow: auto;\n      padding: 22px;\n      border: 1px solid var(--dsw-alias-border-l2);\n      border-radius: 18px;\n      background: var(--dsw-alias-bg-layer-1);\n      color: var(--dsw-alias-label-primary);\n      box-shadow: var(--shadow-pop);\n    }\n.mlwf-root .dialog-close{ position: absolute; top: 13px; right: 13px; }\n.mlwf-root .dialog-icon{\n      display: grid;\n      place-items: center;\n      width: 42px;\n      height: 42px;\n      margin-bottom: 14px;\n      border: 1px solid color-mix(in srgb, var(--warn) 28%, transparent);\n      border-radius: 12px;\n      background: var(--warn-bg);\n      color: var(--warn);\n    }\n.mlwf-root .dialog-title{ margin: 0; font-size: 18px; font-weight: 600; line-height: 1.3; letter-spacing: -0.015em; }\n.mlwf-root .dialog-copy{ margin: 8px 0 0; color: var(--dsw-alias-label-secondary); font-size: 13px; line-height: 1.6; }\n.mlwf-root .dialog-review{ display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin-top: 14px; }\n.mlwf-root .dialog-note{ margin: 14px 0 0; padding-top: 13px; border-top: 1px solid var(--dsw-alias-border-l1); color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 1.55; }\n.mlwf-root .dialog-actions{ display: flex; justify-content: flex-end; flex-wrap: wrap; gap: 8px; margin-top: 18px; }\n.mlwf-root .dialog-footnote{ margin: 13px 0 0; color: var(--dsw-alias-label-tertiary); font-size: 10.5px; line-height: 1.45; }\n.mlwf-root .toast{\n      position: fixed;\n      bottom: 24px;\n      left: 50%;\n      z-index: 90;\n      max-width: min(520px, calc(100vw - 32px));\n      padding: 10px 14px;\n      border: 1px solid var(--dsw-alias-border-l2);\n      border-radius: 11px;\n      background: var(--dsw-alias-bg-overlay);\n      color: var(--dsw-alias-label-primary);\n      font-size: 12px;\n      line-height: 1.45;\n      box-shadow: var(--shadow-pop);\n      opacity: 0;\n      pointer-events: none;\n      transform: translate(-50%, 10px);\n      transition: opacity 0.16s ease, transform 0.16s ease;\n    }\n.mlwf-root .toast.is-visible{ opacity: 1; transform: translate(-50%, 0); }\n@media (hover: hover){.mlwf-root .control-btn:hover, .mlwf-root .icon-btn:hover, .mlwf-root .concept-btn:hover:not(.is-active){ background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); }\n.mlwf-root .btn-primary:hover:not([disabled]){ filter: brightness(0.96); }\n.mlwf-root .btn-gate:hover:not([disabled]){ border-color: color-mix(in srgb, var(--warn) 40%, transparent); background: color-mix(in srgb, var(--warn) 16%, transparent); }\n.mlwf-root .btn-secondary:hover:not([disabled]), .mlwf-root .btn-ghost:hover:not([disabled]){ background: var(--dsw-alias-bg-overlay); }\n.mlwf-root .workflow-card:hover{ border-color: var(--dsw-alias-border-l2); }}\n@media (prefers-reduced-motion: reduce){.mlwf-root *, .mlwf-root *::before, .mlwf-root *::after{ scroll-behavior: auto !important; transition-duration: 0.01ms !important; animation-duration: 0.01ms !important; animation-iteration-count: 1 !important; }}\n.mlwf-root .side-head{\n      display: flex;\n      flex-direction: column;\n      align-items: stretch;\n      justify-content: flex-start;\n      gap: 0;\n      height: auto;\n      padding: 0;\n      border-bottom: 0;\n    }\n.mlwf-root .side-tab-row{\n      display: flex;\n      align-items: center;\n      justify-content: space-between;\n      gap: 8px;\n      height: 51px;\n      padding: 0 13px;\n    }\n.mlwf-root .side-modes{\n      display: grid;\n      grid-template-columns: repeat(3, minmax(0, 1fr)) auto;\n      gap: 3px;\n      padding: 10px 9px 8px;\n      border-bottom: 1px solid var(--dsw-alias-border-l1);\n    }\n.mlwf-root .mode-btn{\n      display: inline-flex;\n      align-items: center;\n      justify-content: center;\n      gap: 5px;\n      min-width: 0;\n      padding: 6px 5px;\n      border: 1px solid transparent;\n      border-radius: 8px;\n      background: transparent;\n      color: var(--dsw-alias-label-secondary);\n      font: inherit;\n      font-size: 11px;\n      font-weight: 600;\n      line-height: 1.3;\n      white-space: nowrap;\n      cursor: pointer;\n    }\n.mlwf-root .mode-btn > .icon{ color: currentColor; }\n.mlwf-root .mode-btn:hover:not(.is-active){ background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); }\n.mlwf-root .mode-btn.is-active{\n      border-color: var(--dsw-alias-border-l1);\n      background: var(--dsw-alias-bg-layer-1);\n      color: var(--dsw-alias-label-primary);\n      box-shadow: 0 1px 2px rgba(0, 0, 0, 0.08);\n    }\n.mlwf-root .mode-btn .tab-count{ min-width: 15px; height: 15px; padding: 0 4px; font-size: 9.5px; }\n.mlwf-root .work-item{\n      display: flex;\n      align-items: center;\n      gap: 9px;\n      width: 100%;\n      padding: 10px 11px;\n      border: 1px solid var(--dsw-alias-border-l1);\n      border-radius: 12px;\n      background: var(--dsw-alias-bg-layer-1);\n      color: var(--dsw-alias-label-primary);\n      font: inherit;\n      text-align: left;\n      cursor: pointer;\n    }\n.mlwf-root .work-item:hover{ border-color: var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-layer-2); }\n.mlwf-root .work-item-main{ display: flex; flex: 1; flex-direction: column; gap: 3px; min-width: 0; }\n.mlwf-root .work-item-title{ color: var(--dsw-alias-label-primary); font-size: 12.5px; font-weight: 600; line-height: 1.4; overflow-wrap: anywhere; }\n.mlwf-root .work-item-meta{ color: var(--dsw-alias-label-secondary); font-size: 10.5px; line-height: 1.4; }\n.mlwf-root .work-item-meta .warn-text{ color: var(--warn); }\n.mlwf-root .work-item-chevron{ flex: 0 0 auto; color: var(--dsw-alias-label-tertiary); }\n.mlwf-root .all-methods{\n      display: inline-flex;\n      align-items: center;\n      align-self: flex-start;\n      gap: 5px;\n      margin-top: 2px;\n      padding: 0;\n      border: 0;\n      background: transparent;\n      color: var(--dsw-alias-label-secondary);\n      font: inherit;\n      font-size: 11.5px;\n      line-height: 1.4;\n      cursor: pointer;\n    }\n.mlwf-root .all-methods:hover{ color: var(--dsw-alias-label-primary); }\n.mlwf-root .rail-card-kicker{ display: flex; align-items: center; gap: 5px; }\n.mlwf-root .rail-card-title{ margin: 2px 0 0; font-size: 14px; outline-offset: 3px; }\n.mlwf-root .rail-legend{\n      display: flex;\n      flex-wrap: wrap;\n      gap: 7px 11px;\n      margin-top: 13px;\n      color: var(--dsw-alias-label-tertiary);\n      font-size: 10px;\n      line-height: 1.4;\n    }\n.mlwf-root .rail-legend span{ display: inline-flex; align-items: center; gap: 4px; }\n.mlwf-root .rail-legend .icon{ color: var(--dsw-alias-label-secondary); }\n.mlwf-root .rail-legend .lg-gate .icon{ color: var(--warn); }\n.mlwf-root .focus-claim{\n      margin-top: 12px;\n      padding: 9px 10px;\n      border: 1px solid var(--dsw-alias-border-l1);\n      border-radius: 10px;\n      background: var(--dsw-alias-bg-layer-2);\n    }\n.mlwf-root .focus-claim-label{\n      color: var(--dsw-alias-label-secondary);\n      font-size: 10px;\n      font-weight: 650;\n      letter-spacing: 0.08em;\n      line-height: 1.4;\n      text-transform: uppercase;\n    }\n.mlwf-root .focus-claim-text{\n      margin-top: 3px;\n      color: var(--dsw-alias-label-secondary);\n      font-size: 11.5px;\n      line-height: 1.5;\n    }\n.mlwf-root .focus-claim-text .mono{ color: var(--dsw-alias-label-primary); }\n.mlwf-root .rail-card-change{ margin-top: 3px; color: var(--dsw-alias-label-secondary); font-size: 11px; line-height: 1.4; }\n.mlwf-root .version-trail{\n      margin-top: 12px;\n      padding: 9px 10px;\n      border: 1px solid var(--dsw-alias-border-l1);\n      border-radius: 11px;\n      background: var(--dsw-alias-bg-layer-2);\n    }\n.mlwf-root .version-trail-row{ display: flex; align-items: stretch; gap: 6px; }\n.mlwf-root .version-item{\n      display: flex;\n      flex: 1 1 0;\n      flex-direction: column;\n      align-items: flex-start;\n      gap: 2px;\n      min-width: 0;\n      padding: 5px 7px;\n      border: 1px solid var(--dsw-alias-border-l1);\n      border-radius: 6px;\n      background: var(--dsw-alias-bg-layer-1);\n      color: var(--dsw-alias-label-secondary);\n      font-size: 10px;\n      line-height: 1.45;\n      white-space: normal;\n    }\n.mlwf-root .version-item .mono{ color: var(--dsw-alias-label-primary); font-weight: 600; }\n.mlwf-root .version-state{ display: inline-flex; align-items: center; gap: 5px; }\n.mlwf-root .version-summary{ color: var(--dsw-alias-label-secondary); font-size: 10px; line-height: 1.4; }\n.mlwf-root .version-item.is-current{ border-color: color-mix(in srgb, var(--success) 26%, var(--dsw-alias-border-l1)); }\n.mlwf-root .version-item.is-active{\n      border-color: color-mix(in srgb, var(--warn) 30%, var(--dsw-alias-border-l1));\n      background: color-mix(in srgb, var(--warn-bg) 50%, var(--dsw-alias-bg-layer-1));\n      color: var(--dsw-alias-label-primary);\n    }\n.mlwf-root .version-arrow{ display: inline-flex; align-items: center; align-self: center; color: var(--dsw-alias-label-tertiary); }\n.mlwf-root .version-trail .text-btn{ margin-top: 7px; }\n.mlwf-root .object-icon.change{ color: var(--warn); background: var(--warn-bg); border-color: color-mix(in srgb, var(--warn) 24%, transparent); }\n.mlwf-root .stage-item{ min-height: 38px; }\n.mlwf-root .stage-markers{ display: flex; flex-wrap: wrap; gap: 4px; margin-top: 5px; }\n.mlwf-root .stage-marker{\n      display: inline-flex;\n      align-items: center;\n      gap: 3px;\n      padding: 1px 5px;\n      border: 1px solid var(--dsw-alias-border-l1);\n      border-radius: 5px;\n      background: var(--dsw-alias-bg-layer-2);\n      color: var(--dsw-alias-label-secondary);\n      font-size: 9.5px;\n      line-height: 1.45;\n    }\n.mlwf-root .stage-marker .icon{ color: var(--dsw-alias-label-secondary); }\n.mlwf-root .stage-marker.gate .icon{ color: var(--warn); }\n.mlwf-root .stage-marker.request .icon{ color: var(--info); }\n.mlwf-root .mini-rail{\n      display: flex;\n      align-items: center;\n      margin: 13px 11px 0;\n      padding: 0;\n      list-style: none;\n    }\n.mlwf-root .mini-rail-step{\n      display: inline-flex;\n      align-items: center;\n      gap: 6px;\n      min-width: 0;\n      color: var(--dsw-alias-label-tertiary);\n      font-size: 10.5px;\n      font-weight: 550;\n      line-height: 1.35;\n      white-space: nowrap;\n    }\n.mlwf-root .mini-dot{\n      display: grid;\n      flex: 0 0 auto;\n      place-items: center;\n      width: 18px;\n      height: 18px;\n      border: 1px solid var(--dsw-alias-border-l2);\n      border-radius: 50%;\n      background: var(--dsw-alias-bg-layer-2);\n      color: var(--dsw-alias-label-tertiary);\n    }\n.mlwf-root .mini-rail-step.done{ color: var(--dsw-alias-label-secondary); }\n.mlwf-root .mini-rail-step.done .mini-dot{ border-color: color-mix(in srgb, var(--success) 40%, transparent); background: var(--success-bg); color: var(--success); }\n.mlwf-root .mini-rail-step.current{ color: var(--dsw-alias-label-primary); font-weight: 600; }\n.mlwf-root .mini-rail-step.current .mini-dot{ border-color: color-mix(in srgb, var(--warn) 60%, transparent); background: var(--warn-bg); color: var(--warn); }\n.mlwf-root .mini-rail-step.working .mini-dot{ border-color: color-mix(in srgb, var(--info) 45%, transparent); background: var(--info-bg); color: var(--info); }\n.mlwf-root .mini-rail-connector{ flex: 1; min-width: 10px; height: 1px; margin: 0 7px; background: var(--dsw-alias-border-l2); }\n.mlwf-root .guardrail > [aria-hidden=\"true\"]{ color: var(--warn); }\n@media (max-width: 600px){.mlwf-root .mini-rail{ flex-wrap: wrap; gap: 6px 0; }\n.mlwf-root .mini-rail-connector{ display: none; }\n.mlwf-root .mini-rail-step{ width: 100%; }}\n\n.mlwf-root.mlwf-tab {\n  display: flex;\n  flex-direction: column;\n  height: 100%;\n  min-height: 0;\n  background: var(--dsw-specific-sidebar-fill);\n  color: var(--dsw-alias-label-primary);\n}\n.mlwf-root.mlwf-tab > .side-head { flex: 0 0 auto; }\n.mlwf-root.mlwf-tab > .side-scroll {\n  flex: 1 1 auto;\n  min-height: 0;\n  max-height: none;\n}\n.mlwf-root .mlwf-tab-row {\n  display: flex;\n  align-items: center;\n  justify-content: flex-end;\n  gap: 8px;\n  min-height: 46px;\n  padding: 10px 13px 6px;\n}\n.mlwf-root .mlwf-tab-repo {\n  display: flex;\n  align-items: center;\n  gap: 6px;\n  min-width: 0;\n  color: var(--dsw-alias-label-secondary);\n  font-size: 11px;\n}\n.mlwf-root .mlwf-tab-repo strong {\n  min-width: 0;\n  overflow: hidden;\n  color: var(--dsw-alias-label-primary);\n  font-weight: 600;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n}\n.mlwf-root .mlwf-head-actions {\n  display: flex;\n  flex: none;\n  align-items: center;\n  gap: 1px;\n}\n.mlwf-root .mlwf-empty-state {\n  display: flex;\n  flex-direction: column;\n  align-items: flex-start;\n  gap: 8px;\n  padding: 22px 4px;\n}\n.mlwf-root .mlwf-empty-state .kicker {\n  margin-bottom: 2px;\n  color: var(--dsw-alias-label-secondary);\n  font-size: 10.5px;\n  font-weight: 650;\n  letter-spacing: 0.08em;\n  text-transform: uppercase;\n}\n.mlwf-root .mlwf-empty-title {\n  margin: 0;\n  color: var(--dsw-alias-label-primary);\n  font-size: 18px;\n  font-weight: 600;\n  letter-spacing: -0.015em;\n  line-height: 1.25;\n}\n.mlwf-root .mlwf-empty-copy {\n  max-width: 34em;\n  margin: 0;\n  color: var(--dsw-alias-label-secondary);\n  font-size: 12px;\n  line-height: 1.55;\n}\n.mlwf-root .mlwf-diagnostic {\n  max-width: 100%;\n  margin: 0;\n  padding: 8px 10px;\n  overflow: auto;\n  border: 1px solid var(--dsw-alias-border-l1);\n  border-radius: 8px;\n  background: var(--dsw-alias-bg-layer-2);\n  color: var(--dsw-alias-label-secondary);\n  font-family: var(--mono);\n  font-size: 10.5px;\n  line-height: 1.45;\n  white-space: pre-wrap;\n  overflow-wrap: anywhere;\n}\n.mlwf-root .mlwf-feedback {\n  margin: 8px 0 0;\n  color: var(--dsw-alias-label-secondary);\n  font-size: 11.5px;\n  line-height: 1.45;\n}\n.mlwf-root .mlwf-feedback.error { color: var(--error); }\n.mlwf-root .mlwf-feedback-wrap {\n  flex: 0 0 auto;\n  padding: 0 14px 12px;\n}\n.mlwf-root .mlwf-feedback-wrap .mlwf-feedback { margin-top: 0; }\n.mlwf-root .mlwf-work-list {\n  display: flex;\n  flex-direction: column;\n  gap: 8px;\n}\n.mlwf-root .mlwf-loading { margin-top: 0; }\n.mlwf-root .mlwf-loading .spinner { animation: mlwf-spin 0.9s linear infinite; }\n.mlwf-root dialog.dialog {\n  position: fixed;\n  inset: 0;\n  margin: auto;\n}\n.mlwf-root dialog.dialog::backdrop {\n  background: rgba(4, 6, 10, 0.62);\n  backdrop-filter: blur(3px);\n}\n"

    const HOME_STYLES = "/* Full-page Method workflows \u2014 scoped to the real page. */\n.mlwf-root.mlwf-home .fullpage-page { max-width: 1600px; }\n.mlwf-root.mlwf-home .scenario-switch {\n      display: inline-flex;\n      gap: 2px;\n      padding: 3px;\n      border: 1px solid var(--dsw-alias-border-l1);\n      border-radius: 11px;\n      background: var(--dsw-alias-bg-layer-1);\n    }\n.mlwf-root.mlwf-home .scenario-btn {\n      display: inline-flex;\n      align-items: center;\n      gap: 5px;\n      min-height: 26px;\n      padding: 4px 9px;\n      border: 0;\n      border-radius: 8px;\n      background: transparent;\n      color: var(--dsw-alias-label-secondary);\n      font-size: 11px;\n      font-weight: 600;\n      line-height: 1.3;\n      white-space: nowrap;\n      cursor: pointer;\n    }\n.mlwf-root.mlwf-home .scenario-btn:hover { color: var(--dsw-alias-label-primary); }\n.mlwf-root.mlwf-home .scenario-btn.is-active {\n      background: var(--dsw-alias-bg-layer-2);\n      color: var(--dsw-alias-label-primary);\n      box-shadow: inset 0 0 0 1px var(--dsw-alias-border-l1);\n    }\n.mlwf-root.mlwf-home .workspace-shell {\n      display: grid;\n      grid-template-columns: 66px minmax(0, 1fr) 388px;\n      width: 100%;\n      height: clamp(560px, calc(100vh - 194px), 980px);\n      margin: 0 auto;\n      overflow: hidden;\n      border: 1px solid var(--dsw-alias-border-l2);\n      border-radius: 20px;\n      background: var(--dsw-alias-bg-base);\n      box-shadow: var(--shadow-card);\n    }\n.mlwf-root.mlwf-home .workspace-shell.no-context { grid-template-columns: 66px minmax(0, 1fr); }\n.mlwf-root.mlwf-home .workspace-rail {\n      display: flex;\n      flex-direction: column;\n      align-items: center;\n      gap: 5px;\n      min-height: 0;\n      padding: 13px 0 11px;\n      border-right: 1px solid var(--dsw-alias-border-l1);\n      background: var(--rail-fill);\n    }\n.mlwf-root.mlwf-home .rail-mark {\n      display: grid;\n      place-items: center;\n      width: 36px;\n      height: 36px;\n      margin-bottom: 5px;\n      border: 1px solid var(--dsw-alias-border-l1);\n      border-radius: 11px;\n      background: var(--dsw-alias-bg-layer-1);\n      color: var(--dsw-alias-label-primary);\n    }\n.mlwf-root.mlwf-home .rail-rule { width: 24px; height: 1px; margin: 4px 0; background: var(--dsw-alias-border-l1); }\n.mlwf-root.mlwf-home .rail-nav {\n      display: flex;\n      flex-direction: column;\n      align-items: center;\n      gap: 5px;\n      width: 100%;\n      margin-top: 3px;\n    }\n.mlwf-root.mlwf-home .rail-nav-item {\n      position: relative;\n      display: flex;\n      flex-direction: column;\n      align-items: center;\n      justify-content: center;\n      gap: 4px;\n      width: 54px;\n      min-height: 51px;\n      padding: 6px 0;\n      border: 0;\n      border-radius: 11px;\n      background: transparent;\n      color: var(--dsw-alias-label-secondary);\n      font-size: 9.5px;\n      font-weight: 600;\n      line-height: 1;\n      cursor: pointer;\n    }\n.mlwf-root.mlwf-home .rail-nav-item:hover { background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); }\n.mlwf-root.mlwf-home .rail-nav-item.is-active {\n      background: var(--dsw-alias-bg-layer-2);\n      color: var(--dsw-alias-label-primary);\n      box-shadow: inset 2px 0 0 var(--warn);\n    }\n.mlwf-root.mlwf-home .rail-nav-item .icon { color: currentColor; }\n.mlwf-root.mlwf-home .rail-label { display: block; }\n.mlwf-root.mlwf-home .rail-badge {\n      position: absolute;\n      top: 4px;\n      right: 7px;\n      display: inline-grid;\n      place-items: center;\n      min-width: 15px;\n      height: 15px;\n      padding: 0 4px;\n      border-radius: 999px;\n      background: var(--warn-bg);\n      color: var(--warn);\n      font-size: 9px;\n      font-weight: 700;\n      line-height: 1;\n    }\n.mlwf-root.mlwf-home .rail-spacer { flex: 1; }\n.mlwf-root.mlwf-home .rail-avatar {\n      display: grid;\n      place-items: center;\n      width: 30px;\n      height: 30px;\n      margin-top: 7px;\n      border: 1px solid var(--dsw-alias-border-l2);\n      border-radius: 50%;\n      background: var(--dsw-alias-bg-layer-2);\n      color: var(--dsw-alias-label-secondary);\n      font-size: 10px;\n      font-weight: 650;\n      letter-spacing: 0.02em;\n    }\n.mlwf-root.mlwf-home .workspace-main {\n      display: flex;\n      flex-direction: column;\n      min-width: 0;\n      min-height: 0;\n      background: var(--dsw-alias-bg-base);\n    }\n.mlwf-root.mlwf-home .workspace-main-scroll {\n      flex: 1;\n      min-height: 0;\n      overflow: auto;\n      padding: 22px 16px 34px;\n      scrollbar-color: var(--dsw-alias-border-l2) transparent;\n    }\n.mlwf-root.mlwf-home .workspace-main-scroll::-webkit-scrollbar, .mlwf-root.mlwf-home .context-scroll::-webkit-scrollbar { width: 8px; }\n.mlwf-root.mlwf-home .workspace-main-scroll::-webkit-scrollbar-thumb, .mlwf-root.mlwf-home .context-scroll::-webkit-scrollbar-thumb {\n      border: 2px solid transparent;\n      border-radius: 999px;\n      background: var(--dsw-alias-border-l2);\n      background-clip: content-box;\n    }\n.mlwf-root.mlwf-home .workspace-context {\n      display: flex;\n      flex-direction: column;\n      min-width: 0;\n      min-height: 0;\n      border-left: 1px solid var(--dsw-alias-border-l1);\n      background: var(--side-fill);\n    }\n.mlwf-root.mlwf-home .context-head {\n      display: flex;\n      align-items: center;\n      justify-content: space-between;\n      gap: 10px;\n      min-height: 52px;\n      padding: 0 15px;\n      border-bottom: 1px solid var(--dsw-alias-border-l1);\n    }\n.mlwf-root.mlwf-home .context-kicker {\n      color: var(--dsw-alias-label-secondary);\n      font-size: 10px;\n      font-weight: 650;\n      letter-spacing: 0.08em;\n      line-height: 1.4;\n      text-transform: uppercase;\n    }\n.mlwf-root.mlwf-home .context-title {\n      margin-top: 2px;\n      max-width: 205px;\n      overflow: hidden;\n      color: var(--dsw-alias-label-primary);\n      font-size: 11.5px;\n      font-weight: 600;\n      line-height: 1.35;\n      text-overflow: ellipsis;\n      white-space: nowrap;\n    }\n.mlwf-root.mlwf-home .context-scroll {\n      display: flex;\n      flex: 1;\n      flex-direction: column;\n      gap: 12px;\n      min-height: 0;\n      overflow: auto;\n      padding: 14px 14px 26px;\n      scrollbar-color: var(--dsw-alias-border-l2) transparent;\n    }\n.mlwf-root.mlwf-home .context-scroll .side-card + .side-card { margin-top: 0; }\n.mlwf-root.mlwf-home .workspace-view { max-width: 1180px; margin: 0 auto; }\n.mlwf-root.mlwf-home .methods-view { max-width: 1320px; }\n.mlwf-root.mlwf-home .page-head {\n      display: flex;\n      align-items: flex-start;\n      justify-content: space-between;\n      gap: 20px;\n      margin-bottom: 15px;\n    }\n.mlwf-root.mlwf-home .page-kicker {\n      display: flex;\n      align-items: center;\n      gap: 6px;\n      color: var(--dsw-alias-label-secondary);\n      font-size: 10.5px;\n      font-weight: 650;\n      letter-spacing: 0.085em;\n      line-height: 1.4;\n      text-transform: uppercase;\n    }\n.mlwf-root.mlwf-home .page-kicker .icon { color: var(--dsw-alias-label-secondary); }\n.mlwf-root.mlwf-home .page-title {\n      margin: 6px 0 0;\n      color: var(--dsw-alias-label-primary);\n      font-size: 29px;\n      font-weight: 650;\n      letter-spacing: -0.028em;\n      line-height: 1.14;\n    }\n.mlwf-root.mlwf-home .page-copy {\n      max-width: 75ch;\n      margin: 7px 0 0;\n      color: var(--dsw-alias-label-secondary);\n      font-size: 13px;\n      line-height: 1.6;\n    }\n.mlwf-root.mlwf-home .page-head-meta { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin-top: 9px; }\n.mlwf-root.mlwf-home .page-actions { display: flex; flex: 0 0 auto; flex-wrap: wrap; align-items: center; gap: 8px; }\n.mlwf-root.mlwf-home .decision-callout {\n      display: flex;\n      align-items: center;\n      gap: 10px;\n      width: 100%;\n      margin: 0 0 13px;\n      padding: 10px 13px;\n      border: 1px solid color-mix(in srgb, var(--warn) 30%, transparent);\n      border-radius: 13px;\n      background: color-mix(in srgb, var(--warn-bg) 68%, var(--dsw-alias-bg-layer-1));\n      color: var(--dsw-alias-label-primary);\n      font: inherit;\n      text-align: left;\n      cursor: pointer;\n    }\n.mlwf-root.mlwf-home .decision-callout:hover { border-color: color-mix(in srgb, var(--warn) 46%, transparent); }\n.mlwf-root.mlwf-home .decision-callout > .icon { color: var(--warn); }\n.mlwf-root.mlwf-home .decision-callout.approved {\n      border-color: color-mix(in srgb, var(--success) 28%, transparent);\n      background: color-mix(in srgb, var(--success-bg) 62%, var(--dsw-alias-bg-layer-1));\n    }\n.mlwf-root.mlwf-home .decision-callout.approved > .icon { color: var(--success); }\n.mlwf-root.mlwf-home .decision-callout.idle {\n      border-color: var(--dsw-alias-border-l1);\n      background: color-mix(in srgb, var(--dsw-alias-bg-layer-1) 74%, transparent);\n      cursor: default;\n    }\n.mlwf-root.mlwf-home .decision-callout.idle > .icon { color: var(--dsw-alias-label-tertiary); }\n.mlwf-root.mlwf-home .decision-callout-main { display: flex; flex-direction: column; gap: 1px; min-width: 0; }\n.mlwf-root.mlwf-home .decision-callout-kicker {\n      color: var(--dsw-alias-label-secondary);\n      font-size: 9.5px;\n      font-weight: 700;\n      letter-spacing: 0.075em;\n      line-height: 1.35;\n      text-transform: uppercase;\n    }\n.mlwf-root.mlwf-home .decision-callout-title { font-size: 12.5px; font-weight: 600; line-height: 1.4; }\n.mlwf-root.mlwf-home .decision-callout-meta {\n      min-width: 0;\n      margin-left: auto;\n      overflow: hidden;\n      color: var(--dsw-alias-label-secondary);\n      font-size: 11px;\n      line-height: 1.4;\n      text-overflow: ellipsis;\n      white-space: nowrap;\n      max-width: 42%;\n    }\n.mlwf-root.mlwf-home .decision-callout > .icon:last-child { color: var(--dsw-alias-label-tertiary); }\n.mlwf-root.mlwf-home .metric-grid {\n      display: grid;\n      grid-template-columns: repeat(4, minmax(0, 1fr));\n      gap: 9px;\n      margin: 0 0 20px;\n    }\n.mlwf-root.mlwf-home .metric-card {\n      display: flex;\n      align-items: flex-start;\n      gap: 9px;\n      min-width: 0;\n      padding: 11px 12px;\n      border: 1px solid var(--dsw-alias-border-l1);\n      border-radius: 13px;\n      background: var(--dsw-alias-bg-layer-1);\n    }\n.mlwf-root.mlwf-home .metric-icon {\n      display: grid;\n      flex: 0 0 auto;\n      place-items: center;\n      width: 30px;\n      height: 30px;\n      border-radius: 9px;\n      background: var(--dsw-alias-bg-layer-2);\n      color: var(--dsw-alias-label-secondary);\n    }\n.mlwf-root.mlwf-home .metric-card.info .metric-icon { background: var(--info-bg); color: var(--info); }\n.mlwf-root.mlwf-home .metric-card.warn .metric-icon { background: var(--warn-bg); color: var(--warn); }\n.mlwf-root.mlwf-home .metric-card.success .metric-icon { background: var(--success-bg); color: var(--success); }\n.mlwf-root.mlwf-home .metric-main { min-width: 0; }\n.mlwf-root.mlwf-home .metric-value { font-size: 19px; font-weight: 650; line-height: 1.1; letter-spacing: -0.02em; }\n.mlwf-root.mlwf-home .metric-label {\n      margin-top: 2px;\n      color: var(--dsw-alias-label-secondary);\n      font-size: 10px;\n      font-weight: 650;\n      letter-spacing: 0.07em;\n      line-height: 1.35;\n      text-transform: uppercase;\n    }\n.mlwf-root.mlwf-home .metric-meta { margin-top: 3px; color: var(--dsw-alias-label-tertiary); font-size: 10px; line-height: 1.35; }\n.mlwf-root.mlwf-home .page-section { margin-top: 20px; }\n.mlwf-root.mlwf-home .section-head {\n      display: flex;\n      align-items: center;\n      justify-content: space-between;\n      gap: 12px;\n      margin-bottom: 8px;\n    }\n.mlwf-root.mlwf-home .section-head .section-label { margin: 0; }\n.mlwf-root.mlwf-home .section-meta { color: var(--dsw-alias-label-tertiary); font-size: 10.5px; line-height: 1.4; }\n.mlwf-root.mlwf-home .section-link {\n      display: inline-flex;\n      align-items: center;\n      gap: 4px;\n      padding: 0;\n      border: 0;\n      background: transparent;\n      color: var(--dsw-alias-label-secondary);\n      font: inherit;\n      font-size: 11px;\n      line-height: 1.4;\n      cursor: pointer;\n    }\n.mlwf-root.mlwf-home .section-link:hover { color: var(--dsw-alias-label-primary); }\n.mlwf-root.mlwf-home .inflight-card {\n      display: grid;\n      grid-template-columns: minmax(0, 1fr) auto;\n      gap: 16px;\n      width: 100%;\n      padding: 16px 17px;\n      border: 1px solid color-mix(in srgb, var(--warn) 29%, var(--dsw-alias-border-l2));\n      border-radius: 16px;\n      background: var(--dsw-alias-bg-layer-1);\n      color: var(--dsw-alias-label-primary);\n      text-align: left;\n      cursor: pointer;\n      transition: border-color 0.16s ease, background 0.16s ease;\n    }\n.mlwf-root.mlwf-home .inflight-card:hover { border-color: color-mix(in srgb, var(--warn) 45%, var(--dsw-alias-border-l2)); background: var(--dsw-alias-bg-layer-2); }\n.mlwf-root.mlwf-home .inflight-card.approved { border-color: color-mix(in srgb, var(--success) 27%, var(--dsw-alias-border-l2)); }\n.mlwf-root.mlwf-home .inflight-card.approved:hover { border-color: color-mix(in srgb, var(--success) 44%, var(--dsw-alias-border-l2)); }\n.mlwf-root.mlwf-home .inflight-main { display: flex; flex-direction: column; min-width: 0; }\n.mlwf-root.mlwf-home .inflight-kicker {\n      display: inline-flex;\n      align-items: center;\n      gap: 6px;\n      color: var(--dsw-alias-label-secondary);\n      font-size: 10px;\n      font-weight: 650;\n      letter-spacing: 0.08em;\n      line-height: 1.4;\n      text-transform: uppercase;\n    }\n.mlwf-root.mlwf-home .inflight-title {\n      margin: 7px 0 0;\n      font-size: 18px;\n      font-weight: 600;\n      letter-spacing: -0.015em;\n      line-height: 1.3;\n    }\n.mlwf-root.mlwf-home .inflight-copy { max-width: 68ch; margin: 5px 0 0; color: var(--dsw-alias-label-secondary); font-size: 12.5px; line-height: 1.55; }\n.mlwf-root.mlwf-home .inflight-meta {\n      display: flex;\n      flex-wrap: wrap;\n      gap: 4px 10px;\n      margin-top: 8px;\n      color: var(--dsw-alias-label-secondary);\n      font-size: 10.5px;\n      line-height: 1.4;\n    }\n.mlwf-root.mlwf-home .inflight-card .mini-rail { margin: 13px 0 0; }\n.mlwf-root.mlwf-home .inflight-side {\n      display: flex;\n      flex-direction: column;\n      align-items: flex-end;\n      justify-content: space-between;\n      gap: 9px;\n      min-width: 116px;\n    }\n.mlwf-root.mlwf-home .inflight-side .badge { white-space: normal; }\n.mlwf-root.mlwf-home .inflight-open {\n      display: inline-flex;\n      align-items: center;\n      gap: 4px;\n      color: var(--dsw-alias-label-secondary);\n      font-size: 11px;\n      font-weight: 600;\n      line-height: 1.4;\n    }\n.mlwf-root.mlwf-home .change-list {\n      overflow: hidden;\n      border: 1px solid var(--dsw-alias-border-l1);\n      border-radius: 14px;\n      background: var(--dsw-alias-bg-layer-1);\n    }\n.mlwf-root.mlwf-home .change-row {\n      display: flex;\n      align-items: center;\n      gap: 10px;\n      width: 100%;\n      padding: 11px 12px;\n      border: 0;\n      border-bottom: 1px solid var(--dsw-alias-border-l1);\n      background: transparent;\n      color: var(--dsw-alias-label-primary);\n      font: inherit;\n      text-align: left;\n      cursor: pointer;\n    }\n.mlwf-root.mlwf-home .change-row:last-child { border-bottom: 0; }\n.mlwf-root.mlwf-home .change-row:hover { background: var(--dsw-alias-bg-layer-2); }\n.mlwf-root.mlwf-home .change-row .object-icon { width: 29px; height: 29px; border-radius: 9px; }\n.mlwf-root.mlwf-home .change-row-main { display: flex; flex: 1; flex-direction: column; gap: 2px; min-width: 0; }\n.mlwf-root.mlwf-home .change-row-title { color: var(--dsw-alias-label-primary); font-size: 12px; font-weight: 600; line-height: 1.4; overflow-wrap: anywhere; }\n.mlwf-root.mlwf-home .change-row-meta { color: var(--dsw-alias-label-secondary); font-size: 10px; line-height: 1.4; overflow-wrap: anywhere; }\n.mlwf-root.mlwf-home .change-row-side { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 5px; max-width: 43%; }\n.mlwf-root.mlwf-home .change-row-chevron { flex: 0 0 auto; color: var(--dsw-alias-label-tertiary); }\n.mlwf-root.mlwf-home .filter-switch {\n      display: inline-flex;\n      gap: 2px;\n      padding: 2px;\n      border: 1px solid var(--dsw-alias-border-l1);\n      border-radius: 9px;\n      background: var(--dsw-alias-bg-layer-1);\n    }\n.mlwf-root.mlwf-home .filter-btn {\n      padding: 4px 8px;\n      border: 0;\n      border-radius: 7px;\n      background: transparent;\n      color: var(--dsw-alias-label-secondary);\n      font-size: 10px;\n      font-weight: 600;\n      line-height: 1.35;\n      white-space: nowrap;\n      cursor: pointer;\n    }\n.mlwf-root.mlwf-home .filter-btn.is-active {\n      background: var(--dsw-alias-bg-layer-2);\n      color: var(--dsw-alias-label-primary);\n      box-shadow: inset 0 0 0 1px var(--dsw-alias-border-l1);\n    }\n.mlwf-root.mlwf-home .method-grid {\n      display: grid;\n      grid-template-columns: repeat(auto-fill, minmax(218px, 1fr));\n      gap: 9px;\n    }\n.mlwf-root.mlwf-home .method-tile {\n      display: flex;\n      flex-direction: column;\n      align-items: flex-start;\n      gap: 7px;\n      min-width: 0;\n      padding: 11px 12px;\n      border: 1px solid var(--dsw-alias-border-l1);\n      border-radius: 13px;\n      background: var(--dsw-alias-bg-layer-1);\n      color: var(--dsw-alias-label-primary);\n      font: inherit;\n      text-align: left;\n      cursor: pointer;\n    }\n.mlwf-root.mlwf-home .method-tile:hover { border-color: var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-layer-2); }\n.mlwf-root.mlwf-home .method-tile-top { display: flex; align-items: flex-start; gap: 8px; min-width: 0; }\n.mlwf-root.mlwf-home .method-tile .object-icon { width: 27px; height: 27px; border-radius: 8px; }\n.mlwf-root.mlwf-home .method-tile-title { color: var(--dsw-alias-label-primary); font-size: 12px; font-weight: 600; line-height: 1.4; overflow-wrap: anywhere; }\n.mlwf-root.mlwf-home .method-tile-meta { color: var(--dsw-alias-label-secondary); font-size: 10px; line-height: 1.4; }\n.mlwf-root.mlwf-home .method-tile-footer { display: flex; flex-wrap: wrap; gap: 5px; }\n.mlwf-root.mlwf-home .empty-band {\n      display: flex;\n      align-items: flex-start;\n      gap: 10px;\n      padding: 14px;\n      border: 1px dashed var(--dsw-alias-border-l2);\n      border-radius: 14px;\n      background: color-mix(in srgb, var(--dsw-alias-bg-layer-1) 62%, transparent);\n    }\n.mlwf-root.mlwf-home .empty-band > .icon { margin-top: 2px; color: var(--dsw-alias-label-tertiary); }\n.mlwf-root.mlwf-home .empty-band-main { min-width: 0; }\n.mlwf-root.mlwf-home .empty-band-title { color: var(--dsw-alias-label-primary); font-size: 12px; font-weight: 600; line-height: 1.4; }\n.mlwf-root.mlwf-home .empty-band-copy { margin-top: 3px; color: var(--dsw-alias-label-secondary); font-size: 11.5px; line-height: 1.5; }\n.mlwf-root.mlwf-home .decision-panel {\n      padding: 16px;\n      border: 1px solid color-mix(in srgb, var(--warn) 28%, var(--dsw-alias-border-l2));\n      border-radius: 15px;\n      background: color-mix(in srgb, var(--warn-bg) 35%, var(--dsw-alias-bg-layer-1));\n    }\n.mlwf-root.mlwf-home .decision-panel.approved {\n      border-color: color-mix(in srgb, var(--success) 25%, var(--dsw-alias-border-l2));\n      background: color-mix(in srgb, var(--success-bg) 34%, var(--dsw-alias-bg-layer-1));\n    }\n.mlwf-root.mlwf-home .decision-panel-head { display: flex; align-items: flex-start; gap: 11px; }\n.mlwf-root.mlwf-home .decision-panel-head .gate-icon { flex: 0 0 auto; }\n.mlwf-root.mlwf-home .decision-panel-copy { min-width: 0; flex: 1; }\n.mlwf-root.mlwf-home .decision-title { margin-top: 2px; color: var(--dsw-alias-label-primary); font-size: 16px; font-weight: 600; letter-spacing: -0.012em; line-height: 1.35; }\n.mlwf-root.mlwf-home .decision-copy { margin: 9px 0 0; color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 1.58; }\n.mlwf-root.mlwf-home .decision-panel .link-row { margin-top: 12px; }\n.mlwf-root.mlwf-home .later-gates-panel {\n      padding: 15px;\n      border: 1px solid var(--dsw-alias-border-l1);\n      border-radius: 14px;\n      background: var(--dsw-alias-bg-layer-1);\n    }\n.mlwf-root.mlwf-home .later-gates-panel .panel-copy { margin-top: 5px; }\n.mlwf-root.mlwf-home .later-gates { display: flex; flex-wrap: wrap; gap: 5px; margin-top: 11px; }\n.mlwf-root.mlwf-home .later-gate-chip {\n      display: inline-flex;\n      align-items: center;\n      gap: 4px;\n      padding: 3px 7px;\n      border: 1px solid var(--dsw-alias-border-l1);\n      border-radius: 999px;\n      background: var(--dsw-alias-bg-layer-2);\n      color: var(--dsw-alias-label-secondary);\n      font-size: 10px;\n      line-height: 1.4;\n      white-space: nowrap;\n    }\n.mlwf-root.mlwf-home .later-gate-chip .icon { color: var(--dsw-alias-label-tertiary); }\n.mlwf-root.mlwf-home .later-gate-history { margin-top: 12px; border-top: 1px solid var(--dsw-alias-border-l1); padding-top: 10px; }\n.mlwf-root.mlwf-home .later-gate-row {\n      display: flex;\n      align-items: flex-start;\n      gap: 8px;\n      width: 100%;\n      padding: 7px 0;\n      border: 0;\n      background: transparent;\n      color: var(--dsw-alias-label-primary);\n      font: inherit;\n      text-align: left;\n      cursor: pointer;\n    }\n.mlwf-root.mlwf-home .later-gate-row:hover .later-gate-row-title { color: var(--info); }\n.mlwf-root.mlwf-home .later-gate-row .icon { margin-top: 1px; color: var(--success); }\n.mlwf-root.mlwf-home .later-gate-row-main { min-width: 0; }\n.mlwf-root.mlwf-home .later-gate-row-title { color: var(--dsw-alias-label-primary); font-size: 11.5px; font-weight: 600; line-height: 1.4; }\n.mlwf-root.mlwf-home .later-gate-row-meta { margin-top: 2px; color: var(--dsw-alias-label-secondary); font-size: 10px; line-height: 1.4; }\n.mlwf-root.mlwf-home .seg-tabs {\n      display: inline-flex;\n      gap: 2px;\n      padding: 3px;\n      border: 1px solid var(--dsw-alias-border-l1);\n      border-radius: 10px;\n      background: var(--dsw-alias-bg-layer-1);\n    }\n.mlwf-root.mlwf-home .seg-tab {\n      display: inline-flex;\n      align-items: center;\n      gap: 5px;\n      padding: 5px 9px;\n      border: 0;\n      border-radius: 7px;\n      background: transparent;\n      color: var(--dsw-alias-label-secondary);\n      font-size: 11px;\n      font-weight: 600;\n      line-height: 1.35;\n      cursor: pointer;\n    }\n.mlwf-root.mlwf-home .seg-tab:hover { color: var(--dsw-alias-label-primary); }\n.mlwf-root.mlwf-home .seg-tab.is-active {\n      background: var(--dsw-alias-bg-layer-2);\n      color: var(--dsw-alias-label-primary);\n      box-shadow: inset 0 0 0 1px var(--dsw-alias-border-l1);\n    }\n.mlwf-root.mlwf-home .focus-grid {\n      display: grid;\n      grid-template-columns: minmax(0, 0.88fr) minmax(0, 1.12fr);\n      gap: 12px;\n      align-items: start;\n    }\n.mlwf-root.mlwf-home .focus-stack { display: flex; flex-direction: column; gap: 10px; min-width: 0; }\n.mlwf-root.mlwf-home .focus-grid .rail-card { padding: 15px; }\n.mlwf-root.mlwf-home .focus-grid .focus-claim { margin-top: 10px; }\n.mlwf-root.mlwf-home .focus-grid .version-trail { margin-top: 10px; }\n.mlwf-root.mlwf-home .focus-rail-kicker { display: flex; align-items: center; gap: 6px; }\n.mlwf-root.mlwf-home .review-pointer {\n      padding: 12px;\n      border: 1px solid var(--dsw-alias-border-l1);\n      border-radius: 13px;\n      background: var(--dsw-alias-bg-layer-1);\n    }\n.mlwf-root.mlwf-home .review-pointer .small-copy { margin-top: 7px; }\n.mlwf-root.mlwf-home .review-pointer .link-row { margin-top: 8px; }\n.mlwf-root.mlwf-home .review-grid {\n      display: grid;\n      grid-template-columns: minmax(0, 0.86fr) minmax(0, 1.14fr);\n      gap: 12px;\n      align-items: start;\n    }\n.mlwf-root.mlwf-home .review-panel {\n      padding: 16px;\n      border: 1px solid var(--dsw-alias-border-l1);\n      border-radius: 14px;\n      background: var(--dsw-alias-bg-layer-1);\n    }\n.mlwf-root.mlwf-home .review-panel .detail-back { margin-bottom: 11px; }\n.mlwf-root.mlwf-home .review-panel .review-verdict-card { margin-top: 12px; }\n.mlwf-root.mlwf-home .review-panel .detail-section { margin-top: 16px; }\n.mlwf-root.mlwf-home .gate-history { display: flex; flex-direction: column; gap: 0; margin-top: 9px; }\n.mlwf-root.mlwf-home .gate-history-row {\n      display: flex;\n      align-items: flex-start;\n      gap: 8px;\n      padding: 8px 0;\n      border-top: 1px solid var(--dsw-alias-border-l1);\n    }\n.mlwf-root.mlwf-home .gate-history-row:first-child { border-top: 0; padding-top: 0; }\n.mlwf-root.mlwf-home .gate-history-row .icon { margin-top: 1px; color: var(--success); }\n.mlwf-root.mlwf-home .gate-history-main { min-width: 0; }\n.mlwf-root.mlwf-home .gate-history-gate { color: var(--dsw-alias-label-primary); font-size: 11.5px; font-weight: 600; line-height: 1.4; }\n.mlwf-root.mlwf-home .gate-history-meta { margin-top: 2px; color: var(--dsw-alias-label-secondary); font-size: 10px; line-height: 1.4; }\n.mlwf-root.mlwf-home .gate-history-empty { margin: 7px 0 0; color: var(--dsw-alias-label-secondary); font-size: 11px; line-height: 1.5; }\n.mlwf-root.mlwf-home .context-actions { display: flex; flex-wrap: wrap; gap: 5px; margin-top: 8px; }\n.mlwf-root.mlwf-home .context-actions .text-btn { font-size: 10.5px; }\n.mlwf-root.mlwf-home .focus-page-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 7px; }\n.mlwf-root.mlwf-home .focus-rail-footnote { margin-top: 12px; color: var(--dsw-alias-label-tertiary); font-size: 10.5px; line-height: 1.45; }\n.mlwf-root.mlwf-home .methods-layout {\n      display: grid;\n      grid-template-columns: minmax(220px, 272px) minmax(0, 1fr);\n      gap: 14px;\n      align-items: start;\n    }\n.mlwf-root.mlwf-home .method-tree-panel {\n      position: sticky;\n      top: 0;\n      padding: 12px;\n      border: 1px solid var(--dsw-alias-border-l1);\n      border-radius: 14px;\n      background: var(--dsw-alias-bg-layer-1);\n    }\n.mlwf-root.mlwf-home .method-tree-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 9px; }\n.mlwf-root.mlwf-home .method-tree-title { color: var(--dsw-alias-label-primary); font-size: 11.5px; font-weight: 600; }\n.mlwf-root.mlwf-home .method-tree { display: flex; flex-direction: column; gap: 2px; }\n.mlwf-root.mlwf-home .method-tree-group + .method-tree-group { margin-top: 5px; }\n.mlwf-root.mlwf-home .tree-item {\n      display: flex;\n      align-items: flex-start;\n      gap: 8px;\n      width: 100%;\n      padding: 7px 8px;\n      border: 0;\n      border-radius: 9px;\n      background: transparent;\n      color: var(--dsw-alias-label-primary);\n      font: inherit;\n      text-align: left;\n      cursor: pointer;\n    }\n.mlwf-root.mlwf-home .tree-item:hover { background: var(--dsw-alias-bg-layer-2); }\n.mlwf-root.mlwf-home .tree-item.is-active {\n      background: var(--dsw-alias-bg-layer-2);\n      box-shadow: inset 2px 0 0 var(--warn);\n    }\n.mlwf-root.mlwf-home .tree-item .object-icon { width: 25px; height: 25px; border-radius: 8px; }\n.mlwf-root.mlwf-home .tree-main { min-width: 0; }\n.mlwf-root.mlwf-home .tree-title { color: var(--dsw-alias-label-primary); font-size: 11px; font-weight: 600; line-height: 1.4; overflow-wrap: anywhere; }\n.mlwf-root.mlwf-home .tree-meta { display: flex; flex-wrap: wrap; align-items: center; gap: 4px; margin-top: 2px; color: var(--dsw-alias-label-secondary); font-size: 9.5px; line-height: 1.35; }\n.mlwf-root.mlwf-home .tree-shared {\n      padding: 0 4px;\n      border: 1px solid var(--dsw-alias-border-l1);\n      border-radius: 4px;\n      color: var(--dsw-alias-label-secondary);\n      font-size: 8.5px;\n      letter-spacing: 0.02em;\n    }\n.mlwf-root.mlwf-home .tree-children {\n      display: flex;\n      flex-direction: column;\n      gap: 2px;\n      margin: 1px 0 4px 15px;\n      padding-left: 9px;\n      border-left: 1px solid var(--dsw-alias-border-l1);\n    }\n.mlwf-root.mlwf-home .tree-children .tree-item { padding-top: 5px; padding-bottom: 5px; }\n.mlwf-root.mlwf-home .method-detail { display: flex; flex-direction: column; gap: 11px; min-width: 0; }\n.mlwf-root.mlwf-home .method-detail-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 14px; }\n.mlwf-root.mlwf-home .method-detail-title { margin: 5px 0 0; color: var(--dsw-alias-label-primary); font-size: 23px; font-weight: 650; letter-spacing: -0.02em; line-height: 1.2; }\n.mlwf-root.mlwf-home .method-detail-copy { max-width: 80ch; margin: 7px 0 0; color: var(--dsw-alias-label-secondary); font-size: 12.5px; line-height: 1.55; }\n.mlwf-root.mlwf-home .method-detail-badges { display: flex; flex-wrap: wrap; gap: 5px; margin-top: 8px; }\n.mlwf-root.mlwf-home .method-tabs {\n      display: flex;\n      flex-wrap: wrap;\n      gap: 2px;\n      margin-top: 2px;\n      border-bottom: 1px solid var(--dsw-alias-border-l1);\n    }\n.mlwf-root.mlwf-home .method-tab {\n      display: inline-flex;\n      align-items: center;\n      gap: 5px;\n      padding: 8px 10px;\n      border: 0;\n      border-radius: 8px 8px 0 0;\n      background: transparent;\n      color: var(--dsw-alias-label-secondary);\n      font-size: 11.5px;\n      font-weight: 600;\n      line-height: 1.35;\n      cursor: pointer;\n    }\n.mlwf-root.mlwf-home .method-tab:hover { background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); }\n.mlwf-root.mlwf-home .method-tab.is-active { color: var(--dsw-alias-label-primary); box-shadow: inset 0 -2px 0 var(--warn); }\n.mlwf-root.mlwf-home .method-tab .tab-count { min-width: 14px; height: 14px; padding: 0 4px; font-size: 9px; }\n.mlwf-root.mlwf-home .panel {\n      padding: 15px;\n      border: 1px solid var(--dsw-alias-border-l1);\n      border-radius: 14px;\n      background: var(--dsw-alias-bg-layer-1);\n    }\n.mlwf-root.mlwf-home .panel + .panel { margin-top: 10px; }\n.mlwf-root.mlwf-home .panel-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; }\n.mlwf-root.mlwf-home .panel-kicker {\n      color: var(--dsw-alias-label-secondary);\n      font-size: 10px;\n      font-weight: 650;\n      letter-spacing: 0.08em;\n      line-height: 1.4;\n      text-transform: uppercase;\n    }\n.mlwf-root.mlwf-home .panel-title { margin: 4px 0 0; color: var(--dsw-alias-label-primary); font-size: 14px; font-weight: 600; line-height: 1.35; }\n.mlwf-root.mlwf-home .panel-copy { margin: 6px 0 0; color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 1.6; }\n.mlwf-root.mlwf-home .fact-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 9px; margin-top: 12px; }\n.mlwf-root.mlwf-home .fact { min-width: 0; padding: 9px 10px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 10px; background: var(--dsw-alias-bg-layer-2); }\n.mlwf-root.mlwf-home .fact-label { color: var(--dsw-alias-label-tertiary); font-size: 9px; font-weight: 650; letter-spacing: 0.07em; line-height: 1.4; text-transform: uppercase; }\n.mlwf-root.mlwf-home .fact-value { margin-top: 3px; color: var(--dsw-alias-label-primary); font-size: 11.5px; font-weight: 550; line-height: 1.4; overflow-wrap: anywhere; }\n.mlwf-root.mlwf-home .record-list { display: flex; flex-direction: column; gap: 0; margin-top: 10px; }\n.mlwf-root.mlwf-home .record-row { display: flex; align-items: flex-start; gap: 9px; padding: 9px 0; border-top: 1px solid var(--dsw-alias-border-l1); }\n.mlwf-root.mlwf-home .record-row:first-child { border-top: 0; padding-top: 0; }\n.mlwf-root.mlwf-home .record-row .object-icon { width: 27px; height: 27px; border-radius: 8px; }\n.mlwf-root.mlwf-home .record-main { flex: 1; min-width: 0; }\n.mlwf-root.mlwf-home .record-title { color: var(--dsw-alias-label-primary); font-size: 11.5px; font-weight: 600; line-height: 1.45; overflow-wrap: anywhere; }\n.mlwf-root.mlwf-home .record-meta { margin-top: 2px; color: var(--dsw-alias-label-secondary); font-size: 10px; line-height: 1.4; overflow-wrap: anywhere; }\n.mlwf-root.mlwf-home .record-side { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 5px; max-width: 40%; }\n.mlwf-root.mlwf-home .record-statement { margin-top: 3px; color: var(--dsw-alias-label-secondary); font-size: 11px; line-height: 1.5; }\n.mlwf-root.mlwf-home .note-strip {\n      display: flex;\n      align-items: flex-start;\n      gap: 8px;\n      margin-bottom: 9px;\n      padding: 9px 11px;\n      border: 1px solid color-mix(in srgb, var(--info) 23%, transparent);\n      border-radius: 10px;\n      background: var(--info-bg);\n      color: var(--dsw-alias-label-secondary);\n      font-size: 11px;\n      line-height: 1.5;\n    }\n.mlwf-root.mlwf-home .note-strip > .icon { margin-top: 1px; color: var(--info); }\n.mlwf-root.mlwf-home .source-layout { display: grid; grid-template-columns: 220px minmax(0, 1fr); gap: 10px; align-items: start; }\n.mlwf-root.mlwf-home .source-file-panel { padding: 11px; }\n.mlwf-root.mlwf-home .file-list { display: flex; flex-direction: column; gap: 3px; margin-top: 8px; }\n.mlwf-root.mlwf-home .file-row {\n      display: flex;\n      align-items: center;\n      gap: 6px;\n      width: 100%;\n      padding: 7px 8px;\n      border: 0;\n      border-radius: 7px;\n      background: transparent;\n      color: var(--dsw-alias-label-secondary);\n      font: inherit;\n      text-align: left;\n      cursor: pointer;\n    }\n.mlwf-root.mlwf-home .file-row:hover { background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); }\n.mlwf-root.mlwf-home .file-row.is-active { background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); box-shadow: inset 2px 0 0 var(--warn); }\n.mlwf-root.mlwf-home .file-name { min-width: 0; font-family: var(--mono); font-size: 10px; line-height: 1.4; overflow-wrap: anywhere; }\n.mlwf-root.mlwf-home .source-preview {\n      min-width: 0;\n      overflow: hidden;\n      border: 1px solid var(--dsw-alias-border-l1);\n      border-radius: 10px;\n      background: var(--dsw-alias-bg-base);\n    }\n.mlwf-root.mlwf-home .source-preview-head {\n      display: flex;\n      align-items: center;\n      justify-content: space-between;\n      gap: 8px;\n      padding: 7px 10px;\n      border-bottom: 1px solid var(--dsw-alias-border-l1);\n      color: var(--dsw-alias-label-secondary);\n      font-size: 10px;\n    }\n.mlwf-root.mlwf-home .source-preview pre {\n      max-height: 390px;\n      margin: 0;\n      padding: 10px 12px;\n      overflow: auto;\n      color: var(--dsw-alias-label-secondary);\n      font-family: var(--mono);\n      font-size: 10.5px;\n      line-height: 1.55;\n      white-space: pre;\n    }\n.mlwf-root.mlwf-home .source-preview pre::selection { background: var(--info-bg); }\n.mlwf-root.mlwf-home .docs-row { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 10px; }\n.mlwf-root.mlwf-home .docs-row .text-btn {\n      padding: 4px 7px;\n      border: 1px solid var(--dsw-alias-border-l1);\n      border-radius: 7px;\n      background: var(--dsw-alias-bg-layer-2);\n      font-size: 10px;\n    }\n.mlwf-root.mlwf-home .method-empty { padding: 18px; text-align: center; color: var(--dsw-alias-label-secondary); font-size: 12px; }\n.mlwf-root.mlwf-home .context-current-label { margin: 2px 2px 0; }\n.mlwf-root.mlwf-home .context-current-card { margin-top: 0; }\n.mlwf-root.mlwf-home .context-empty { margin-top: 0; }\n.mlwf-root.mlwf-home .context-head .text-btn { font-size: 10.5px; }\n.mlwf-root.mlwf-home .method-link-row { display: flex; flex-wrap: wrap; align-items: center; gap: 7px; margin-top: 10px; }\n.mlwf-root.mlwf-home .flash-target { scroll-margin-top: 20px; }\n@media (max-width: 1220px) {\n.mlwf-root.mlwf-home .workspace-shell { grid-template-columns: 66px minmax(0, 1fr) 340px; }\n.mlwf-root.mlwf-home .metric-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }\n.mlwf-root.mlwf-home .methods-layout { grid-template-columns: 230px minmax(0, 1fr); }\n.mlwf-root.mlwf-home .focus-grid, .mlwf-root.mlwf-home .review-grid { grid-template-columns: 1fr; }\n}\n@media (max-width: 980px) {\n.mlwf-root.mlwf-home .workspace-shell { height: auto; min-height: 0; grid-template-columns: 1fr; }\n.mlwf-root.mlwf-home .workspace-rail { flex-direction: row; flex-wrap: wrap; justify-content: flex-start; gap: 2px; padding: 8px 10px; border-right: 0; border-bottom: 1px solid var(--dsw-alias-border-l1); }\n.mlwf-root.mlwf-home .rail-mark, .mlwf-root.mlwf-home .rail-rule, .mlwf-root.mlwf-home .rail-spacer, .mlwf-root.mlwf-home .rail-avatar { display: none; }\n.mlwf-root.mlwf-home .rail-nav { flex-direction: row; flex-wrap: wrap; width: auto; margin: 0; }\n.mlwf-root.mlwf-home .rail-nav-item { flex-direction: row; width: auto; min-height: 34px; padding: 7px 9px; gap: 5px; }\n.mlwf-root.mlwf-home .workspace-main { min-height: 0; }\n.mlwf-root.mlwf-home .workspace-main-scroll { max-height: none; overflow: visible; padding: 18px 16px 26px; }\n.mlwf-root.mlwf-home .workspace-context { border-left: 0; border-top: 1px solid var(--dsw-alias-border-l1); }\n.mlwf-root.mlwf-home .context-scroll { max-height: none; overflow: visible; padding: 16px 16px 26px; }\n.mlwf-root.mlwf-home .page-title { font-size: 25px; }\n.mlwf-root.mlwf-home .methods-layout { grid-template-columns: 1fr; }\n.mlwf-root.mlwf-home .method-tree-panel { position: static; }\n.mlwf-root.mlwf-home .decision-callout-meta, .mlwf-root.mlwf-home .change-row-side { display: none; }\n.mlwf-root.mlwf-home .source-layout { grid-template-columns: 1fr; }\n.mlwf-root.mlwf-home .fact-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }\n}\n@media (max-width: 620px) {\n.mlwf-root.mlwf-home .metric-grid { grid-template-columns: 1fr 1fr; }\n.mlwf-root.mlwf-home .inflight-card { grid-template-columns: 1fr; }\n.mlwf-root.mlwf-home .inflight-side { flex-direction: row; align-items: center; justify-content: space-between; }\n.mlwf-root.mlwf-home .page-head { flex-direction: column; gap: 10px; }\n.mlwf-root.mlwf-home .page-actions { width: 100%; }\n.mlwf-root.mlwf-home .section-head { flex-wrap: wrap; }\n.mlwf-root.mlwf-home .scenario-switch { display: none; }\n}\n.mlwf-root.mlwf-home .object-icon.change {\n      color: var(--change);\n      background: var(--change-bg);\n      border-color: color-mix(in srgb, var(--change) 24%, transparent);\n    }\n.mlwf-root.mlwf-home .inflight-card {\n      border-color: color-mix(in srgb, var(--change) 27%, var(--dsw-alias-border-l2));\n    }\n.mlwf-root.mlwf-home .inflight-card:hover {\n      border-color: color-mix(in srgb, var(--change) 43%, var(--dsw-alias-border-l2));\n    }\n.mlwf-root.mlwf-home .inflight-kicker .icon, .mlwf-root.mlwf-home .change-kicker .icon { color: var(--change); }\n.mlwf-root.mlwf-home .inflight-card.approved {\n      border-color: color-mix(in srgb, var(--success) 28%, var(--dsw-alias-border-l2));\n      background: color-mix(in srgb, var(--success-bg) 48%, var(--dsw-alias-bg-layer-1));\n    }\n.mlwf-root.mlwf-home .inflight-card.approved:hover {\n      border-color: color-mix(in srgb, var(--success) 44%, var(--dsw-alias-border-l2));\n    }\n.mlwf-root.mlwf-home .version-item.is-current {\n      background: color-mix(in srgb, var(--success-bg) 78%, var(--dsw-alias-bg-layer-1));\n    }\n.mlwf-root.mlwf-home .version-item.is-active {\n      border-color: color-mix(in srgb, var(--info) 32%, var(--dsw-alias-border-l1));\n      background: color-mix(in srgb, var(--info-bg) 62%, var(--dsw-alias-bg-layer-1));\n      color: var(--dsw-alias-label-primary);\n    }\n.mlwf-root.mlwf-home .version-item.is-approved {\n      border-color: color-mix(in srgb, var(--success) 34%, var(--dsw-alias-border-l1));\n      background: color-mix(in srgb, var(--success-bg) 78%, var(--dsw-alias-bg-layer-1));\n    }\n.mlwf-root.mlwf-home .side-card.gate {\n      background: color-mix(in srgb, var(--warn-bg) 48%, var(--dsw-alias-bg-layer-1));\n    }\n.mlwf-root.mlwf-home .side-card.approved {\n      background: color-mix(in srgb, var(--success-bg) 62%, var(--dsw-alias-bg-layer-1));\n    }\n.mlwf-root.mlwf-home .section-count, .mlwf-root.mlwf-home .section-label .section-count {\n      background: var(--info-bg);\n      color: var(--info);\n    }\n.mlwf-root.mlwf-home .section-label .section-count.attention {\n      background: var(--warn-bg);\n      color: var(--warn);\n    }\n.mlwf-root.mlwf-home .method-tab .tab-count {\n      background: var(--info-bg);\n      color: var(--info);\n    }\n.mlwf-root.mlwf-home .rail-nav-item.is-active {\n      background: color-mix(in srgb, var(--info-bg) 54%, var(--dsw-alias-bg-layer-2));\n      box-shadow: inset 2px 0 0 var(--info);\n    }\n.mlwf-root.mlwf-home .tree-item.is-active {\n      background: color-mix(in srgb, var(--info-bg) 50%, var(--dsw-alias-bg-layer-2));\n      box-shadow: inset 2px 0 0 var(--info);\n    }\n.mlwf-root.mlwf-home .method-tab.is-active {\n      color: var(--dsw-alias-label-primary);\n      box-shadow: inset 0 -2px 0 var(--info);\n    }\n.mlwf-root.mlwf-home .file-row.is-active {\n      background: color-mix(in srgb, var(--info-bg) 50%, var(--dsw-alias-bg-layer-2));\n      box-shadow: inset 2px 0 0 var(--info);\n    }\n.mlwf-root.mlwf-home .filter-btn.is-active, .mlwf-root.mlwf-home .seg-tab.is-active, .mlwf-root.mlwf-home .scenario-btn.is-active {\n      background: color-mix(in srgb, var(--info-bg) 55%, var(--dsw-alias-bg-layer-2));\n      color: var(--dsw-alias-label-primary);\n      box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--info) 22%, var(--dsw-alias-border-l1));\n    }\n.mlwf-root.mlwf-home .fact-grid { margin-bottom: 10px; }\n.mlwf-root.mlwf-home .metric-card.change .metric-icon { background: var(--change-bg); color: var(--change); }\n.mlwf-root.mlwf-home .section-count {\n      display: inline-grid;\n      place-items: center;\n      min-width: 15px;\n      height: 15px;\n      padding: 0 4px;\n      border-radius: 999px;\n      font-size: 9.5px;\n      font-weight: 650;\n      letter-spacing: 0;\n      line-height: 1;\n    }\n.mlwf-root.mlwf-home .tree-main { display: flex; flex-direction: column; gap: 2px; }\n.mlwf-root.mlwf-home .later-gate-row-main { display: flex; flex-direction: column; gap: 2px; }\n.mlwf-root.mlwf-home .filter-btn.is-active, .mlwf-root.mlwf-home .seg-tab.is-active, .mlwf-root.mlwf-home .scenario-btn.is-active {\n      background: var(--dsw-alias-bg-layer-2);\n      color: var(--dsw-alias-label-primary);\n      box-shadow: inset 0 0 0 1px var(--dsw-alias-border-l1);\n    }\n\n    .mlwf-root.mlwf-home {\n      --info: var(--dsw-alias-state-business-primary);\n      --info-bg: color-mix(in srgb, var(--info) 12%, transparent);\n      --change: var(--dsw-alias-state-done-primary);\n      --change-bg: color-mix(in srgb, var(--change) 12%, transparent);\n      display: flex;\n      flex-direction: column;\n      width: 100%;\n      height: 100%;\n      min-height: 0;\n      overflow: hidden;\n      background: var(--dsw-alias-bg-base);\n      font-size: 14px;\n    }\n    .mlwf-root.mlwf-home .home-frame {\n      display: flex;\n      flex: 1 1 auto;\n      flex-direction: column;\n      min-height: 0;\n      padding: 16px clamp(16px, 2.2vw, 28px) 20px;\n    }\n    .mlwf-root.mlwf-home .home-top { flex: 0 0 auto; }\n    .mlwf-root.mlwf-home .home-note {\n      flex: 0 0 auto;\n      margin: 4px 2px 12px;\n    }\n    .mlwf-root.mlwf-home .workspace-shell {\n      flex: 1 1 auto;\n      height: auto;\n      min-height: 0;\n    }\n    .mlwf-root.mlwf-home .workspace-select {\n      height: 32px;\n      max-width: 240px;\n      padding: 0 8px;\n      border: 1px solid var(--dsw-alias-border-l1);\n      border-radius: 9px;\n      background: var(--dsw-alias-bg-layer-1);\n      color: var(--dsw-alias-label-secondary);\n      font: inherit;\n      font-size: 12px;\n    }\n    .mlwf-root.mlwf-home .workspace-select:hover { color: var(--dsw-alias-label-primary); border-color: var(--dsw-alias-border-l2); }\n    .mlwf-root.mlwf-home .page-state {\n      display: grid;\n      flex: 1;\n      place-items: center;\n      padding: 28px;\n      min-height: 320px;\n    }\n    .mlwf-root.mlwf-home .page-state .mlwf-empty-state { max-width: 560px; }\n    .mlwf-root.mlwf-home .home-warning { margin-bottom: 10px; }\n    .mlwf-root.mlwf-home .note-strip.warning {\n      border-color: color-mix(in srgb, var(--warn) 26%, transparent);\n      background: color-mix(in srgb, var(--warn-bg) 58%, var(--dsw-alias-bg-layer-1));\n    }\n    .mlwf-root.mlwf-home .note-strip.warning > .icon { color: var(--warn); }\n    .mlwf-root.mlwf-home .source-dialog {\n      width: min(920px, calc(100vw - 40px));\n      max-height: min(780px, calc(100vh - 40px));\n    }\n    .mlwf-root.mlwf-home .source-dialog .source-preview { max-height: 62vh; }\n    .mlwf-root.mlwf-home .source-dialog .source-preview pre { max-height: 56vh; }\n    .mlwf-root.mlwf-home .context-head .text-btn { white-space: nowrap; }\n    .mlwf-root.mlwf-home .session-pill {\n      display: inline-flex;\n      align-items: center;\n      gap: 5px;\n      padding: 2px 7px;\n      border: 1px solid var(--dsw-alias-border-l1);\n      border-radius: 999px;\n      color: var(--dsw-alias-label-secondary);\n      font-size: 10.5px;\n      line-height: 1.55;\n      white-space: nowrap;\n    }\n    .mlwf-root.mlwf-home .session-pill .icon { color: var(--info); }\n    .mlwf-root.mlwf-home .home-action-note {\n      margin: 8px 0 0;\n      color: var(--dsw-alias-label-secondary);\n      font-size: 11.5px;\n      line-height: 1.45;\n    }\n    .mlwf-root.mlwf-home .structural-notes {\n      margin: 8px 0 0;\n      padding-left: 17px;\n      color: var(--dsw-alias-label-secondary);\n      font-size: 11px;\n      line-height: 1.5;\n    }\n    .mlwf-root.mlwf-home .structural-notes li + li { margin-top: 3px; }\n\n    .mlwf-root.mlwf-home .method-tree-empty {\n      margin: 6px 2px 2px;\n      color: var(--dsw-alias-label-secondary);\n      font-size: 11px;\n      line-height: 1.5;\n    }\n    .mlwf-root.mlwf-home .source-retry {\n      margin: 0;\n      padding: 0 10px 10px;\n    }\n"

    const CHAT_ICONS = {
      workflow: '<circle cx="5" cy="6" r="2"></circle><path d="M7 6h4a2 2 0 0 1 2 2v4a2 2 0 0 0 2 2h2"></path><circle cx="5" cy="12" r="2"></circle><path d="M7 12h4a2 2 0 0 1 2 2"></path><circle cx="5" cy="18" r="2"></circle><path d="M7 18h9"></path>',
      method: '<path d="M12 3 4 7.5v9L12 21l8-4.5v-9L12 3Z"></path><path d="M4 7.5 12 12l8-4.5M12 12v9"></path>',
      change: '<path d="M4 7h11"></path><path d="m12 4 3 3-3 3"></path><path d="M20 17H9"></path><path d="m12 14-3 3 3 3"></path>',
      shield: '<path d="M12 3 5 6v5c0 4.2 2.7 7.5 7 10 4.3-2.5 7-5.8 7-10V6l-7-3Z"></path><path d="m9 12 2 2 4-4"></path>',
      check: '<path d="m5 12 4.5 4.5L19 6.5"></path>',
      warning: '<path d="M12 4 3 20h18L12 4Z"></path><path d="M12 9v5"></path><circle cx="12" cy="17" r=".7" fill="currentColor" stroke="none"></circle>',
      clock: '<circle cx="12" cy="12" r="8"></circle><path d="M12 8v4l3 2"></path>',
      file: '<path d="M7 3h7l4 4v14H7V3Z"></path><path d="M14 3v5h4"></path>',
      external: '<path d="M14 5h5v5"></path><path d="M19 5 11 13"></path><path d="M10 6H6a1 1 0 0 0-1 1v11a1 1 0 0 0 1 1h11a1 1 0 0 0 1-1v-4"></path>',
      chevronLeft: '<path d="m14.5 6-5 6 5 6"></path>',
      chevronRight: '<path d="m9.5 6 5 6-5 6"></path>',
      spark: '<path d="M12 2.8c.8 5.4 3 7.7 8.4 8.4-5.4.7-7.6 3-8.4 8.4-.8-5.4-3-7.7-8.4-8.4 5.4-.7 7.6-3 8.4-8.4Z"></path>',
      search: '<circle cx="11" cy="11" r="6.5"></circle><path d="m16 16 4 4"></path>',
      grid: '<rect x="4" y="4" width="6" height="6" rx="1.5"></rect><rect x="14" y="4" width="6" height="6" rx="1.5"></rect><rect x="4" y="14" width="6" height="6" rx="1.5"></rect><rect x="14" y="14" width="6" height="6" rx="1.5"></rect>',
      close: '<path d="m6 6 12 12M18 6 6 18"></path>',
      dot: '<circle cx="12" cy="12" r="3.5" fill="currentColor" stroke="none"></circle>',
      target: '<circle cx="12" cy="12" r="7"></circle><circle cx="12" cy="12" r="2.5"></circle><path d="M12 2v3M12 19v3M2 12h3M19 12h3"></path>',
      arrowRight: '<path d="M5 12h14"></path><path d="m13 6 6 6-6 6"></path>',
      refresh: '<path d="M20 11a8 8 0 1 0-2.3 5.7"></path><path d="M20 5v6h-6"></path>',
      review: '<path d="M5 4h14v16H5z"></path><path d="M8 8h8M8 12h8M8 16h5"></path>',
    }

    const CHAT_STAGES = [
      { key: 'draft', label: 'Draft', note: 'Change record' },
      { key: 'preapproval', label: 'Pre-approval review', note: 'Independent review' },
      { key: 'approval', label: 'Approve method change', note: 'User gate' },
      { key: 'implementation', label: 'Method implementation', note: 'Method code' },
      { key: 'design', label: 'Design', note: 'Experiment design', markers: [['review', 'Design review'], ['gate', 'End design loop']] },
      { key: 'execution', label: 'Execution', note: 'Experiments and analysis', markers: [['request', 'Experiment implementation request'], ['review', 'Code review'], ['request', 'Run request']] },
      { key: 'finalization', label: 'Finalization', note: 'Report and current view', markers: [['review', 'Finalization review'], ['gate', 'Finalize change']] },
    ]

    function ChatIcon({ name = 'dot', size = 16, className = '' }) {
      return h('svg', {
        className: 'icon' + (className === '' ? '' : ' ' + className),
        width: size,
        height: size,
        viewBox: '0 0 24 24',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 1.7,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        'aria-hidden': true,
        focusable: 'false',
        dangerouslySetInnerHTML: { __html: CHAT_ICONS[name] || CHAT_ICONS.dot },
      })
    }

    function chatBadge(tone, iconName, label) {
      return h(
        'span',
        { className: 'badge badge-' + tone },
        iconName ? h(ChatIcon, { name: iconName, size: 11 }) : null,
        h('span', null, label),
      )
    }

    function chatButton(label, options = {}) {
      const variant = options.variant || 'secondary'
      return h(
        'button',
        {
          key: options.key,
          type: 'button',
          className: 'btn btn-' + variant + (options.className ? ' ' + options.className : ''),
          disabled: options.disabled === true,
          title: options.title,
          onClick: options.onClick,
          'data-action': options.action,
        },
        options.icon ? h(ChatIcon, { name: options.icon, size: 14 }) : null,
        h('span', null, label),
      )
    }

    function chatTextButton(label, options = {}) {
      return h(
        'button',
        {
          key: options.key,
          type: 'button',
          className: 'text-btn' + (options.className ? ' ' + options.className : ''),
          onClick: options.onClick,
          title: options.title,
          disabled: options.disabled === true,
        },
        options.icon ? h(ChatIcon, { name: options.icon, size: 12 }) : null,
        options.icon ? h('span', null, label) : label,
      )
    }

    function chatIconButton(label, options = {}) {
      return h(
        'button',
        {
          type: 'button',
          className: 'icon-btn' + (options.className ? ' ' + options.className : ''),
          'aria-label': label,
          title: options.title || label,
          disabled: options.disabled === true,
          onClick: options.onClick,
        },
        h(ChatIcon, { name: options.icon || 'dot', size: options.size || 15 }),
      )
    }

    function chatVersionStateLabel(state) {
      if (state === 'candidate') return 'candidate'
      if (state === 'approved') return 'approved'
      if (state === 'finalized') return 'finalized'
      return humanStatus(state).toLowerCase()
    }

    function chatVersionIndex(changes) {
      const index = new Map()
      for (const change of changes) {
        for (const version of change.versions ?? []) {
          index.set(`${change.id}:${version.id}`, version)
        }
      }
      return index
    }

    function chatMethodCurrentVersion(method, versionIndex) {
      if (typeof method?.current_version !== 'string' || method.current_version === '') {
        return null
      }
      const exact = `${method.current_change ?? ''}:${method.current_version}`
      if (versionIndex.has(exact)) return versionIndex.get(exact)
      for (const [key, version] of versionIndex) {
        if (key.endsWith(`:${method.current_version}`)) return version
      }
      return null
    }

    function chatReviewOf(change, activeVersion) {
      if (activeVersion === null || activeVersion === undefined) return null
      const headerReview = change.pre_approval_review ?? null
      let versionReview = null
      if (Array.isArray(activeVersion.reviews)) {
        const reviews = activeVersion.reviews
          .filter((review) => review && review.gate === 'pre-approval')
          .sort((left, right) => {
            const round = (right.round ?? 0) - (left.round ?? 0)
            if (round !== 0) return round
            const leftTime = Date.parse(left.reviewed_at ?? '')
            const rightTime = Date.parse(right.reviewed_at ?? '')
            return (Number.isFinite(rightTime) ? rightTime : 0) -
              (Number.isFinite(leftTime) ? leftTime : 0)
          })
        versionReview = reviews[0] ?? null
      }
      const chosen = versionReview ?? headerReview
      if (chosen === null) return null
      const versionRequired = ['method', 'design', 'analysis'].includes(
        activeVersion.change_class,
      )
      const versionRecorded = versionReview !== null
      const gateReady =
        chosen.verdict === 'ready' &&
        headerReview?.verdict === 'ready' &&
        (versionRecorded ? versionReview.verdict === 'ready' : !versionRequired)
      return {
        verdict: chosen.verdict,
        reviewer: chosen.reviewer,
        reviewedAt: chosen.reviewed_at ?? null,
        round: versionReview?.round ?? null,
        note: versionReview?.note ?? null,
        notes: versionReview?.note ? [versionReview.note] : [],
        source: versionReview !== null ? 'version' : 'change',
        versionRecorded,
        versionRequired,
        headerRecorded: headerReview !== null,
        gateReady,
      }
    }

    function chatReviewPendingTitle(review) {
      if (review === null) return 'Pre-approval review pending'
      if (review.versionRequired && !review.versionRecorded) {
        return 'Version review not recorded'
      }
      if (!review.headerRecorded) return 'Review summary not recorded'
      return 'Review summary not ready'
    }

    function chatReviewPendingCopy(review, versionId) {
      if (review === null) {
        return `The ${versionId} pre-approval review has not been recorded yet.`
      }
      if (review.versionRequired && !review.versionRecorded) {
        return `The ${versionId} active version has no version-scoped pre-approval review; the approval gate requires one.`
      }
      if (!review.headerRecorded) {
        return `The ${versionId} version review is recorded, but the change record's pre-approval review summary is not yet recorded.`
      }
      return `The ${versionId} version review is recorded, but the change record's pre-approval review summary does not record a ready verdict.`
    }

    function chatStateOf(change, review, activeVersion) {
      if (change.status === 'implemented' || activeVersion?.state === 'implemented') {
        return 'implemented'
      }
      if (change.status === 'finalized' || activeVersion?.state === 'finalized') {
        return 'finalized'
      }
      if (activeVersion?.state === 'superseded' ||
        activeVersion?.state === 'rejected' ||
        activeVersion?.state === 'deferred') {
        return 'closed'
      }
      if (change.status === 'approved' || activeVersion?.state === 'approved') {
        return 'approved'
      }
      if (change.status === 'proposed') {
        if (!review) return 'review-pending'
        if (review.verdict === 'revise') return 'needs-revision'
        if (review.verdict === 'ready') {
          return review.gateReady ? 'pending-gate' : 'review-pending'
        }
        return 'review-pending'
      }
      return 'closed'
    }

    function chatPrimaryOf(change, claimsById) {
      if (change.primary_claim) {
        const claim = claimsById.get(change.primary_claim)
        return {
          kind: 'claim',
          label: 'Primary claim',
          id: change.primary_claim,
          statement: claim?.statement ?? '',
        }
      }
      if (change.primary_decision) {
        return {
          kind: 'decision',
          label: 'Primary decision',
          id: null,
          statement: change.primary_decision,
        }
      }
      return null
    }

    function chatBuildData(body) {
      const view = body.view
      const changes = Array.isArray(view.changes) ? view.changes : []
      const methods = Array.isArray(view.methods) ? view.methods : []
      const claims = Array.isArray(view.claims) ? view.claims : []
      const methodsById = new Map(methods.map((method) => [method.id, method]))
      const claimsById = new Map(claims.map((claim) => [claim.id, claim]))
      const versionIndex = chatVersionIndex(changes)
      const mapped = []
      for (const change of changes) {
        const activeVersion = (change.versions ?? []).find(
          (version) => version.id === change.active_version,
        ) ?? null
        if (activeVersion === null) continue
        const review = chatReviewOf(change, activeVersion)
        const state = chatStateOf(change, review, activeVersion)
        if (!['pending-gate', 'needs-revision', 'review-pending', 'approved'].includes(state)) {
          continue
        }
        const methodRows = (change.methods ?? [])
          .map((methodId) => methodsById.get(methodId))
          .filter(Boolean)
          .map((method) => ({
            method,
            currentChange: method.current_change ?? null,
            currentVersionId: method.current_version ?? null,
            currentVersion: chatMethodCurrentVersion(method, versionIndex),
          }))
        const currentRow = methodRows.find(
          (row) => row.currentVersion !== null || row.currentVersionId !== null,
        ) ?? null
        mapped.push({
          id: change.id,
          title: change.title,
          summary: change.summary ?? activeVersion.summary,
          status: change.status,
          created: change.created ?? null,
          state,
          activeVersion,
          review,
          primary: chatPrimaryOf(change, claimsById),
          methods: methodRows,
          currentVersion: currentRow?.currentVersion ?? null,
          currentVersionId: currentRow?.currentVersionId ?? currentRow?.currentVersion?.id ?? null,
          currentChange: currentRow?.currentChange ?? null,
          manifestPath: change.versions_path ?? null,
          changePath: change.path ?? null,
          raw: change,
        })
      }
      const rank = {
        'pending-gate': 0,
        'needs-revision': 1,
        'review-pending': 2,
        approved: 3,
      }
      const sorted = [...mapped].sort((left, right) => {
        const byState = rank[left.state] - rank[right.state]
        if (byState !== 0) return byState
        const leftTime = Date.parse(left.review?.reviewedAt ?? left.created ?? '')
        const rightTime = Date.parse(right.review?.reviewedAt ?? right.created ?? '')
        const byTime = (Number.isFinite(rightTime) ? rightTime : 0) -
          (Number.isFinite(leftTime) ? leftTime : 0)
        if (byTime !== 0) return byTime
        return left.id.localeCompare(right.id)
      })
      const pendingGates = sorted.filter((change) => change.state === 'pending-gate')
      const approved = sorted.filter((change) => change.state === 'approved')
      return {
        repository: typeof body.repository === 'string' ? body.repository : null,
        workspaceId: typeof body.workspace_id === 'string' ? body.workspace_id : null,
        sessionId: typeof body.session_id === 'string' ? body.session_id : null,
        pageRepository: typeof body.page_repository === 'string' ? body.page_repository : null,
        fetchedAt: typeof body.fetched_at === 'string' ? body.fetched_at : null,
        changes: sorted,
        lead: sorted[0] ?? null,
        pendingGates,
        approved,
        methods,
        claims,
      }
    }

    function chatCardKey(change) {
      if (!change) return null
      return [
        change.id,
        change.state,
        change.activeVersion?.id ?? '',
        change.activeVersion?.state ?? '',
        change.review?.verdict ?? '',
        change.review?.round ?? '',
        change.review?.reviewedAt ?? '',
        change.review?.note ?? '',
      ].join('|')
    }

    function chatPrompt(kind, change) {
      const version = change.activeVersion?.id
      const versionPhrase = version === null || version === undefined
        ? 'the candidate version'
        : `version ${version}`
      if (kind === 'approve-implement') {
        return `I approve method change ${change.id} (${versionPhrase}). Please record the change approval gate and begin method implementation. Do not start experiment execution; follow the approved change record.`
      }
      if (kind === 'approve-only') {
        return `I approve method change ${change.id} (${versionPhrase}). Please record the change approval gate and do not start method implementation yet; stop after recording the gate.`
      }
      if (kind === 'revise') {
        return `Please prepare the next candidate version of method change ${change.id}. The current pre-approval review is recorded; I want to address its findings before approval. Do not begin method implementation.`
      }
      if (kind === 'implement') {
        return `The method change ${change.id} (${versionPhrase}) is approved. Please begin method implementation according to the approved change record. Do not start experiment execution.`
      }
      if (kind === 'finalize-sync') {
        return `The method change ${change.id} (${versionPhrase}) is finalized and its current_change/current_version pointers now name it. Please synchronize the current method view for every affected method: update description.md, literature_positioning.md, and results.md to reflect the finalized version, then validate the documentation tree. Do not change the change status or version state.`
      }
      return ''
    }

    function chatFileAddress(sessionId, path) {
      const normalized = String(path ?? '').replace(/\\/g, '/').replace(/^(?:\.\/)+/, '')
      const encoded = normalized.split('/').map((segment) =>
        encodeURIComponent(segment).replace(/%3A/gi, ':'),
      ).join('/')
      return `dsh-resource://file/session/${encodeURIComponent(sessionId)}/${encoded}`
    }

    const chatFilePaneIds = new Map()

    function openChatFile(ctx, sessionId, path) {
      const address = chatFileAddress(sessionId, path)
      const sidebar = ctx.sidebarRight
      const remembered = chatFilePaneIds.get(sessionId)
      if (remembered !== undefined) {
        try {
          sidebar.openResource(address, { paneId: remembered })
          return
        } catch {
          chatFilePaneIds.delete(sessionId)
        }
      }
      const created = typeof sidebar.split === 'function' ? sidebar.split() : undefined
      if (created !== undefined) {
        chatFilePaneIds.set(sessionId, created)
        sidebar.openResource(address, { paneId: created })
        return
      }
      sidebar.openResource(address, { preferNewPane: true })
    }

    async function chatFetchWorkflow(sessionId, signal) {
      const url = `${API_PATH}?${new URLSearchParams({ session: sessionId })}`
      const { response, body } = await fetchJson(url, signal)
      if (!response.ok) {
        const failure = classifyFailure(response, body)
        throw makeUiError(failure.key, failure.message)
      }
      if (
        body === null ||
        typeof body !== 'object' ||
        body.view === null ||
        typeof body.view !== 'object' ||
        body.view.schema_version !== SCHEMA_VERSION
      ) {
        throw makeUiError('schema')
      }
      return body
    }

    async function chatRecordTransition(sessionId, target, action, options = {}) {
      if (typeof sessionId !== 'string' || sessionId === '') {
        throw new Error('This workflow is not attached to an active conversation.')
      }
      const experiment = options.kind === 'experiment'
      const version = experiment ? null : target.activeVersion?.id
      const note = typeof options.note === 'string' ? options.note : ''
      const waiver =
        typeof options.evidenceWaiver === 'string' ? options.evidenceWaiver : ''
      const url = `${TRANSITIONS_PATH}?${new URLSearchParams({ session: sessionId })}`
      let response
      try {
        response = await fetch(url, {
          method: 'POST',
          cache: 'no-store',
          credentials: 'same-origin',
          headers: {
            accept: 'application/json',
            'content-type': 'application/json',
          },
          body: JSON.stringify({
            action,
            ...(experiment ? { experiment: target.id } : { change: target.id }),
            ...(experiment || version === undefined || version === null
              ? {}
              : { version }),
            ...(note !== '' ? { note } : {}),
            ...(waiver !== '' ? { evidence_waiver: waiver } : {}),
          }),
        })
      } catch {
        throw new Error(
          'The workflow decision route could not be reached. Refresh the workflow before retrying.',
        )
      }
      let body = null
      try {
        body = await response.json()
      } catch {
        body = null
      }
      if (!response.ok) {
        const message = typeof body?.error?.message === 'string'
          ? body.error.message
          : ''
        throw new Error(
          message || `The workflow decision route returned HTTP ${response.status}. Refresh the workflow before retrying.`,
        )
      }
      if (
        body === null ||
        typeof body !== 'object' ||
        body.transition === null ||
        typeof body.transition !== 'object'
      ) {
        throw new Error(
          'The workflow decision route returned an unreadable response. Refresh the workflow before retrying.',
        )
      }
      return body.transition
    }

    async function chatRecordApproval(sessionId, change) {
      return chatRecordTransition(sessionId, change, 'approve')
    }

    function useChatWorkflow(sessionId, options = {}) {
      const live = options.live === true
      const [data, setData] = useState(null)
      const [error, setError] = useState(null)
      const [loading, setLoading] = useState(true)
      const dataRef = useRef(null)
      const mountedRef = useRef(true)
      const sequenceRef = useRef(0)
      const controllerRef = useRef(null)
      const wasLiveRef = useRef(null)
      const load = useCallback(async (loadOptions = {}) => {
        if (typeof sessionId !== 'string' || sessionId === '') return
        controllerRef.current?.abort()
        const controller = new AbortController()
        controllerRef.current = controller
        const sequence = ++sequenceRef.current
        if (dataRef.current === null || loadOptions.reset === true) setLoading(true)
        try {
          const body = await chatFetchWorkflow(sessionId, controller.signal)
          if (!mountedRef.current || sequence !== sequenceRef.current) return
          const next = chatBuildData(body)
          dataRef.current = next
          setData(next)
          setError(null)
        } catch (cause) {
          if (cause?.name === 'AbortError') return
          if (!mountedRef.current || sequence !== sequenceRef.current) return
          setError({
            key: cause?.workflowKey ?? 'network',
            message: cause instanceof Error ? cause.message : String(cause),
          })
        } finally {
          if (mountedRef.current && sequence === sequenceRef.current) {
            setLoading(false)
          }
        }
      }, [sessionId])
      useEffect(() => {
        mountedRef.current = true
        dataRef.current = null
        setData(null)
        setError(null)
        setLoading(true)
        void load({ reset: true })
        return () => {
          mountedRef.current = false
          sequenceRef.current += 1
          controllerRef.current?.abort()
        }
      }, [load])
      useEffect(() => {
        if (!live) {
          wasLiveRef.current = false
          return
        }
        if (wasLiveRef.current === false) void load()
        wasLiveRef.current = true
        const timer = setInterval(() => {
          if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return
          void load()
        }, 6000)
        return () => clearInterval(timer)
      }, [live, load])
      return { data, error, loading, refresh: load }
    }

    const CHAT_CLOSE_STYLES = `
.mlwf-root .close-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  margin-top: 10px;
  padding-top: 9px;
  border-top: 1px solid var(--dsw-alias-border-l1);
}
.mlwf-root .close-actions-label {
  margin-right: 2px;
  color: var(--dsw-alias-label-tertiary);
  font-size: 10.5px;
}
.mlwf-root .close-actions .btn {
  height: 30px;
  padding: 0 10px;
  font-size: 11.5px;
}
.mlwf-root .close-reason-field {
  display: flex;
  flex-direction: column;
  gap: 5px;
  margin-top: 13px;
}
.mlwf-root .close-reason-label {
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
  font-weight: 600;
}
.mlwf-root .close-reason {
  width: 100%;
  min-height: 76px;
  resize: vertical;
  padding: 8px 9px;
  border: 1px solid var(--dsw-alias-border-l1);
  border-radius: 9px;
  background: var(--dsw-alias-bg-base);
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 12px;
  line-height: 1.5;
}
.mlwf-root .close-reason:focus-visible {
  outline: 2px solid var(--focus-ring);
  outline-offset: 1px;
}
.mlwf-root .gate-icon.info {
  background: var(--info-bg);
  color: var(--info);
}
.mlwf-root.mlwf-tab {
  background: var(--dsw-alias-bg-base);
}
.mlwf-root.mlwf-tab > .side-head {
  height: 38px;
  padding: 0;
  border-bottom: 0.5px solid var(--dsw-alias-border-l3);
}
.mlwf-root.mlwf-tab .side-modes {
  height: 100%;
  padding: 4px 9px;
  align-items: center;
  border-bottom: 0;
}
.mlwf-root .gate-icon.idle {
  background: var(--dsw-alias-bg-layer-2);
  color: var(--dsw-alias-label-secondary);
}
.mlwf-root .gate-icon.error {
  background: var(--error-bg);
  color: var(--error);
}
`

    function ChatStyles() {
      return h('style', null, CHAT_STYLES + CHAT_CLOSE_STYLES)
    }

    function ChatFeedback({ feedback }) {
      if (!feedback) return null
      return h(
        'p',
        {
          className: 'mlwf-feedback' + (feedback.tone === 'error' ? ' error' : ''),
          role: feedback.tone === 'error' ? 'alert' : 'status',
        },
        feedback.text,
      )
    }

    function ChatLoading() {
      return h(
        'div',
        { className: 'working mlwf-loading', role: 'status' },
        h('span', { className: 'spinner', 'aria-hidden': true }),
        h('span', null, 'Loading workflow records…'),
      )
    }

    function ChatErrorState({ t, error, loading, onRetry }) {
      return h(
        'div',
        { className: 'mlwf-empty-state', role: 'alert' },
        h('div', { className: 'kicker' }, 'Workflow'),
        h('h2', { className: 'mlwf-empty-title' }, 'Could not load workflow records'),
        h('p', { className: 'mlwf-empty-copy' }, describeError(error, t)),
        error?.key === 'reader' && error.message
          ? h('pre', { className: 'mlwf-diagnostic' }, error.message)
          : null,
        chatButton('Retry', {
          variant: 'secondary',
          onClick: onRetry,
          disabled: loading,
        }),
      )
    }

    function ChatEmptyState({ title, copy, actionLabel, actionIcon, onAction }) {
      return h(
        'div',
        { className: 'mlwf-empty-state' },
        h('div', { className: 'kicker' }, 'Workflow'),
        h('h2', { className: 'mlwf-empty-title' }, title),
        copy ? h('p', { className: 'mlwf-empty-copy' }, copy) : null,
        actionLabel
          ? chatButton(actionLabel, {
              variant: 'secondary',
              icon: actionIcon || 'external',
              onClick: onAction,
            })
          : null,
      )
    }

    function ChatVersionBadge({ change }) {
      const version = change.activeVersion
      const visual = lifecycleStatusVisual(version.state)
      return chatBadge(
        visual.tone,
        visual.icon,
        `${version.id} ${chatVersionStateLabel(version.state)}`,
      )
    }

    function ChatReviewStatus({ change }) {
      const review = change.review
      if (change.state === 'needs-revision') {
        return h(
          React.Fragment,
          null,
          chatBadge('warn', 'warning', 'Changes requested'),
          chatBadge('warn', 'clock', 'Re-review pending'),
        )
      }
      if (!review) return chatBadge('idle', 'clock', 'Pre-approval review pending')
      if (review.verdict === 'revise') {
        return h(
          React.Fragment,
          null,
          chatBadge('warn', 'warning', 'Changes requested'),
          chatBadge('warn', 'clock', 'Re-review pending'),
        )
      }
      if (!review.gateReady) {
        const versionMissing =
          review.versionRequired && !review.versionRecorded
        return h(
          React.Fragment,
          null,
          chatBadge('success', 'check', 'Pre-approval review recorded'),
          versionMissing
            ? chatBadge('warn', 'clock', 'Version review not recorded')
            : chatBadge('warn', 'clock', 'Change review summary not ready'),
        )
      }
      return h(
        React.Fragment,
        null,
        chatBadge('success', 'check', 'Pre-approval review complete'),
        chatBadge('success', 'check', 'No blocking findings'),
      )
    }

    function ChatVerdictStrip({ change, variant = 'strip' }) {
      if (change.state === 'approved') return null
      const versionId = change.activeVersion.id
      const decision = variant === 'decision'
      const base = decision ? 'decision-verdict' : 'verdict-strip'
      const nameClass = decision ? 'decision-verdict-name' : 'verdict-name'
      const detailClass = decision ? 'decision-verdict-detail' : 'verdict-detail'
      let warn = false
      let seal = 'check'
      let name = 'Pre-approval review complete'
      let detail = `No blocking findings · ${versionId} · Review recorded`
      const review = change.review
      if (review === null) {
        warn = true
        seal = 'clock'
        name = 'Pre-approval review pending'
        detail = `${versionId} · No independent review recorded`
      } else if (review.verdict === 'revise' || change.state === 'needs-revision') {
        warn = true
        seal = 'clock'
        name = 'Changes requested'
        detail = `${versionId} · Verdict revise · Next candidate needed`
      } else if (!review.gateReady) {
        warn = true
        seal = 'clock'
        if (review.versionRequired && !review.versionRecorded) {
          name = 'Version review not recorded'
          detail = `${versionId} · Active version needs a pre-approval review`
        } else {
          name = 'Pre-approval review recorded'
          detail = review.headerRecorded
            ? `${versionId} · Change review summary is not ready`
            : `${versionId} · Change review summary not yet recorded`
        }
      }
      return h(
        'div',
        { className: base + (warn ? ' warn' : '') },
        h(
          'span',
          { className: 'verdict-seal' + (warn ? ' warn' : '') },
          h(ChatIcon, { name: seal, size: 15 }),
        ),
        h(
          'div',
          null,
          h('div', { className: nameClass }, name),
          h('div', { className: detailClass }, detail),
        ),
      )
    }

    function ChatMiniRail({ change, request = null }) {
      const steps = []
      if (change.state === 'pending-gate') {
        steps.push({ label: 'Pre-approval review', cls: 'done', icon: 'check', status: 'Completed' })
        steps.push({ label: 'Approve method change', cls: 'current', icon: 'shield', status: 'Current step' })
        steps.push({ label: 'Method implementation', cls: 'future', icon: 'dot', status: 'Upcoming' })
      } else if (change.state === 'review-pending') {
        steps.push({ label: 'Pre-approval review', cls: 'current', icon: 'clock', status: 'Current step' })
        steps.push({ label: 'Approve method change', cls: 'future', icon: 'dot', status: 'Upcoming' })
        steps.push({ label: 'Method implementation', cls: 'future', icon: 'dot', status: 'Upcoming' })
      } else if (change.state === 'needs-revision') {
        steps.push({ label: 'Next version', cls: 'current', icon: 'clock', status: 'Current step' })
        steps.push({ label: 'Re-review', cls: 'future', icon: 'dot', status: 'Upcoming' })
        steps.push({ label: 'Approve method change', cls: 'future', icon: 'dot', status: 'Upcoming' })
      } else {
        steps.push({ label: 'Pre-approval review', cls: 'done', icon: 'check', status: 'Completed' })
        steps.push({ label: 'Approve method change', cls: 'done', icon: 'check', status: 'Completed' })
        steps.push({
          label: 'Method implementation',
          cls: request ? 'current working' : 'current',
          icon: 'arrowRight',
          status: 'Current step',
        })
      }
      return h(
        'div',
        { className: 'mini-rail', role: 'list', 'aria-label': 'Change progress' },
        steps.map((step, index) =>
          h(
            React.Fragment,
            { key: step.label },
            index > 0
              ? h('span', { className: 'mini-rail-connector', 'aria-hidden': true })
              : null,
            h(
              'div',
              {
                className: 'mini-rail-step ' + step.cls,
                role: 'listitem',
                'aria-current': step.cls.includes('current') ? 'step' : undefined,
              },
              h(
                'span',
                { className: 'mini-dot', 'aria-hidden': true },
                h(ChatIcon, { name: step.icon, size: 10 }),
              ),
              h(
                'span',
                null,
                step.label,
                h('span', { className: 'sr-only' }, ', ' + step.status),
              ),
            ),
          ),
        ),
      )
    }

    function ChatVersionTrail({ change, onOpenManifest }) {
      const active = change.activeVersion
      const current = change.currentVersion
      const currentId = current?.id ?? change.currentVersionId
      const showCurrent = currentId !== null && currentId !== undefined && currentId !== active.id
      const currentSummary = current?.summary ?? 'Current method version'
      const currentState = current === null
        ? 'current'
        : current.state === 'finalized'
          ? 'finalized · current'
          : chatVersionStateLabel(current.state) + ' · current'
      const item = (version, options) => h(
        'div',
        {
          className: 'version-item' + (options.className ? ' ' + options.className : ''),
          title: options.title,
        },
        h(
          'div',
          { className: 'version-state' },
          h('span', { className: 'mono' }, options.id),
          h('span', null, options.state),
        ),
        h('div', { className: 'version-summary' }, options.summary),
      )
      return h(
        'div',
        { className: 'version-trail', role: 'group', 'aria-label': 'Version trail' },
        h(
          'div',
          { className: 'version-trail-row' },
          showCurrent
            ? item(current, {
                id: currentId,
                state: currentState,
                summary: currentSummary,
                className: 'is-current',
                title: `${currentId} · ${currentSummary}`,
              })
            : null,
          showCurrent
            ? h(
                'span',
                { className: 'version-arrow', 'aria-hidden': true },
                h(ChatIcon, { name: 'arrowRight', size: 11 }),
              )
            : null,
          item(active, {
            id: active.id,
            state: chatVersionStateLabel(active.state),
            summary: active.summary,
            className: 'is-active',
            title: `${active.id} · ${active.summary}`,
          }),
        ),
        change.manifestPath
          ? chatTextButton('Version manifest', {
              icon: 'file',
              title: change.manifestPath,
              onClick: onOpenManifest,
            })
          : null,
      )
    }

    function ChatPrimary({ change }) {
      if (!change.primary) return null
      return h(
        'div',
        { className: 'focus-claim' },
        h('div', { className: 'focus-claim-label' }, change.primary.label),
        h(
          'div',
          { className: 'focus-claim-text' },
          change.primary.id
            ? h(React.Fragment, null, h('span', { className: 'mono' }, change.primary.id), ' · ', change.primary.statement)
            : change.primary.statement,
        ),
      )
    }

    function ChatMethodCard({ row }) {
      const method = row.method
      const version = row.currentVersion
      return h(
        'article',
        { className: 'side-card method-card compact' },
        h(
          'div',
          { className: 'object-row' },
          h(
            'span',
            { className: 'object-icon method' },
            h(ChatIcon, { name: 'method', size: 17 }),
          ),
          h(
            'div',
            { className: 'object-main' },
            h('div', { className: 'object-title' }, method.title),
            h(
              'div',
              { className: 'object-meta' },
              h('span', { className: 'kind-pill' }, method.kind),
              h('span', { className: 'mono' }, row.currentChange ?? 'No current change'),
              h('span', { className: 'mono' }, row.currentVersionId ?? 'No finalized version'),
              version
                ? chatBadge('success', 'check', 'finalized')
                : row.currentVersionId
                  ? chatBadge('idle', 'dot', 'current')
                  : null,
            ),
          ),
        ),
      )
    }

    function ChatCurrentMethods({ change }) {
      if (!change || (change.methods ?? []).length === 0) return null
      return h(
        'section',
        { className: 'side-section' },
        h(
          'div',
          { className: 'section-label' },
          change.methods.length === 1 ? 'Current method' : 'Current methods',
        ),
        change.methods.map((row) => h(ChatMethodCard, { key: row.method.id, row })),
      )
    }

    function ChatStageRail({ change, request = null }) {
      const state = change.state
      const items = CHAT_STAGES.map((stage) => {
        let cls = 'future'
        let itemNote = stage.note
        if (stage.key === 'draft') cls = 'done'
        if (stage.key === 'preapproval') {
          if (state === 'pending-gate' || state === 'approved') {
            cls = 'done'
          } else if (state === 'needs-revision') {
            cls = 'current'
            itemNote = 'Changes requested'
          } else {
            cls = 'current'
            itemNote = change.review ? 'Review summary not ready' : 'Review pending'
          }
        }
        if (stage.key === 'approval') {
          if (state === 'approved') {
            cls = 'done'
            itemNote = 'Recorded'
          } else if (state === 'pending-gate') {
            cls = 'current'
            itemNote = 'Pending your approval'
          } else if (state === 'needs-revision') {
            itemNote = 'Pending after re-review'
          } else {
            itemNote = 'Pending after review'
          }
        }
        if (stage.key === 'implementation' && state === 'approved') {
          cls = 'current'
          itemNote = request ? 'Requested' : 'Not marked complete'
        }
        const statusText = cls === 'current' ? 'Current step' : cls === 'done' ? 'Completed' : 'Upcoming'
        let dot = 'dot'
        if (cls === 'done') dot = 'check'
        else if (cls === 'current') {
          if (stage.key === 'preapproval') dot = 'clock'
          else if (stage.key === 'implementation') dot = 'arrowRight'
          else if (stage.key === 'approval') dot = 'shield'
        }
        return { stage, cls, itemNote, statusText, dot }
      })
      return h(
        'ol',
        { className: 'stage-rail', 'aria-label': 'Change lifecycle stages' },
        items.map(({ stage, cls, itemNote, statusText, dot }) =>
          h(
            'li',
            {
              key: stage.key,
              className: 'stage-item ' + cls,
              'aria-current': cls === 'current' ? 'step' : undefined,
            },
            h(
              'span',
              { className: 'stage-dot', 'aria-hidden': true },
              h(ChatIcon, { name: dot, size: 11 }),
            ),
            h(
              'div',
              null,
              h(
                'div',
                { className: 'stage-label' },
                stage.label,
                h('span', { className: 'sr-only' }, ', ' + statusText),
              ),
              h('div', { className: 'stage-note' }, itemNote),
              (stage.markers ?? []).length > 0
                ? h(
                    'div',
                    { className: 'stage-markers' },
                    stage.markers.map(([kind, label]) =>
                      h(
                        'span',
                        { key: kind + '-' + label, className: 'stage-marker ' + kind },
                        h(ChatIcon, {
                          name: kind === 'review' ? 'check' : kind === 'gate' ? 'shield' : 'arrowRight',
                          size: 10,
                        }),
                        h('span', null, label),
                      ),
                    ),
                  )
                : null,
            ),
          ),
        ),
      )
    }

    function ChatRailLegend() {
      return h(
        'div',
        { className: 'rail-legend', 'aria-label': 'Rail marker legend' },
        h('span', null, h(ChatIcon, { name: 'check', size: 11 }), 'Review checkpoint'),
        h('span', { className: 'lg-gate' }, h(ChatIcon, { name: 'shield', size: 11 }), 'Your gate'),
        h('span', null, h(ChatIcon, { name: 'arrowRight', size: 11 }), 'Your request'),
      )
    }

    function ChatCloseActions({
      change,
      busy = false,
      locked = false,
      onReject,
      onDefer,
    }) {
      if (!onReject && !onDefer) return null
      return h(
        'div',
        { className: 'close-actions' },
        h('span', { className: 'close-actions-label' }, 'Close change'),
        onReject
          ? chatButton('Reject', {
              key: 'reject',
              variant: 'gate',
              icon: 'close',
              disabled: busy || locked,
              title: locked
                ? 'A request for this change is already being processed.'
                : 'Reject this change permanently. The current method view stays unchanged.',
              onClick: () => onReject(change),
            })
          : null,
        onDefer
          ? chatButton('Defer', {
              key: 'defer',
              variant: 'gate',
              icon: 'clock',
              disabled: busy || locked,
              title: locked
                ? 'A request for this change is already being processed.'
                : 'Defer this change. It remains in history and the current method view stays unchanged.',
              onClick: () => onDefer(change),
            })
          : null,
      )
    }

    function ChatGateActions({
      change,
      request = null,
      includeReview = true,
      busy = false,
      onApprove,
      onOpenReview,
      onAskRevise,
      onAskImplement,
      onReject,
      onDefer,
    }) {
      const parts = []
      const versionId = change.activeVersion.id
      const pending = change.state === 'pending-gate'
      const approved = change.state === 'approved'
      const locked = request !== null
      const pausedTitle = change.state === 'needs-revision'
        ? 'Approval of the method change is paused until the next candidate version is reviewed.'
        : change.state === 'review-pending' && change.review
          ? 'Approval of the method change is paused until the change record\'s pre-approval review summary is ready.'
          : 'Approval of the method change is paused until the pre-approval review is complete.'
      const lockedTitle = 'A request for this change is already being processed.'
      if (!approved) {
        parts.push(
          chatButton('Approve and implement', {
            key: 'approve-implement',
            variant: 'gate',
            icon: 'shield',
            disabled: !pending || busy || locked,
            title: locked
              ? lockedTitle
              : pending
                ? `Record your approval of method change ${change.id} (${versionId}) and start method implementation.`
                : pausedTitle,
            onClick: () => onApprove('implement', change),
          }),
        )
        parts.push(
          chatButton('Approve only', {
            key: 'approve-only',
            variant: 'secondary',
            icon: 'shield',
            disabled: !pending || busy || locked,
            title: locked
              ? lockedTitle
              : pending
                ? `Record your approval of method change ${change.id} (${versionId}) without starting method implementation.`
                : pausedTitle,
            onClick: () => onApprove('only', change),
          }),
        )
        if (includeReview) {
          parts.push(
            chatButton('Open review', {
              key: 'open-review',
              variant: 'secondary',
              onClick: () => onOpenReview(change.id),
            }),
          )
        }
        parts.push(
          chatButton('Ask agent to revise', {
            key: 'ask-revise',
            variant: 'ghost',
            disabled: busy || locked || change.state === 'review-pending',
            onClick: () => onAskRevise(change),
          }),
        )
      } else {
        parts.push(
          chatButton('Ask agent to implement', {
            key: 'ask-implement',
            variant: 'primary',
            icon: 'spark',
            disabled: busy || locked,
            title: locked ? lockedTitle : 'Ask the agent to start method implementation.',
            onClick: () => onAskImplement(change),
          }),
        )
        if (includeReview) {
          parts.push(
            chatButton('Open review', {
              key: 'open-review',
              variant: 'secondary',
              onClick: () => onOpenReview(change.id),
            }),
          )
        }
      }
      return h(
        React.Fragment,
        null,
        h('div', { className: 'actions' }, parts),
        h(ChatCloseActions, {
          change,
          busy,
          locked,
          onReject,
          onDefer,
        }),
      )
    }

    function ChatGateCard({
      change,
      request = null,
      variant = 'decision',
      busy,
      onApprove,
      onOpenReview,
      onAskRevise,
      onAskImplement,
      onOpenFocus,
      onReject,
      onDefer,
    }) {
      const state = change.state
      const approved = state === 'approved'
      const pending = state === 'pending-gate'
      const approvedVisual = lifecycleStatusVisual('approved')
      const implementRequested = approved && request !== null &&
        (request.kind === 'approve-implement' || request.kind === 'implement')
      const versionId = change.activeVersion.id
      let title = 'Approve method change'
      let kicker = 'Your next decision'
      let copy = `The ${versionId} pre-approval review is complete with no blocking findings.`
      if (state === 'review-pending') {
        title = 'Approval paused'
        kicker = 'Pre-approval review'
        copy = change.review
          ? chatReviewPendingCopy(change.review, versionId)
          : `The ${versionId} pre-approval review has not been recorded yet.`
      } else if (state === 'needs-revision') {
        title = 'Approval paused'
        kicker = 'Next version'
        copy = `The ${versionId} pre-approval review requested changes. Approval is paused until the next candidate version is reviewed.`
      } else if (approved) {
        title = implementRequested ? 'Method implementation requested' : 'Method change approved'
        kicker = 'User gate recorded'
        copy = implementRequested
          ? 'The agent was asked to start method implementation. The version remains approved until the implementation is recorded.'
          : `The method change is approved at ${versionId}. Method implementation is not yet marked complete.`
      }
      return h(
        'article',
        {
          className: 'side-card gate' + (variant === 'decision' ? ' decision-card' : ''),
        },
        h(
          'div',
          { className: 'gate-head' },
          h(
            'span',
            { className: 'gate-icon' + (approved ? ' ' + approvedVisual.tone : '') },
            h(ChatIcon, {
              name: approved ? approvedVisual.icon : pending ? 'shield' : 'clock',
              size: 17,
            }),
          ),
          h(
            'div',
            { className: 'gate-copy' },
            h('div', { className: 'gate-kicker' }, kicker),
            h('div', { className: 'gate-title' }, title),
            h(
              'div',
              { className: 'gate-meta' },
              h('span', { className: 'mono' }, change.id),
              ' · ',
              h('span', { className: 'mono' }, versionId),
              ' · ',
              change.activeVersion.summary,
            ),
          ),
        ),
        h('div', { className: 'chip-row' }, h(ChatVersionBadge, { change })),
        variant === 'decision' && !approved
          ? h(ChatVerdictStrip, { change, variant: 'strip' })
          : null,
        h('p', { className: 'side-copy' }, copy),
        h(ChatGateActions, {
          change,
          request,
          includeReview: variant === 'decision',
          busy,
          onApprove,
          onOpenReview,
          onAskRevise,
          onAskImplement,
          onReject,
          onDefer,
        }),
        approved && variant === 'decision'
          ? h(
              'div',
              { className: 'link-row' },
              chatTextButton('Open focus', {
                onClick: () => onOpenFocus(change.id),
              }),
            )
          : null,
      )
    }

    function ChatLiveGateCard(props) {
      const request = useChatRequest(props.sessionId, props.change)
      return h(ChatGateCard, { ...props, request })
    }

    const chatRequests = new Map()
    const chatRequestLocks = new Set()
    const chatRequestListeners = new Set()
    let chatRequestVersion = 0
    const CHAT_REQUEST_STORAGE_KEY = 'mlwf-workflow-requests-v1'
    const chatRequestStorage = (() => {
      try {
        return typeof sessionStorage === 'undefined' ? null : sessionStorage
      } catch {
        return null
      }
    })()

    if (chatRequestStorage !== null) {
      try {
        const raw = chatRequestStorage.getItem(CHAT_REQUEST_STORAGE_KEY)
        if (raw !== null) {
          const entries = JSON.parse(raw)
          if (Array.isArray(entries)) {
            const now = Date.now()
            for (const entry of entries) {
              if (!Array.isArray(entry) || entry.length !== 2) continue
              const [key, request] = entry
              if (
                typeof key !== 'string' ||
                request === null ||
                typeof request !== 'object' ||
                typeof request.at !== 'number' ||
                now - request.at > 24 * 60 * 60 * 1000
              ) {
                continue
              }
              chatRequests.set(key, request)
            }
          }
        }
      } catch {
        // A restricted or malformed browser storage must not block the plugin.
      }
    }

    function saveChatRequests() {
      if (chatRequestStorage === null) return
      try {
        chatRequestStorage.setItem(
          CHAT_REQUEST_STORAGE_KEY,
          JSON.stringify([...chatRequests]),
        )
      } catch {
        // Storage limits are non-fatal: the in-memory request guard still works.
      }
    }

    function chatRequestKey(sessionId, changeId) {
      return String(sessionId) + '\u0000' + String(changeId)
    }

    function subscribeChatRequests(listener) {
      chatRequestListeners.add(listener)
      return () => {
        chatRequestListeners.delete(listener)
      }
    }

    function getChatRequestVersion() {
      return chatRequestVersion
    }

    function notifyChatRequests() {
      chatRequestVersion += 1
      for (const listener of chatRequestListeners) listener()
    }

    function chatSetRequest(sessionId, change, kind) {
      chatRequests.set(chatRequestKey(sessionId, change.id), {
        kind,
        changeId: change.id,
        versionId: change.activeVersion?.id ?? null,
        baseKey: chatCardKey(change),
        at: Date.now(),
      })
      saveChatRequests()
      notifyChatRequests()
    }

    function chatRequestFor(sessionId, change) {
      if (!change) return null
      const request = chatRequests.get(chatRequestKey(sessionId, change.id))
      if (!request) return null
      if (request.versionId !== (change.activeVersion?.id ?? null)) return null
      if (request.kind === 'approve-implement' || request.kind === 'implement') {
        return change.state === 'pending-gate' || change.state === 'approved'
          ? request
          : null
      }
      if (request.kind === 'approve-only') {
        return change.state === 'pending-gate' ? request : null
      }
      if (request.kind === 'revise') {
        return ['pending-gate', 'needs-revision', 'review-pending'].includes(change.state)
          ? request
          : null
      }
      return null
    }

    function useChatRequest(sessionId, change) {
      useSyncExternalStore(
        subscribeChatRequests,
        getChatRequestVersion,
        getChatRequestVersion,
      )
      return chatRequestFor(sessionId, change)
    }

    function chatFeedbackText(kind, change) {
      const version = change.activeVersion?.id ?? 'the candidate version'
      if (kind === 'approve-implement') {
        return `Approval recorded for ${version}. Implementation requested from the agent.`
      }
      if (kind === 'approve-only') {
        return `Approval recorded for ${version}. Method implementation was not started.`
      }
      if (kind === 'revise') {
        return `Revision request sent for ${change.id}. The agent will prepare the next candidate version.`
      }
      if (kind === 'reject') {
        return `Change ${change.id} rejected. The current method view was not changed.`
      }
      if (kind === 'defer') {
        return `Change ${change.id} deferred. The current method view was not changed.`
      }
      return `Implementation request sent for ${version}. The agent will update the records.`
    }

    function useChatActions(sessionId, sendPrompt, refresh) {
      const [dialog, setDialog] = useState(null)
      const [busy, setBusy] = useState(false)
      const [feedback, setFeedback] = useState(null)
      const perform = useCallback(async (kind, change, options = {}) => {
        if (busy) return false
        const lockKey = chatRequestKey(sessionId, change.id)
        if (chatRequestLocks.has(lockKey) || chatRequestFor(sessionId, change) !== null) {
          return false
        }
        chatRequestLocks.add(lockKey)
        setBusy(true)
        setFeedback(null)
        const directApproval =
          kind === 'approve-implement' || kind === 'approve-only'
        const directClose = kind === 'reject' || kind === 'defer'
        const directTransition = directApproval || directClose
        try {
          if (directTransition) {
            const action = directClose ? kind : 'approve'
            try {
              await chatRecordTransition(sessionId, change, action, {
                ...(action === 'approve' ? {} : { note: options.note }),
              })
            } catch (cause) {
              const message =
                cause instanceof Error && cause.message ? cause.message : ''
              const label = action === 'approve'
                ? 'confirm approval'
                : `record the ${action} decision`
              setFeedback({
                tone: 'error',
                text: message
                  ? `Could not ${label}: ${message}`
                  : `Could not ${label}. Refresh the workflow before retrying.`,
              })
              return false
            }
            if (directClose) {
              setFeedback({ tone: 'success', text: chatFeedbackText(kind, change) })
              if (options.closeDialog === true) setDialog(null)
              try {
                await refresh?.()
              } catch {
                // The data hook reports refresh failures through its own error state.
              }
              return true
            }
            if (kind === 'approve-implement') {
              try {
                await sendPrompt(chatPrompt('implement', change))
                chatSetRequest(sessionId, change, 'approve-implement')
                setFeedback({
                  tone: 'success',
                  text: chatFeedbackText('approve-implement', change),
                })
              } catch {
                chatSetRequest(sessionId, change, 'approve-only')
                setFeedback({
                  tone: 'error',
                  text: 'Approval recorded, but the implementation request could not be sent. Use Ask agent to implement.',
                })
              }
            } else {
              chatSetRequest(sessionId, change, 'approve-only')
              setFeedback({
                tone: 'success',
                text: chatFeedbackText('approve-only', change),
              })
            }
            if (options.closeDialog === true) setDialog(null)
            try {
              await refresh?.()
            } catch {
              // The data hook reports refresh failures through its own error state.
            }
            return true
          }
          await sendPrompt(chatPrompt(kind, change))
          chatSetRequest(sessionId, change, kind)
          setFeedback({ tone: 'success', text: chatFeedbackText(kind, change) })
          if (options.closeDialog === true) setDialog(null)
          return true
        } catch {
          setFeedback({
            tone: 'error',
            text: directTransition
              ? 'Could not record the decision. Refresh the workflow before retrying.'
              : 'Could not send the request. Nothing was changed.',
          })
          return false
        } finally {
          chatRequestLocks.delete(lockKey)
          setBusy(false)
        }
      }, [busy, refresh, sendPrompt, sessionId])
      const approve = useCallback((kind, change) => {
        if (busy || chatRequestFor(sessionId, change) !== null) return
        setFeedback(null)
        setDialog({ kind, change })
      }, [busy, sessionId])
      const cancel = useCallback(() => {
        if (!busy) setDialog(null)
      }, [busy])
      const performDesign = useCallback(async (experiment, note = '') => {
        if (busy) return false
        setBusy(true)
        setFeedback(null)
        try {
          await chatRecordTransition(sessionId, experiment, 'approve-design', {
            kind: 'experiment',
            note,
          })
        } catch (cause) {
          const message =
            cause instanceof Error && cause.message ? cause.message : ''
          setFeedback({
            tone: 'error',
            text: message
              ? `Could not end the design loop: ${message}`
              : 'Could not end the design loop. Refresh the workflow before retrying.',
          })
          setBusy(false)
          return false
        }
        setFeedback({
          tone: 'success',
          text: `Design loop ended for experiment ${experiment.id}.`,
        })
        setDialog(null)
        try {
          await refresh?.()
        } catch {
          // The data hook reports refresh failures through its own error state.
        }
        setBusy(false)
        return true
      }, [busy, refresh, sessionId])
      const performFinalize = useCallback(async (change, evidenceWaiver = '') => {
        if (busy) return false
        setBusy(true)
        setFeedback(null)
        try {
          await chatRecordTransition(sessionId, change, 'finalize', {
            evidenceWaiver,
          })
        } catch (cause) {
          const message =
            cause instanceof Error && cause.message ? cause.message : ''
          setFeedback({
            tone: 'error',
            text: message
              ? `Could not finalize this change: ${message}`
              : 'Could not finalize this change. Refresh the workflow before retrying.',
          })
          setBusy(false)
          return false
        }
        let syncRequested = true
        try {
          await sendPrompt(chatPrompt('finalize-sync', change))
        } catch {
          syncRequested = false
        }
        setFeedback({
          tone: syncRequested ? 'success' : 'error',
          text: syncRequested
            ? `Change ${change.id} finalized. Current-view sync requested from the agent.`
            : `Finalization recorded for ${change.id}, but the current-view sync request could not be sent. Ask the agent to synchronize the current method view.`,
        })
        setDialog(null)
        try {
          await refresh?.()
        } catch {
          // The data hook reports refresh failures through its own error state.
        }
        setBusy(false)
        return true
      }, [busy, refresh, sendPrompt, sessionId])
      const confirm = useCallback(async (note = '') => {
        if (dialog === null) return
        if (dialog.kind === 'reject' || dialog.kind === 'defer') {
          await perform(dialog.kind, dialog.change, {
            closeDialog: true,
            note,
          })
          return
        }
        if (dialog.kind === 'approve-design') {
          await performDesign(dialog.experiment, note)
          return
        }
        if (dialog.kind === 'finalize') {
          await performFinalize(dialog.change, note)
          return
        }
        await perform(
          dialog.kind === 'implement' ? 'approve-implement' : 'approve-only',
          dialog.change,
          { closeDialog: true },
        )
      }, [dialog, perform, performDesign, performFinalize])
      const askRevise = useCallback((change) => {
        void perform('revise', change)
      }, [perform])
      const askImplement = useCallback((change) => {
        void perform('implement', change)
      }, [perform])
      const reject = useCallback((change) => {
        if (busy || chatRequestFor(sessionId, change) !== null) return
        setFeedback(null)
        setDialog({ kind: 'reject', change })
      }, [busy, sessionId])
      const defer = useCallback((change) => {
        if (busy || chatRequestFor(sessionId, change) !== null) return
        setFeedback(null)
        setDialog({ kind: 'defer', change })
      }, [busy, sessionId])
      const finalize = useCallback((change) => {
        if (busy) return
        setFeedback(null)
        setDialog({ kind: 'finalize', change })
      }, [busy])
      const approveDesign = useCallback((experiment) => {
        if (busy) return
        setFeedback(null)
        setDialog({ kind: 'approve-design', experiment })
      }, [busy])
      const clearFeedback = useCallback(() => {
        setFeedback(null)
      }, [])
      return {
        dialog,
        busy,
        feedback,
        approve,
        cancel,
        confirm,
        askRevise,
        askImplement,
        reject,
        defer,
        finalize,
        approveDesign,
        clearFeedback,
      }
    }

    function ChatApprovalDialog({ dialog, busy, feedback, onCancel, onConfirm }) {
      const titleId = useId()
      const ref = useRef(null)
      const implement = dialog.kind === 'implement'
      const change = dialog.change
      const version = change.activeVersion.id
      useEffect(() => {
        const element = ref.current
        if (element === null) return
        if (!element.open) element.showModal()
        return () => {
          if (element.open) element.close()
        }
      }, [])
      const title = implement
        ? `Approve and implement method change ${version}?`
        : `Approve method change ${version} only?`
      const copy = implement
        ? `This records your approval of ${change.id} ${version} and asks the agent to start method implementation.`
        : `This records your approval of ${change.id} ${version} without starting method implementation.`
      const note = implement
        ? 'This starts method implementation, not experiment execution. The design loop and later review gates still apply.'
        : 'Method implementation will not start until you ask the agent.'
      return h(
        'dialog',
        {
          ref,
          className: 'dialog',
          'aria-labelledby': titleId,
          onCancel: (event) => {
            event.preventDefault()
            onCancel()
          },
          onClick: (event) => {
            if (event.target === event.currentTarget) onCancel()
          },
        },
        h(
          'button',
          {
            type: 'button',
            className: 'icon-btn dialog-close',
            'aria-label': 'Close approval dialog',
            onClick: onCancel,
            disabled: busy,
          },
          h(ChatIcon, { name: 'close', size: 15 }),
        ),
        h('div', { className: 'dialog-icon', 'aria-hidden': true }, h(ChatIcon, { name: 'shield', size: 20 })),
        h('h2', { className: 'dialog-title', id: titleId }, title),
        h('p', { className: 'dialog-copy' }, copy),
        h(
          'div',
          { className: 'dialog-review' },
          chatBadge('success', 'check', 'Pre-approval review complete'),
          chatBadge('success', 'check', 'No blocking findings'),
        ),
        h('p', { className: 'dialog-note' }, note),
        feedback?.tone === 'error'
          ? h('p', { className: 'mlwf-feedback error', role: 'alert' }, feedback.text)
          : null,
        h(
          'div',
          { className: 'dialog-actions' },
          h(
            'button',
            {
              type: 'button',
              className: 'btn btn-secondary',
              onClick: onCancel,
              disabled: busy,
              autoFocus: true,
            },
            'Cancel',
          ),
          h(
            'button',
            {
              type: 'button',
              className: 'btn ' + (implement ? 'btn-gate' : 'btn-secondary'),
              onClick: onConfirm,
              disabled: busy,
            },
            h(ChatIcon, { name: 'shield', size: 14 }),
            h('span', null, implement ? 'Approve and implement' : 'Approve only'),
          ),
        ),
        h(
          'p',
          { className: 'dialog-footnote' },
          'The approval is recorded in the workflow records; this view refreshes after the transition.',
        ),
      )
    }

    function ChatCloseDialog({ dialog, busy, feedback, onCancel, onConfirm }) {
      const titleId = useId()
      const ref = useRef(null)
      const [reason, setReason] = useState('')
      const reject = dialog.kind === 'reject'
      const change = dialog.change
      const version = change.activeVersion?.id
      const subject = version ? `method change ${version}` : `method change ${change.id}`
      useEffect(() => {
        const element = ref.current
        if (element === null) return
        if (!element.open) element.showModal()
        return () => {
          if (element.open) element.close()
        }
      }, [])
      const title = reject ? `Reject ${subject}?` : `Defer ${subject}?`
      const copy = reject
        ? `This marks ${change.id} as rejected. The decision is terminal and the current method view stays unchanged.`
        : `This marks ${change.id} as deferred. The decision is terminal; a later attempt needs a new version or change, and the current method view stays unchanged.`
      const ready = reason.trim() !== '' && !busy
      return h(
        'dialog',
        {
          ref,
          className: 'dialog',
          'aria-labelledby': titleId,
          onCancel: (event) => {
            event.preventDefault()
            onCancel()
          },
          onClick: (event) => {
            if (event.target === event.currentTarget) onCancel()
          },
        },
        h(
          'button',
          {
            type: 'button',
            className: 'icon-btn dialog-close',
            'aria-label': reject ? 'Close rejection dialog' : 'Close deferral dialog',
            onClick: onCancel,
            disabled: busy,
          },
          h(ChatIcon, { name: 'close', size: 15 }),
        ),
        h(
          'div',
          { className: 'dialog-icon', 'aria-hidden': true },
          h(ChatIcon, { name: reject ? 'warning' : 'clock', size: 20 }),
        ),
        h('h2', { className: 'dialog-title', id: titleId }, title),
        h('p', { className: 'dialog-copy' }, copy),
        h(
          'label',
          { className: 'close-reason-field' },
          h('span', { className: 'close-reason-label' }, 'Reason (required)'),
          h('textarea', {
            className: 'close-reason',
            value: reason,
            rows: 3,
            autoFocus: true,
            placeholder: reject
              ? 'Why is this change being rejected?'
              : 'Why is this change being deferred?',
            onChange: (event) => setReason(event.currentTarget.value),
          }),
        ),
        feedback?.tone === 'error'
          ? h('p', { className: 'mlwf-feedback error', role: 'alert' }, feedback.text)
          : null,
        h(
          'div',
          { className: 'dialog-actions' },
          h(
            'button',
            {
              type: 'button',
              className: 'btn btn-secondary',
              onClick: onCancel,
              disabled: busy,
            },
            'Cancel',
          ),
          h(
            'button',
            {
              type: 'button',
              className: 'btn btn-gate',
              onClick: () => onConfirm(reason.trim()),
              disabled: !ready,
            },
            h(ChatIcon, { name: reject ? 'close' : 'clock', size: 14 }),
            h('span', null, reject ? 'Reject change' : 'Defer change'),
          ),
        ),
        h(
          'p',
          { className: 'dialog-footnote' },
          'The decision and reason are recorded in the change status history. The current method view is not changed.',
        ),
      )
    }

    function ChatDesignDialog({ dialog, busy, feedback, onCancel, onConfirm }) {
      const titleId = useId()
      const ref = useRef(null)
      const [note, setNote] = useState('')
      const experiment = dialog.experiment
      const review = experiment.designReview
      const ready = review !== null && review !== undefined && review.verdict === 'ready'
      useEffect(() => {
        const element = ref.current
        if (element === null) return
        if (!element.open) element.showModal()
        return () => {
          if (element.open) element.close()
        }
      }, [])
      return h(
        'dialog',
        {
          ref,
          className: 'dialog',
          'aria-labelledby': titleId,
          onCancel: (event) => {
            event.preventDefault()
            onCancel()
          },
          onClick: (event) => {
            if (event.target === event.currentTarget) onCancel()
          },
        },
        h(
          'button',
          {
            type: 'button',
            className: 'icon-btn dialog-close',
            'aria-label': 'Close design-loop dialog',
            onClick: onCancel,
            disabled: busy,
          },
          h(ChatIcon, { name: 'close', size: 15 }),
        ),
        h(
          'div',
          { className: 'dialog-icon', 'aria-hidden': true },
          h(ChatIcon, { name: 'shield', size: 20 }),
        ),
        h('h2', { className: 'dialog-title', id: titleId }, `End the design loop for ${experiment.title}?`),
        h(
          'p',
          { className: 'dialog-copy' },
          'This records the user decision ending the experiment design loop. It approves the design only; implementation and execution require separate user requests.',
        ),
        h(
          'div',
          { className: 'dialog-review' },
          ready
            ? chatBadge('success', 'check', 'Design review complete')
            : chatBadge('warn', 'clock', 'Design review not ready'),
          review && review.reviewer
            ? chatBadge('info', 'shield', review.reviewer)
            : null,
        ),
        h(
          'label',
          { className: 'close-reason-field' },
          h('span', { className: 'close-reason-label' }, 'Note (optional)'),
          h('textarea', {
            className: 'close-reason',
            value: note,
            rows: 3,
            autoFocus: true,
            placeholder: 'Add a short note for the design-gate history.',
            onChange: (event) => setNote(event.currentTarget.value),
          }),
        ),
        feedback?.tone === 'error'
          ? h('p', { className: 'mlwf-feedback error', role: 'alert' }, feedback.text)
          : null,
        h(
          'div',
          { className: 'dialog-actions' },
          h(
            'button',
            {
              type: 'button',
              className: 'btn btn-secondary',
              onClick: onCancel,
              disabled: busy,
            },
            'Cancel',
          ),
          h(
            'button',
            {
              type: 'button',
              className: 'btn btn-gate',
              onClick: () => onConfirm(note.trim()),
              disabled: busy || !ready,
            },
            h(ChatIcon, { name: 'shield', size: 14 }),
            h('span', null, 'End design loop'),
          ),
        ),
        h(
          'p',
          { className: 'dialog-footnote' },
          'The experiment becomes approved; the change, its version, and the current method view are not changed.',
        ),
      )
    }

    function ChatFinalizeDialog({ dialog, busy, feedback, onCancel, onConfirm }) {
      const titleId = useId()
      const ref = useRef(null)
      const [waiver, setWaiver] = useState('')
      const change = dialog.change
      const version = change.activeVersion
      const versionId = version?.id ?? 'the active version'
      const review = change.finalizationReview
      const reviewRequired = ['method', 'design', 'analysis'].includes(change.changeClass)
      const reviewReady = !reviewRequired || (review !== null && review !== undefined && review.verdict === 'ready')
      const evidence = Array.isArray(version?.evidence) ? version.evidence : []
      const existingWaiver = typeof version?.evidence_waiver === 'string' ? version.evidence_waiver : ''
      const needsWaiver = reviewRequired && evidence.length === 0 && existingWaiver === ''
      const ready = reviewReady && (!needsWaiver || waiver.trim() !== '') && !busy
      useEffect(() => {
        const element = ref.current
        if (element === null) return
        if (!element.open) element.showModal()
        return () => {
          if (element.open) element.close()
        }
      }, [])
      const reviewBadge = reviewRequired
        ? reviewReady
          ? chatBadge('success', 'check', 'Finalization review complete')
          : chatBadge('warn', 'clock', 'Finalization review not ready')
        : chatBadge('info', 'shield', 'Code review required')
      return h(
        'dialog',
        {
          ref,
          className: 'dialog',
          'aria-labelledby': titleId,
          onCancel: (event) => {
            event.preventDefault()
            onCancel()
          },
          onClick: (event) => {
            if (event.target === event.currentTarget) onCancel()
          },
        },
        h(
          'button',
          {
            type: 'button',
            className: 'icon-btn dialog-close',
            'aria-label': 'Close finalization dialog',
            onClick: onCancel,
            disabled: busy,
          },
          h(ChatIcon, { name: 'close', size: 15 }),
        ),
        h(
          'div',
          { className: 'dialog-icon', 'aria-hidden': true },
          h(ChatIcon, { name: 'shield', size: 20 }),
        ),
        h('h2', { className: 'dialog-title', id: titleId }, `Finalize method change ${versionId}?`),
        h(
          'p',
          { className: 'dialog-copy' },
          `This records the finalization gate for ${change.id} and points the affected method views at ${versionId}. It then asks the agent to synchronize description.md, literature_positioning.md, and results.md.`,
        ),
        h('div', { className: 'dialog-review' }, reviewBadge),
        evidence.length > 0
          ? h(
              'p',
              { className: 'dialog-note' },
              'Analysed evidence: ' + evidence.join(', '),
            )
          : existingWaiver !== ''
            ? h(
                'p',
                { className: 'dialog-note' },
                'Evidence waiver: ' + existingWaiver,
              )
            : needsWaiver
              ? h(
                  'label',
                  { className: 'close-reason-field' },
                  h('span', { className: 'close-reason-label' }, 'Evidence waiver (required)'),
                  h('textarea', {
                    className: 'close-reason',
                    value: waiver,
                    rows: 3,
                    autoFocus: true,
                    placeholder: 'Explain why this change is being finalized without analysed experiment evidence.',
                    onChange: (event) => setWaiver(event.currentTarget.value),
                  }),
                )
              : null,
        feedback?.tone === 'error'
          ? h('p', { className: 'mlwf-feedback error', role: 'alert' }, feedback.text)
          : null,
        h(
          'div',
          { className: 'dialog-actions' },
          h(
            'button',
            {
              type: 'button',
              className: 'btn btn-secondary',
              onClick: onCancel,
              disabled: busy,
            },
            'Cancel',
          ),
          h(
            'button',
            {
              type: 'button',
              className: 'btn btn-gate',
              onClick: () => onConfirm(waiver.trim()),
              disabled: !ready,
            },
            h(ChatIcon, { name: 'shield', size: 14 }),
            h('span', null, 'Finalize change'),
          ),
        ),
        h(
          'p',
          { className: 'dialog-footnote' },
          'The current method view content is synchronized by a separate agent request after the gate is recorded.',
        ),
      )
    }

    function ChatActionDialog(props) {
      if (props.dialog.kind === 'reject' || props.dialog.kind === 'defer') {
        return h(ChatCloseDialog, props)
      }
      if (props.dialog.kind === 'approve-design') {
        return h(ChatDesignDialog, props)
      }
      if (props.dialog.kind === 'finalize') {
        return h(ChatFinalizeDialog, props)
      }
      return h(ChatApprovalDialog, props)
    }

    function ChatStageNext({
      change,
      request = null,
      busy,
      onApprove,
      onOpenReview,
      onAskRevise,
      onAskImplement,
      onReject,
      onDefer,
    }) {
      const version = change.activeVersion.id
      const implementRequested = change.state === 'approved' && request !== null &&
        (request.kind === 'approve-implement' || request.kind === 'implement')
      let copy = `The ${version} pre-approval review is complete with no blocking findings. Approve the method change and begin method implementation, or approve only to pause the start.`
      if (change.state === 'review-pending') {
        copy = change.review
          ? chatReviewPendingCopy(change.review, version)
          : 'The candidate version is waiting for the independent pre-approval review.'
      } else if (change.state === 'needs-revision') {
        copy = 'The pre-approval review requested changes. Approval is paused until the next candidate version is reviewed.'
      } else if (change.state === 'approved') {
        copy = implementRequested
          ? 'Method implementation requested. The design loop and later user gates still apply.'
          : 'Method implementation is not yet marked complete. Ask the agent when you are ready.'
      }
      return h(
        'div',
        { className: 'stage-next' },
        h('p', null, copy),
        h(ChatGateActions, {
          change,
          request,
          includeReview: true,
          busy,
          onApprove,
          onOpenReview,
          onAskRevise,
          onAskImplement,
          onReject,
          onDefer,
        }),
      )
    }

    function ChatDecisionsView({
      sessionId,
      data,
      busy,
      onApprove,
      onOpenReview,
      onAskRevise,
      onAskImplement,
      onOpenFocus,
      onReject,
      onDefer,
    }) {
      const proposed = data.changes.filter((change) => change.state !== 'approved')
      const approved = data.approved
      const pendingCount = data.pendingGates.length
      const lead = proposed[0] ?? approved[0] ?? data.lead
      let kicker = 'Your decisions'
      let title = 'Nothing waiting on you'
      if (pendingCount > 0) {
        title = pendingCount === 1 ? '1 waiting on you' : `${pendingCount} waiting on you`
      } else if (proposed.length > 0) {
        kicker = 'Workflow update'
        title = proposed.some((change) => change.state === 'needs-revision')
          ? 'Next version in progress'
          : proposed.some((change) => change.review && change.state === 'review-pending')
            ? 'Review summary not ready'
            : 'Review in progress'
      }
      const cards = proposed.length > 0 ? proposed : approved
      return h(
        React.Fragment,
        null,
        h(
          'div',
          { className: 'attention-intro' },
          h('div', null, h('div', { className: 'kicker' }, kicker), h('h2', { className: 'side-title' }, title)),
        ),
        cards.map((change) =>
          h(ChatLiveGateCard, {
            key: change.id,
            sessionId,
            change,
            variant: 'decision',
            busy,
            onApprove,
            onOpenReview,
            onAskRevise,
            onAskImplement,
            onOpenFocus,
            onReject,
            onDefer,
          }),
        ),
        h(ChatCurrentMethods, { change: lead }),
      )
    }

    function chatWorkMeta(change, request) {
      if (request) {
        if (request.kind === 'approve-implement' || request.kind === 'approve-only') {
          return 'Approval request sent'
        }
        if (request.kind === 'revise') return 'Revision request sent'
        if (request.kind === 'implement') return 'Method implementation requested'
      }
      if (change.state === 'needs-revision') return 'Next version in progress'
      if (change.state === 'review-pending') {
        return change.review ? 'Review summary not ready' : 'Pre-approval review pending'
      }
      if (change.state === 'pending-gate') return 'Waiting on your approval'
      return 'Method change approved'
    }

    function ChatWorkItem({ sessionId, change, onFocus }) {
      const request = useChatRequest(sessionId, change)
      return h(
        'button',
        {
          type: 'button',
          className: 'work-item',
          onClick: () => onFocus(change.id),
        },
        h(
          'span',
          { className: 'object-icon change' },
          h(ChatIcon, { name: 'change', size: 17 }),
        ),
        h(
          'span',
          { className: 'work-item-main' },
          h(
            'span',
            { className: 'work-item-title' },
            h('span', { className: 'mono' }, change.activeVersion.id),
            ' · ',
            change.activeVersion.summary,
          ),
          h(
            'span',
            { className: 'work-item-meta' },
            h('span', { className: 'mono' }, change.id),
            ' · ',
            chatWorkMeta(change, request),
          ),
        ),
        h(
          'span',
          { className: 'work-item-chevron', 'aria-hidden': true },
          h(ChatIcon, { name: 'chevronRight', size: 15 }),
        ),
        h('span', { className: 'sr-only' }, 'Open focus'),
      )
    }

    function ChatWorkView({ sessionId, data, selected, onFocus, onOpenFull }) {
      return h(
        React.Fragment,
        null,
        h(
          'div',
          { className: 'attention-intro' },
          h('div', null, h('div', { className: 'kicker' }, 'Work'), h('h2', { className: 'side-title' }, 'Work in flight')),
        ),
        h(ChatCurrentMethods, { change: selected ?? data.lead }),
        h(
          'section',
          { className: 'side-section' },
          h(
            'div',
            { className: 'section-label' },
            'In flight',
            ' ',
            h('span', { className: 'section-count' }, data.changes.length),
          ),
          h(
            'div',
            { className: 'mlwf-work-list' },
            data.changes.map((change) =>
              h(ChatWorkItem, {
                key: change.id,
                sessionId,
                change,
                onFocus,
              }),
            ),
          ),
        ),
        h(
          'button',
          {
            type: 'button',
            className: 'all-methods',
            onClick: onOpenFull,
          },
          h(ChatIcon, { name: 'method', size: 13 }),
          h('span', null, 'All methods'),
          h(ChatIcon, { name: 'external', size: 13 }),
        ),
      )
    }

    function ChatFocusView({
      sessionId,
      change,
      titleRef,
      busy,
      onApprove,
      onOpenReview,
      onAskRevise,
      onAskImplement,
      onOpenManifest,
      onReject,
      onDefer,
    }) {
      const version = change.activeVersion
      const request = useChatRequest(sessionId, change)
      const currentId = change.currentVersion?.id ?? change.currentVersionId
      const footnote = currentId
        ? `Seven major stages; review checkpoints and your gates are marked. The current method view stays on ${currentId} until ${version.id} is finalized.`
        : `Seven major stages; review checkpoints and your gates are marked. The current method view changes when ${version.id} is finalized.`
      return h(
        React.Fragment,
        null,
        h(ChatCurrentMethods, { change }),
        h(
          'article',
          { className: 'rail-card' },
          h(
            'div',
            { className: 'rail-card-head' },
            h(
              'div',
              null,
              h(
                'div',
                { className: 'rail-card-kicker' },
                h(ChatIcon, { name: 'change', size: 12 }),
                'Change ',
                h('span', { className: 'mono' }, change.id),
              ),
              h(
                'h2',
                { className: 'rail-card-title', tabIndex: -1, ref: titleRef },
                version.summary,
              ),
              h('div', { className: 'rail-card-change' }, change.title),
            ),
            h(ChatVersionBadge, { change }),
          ),
          h('div', { className: 'chip-row' }, h(ChatReviewStatus, { change })),
          h(ChatPrimary, { change }),
          h(ChatVersionTrail, { change, onOpenManifest }),
          h(ChatStageRail, { change, request }),
          h(ChatRailLegend),
          h(ChatStageNext, {
            change,
            request,
            busy,
            onApprove,
            onOpenReview,
            onAskRevise,
            onAskImplement,
            onReject,
            onDefer,
          }),
          h('p', { className: 'stage-rail-footnote' }, footnote),
        ),
      )
    }

    function ChatReviewDetail({
      sessionId,
      change,
      titleRef,
      busy,
      onBack,
      onApprove,
      onOpenReview,
      onAskRevise,
      onAskImplement,
      onOpenManifest,
      onOpenSource,
      onReject,
      onDefer,
    }) {
      const version = change.activeVersion
      const review = change.review
      const pending = review === null
      const revise = review?.verdict === 'revise' || change.state === 'needs-revision'
      const incomplete = review !== null && review.verdict === 'ready' && !review.gateReady
      const warn = pending || revise || incomplete
      const title = pending
        ? 'Pre-approval review pending'
        : revise
          ? 'Pre-approval review changes requested'
          : incomplete
            ? 'Pre-approval review recorded'
            : 'Pre-approval review complete'
      const seal = pending || incomplete ? 'clock' : revise ? 'warning' : 'check'
      const meta = [version.id]
      if (review?.round !== null && review?.round !== undefined) {
        meta.push(`round ${review.round}`)
      }
      if (review?.reviewer) meta.push(review.reviewer)
      if (review?.reviewedAt) meta.push(formatDate(review.reviewedAt))
      if (pending) meta.push('No independent review recorded')
      const notes = review?.notes ?? []
      const notesHeading = pending
        ? 'Review notes'
        : revise
          ? 'Requested changes'
          : 'Non-blocking findings'
      const notesEmpty = pending
        ? 'No pre-approval review has been recorded for this version.'
        : revise
          ? 'No requested changes are recorded in the version manifest.'
          : 'No non-blocking findings are recorded in the version manifest.'
      const stateLabel = chatVersionStateLabel(version.state)
      return h(
        React.Fragment,
        null,
        h(
          'button',
          { type: 'button', className: 'detail-back', onClick: onBack },
          h(ChatIcon, { name: 'chevronLeft', size: 14 }),
          'Focus',
        ),
        h(
          'div',
          { className: 'detail-kicker' },
          h(ChatIcon, { name: 'shield', size: 13 }),
          'Pre-approval review',
        ),
        h(
          'h2',
          { className: 'detail-title', tabIndex: -1, ref: titleRef },
          'Review for ',
          h('span', { className: 'mono' }, version.id),
        ),
        h(
          'p',
          { className: 'detail-subtitle' },
          change.title,
          ' · ',
          h('span', { className: 'mono' }, change.id),
        ),
        h(
          'div',
          { className: 'review-verdict-card' + (warn ? ' recorded' : '') },
          h(
            'span',
            { className: 'verdict-seal' + (warn ? ' warn' : '') },
            h(ChatIcon, { name: seal, size: 15 }),
          ),
          h(
            'div',
            { className: 'review-verdict-main' },
            h('div', { className: 'review-verdict-title' }, title),
            h('div', { className: 'review-verdict-meta' }, meta.join(' · ')),
            h(
              'div',
              { className: 'chip-row' },
              pending
                ? chatBadge('idle', 'clock', 'Pre-approval review pending')
                : chatBadge(
                    revise ? 'warn' : 'success',
                    revise ? 'clock' : 'check',
                    `Verdict: ${review.verdict}`,
                  ),
              pending
                ? null
                : incomplete
                  ? chatBadge('warn', 'clock', 'Change review summary not ready')
                  : revise
                    ? chatBadge('warn', 'warning', 'Changes requested')
                    : chatBadge('success', 'check', 'No blocking findings'),
              change.state === 'needs-revision'
                ? chatBadge('warn', 'clock', 'Re-review pending')
                : null,
            ),
          ),
        ),
        h(
          'section',
          { className: 'detail-section' },
          h('h3', null, 'What the reviewer checked'),
          h(
            'p',
            null,
            'The method change, contribution and novelty, literature rationale, code plan, experiment briefs, and the frozen ',
            version.id,
            ' snapshot.',
          ),
        ),
        h(
          'section',
          { className: 'detail-section' },
          h('h3', null, 'Version'),
          h(
            'p',
            null,
            h('span', { className: 'mono' }, version.id),
            ' ',
            stateLabel,
            version.commit ? ' · ' : '',
            version.commit ? h('span', { className: 'mono' }, String(version.commit).slice(0, 7)) : null,
            ' · ',
            version.change_class,
            ' change',
          ),
        ),
        h(
          'section',
          { className: 'detail-section' },
          h('h3', null, notesHeading),
          notes.length > 0
            ? h(
                'ul',
                { className: 'review-notes' },
                notes.map((note, index) => h('li', { key: index }, note)),
              )
            : h('p', null, notesEmpty),
        ),
        h(
          'section',
          { className: 'detail-section' },
          h('h3', null, 'Author response'),
          h(
            'p',
            null,
            'The full review findings and author response are in the change record.',
          ),
          h(
            'div',
            { className: 'link-row' },
            change.changePath
              ? chatTextButton('Open change record', {
                  icon: 'file',
                  onClick: () => onOpenSource(change.changePath),
                })
              : null,
            change.manifestPath
              ? chatTextButton('Version manifest', {
                  icon: 'file',
                  onClick: onOpenManifest,
                })
              : null,
          ),
        ),
        h(ChatLiveGateCard, {
          sessionId,
          change,
          variant: 'review',
          busy,
          onApprove,
          onOpenReview,
          onAskRevise,
          onAskImplement,
          onReject,
          onDefer,
        }),
      )
    }


    function homeFormatDate(value) {
      if (typeof value !== 'string' || value === '') return ''
      const date = new Date(value)
      if (Number.isNaN(date.getTime())) return value
      return date.toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    }

    function homeDocLabel(path) {
      const name = String(path ?? '').split('/').pop() || ''
      const base = name.replace(/\.md$/i, '')
      if (base === 'description') return 'Description'
      if (base === 'literature_positioning') return 'Literature'
      if (base === 'results') return 'Results'
      return base
        .replace(/[_-]+/g, ' ')
        .replace(/\b\w/g, (letter) => letter.toUpperCase())
    }

    function homeSummaryText(content) {
      if (typeof content !== 'string' || content === '') return ''
      let body = content.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, '')
      body = body
        .split(/\r?\n/)
        .filter((line) => !/^\s*#/.test(line) && line.trim() !== '')
        .join(' ')
        .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
        .replace(/[`*_>]/g, '')
        .replace(/\s+/g, ' ')
        .trim()
      return body.length > 760 ? body.slice(0, 757).trimEnd() + '…' : body
    }

    function homePrimaryInFlight(changes) {
      return changes.find((change) => change.inFlight && change.gateable && change.state === 'pending-gate') ||
        changes.find((change) => change.inFlight && change.gateable) ||
        changes.find((change) => change.inFlight) ||
        null
    }

    function homePickChange(changes, selectedChangeId) {
      if (typeof selectedChangeId === 'string' && selectedChangeId !== '') {
        const chosen = changes.find((change) => change.id === selectedChangeId)
        if (chosen) return chosen
      }
      return homePrimaryInFlight(changes) ||
        changes.find((change) => change.status === 'finalized') ||
        changes.find((change) => change.completed) ||
        changes.find((change) => change.closed) ||
        changes[0] ||
        null
    }

    function homePickMethod(methods, selectedMethodId) {
      if (typeof selectedMethodId === 'string' && selectedMethodId !== '') {
        const chosen = methods.find((method) => method.id === selectedMethodId)
        if (chosen) return chosen
      }
      return methods[0] || null
    }

    function homeBuildData(view, repository) {
      const rawMethods = Array.isArray(view?.methods) ? view.methods : []
      const rawChanges = Array.isArray(view?.changes) ? view.changes : []
      const rawExperiments = Array.isArray(view?.experiments) ? view.experiments : []
      const rawClaims = Array.isArray(view?.claims) ? view.claims : []
      const rawMethodsById = new Map(rawMethods.map((method) => [method.id, method]))

      const methods = rawMethods.map((method) => {
        const currentViewPaths = Array.isArray(method.current_view_paths) ? method.current_view_paths : []
        const implementation = Array.isArray(method.implementation) ? method.implementation : []
        const files = []
        const addFile = (path) => {
          if (typeof path === 'string' && path !== '' && !files.includes(path)) files.push(path)
        }
        addFile(method.path)
        currentViewPaths.forEach(addFile)
        implementation.forEach((reference) => addFile(reference?.path))
        const sourceFile = implementation.find((reference) => typeof reference?.path === 'string')?.path ||
          currentViewPaths.find((path) => typeof path === 'string') ||
          method.path ||
          files[0] ||
          null
        return {
          id: method.id,
          title: method.title,
          kind: method.kind || 'method',
          currentVersion: method.current_version ?? null,
          currentChange: method.current_change ?? null,
          candidateChange: null,
          candidateChanges: [],
          summary: method.summary ?? '',
          description: method.summary ?? '',
          files,
          docs: currentViewPaths
            .filter((path) => typeof path === 'string')
            .map((path) => ({ label: homeDocLabel(path), path })),
          sourceFile,
          path: method.path ?? null,
          composedOf: Array.isArray(method.composed_of)
            ? method.composed_of.filter((id) => rawMethodsById.has(id))
            : [],
          usedBy: [],
          raw: method,
        }
      })
      const methodsById = new Map(methods.map((method) => [method.id, method]))

      const claims = rawClaims.map((claim) => ({
        id: claim.id,
        methodId: claim.method ?? null,
        statement: claim.statement ?? '',
        status: claim.status ?? '',
        evidence: claim.evidence ?? '',
      }))
      const claimsById = new Map(claims.map((claim) => [claim.id, claim]))

      const changes = rawChanges.map((change) => {
        const versionsRaw = Array.isArray(change.versions) ? change.versions : []
        const activeVersion = versionsRaw.find((version) => version.id === change.active_version) ?? null
        const review = activeVersion ? chatReviewOf(change, activeVersion) : null
        const pageReview = review
          ? {
              ...review,
              gate: 'pre-approval',
              reviewedAtDisplay: homeFormatDate(review.reviewedAt),
            }
          : null
        const finalizationReview = change.finalization_review
          ? {
              ...change.finalization_review,
              reviewedAtDisplay: homeFormatDate(change.finalization_review.reviewed_at),
            }
          : null
        const state = chatStateOf(change, review, activeVersion)
        const inFlight = change.status === 'proposed' || change.status === 'approved'
        const gateable = inFlight && activeVersion !== null
        const completed = change.status === 'implemented' || change.status === 'finalized'
        const closed = !inFlight && !completed
        const phase = inFlight && activeVersion === null ? 'unversioned' : state
        const methodIds = Array.isArray(change.methods) ? change.methods : []
        const methodTitles = methodIds
          .map((id) => methodsById.get(id)?.title)
          .filter((title) => typeof title === 'string' && title !== '')
        const primary = chatPrimaryOf(change, claimsById)
        const versions = versionsRaw.map((version) => ({
          id: version.id,
          state: version.state,
          summary: version.summary ?? '',
          changeClass: version.change_class ?? '',
          commit: version.commit ?? null,
          current: methodIds.some((id) => {
            const method = methodsById.get(id)
            return method !== undefined &&
              method.currentChange === change.id &&
              method.currentVersion === version.id
          }),
          active: version.id === change.active_version,
          reviewCount: version.review_count ?? (Array.isArray(version.reviews) ? version.reviews.length : 0),
        }))
        const reviewEvents = (Array.isArray(activeVersion?.reviews) ? activeVersion.reviews : []).map((event) => ({
          ...event,
          reviewedAtDisplay: homeFormatDate(event.reviewed_at),
        }))
        const history = Array.isArray(change.status_history) ? change.status_history : []
        const activeHistory = history.filter((event) =>
          ['proposed', 'approved', 'implemented'].includes(event.status),
        )
        const lastActiveStatus = activeHistory.length > 0
          ? activeHistory[activeHistory.length - 1].status
          : 'proposed'
        return {
          id: change.id,
          title: change.title,
          summary: change.summary ?? activeVersion?.summary ?? '',
          status: change.status,
          state,
          phase,
          inFlight,
          gateable,
          completed,
          closed,
          waiting: state === 'pending-gate' && gateable,
          versionId: activeVersion?.id ?? null,
          versionStateLabel: activeVersion?.state ?? (inFlight ? 'No candidate version' : change.status),
          changeClass: activeVersion?.change_class ?? 'change',
          activeVersion,
          review: pageReview,
          finalizationReview,
          reviewEvents,
          versions,
          primaryClaimId: change.primary_claim ?? null,
          primaryClaim: primary?.statement ?? change.primary_decision ?? '',
          primaryDecision: change.primary_decision ?? '',
          primaryKind: change.primary_claim ? 'claim' : (change.primary_decision ? 'decision' : 'none'),
          methodIds,
          methodId: methodIds[0] ?? null,
          methodLabel: methodTitles.length > 0 ? methodTitles.join(' · ') : 'Unassigned method',
          versionsPath: change.versions_path ?? null,
          changePath: change.path ?? null,
          reportPath: change.report ?? null,
          structuralNotes: Array.isArray(change.structural_notes) ? change.structural_notes : [],
          lastActiveStatus,
          created: change.created ?? null,
          request: null,
        }
      })

      for (const method of methods) {
        const candidates = changes.filter((change) => change.inFlight && change.methodIds.includes(method.id))
        method.candidateChanges = candidates
        method.candidateChange = candidates.find((change) => change.gateable) ?? candidates[0] ?? null
      }

      const parentCount = new Map()
      for (const method of methods) {
        for (const childId of method.composedOf) {
          parentCount.set(childId, (parentCount.get(childId) ?? 0) + 1)
          const child = methodsById.get(childId)
          if (child && !child.usedBy.includes(method.id)) child.usedBy.push(method.id)
        }
      }
      const childIds = new Set(methods.flatMap((method) => method.composedOf))
      let roots = methods.filter((method) => !childIds.has(method.id))
      if (roots.length === 0) roots = methods
      const tree = roots.map((root) => ({
        id: root.id,
        children: root.composedOf.filter((id) => methodsById.has(id)),
      }))

      const experiments = rawExperiments.map((experiment) => {
        const methodIds = Array.isArray(experiment.methods) ? experiment.methods : []
        const designReview = experiment.design_review
          ? {
              ...experiment.design_review,
              reviewedAtDisplay: homeFormatDate(experiment.design_review.reviewed_at),
            }
          : null
        return {
          id: experiment.id,
          title: experiment.title,
          status: experiment.status,
          changeId: experiment.change ?? null,
          changeVersion: experiment.change_version ?? null,
          methodIds,
          methodId: methodIds[0] ?? null,
          claims: Array.isArray(experiment.claims) ? experiment.claims : [],
          designReview,
          codeReview: experiment.code_review
            ? {
                ...experiment.code_review,
                reviewedAtDisplay: homeFormatDate(experiment.code_review.reviewed_at),
              }
            : null,
        }
      })

      return {
        repo: repository ?? '',
        methods,
        changes,
        experiments,
        claims,
        tree,
        parentCount,
        warnings: Array.isArray(view?.wip_warnings) ? view.wip_warnings : [],
        source: null,
      }
    }

    const homeRenderer = (() => {
      const DATA = {
        repo: '',
        methods: [],
        changes: [],
        experiments: [],
        claims: [],
        tree: [],
        parentCount: new Map(),
        warnings: [],
        source: null,
      };
      const state = {
        view: 'work',
        focusView: 'rail',
        selectedChangeId: null,
        selectedMethodId: null,
        methodTab: 'overview',
        completedFilter: 'all',
        sourceFile: null,
        bound: true,
      };

      const STAGES = [
        { key: 'draft', label: 'Draft', note: 'Change record' },
        { key: 'preapproval', label: 'Pre-approval review', note: 'Independent review' },
        { key: 'approval', label: 'Approve method change', note: 'User gate' },
        { key: 'implementation', label: 'Method implementation', note: 'Method code' },
        { key: 'design', label: 'Design', note: 'Experiment design', markers: [['review', 'Design review'], ['gate', 'End design loop']] },
        { key: 'execution', label: 'Execution', note: 'Experiments and analysis', markers: [['request', 'Experiment implementation request'], ['review', 'Code review'], ['request', 'Run request']] },
        { key: 'finalization', label: 'Finalization', note: 'Report and current view', markers: [['review', 'Finalization review'], ['gate', 'Finalize change']] },
      ];

      const ICONS = {
        workflow: '<circle cx="5" cy="6" r="2"></circle><path d="M7 6h4a2 2 0 0 1 2 2v4a2 2 0 0 0 2 2h2"></path><circle cx="5" cy="12" r="2"></circle><path d="M7 12h4a2 2 0 0 1 2 2"></path><circle cx="5" cy="18" r="2"></circle><path d="M7 18h9"></path>',
        method: '<path d="M12 3 4 7.5v9L12 21l8-4.5v-9L12 3Z"></path><path d="M4 7.5 12 12l8-4.5M12 12v9"></path>',
        change: '<path d="M4 7h11"></path><path d="m12 4 3 3-3 3"></path><path d="M20 17H9"></path><path d="m12 14-3 3 3 3"></path>',
        shield: '<path d="M12 3 5 6v5c0 4.2 2.7 7.5 7 10 4.3-2.5 7-5.8 7-10V6l-7-3Z"></path><path d="m9 12 2 2 4-4"></path>',
        check: '<path d="m5 12 4.5 4.5L19 6.5"></path>',
        warning: '<path d="M12 4 3 20h18L12 4Z"></path><path d="M12 9v5"></path><circle cx="12" cy="17" r=".7" fill="currentColor" stroke="none"></circle>',
        clock: '<circle cx="12" cy="12" r="8"></circle><path d="M12 8v4l3 2"></path>',
        file: '<path d="M7 3h7l4 4v14H7V3Z"></path><path d="M14 3v5h4"></path>',
        external: '<path d="M14 5h5v5"></path><path d="M19 5 11 13"></path><path d="M10 6H6a1 1 0 0 0-1 1v11a1 1 0 0 0 1 1h11a1 1 0 0 0 1-1v-4"></path>',
        chevronLeft: '<path d="m14.5 6-5 6 5 6"></path>',
        chevronRight: '<path d="m9.5 6 5 6-5 6"></path>',
        sun: '<circle cx="12" cy="12" r="4"></circle><path d="M12 2.5v2M12 19.5v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2.5 12h2M19.5 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"></path>',
        moon: '<path d="M20 15.5A8.5 8.5 0 0 1 8.5 4 7 7 0 1 0 20 15.5Z"></path>',
        spark: '<path d="M12 2.8c.8 5.4 3 7.7 8.4 8.4-5.4.7-7.6 3-8.4 8.4-.8-5.4-3-7.7-8.4-8.4 5.4-.7 7.6-3 8.4-8.4Z"></path>',
        search: '<circle cx="11" cy="11" r="6.5"></circle><path d="m16 16 4 4"></path>',
        grid: '<rect x="4" y="4" width="6" height="6" rx="1.5"></rect><rect x="14" y="4" width="6" height="6" rx="1.5"></rect><rect x="4" y="14" width="6" height="6" rx="1.5"></rect><rect x="14" y="14" width="6" height="6" rx="1.5"></rect>',
        settings: '<circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-1.4 2.4-.1-.1a1.7 1.7 0 0 0-1.9-.2 1.7 1.7 0 0 0-1 1.5V21h-2.8v-.4a1.7 1.7 0 0 0-1-1.5 1.7 1.7 0 0 0-1.9.2l-.1.1L7.2 17l.1-.1A1.7 1.7 0 0 0 7.6 15a1.7 1.7 0 0 0-1.5-1H5.7v-2.8h.4a1.7 1.7 0 0 0 1.5-1 1.7 1.7 0 0 0-.3-1.9L7.2 8.2l1.4-2.4.1.1a1.7 1.7 0 0 0 1.9.2 1.7 1.7 0 0 0 1-1.5V4h2.8v.4a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.2l.1-.1 1.4 2.4-.1.1a1.7 1.7 0 0 0-.3 1.9 1.7 1.7 0 0 0 1.5 1h.4V14h-.4a1.7 1.7 0 0 0-1.5 1Z"></path>',
        plus: '<path d="M12 5v14M5 12h14"></path>',
        send: '<path d="M12 19V5"></path><path d="m6 11 6-6 6 6"></path>',
        close: '<path d="m6 6 12 12M18 6 6 18"></path>',
        lock: '<rect x="5" y="10" width="14" height="10" rx="2"></rect><path d="M8 10V7a4 4 0 0 1 8 0v3"></path>',
        dot: '<circle cx="12" cy="12" r="3.5" fill="currentColor" stroke="none"></circle>',
        target: '<circle cx="12" cy="12" r="7"></circle><circle cx="12" cy="12" r="2.5"></circle><path d="M12 2v3M12 19v3M2 12h3M19 12h3"></path>',
        arrowRight: '<path d="M5 12h14"></path><path d="m13 6 6 6-6 6"></path>',
        refresh: '<path d="M20 11a8 8 0 1 0-2.3 5.7"></path><path d="M20 5v6h-6"></path>',
        review: '<path d="M5 4h14v16H5z"></path><path d="M8 8h8M8 12h8M8 16h5"></path>',
        branch: '<circle cx="6" cy="5" r="2"></circle><circle cx="18" cy="7" r="2"></circle><circle cx="6" cy="19" r="2"></circle><path d="M6 7v10M8 6h4a3 3 0 0 1 3 3v4"></path>',
      };

      function closedChanges() {
        return DATA.changes.filter((change) => change.closed);
      }
      function inFlightChanges() {
        return DATA.changes.filter((change) => change.inFlight);
      }
      function waitingChanges() {
        return DATA.changes.filter((change) => change.inFlight && change.state === 'pending-gate');
      }
      function isApproved(change) {
        return Boolean(change) && change.state === 'approved';
      }
      function isReviewPending(change) {
        return Boolean(change) && change.state === 'review-pending';
      }

      function esc(value) {
        return String(value).replace(/[&<>"']/g, (character) => ({
          '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
        }[character]));
      }

      function icon(name, size = 16) {
        const body = ICONS[name] || ICONS.dot;
        return '<svg class="icon" width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + body + '</svg>';
      }

      function badge(label, tone, iconName) {
        return '<span class="badge badge-' + tone + '">' + (iconName ? icon(iconName, 11) : '') + '<span>' + esc(label) + '</span></span>';
      }

      function button(action, label, options = {}) {
        const variant = options.variant || 'secondary';
        const disabled = options.disabled ? ' disabled' : '';
        const title = options.title ? ' title="' + esc(options.title) + '"' : '';
        const iconName = options.icon ? icon(options.icon, 14) : '';
        const data = options.data ? Object.keys(options.data).map((key) => ' data-' + key + '="' + esc(options.data[key]) + '"').join('') : '';
        return '<button class="btn btn-' + variant + '" type="button" data-action="' + action + '"' + data + disabled + title + '>' + iconName + '<span>' + esc(label) + '</span></button>';
      }

      function textButton(action, label, options = {}) {
        const data = options.data ? Object.keys(options.data).map((key) => ' data-' + key + '="' + esc(options.data[key]) + '"').join('') : '';
        const iconName = options.icon ? icon(options.icon, 12) + ' ' : '';
        const title = options.title ? ' title="' + esc(options.title) + '"' : '';
        return '<button class="text-btn" type="button" data-action="' + action + '"' + data + title + '>' + iconName + esc(label) + '</button>';
      }

      function candidateChange() {
        return homePrimaryInFlight(DATA.changes);
      }

      function completedChanges() {
        return DATA.changes.filter((change) => change.completed);
      }

      function methodById(id) {
        return DATA.methods.find((method) => method.id === id) || null;
      }

      function changesForMethod(id) {
        return DATA.changes.filter((change) => change.methodIds.includes(id));
      }

      function experimentsForMethod(id) {
        return DATA.experiments.filter((experiment) => experiment.methodIds.includes(id));
      }

      function claimsForMethod(id) {
        return DATA.claims.filter((claim) => claim.methodId === id);
      }

      function isCandidate(change) {
        return Boolean(change) && change.inFlight === true;
      }

      function isWaiting(change) {
        return Boolean(change) && change.state === 'pending-gate' && !isRevising(change);
      }

      function isRevising(change) {
        return Boolean(change) && (
          change.state === 'needs-revision' ||
          (change.request !== null && change.request !== undefined && change.request.kind === 'revise')
        );
      }

      function isImplementing(change) {
        return Boolean(change) && change.state === 'approved' && change.request !== null &&
          change.request !== undefined &&
          (change.request.kind === 'approve-implement' || change.request.kind === 'implement');
      }

      function selectedChange() {
        return homePickChange(DATA.changes, state.selectedChangeId);
      }

      function methodCandidate(method) {
        if (!method) return null;
        return DATA.changes.find((change) => change.inFlight && change.gateable && change.methodIds.includes(method.id)) ||
          DATA.changes.find((change) => change.inFlight && change.methodIds.includes(method.id)) ||
          null;
      }

      function methodCurrentChange(method) {
        return method && method.currentChange ? DATA.changes.find((change) => change.id === method.currentChange) || null : null;
      }

      function candidateStateTitle(change) {
        if (!change) return '';
        if (change.phase === 'unversioned') return 'No candidate version';
        if (isRevising(change)) return 'Next version requested';
        if (isReviewPending(change)) return 'Review pending';
        if (isApproved(change)) return isImplementing(change) ? 'Method implementation requested' : 'Method change approved';
        return 'Waiting on you';
      }

      function candidateStatusBadge(change) {
        if (change.phase === 'unversioned') return badge('No candidate version', 'idle', 'dot');
        if (isRevising(change)) return badge('Next version requested', 'warn', 'clock');
        if (isApproved(change)) {
          const approvedVisual = lifecycleStatusVisual('approved');
          return isImplementing(change)
            ? badge('Implementation requested', approvedVisual.tone, 'arrowRight')
            : badge('Approved', approvedVisual.tone, approvedVisual.icon);
        }
        if (isReviewPending(change)) return badge('Review pending', 'warn', 'clock');
        return badge('Waiting on you', 'warn', 'shield');
      }

      function changeStatusBadge(change) {
        if (isCandidate(change)) return candidateStatusBadge(change);
        const visual = lifecycleStatusVisual(change.status);
        if (change.status === 'finalized') return badge('Finalized', visual.tone, visual.icon);
        if (change.status === 'implemented') return badge('Implemented', visual.tone, visual.icon);
        if (change.status === 'rejected') return badge('Rejected', visual.tone, visual.icon);
        if (change.status === 'deferred') return badge('Deferred', visual.tone, visual.icon);
        return badge(change.status || 'Recorded', visual.tone, visual.icon);
      }

      function versionStateLabel(change) {
        return change.versionStateLabel || (change.activeVersion && change.activeVersion.state) || change.status;
      }

      function versionBadge(change) {
        if (!change.versionId) return badge('No candidate version', 'idle', 'dot');
        const visual = lifecycleStatusVisual(versionStateLabel(change));
        return badge(
          change.versionId + ' ' + versionStateLabel(change),
          visual.tone,
          visual.icon,
        );
      }

      function reviewBadges(change) {
        if (!change.versionId) return badge('No candidate version', 'idle', 'dot');
        if (isCandidate(change)) {
          if (isRevising(change)) {
            return badge('Changes requested', 'warn', 'warning') + badge('Re-review pending', 'warn', 'clock');
          }
          if (isReviewPending(change)) {
            if (change.review && change.review.versionRequired && !change.review.versionRecorded) {
              return badge('Version review not recorded', 'warn', 'clock');
            }
            if (change.review) {
              return badge('Pre-approval review recorded', 'success', 'check') + badge('Review summary not ready', 'warn', 'clock');
            }
            return badge('Pre-approval review pending', 'idle', 'clock');
          }
          if (isApproved(change)) {
            return badge('Pre-approval review complete', 'success', 'check') +
              (isImplementing(change) ? badge('Implementation requested', 'success', 'arrowRight') : '');
          }
          return badge('Pre-approval review complete', 'success', 'check') + badge('No blocking findings', 'success', 'check');
        }
        if (change.closed) return changeStatusBadge(change);
        return change.status === 'finalized'
          ? badge('Finalization review complete', 'success', 'check')
          : badge('Pre-approval review complete', 'success', 'check');
      }

      function statusTone(status) {
        if (status === 'finalized' || status === 'implemented' || status === 'analysed' || status === 'tested') return 'success';
        if (status === 'designing') return 'info';
        return 'idle';
      }

      function statusIcon(status) {
        if (status === 'finalized' || status === 'implemented' || status === 'analysed' || status === 'tested') return 'check';
        if (status === 'designing') return 'clock';
        return 'dot';
      }

      function labelForGate(gate) {
        if (gate === 'pre-approval') return 'Pre-approval review';
        if (gate === 'design') return 'Design review';
        if (gate === 'code') return 'Code review';
        if (gate === 'finalization') return 'Finalization review';
        return gate;
      }


      function renderDecisionCallout() {
        const candidate = candidateChange();
        const waiting = waitingChanges();
        if (!candidate) {
          return '<div class="decision-callout idle">' +
            icon('clock', 16) +
            '<span class="decision-callout-main"><span class="decision-callout-kicker">Your next decision</span><span class="decision-callout-title">Nothing waiting on you</span></span>' +
            '<span class="decision-callout-meta">Completed changes and methods stay visible below.</span>' +
          '</div>';
        }
        let kicker = 'In flight';
        let title = candidateStateTitle(candidate);
        let iconName = 'clock';
        if (candidate.phase === 'unversioned') {
          title = 'No formal candidate version';
        } else if (isWaiting(candidate)) {
          kicker = waiting.length > 1 ? waiting.length + ' waiting on you' : 'Waiting on you';
          title = waiting.length > 1 ? waiting.length + ' waiting on you' : 'Approve method change ' + candidate.versionId;
          iconName = 'shield';
        } else if (isRevising(candidate)) {
          title = 'Next version requested';
        } else if (isReviewPending(candidate)) {
          title = 'Review pending';
        } else if (isApproved(candidate)) {
          kicker = 'User gate recorded';
          title = isImplementing(candidate) ? 'Method implementation requested' : 'Method change approved';
          iconName = 'shield';
        }
        return '<button class="decision-callout' + (isApproved(candidate) ? ' approved' : '') + '" type="button" data-action="set-view" data-view="decisions">' +
          icon(iconName, 16) +
          '<span class="decision-callout-main"><span class="decision-callout-kicker">' + esc(kicker) + '</span><span class="decision-callout-title">' + esc(title) + '</span></span>' +
          '<span class="decision-callout-meta">' + esc(candidate.title) + '</span>' +
          icon('chevronRight', 15) +
        '</button>';
      }

      function renderMetric(iconName, label, value, meta, tone) {
        return '<div class="metric-card ' + tone + '">' +
          '<span class="metric-icon" aria-hidden="true">' + icon(iconName, 15) + '</span>' +
          '<div class="metric-main"><div class="metric-value">' + value + '</div><div class="metric-label">' + label + '</div><div class="metric-meta">' + meta + '</div></div>' +
        '</div>';
      }

      function stageState(change) {
        const future = { design: 'future', execution: 'future', finalization: 'future' };
        if (change.inFlight) {
          if (change.phase === 'unversioned' || change.phase === 'changes-requested' || change.phase === 'review-pending') {
            return { draft: 'done', preapproval: 'current', approval: 'future', implementation: 'future', ...future };
          }
          if (change.phase === 'approved') {
            return { draft: 'done', preapproval: 'done', approval: 'approved', implementation: 'current', ...future };
          }
          return { draft: 'done', preapproval: 'done', approval: 'current', implementation: 'future', ...future };
        }
        if (change.status === 'finalized') {
          return { draft: 'done', preapproval: 'done', approval: 'approved', implementation: 'done', design: 'done', execution: 'done', finalization: 'done' };
        }
        if (change.status === 'implemented') {
          return { draft: 'done', preapproval: 'done', approval: 'approved', implementation: 'done', design: 'current', execution: 'future', finalization: 'future' };
        }
        if (change.closed) {
          const last = change.lastActiveStatus || 'proposed';
          if (last === 'implemented') {
            return { draft: 'done', preapproval: 'done', approval: 'approved', implementation: 'done', design: 'current', execution: 'future', finalization: 'future' };
          }
          if (last === 'approved') {
            return { draft: 'done', preapproval: 'done', approval: 'approved', implementation: 'current', design: 'future', execution: 'future', finalization: 'future' };
          }
          return { draft: 'done', preapproval: 'done', approval: 'future', implementation: 'future', design: 'future', execution: 'future', finalization: 'future' };
        }
        return { draft: 'done', preapproval: 'future', approval: 'future', implementation: 'future', design: 'future', execution: 'future', finalization: 'future' };
      }

      function miniRailSteps(change) {
        if (!change || !change.inFlight) return [];
        if (change.phase === 'unversioned') {
          return [
            { label: 'Candidate version', cls: 'current', icon: 'clock', status: 'Current step' },
            { label: 'Pre-approval review', cls: 'future', icon: 'dot', status: 'Upcoming' },
            { label: 'Approve method change', cls: 'future', icon: 'dot', status: 'Upcoming' },
          ];
        }
        if (isRevising(change)) {
          return [
            { label: 'Next version', cls: 'current', icon: 'clock', status: 'Current step' },
            { label: 'Re-review', cls: 'future', icon: 'dot', status: 'Upcoming' },
            { label: 'Approve method change', cls: 'future', icon: 'dot', status: 'Upcoming' },
          ];
        }
        if (isReviewPending(change)) {
          return [
            { label: 'Pre-approval review', cls: 'current', icon: 'clock', status: 'Current step' },
            { label: 'Approve method change', cls: 'future', icon: 'dot', status: 'Upcoming' },
            { label: 'Method implementation', cls: 'future', icon: 'dot', status: 'Upcoming' },
          ];
        }
        if (isApproved(change)) {
          return [
            { label: 'Pre-approval review', cls: 'done', icon: 'check', status: 'Completed' },
            { label: 'Approve method change', cls: 'done', icon: 'check', status: 'Completed' },
            { label: 'Method implementation', cls: isImplementing(change) ? 'current working' : 'current', icon: 'arrowRight', status: 'Current step' },
          ];
        }
        return [
          { label: 'Pre-approval review', cls: 'done', icon: 'check', status: 'Completed' },
          { label: 'Approve method change', cls: 'current', icon: 'shield', status: 'Current step' },
          { label: 'Method implementation', cls: 'future', icon: 'dot', status: 'Upcoming' },
        ];
      }

      function renderMiniRail(change) {
        const steps = miniRailSteps(change);
        if (steps.length === 0) return '';
        return '<div class="mini-rail" role="list" aria-label="Change progress">' + steps.map((step, index) => {
          return (index ? '<span class="mini-rail-connector" aria-hidden="true"></span>' : '') +
            '<div class="mini-rail-step ' + step.cls + '" role="listitem"' + (step.cls.indexOf('current') !== -1 ? ' aria-current="step"' : '') + '>' +
              '<span class="mini-dot" aria-hidden="true">' + icon(step.icon, 10) + '</span>' +
              '<span>' + step.label + '<span class="sr-only">, ' + step.status + '</span></span>' +
            '</div>';
        }).join('') + '</div>';
      }

      function renderInflightCard(change) {
        const versionText = change.versionId ? change.versionId + ' ' + versionStateLabel(change) : 'No candidate version';
        return '<button class="inflight-card' + (isApproved(change) ? ' approved' : '') + '" type="button" data-action="open-change" data-change="' + esc(change.id) + '">' +
          '<span class="inflight-main">' +
            '<span class="inflight-kicker">' + icon('change', 12) + ' In flight · ' + esc(change.changeClass) + ' change</span>' +
            '<span class="inflight-title">' + esc(change.title) + '</span>' +
            '<span class="inflight-copy">' + esc(change.summary) + '</span>' +
            '<span class="inflight-meta">' +
              '<span class="mono">' + esc(change.id) + '</span>' +
              '<span>' + esc(versionText) + '</span>' +
              '<span>' + esc(change.methodLabel) + '</span>' +
            '</span>' +
            renderMiniRail(change) +
          '</span>' +
          '<span class="inflight-side">' +
            candidateStatusBadge(change) +
            '<span class="inflight-open" aria-hidden="true">Open focus ' + icon('arrowRight', 12) + '</span>' +
          '</span>' +
        '</button>';
      }

      function renderChangeRow(change) {
        const versionText = change.versionId ? change.versionId + ' ' + versionStateLabel(change) : 'No candidate version';
        return '<button class="change-row" type="button" data-action="open-change" data-change="' + esc(change.id) + '">' +
          '<span class="object-icon change" aria-hidden="true">' + icon('change', 15) + '</span>' +
          '<span class="change-row-main">' +
            '<span class="change-row-title">' + esc(change.title) + '</span>' +
            '<span class="change-row-meta"><span class="mono">' + esc(change.id) + '</span> · ' + esc(change.methodLabel) + ' · ' + esc(versionText) + '</span>' +
          '</span>' +
          '<span class="change-row-side">' + changeStatusBadge(change) + '</span>' +
          '<span class="change-row-chevron" aria-hidden="true">' + icon('chevronRight', 15) + '</span>' +
        '</button>';
      }

      function renderMethodTile(method) {
        const candidate = methodCandidate(method);
        const current = method.currentVersion;
        return '<button class="method-tile" type="button" data-action="open-method" data-method="' + esc(method.id) + '">' +
          '<span class="method-tile-top">' +
            '<span class="object-icon method" aria-hidden="true">' + icon('method', 15) + '</span>' +
            '<span class="method-tile-title">' + esc(method.title) + '</span>' +
          '</span>' +
          '<span class="method-tile-meta">' + (current ? 'current ' + esc(current) : 'no current version') + (candidate ? ' · ' + (candidate.versionId ? esc(candidate.versionId) + ' candidate' : 'no candidate version') : '') + ' · ' + changesForMethod(method.id).length + ' changes</span>' +
          '<span class="method-tile-footer">' + (current ? badge(current + ' current', 'success', 'check') : badge('No current version', 'idle', 'dot')) + (candidate ? badge(candidate.versionId ? candidate.versionId + ' candidate' : 'No candidate version', 'idle', 'dot') : '') + '</span>' +
        '</button>';
      }

      function renderEmptyBand(title, copy) {
        return '<div class="empty-band">' + icon('clock', 16) +
          '<div class="empty-band-main"><div class="empty-band-title">' + esc(title) + '</div><div class="empty-band-copy">' + esc(copy) + '</div></div>' +
        '</div>';
      }

      function renderWorkView() {
        const inFlight = inFlightChanges();
        const waiting = waitingChanges();
        const completed = completedChanges();
        const closed = closedChanges();
        const filtered = state.completedFilter === 'all'
          ? completed
          : completed.filter((change) => change.status === state.completedFilter);
        const methods = DATA.methods;
        return '<div class="workspace-view work-view">' +
          '<div class="page-head">' +
            '<div>' +
              '<div class="page-kicker">' + icon('workflow', 13) + ' Work · ' + esc(DATA.repo) + '</div>' +
              '<h1 class="page-title">Work</h1>' +
              '<p class="page-copy">What is moving, what is waiting, and what is already recorded. The current method view stays on the finalized version while a candidate is reviewed.</p>' +
            '</div>' +
            '<div class="page-actions">' +
              '<button class="btn btn-secondary" type="button" data-action="set-view" data-view="methods">' + icon('method', 14) + '<span>All methods</span></button>' +
              headerRefreshButton() +
            '</div>' +
          '</div>' +
          renderWarnings() +
          renderDecisionCallout() +
          '<div class="metric-grid">' +
            renderMetric('method', 'Methods', methods.length, methods.length ? 'current views and records' : 'no methods recorded', 'info') +
            renderMetric('change', 'In flight', inFlight.length, inFlight.length ? 'change work before finalization' : 'nothing in flight', 'change') +
            renderMetric('shield', 'Waiting on you', waiting.length, waiting.length ? 'first-gate decisions' : 'no pending gate', 'warn') +
            renderMetric('check', 'Completed', completed.length, 'implemented or finalized', 'success') +
          '</div>' +
          '<section class="page-section">' +
            '<div class="section-head"><div class="section-label">In flight <span class="section-count">' + inFlight.length + '</span></div><span class="section-meta">Candidate work that has not reached finalization</span></div>' +
            (inFlight.length > 0
              ? '<div class="change-list">' + inFlight.map(renderInflightCard).join('') + '</div>'
              : renderEmptyBand('No change in flight', 'Work stays useful: completed changes and the method records are below. The Decisions view will fill in when a candidate is proposed.')) +
          '</section>' +
          '<section class="page-section">' +
            '<div class="section-head"><div class="section-label">Completed <span class="section-count">' + completed.length + '</span></div>' +
              '<div class="filter-switch" role="group" aria-label="Filter completed changes">' +
                [['all', 'All'], ['implemented', 'Implemented'], ['finalized', 'Finalized']].map(([value, label]) =>
                  '<button class="filter-btn' + (state.completedFilter === value ? ' is-active' : '') + '" type="button" data-action="set-completed-filter" data-filter="' + value + '" aria-pressed="' + (state.completedFilter === value) + '">' + label + '</button>'
                ).join('') +
              '</div>' +
            '</div>' +
            (completed.length === 0
              ? renderEmptyBand('No completed changes yet', 'Implemented and finalized changes will appear here when they are recorded.')
              : (filtered.length > 0
                ? '<div class="change-list">' + filtered.map(renderChangeRow).join('') + '</div>'
                : renderEmptyBand('Nothing in this filter', 'Choose All to see the completed changes again.'))) +
          '</section>' +
          (closed.length > 0
            ? '<section class="page-section">' +
              '<div class="section-head"><div class="section-label">Closed <span class="section-count">' + closed.length + '</span></div><span class="section-meta">Rejected or deferred changes remain in the history</span></div>' +
              '<div class="change-list">' + closed.map(renderChangeRow).join('') + '</div>' +
              '</section>'
            : '') +
          '<section class="page-section">' +
            '<div class="section-head"><div class="section-label">Methods <span class="section-count">' + methods.length + '</span></div>' +
              '<button class="section-link" type="button" data-action="set-view" data-view="methods">Open Methods ' + icon('arrowRight', 12) + '</button>' +
            '</div>' +
            (methods.length > 0
              ? '<div class="method-grid">' + methods.map(renderMethodTile).join('') + '</div>'
              : renderEmptyBand('No methods recorded', 'Create a method record before proposing a change.')) +
          '</section>' +
        '</div>';
      }

      function renderLaterGates() {
        const future = [
          ['Design review', 'review'],
          ['End design loop', 'gate'],
          ['Experiment implementation request', 'request'],
          ['Code review', 'review'],
          ['Run request', 'request'],
          ['Finalization review', 'review'],
          ['Finalize change', 'gate'],
        ];
        const laterEvents = [];
        for (const change of completedChanges().concat(closedChanges())) {
          for (const event of change.reviewEvents || []) {
            if (event.gate === 'pre-approval') continue;
            laterEvents.push({ change, event });
          }
        }
        return '<section class="page-section">' +
          '<div class="section-head"><div class="section-label">Later gates <span class="section-count">' + laterEvents.length + '</span></div><span class="section-meta">Full lifecycle · read-only</span></div>' +
          '<div class="later-gates-panel">' +
            '<p class="panel-copy">The seven-stage rail carries the full lifecycle: design review and end-design-loop, experiment implementation, code review, run request, finalization review, and finalize change. Only the method-change gate has actions here.</p>' +
            '<div class="later-gates" aria-label="Later lifecycle gates">' + future.map(([label, kind]) =>
              '<span class="later-gate-chip">' + icon(kind === 'gate' ? 'shield' : kind === 'review' ? 'check' : 'arrowRight', 10) + '<span>' + label + '</span></span>'
            ).join('') + '</div>' +
            (laterEvents.length > 0
              ? '<div class="later-gate-history"><div class="panel-kicker">Recorded later gates</div>' +
                laterEvents.slice(0, 8).map(({ change, event }) =>
                  '<button class="later-gate-row" type="button" data-action="open-change-review" data-change="' + esc(change.id) + '">' +
                    icon('check', 13) +
                    '<span class="later-gate-row-main"><span class="later-gate-row-title">' + esc(labelForGate(event.gate)) + ' · ' + esc(change.title) + '</span>' +
                    '<span class="later-gate-row-meta">' + esc(change.id) + ' · round ' + event.round + ' · ' + esc(event.reviewer) + ' · ' + esc(event.reviewedAtDisplay || event.reviewedAt) + ' · ' + esc(event.verdict) + '</span></span>' +
                  '</button>'
                ).join('') + '</div>'
              : '') +
          '</div>' +
        '</section>';
      }

      function renderDecisionPanel(change) {
        let iconName = 'shield';
        let kicker = 'Your next decision';
        let title = 'Approve method change ' + (change.versionId || '');
        let copy = change.versionId
          ? 'The ' + change.versionId + ' pre-approval review is complete with no blocking findings. Approve the method change and begin implementation, or approve only to pause the start.'
          : 'No formal candidate version is recorded yet.';
        if (change.phase === 'unversioned') {
          iconName = 'clock';
          kicker = 'In flight';
          title = 'No formal candidate version';
          copy = 'This change has no formal candidate version. A version and a ready pre-approval review are required before the approval gate is available.';
        } else if (isRevising(change)) {
          iconName = 'clock';
          kicker = 'Next version';
          title = 'Next version requested';
          copy = change.request && change.request.kind === 'revise'
            ? 'The agent was asked to prepare the next candidate version. Approval of the method change is paused until that version is reviewed.'
            : 'The pre-approval review requested changes. Approval of the method change is paused until the next candidate version is reviewed.';
        } else if (isReviewPending(change)) {
          iconName = 'clock';
          kicker = 'Pre-approval review';
          title = 'Approval paused';
          copy = change.review
            ? chatReviewPendingCopy(change.review, change.versionId)
            : 'The ' + (change.versionId || 'candidate') + ' pre-approval review has not been recorded yet.';
        } else if (isApproved(change)) {
          iconName = 'shield';
          kicker = 'User gate recorded';
          title = isImplementing(change) ? 'Method implementation requested' : 'Method change approved';
          copy = isImplementing(change)
            ? 'The agent was asked to start method implementation. The design loop and later user gates still apply.'
            : 'The method change is approved at ' + change.versionId + '. Method implementation is not yet marked complete; ask the agent when you are ready.';
        }
        return '<article class="decision-panel' + (isApproved(change) ? ' approved' : '') + '">' +
          '<div class="decision-panel-head">' +
            '<span class="gate-icon' + (isApproved(change) ? ' info' : '') + '">' + icon(iconName, 17) + '</span>' +
            '<div class="decision-panel-copy">' +
              '<div class="gate-kicker">' + kicker + '</div>' +
              '<div class="decision-title">' + esc(title) + '</div>' +
              '<div class="gate-meta"><span class="mono">' + esc(change.id) + '</span> · <span class="mono">' + esc(change.versionId || 'no candidate version') + '</span> · ' + esc(change.summary) + '</div>' +
            '</div>' +
            versionBadge(change) +
          '</div>' +
          '<p class="decision-copy">' + copy + '</p>' +
          '<div class="chip-row">' + reviewBadges(change) + '</div>' +
          '<div class="link-row">' +
            textButton('open-focus', 'Open focus', { data: { change: change.id }, icon: 'target' }) +
            textButton('open-review', 'Review detail', { data: { change: change.id }, icon: 'review' }) +
            (change.methodId ? textButton('open-method', 'Open method', { data: { method: change.methodId }, icon: 'method' }) : '') +
          '</div>' +
        '</article>';
      }

      function renderDecisionsView() {
        const waiting = waitingChanges();
        const inFlight = inFlightChanges();
        const others = inFlight.filter((change) => !waiting.some((item) => item.id === change.id));
        const title = waiting.length > 0 ? waiting.length + ' waiting on you' : 'Nothing waiting on you';
        return '<div class="workspace-view decisions-view">' +
          '<div class="page-head">' +
            '<div>' +
              '<div class="page-kicker">' + icon('shield', 13) + ' Decisions · ' + esc(DATA.repo) + '</div>' +
              '<h1 class="page-title">' + esc(title) + '</h1>' +
              '<p class="page-copy">Gates that need your judgment. The full lifecycle stays visible on each change rail; later gates are read-only.</p>' +
            '</div>' +
            '<div class="page-actions">' +
              '<button class="btn btn-secondary" type="button" data-action="set-view" data-view="work">' + icon('grid', 14) + '<span>Back to Work</span></button>' +
              headerRefreshButton() +
            '</div>' +
          '</div>' +
          '<section class="page-section">' +
            '<div class="section-head"><div class="section-label">Waiting on you <span class="section-count attention">' + waiting.length + '</span></div><span class="section-meta">Method-change gate only</span></div>' +
            (waiting.length > 0
              ? waiting.map(renderDecisionPanel).join('')
              : renderEmptyBand('No first-gate decision waiting', 'No versioned method change is waiting for approval. Work still lists the completed changes and the method records; later gates on those changes remain visible on their rails.')) +
          '</section>' +
          (others.length > 0
            ? '<section class="page-section">' +
              '<div class="section-head"><div class="section-label">In flight <span class="section-count">' + others.length + '</span></div><span class="section-meta">Changes that are not waiting on a first-gate decision</span></div>' +
              '<div class="change-list">' + others.map(renderInflightCard).join('') + '</div>' +
              '</section>'
            : '') +
          renderLaterGates() +
        '</div>';
      }








      function renderPrimaryClaim(change) {
        const decision = change.primaryKind === 'decision';
        const value = decision
          ? esc(change.primaryDecision || change.primaryClaim || 'Not recorded')
          : (change.primaryClaimId ? '<span class="mono">' + esc(change.primaryClaimId) + '</span> · ' : '') + esc(change.primaryClaim || 'Not recorded');
        return '<div class="focus-claim">' +
          '<div class="focus-claim-label">' + (decision ? 'Primary decision' : 'Primary claim') + '</div>' +
          '<div class="focus-claim-text">' + value + '</div>' +
        '</div>';
      }

      function renderVersionTrail(change) {
        const versions = change.versions || [];
        const manifestLink = change.versionsPath
          ? '<button class="text-btn" type="button" data-action="open-manifest" data-path="' + esc(change.versionsPath) + '">' + icon('file', 12) + 'Version manifest</button>'
          : '';
        if (versions.length === 0) {
          return '<div class="version-trail">' +
            '<p class="small-copy">No formal versions are recorded.</p>' +
            manifestLink +
          '</div>';
        }
        return '<div class="version-trail" role="group" aria-label="Version trail">' +
          '<div class="version-trail-row">' +
            versions.map((version, index) => {
              let stateLabel = version.state;
              if (version.current) stateLabel += ' · current';
              const cls = version.current ? ' is-current' : (version.active ? ' is-active' : '');
              return (index ? '<span class="version-arrow" aria-hidden="true">' + icon('arrowRight', 11) + '</span>' : '') +
                '<div class="version-item' + cls + '" title="' + esc(version.id + ' · ' + version.summary) + '">' +
                  '<div class="version-state"><span class="mono">' + esc(version.id) + '</span><span>' + esc(stateLabel) + '</span></div>' +
                  '<div class="version-summary">' + esc(version.summary) + '</div>' +
                '</div>';
            }).join('') +
          '</div>' +
          manifestLink +
        '</div>';
      }

      function renderStageRail(change) {
        const statuses = stageState(change);
        const finalized = change.status === 'finalized';
        const items = STAGES.map((stage) => {
          const cls = statuses[stage.key] || 'future';
          let itemNote = stage.note;
          if (stage.key === 'preapproval' && isCandidate(change)) {
            if (isRevising(change)) itemNote = 'Next version in progress';
            else if (isReviewPending(change)) itemNote = change.versionId ? 'Review pending' : 'No candidate version';
          }
          if (stage.key === 'approval') {
            if (isCandidate(change)) {
              if (isApproved(change)) itemNote = 'Recorded';
              else if (isRevising(change)) itemNote = 'Pending after re-review';
              else if (isReviewPending(change)) itemNote = 'Pending after review';
              else itemNote = 'Pending your approval';
            } else if (change.closed) {
              itemNote = cls === 'future' ? 'Not reached' : 'Recorded';
            } else {
              itemNote = 'Recorded';
            }
            if (change.phase === 'unversioned') itemNote = 'Unavailable until versioned';
          }
          if (stage.key === 'implementation') {
            if (isCandidate(change)) {
              if (isApproved(change)) itemNote = isImplementing(change) ? 'Requested' : 'Awaiting your request';
            } else if (change.status === 'implemented' || change.status === 'finalized') {
              itemNote = 'Complete';
            } else if (change.closed) {
              itemNote = cls === 'future' ? 'Not reached' : 'Complete';
            }
          }
          if (stage.key === 'design' && change.status === 'implemented') itemNote = 'Next stage';
          if ((stage.key === 'design' || stage.key === 'execution' || stage.key === 'finalization') && finalized) itemNote = 'Complete';
          if (change.closed && cls === 'future' && stage.key !== 'approval' && stage.key !== 'implementation') itemNote = 'Not reached';
          if (change.closed && cls === 'current' && stage.key === 'design') itemNote = 'Closed while in progress';
          const statusText = cls === 'current' ? 'Current step' : (cls === 'done' || cls === 'approved') ? 'Completed' : 'Upcoming';
          let dot = icon('dot', 8);
          if (cls === 'done' || cls === 'approved') dot = icon('check', 11);
          else if (cls === 'current') {
            if (stage.key === 'preapproval') dot = icon('clock', 11);
            else if (stage.key === 'approval') dot = icon('shield', 11);
            else dot = icon('arrowRight', 11);
          }
          const markers = (stage.markers || []).map(([kind, markerLabel]) => {
            const markerIcon = kind === 'review' ? 'check' : kind === 'gate' ? 'shield' : 'arrowRight';
            return '<span class="stage-marker ' + kind + '">' + icon(markerIcon, 10) + '<span>' + markerLabel + '</span></span>';
          }).join('');
          return '<li class="stage-item ' + cls + '"' + (cls === 'current' ? ' aria-current="step"' : '') + '>' +
            '<span class="stage-dot" aria-hidden="true">' + dot + '</span>' +
            '<div><div class="stage-label">' + stage.label + '<span class="sr-only">, ' + statusText + '</span></div>' +
              '<div class="stage-note">' + itemNote + '</div>' +
              (markers ? '<div class="stage-markers">' + markers + '</div>' : '') +
            '</div>' +
          '</li>';
        }).join('');
        return '<ol class="stage-rail" aria-label="Change lifecycle stages">' + items + '</ol>';
      }

      function renderRailLegend() {
        return '<div class="rail-legend" aria-label="Rail marker legend">' +
          '<span><span class="icon" aria-hidden="true">' + icon('check', 11) + '</span>Review checkpoint</span>' +
          '<span class="lg-gate"><span class="icon" aria-hidden="true">' + icon('shield', 11) + '</span>Your gate</span>' +
          '<span><span class="icon" aria-hidden="true">' + icon('arrowRight', 11) + '</span>Your request</span>' +
        '</div>';
      }

      function renderStageNext(change) {
        let copy = '';
        if (change.phase === 'unversioned') {
          copy = 'No formal candidate version is recorded yet. Record a version and run the pre-approval review before asking for approval.';
        } else if (isCandidate(change)) {
          if (isRevising(change)) {
            copy = change.request && change.request.kind === 'revise'
              ? 'The agent is preparing the next candidate version. The gate for approving the method change waits for its review.'
              : 'The pre-approval review requested changes. Prepare the next candidate version; approval waits for its review.';
          } else if (isReviewPending(change)) {
            copy = 'The pre-approval review is not ready. Approval stays paused until the version review and the change record summary agree.';
          } else if (isApproved(change)) {
            copy = isImplementing(change)
              ? 'Method implementation requested. The design loop and later user gates still apply.'
              : 'Method change approved. Method implementation is not marked complete yet; ask the agent when you are ready.';
          } else {
            copy = 'The ' + change.versionId + ' pre-approval review is complete with no blocking findings. Approve the method change and begin implementation, or approve only to pause the start.';
          }
        } else if (change.closed) {
          copy = 'The change is ' + change.status + '. The current method view was not changed; the review and gate history remain available.';
        } else if (change.status === 'implemented') {
          copy = 'Method implementation is complete. The design loop is the next stage; later gates are shown on the rail.';
        } else {
          copy = 'Method change finalized. The current method view is on ' + (change.versionId || 'the finalized version') + '.';
        }
        return '<div class="stage-next"><p>' + copy + '</p>' +
          '<div class="link-row">' +
            textButton('open-review', 'Open review', { data: { change: change.id }, icon: 'review' }) +
            (change.methodId ? textButton('open-method', 'Open method', { data: { method: change.methodId }, icon: 'method' }) : '') +
          '</div>' +
        '</div>';
      }

      function renderReviewPointer(change) {
        let title = 'Pre-approval review';
        let copy = '';
        if (!change.versionId) {
          title = 'No candidate version';
          copy = 'No formal candidate version is recorded; the pre-approval review is unavailable.';
        } else if (isRevising(change)) {
          title = 'Pre-approval review recorded';
          copy = 'The recorded pre-approval review requested changes. The next candidate version must be reviewed before approval.';
        } else if (isReviewPending(change)) {
          title = change.review ? chatReviewPendingTitle(change.review) : 'Pre-approval review pending';
          copy = change.review
            ? chatReviewPendingCopy(change.review, change.versionId)
            : 'The candidate version is waiting for the independent pre-approval review.';
        } else if (isCandidate(change)) {
          copy = 'The pre-approval review and author response are recorded. Later gates are shown on the rail.';
        } else {
          copy = 'The pre-approval review, the later gate history, and the author response are recorded.';
        }
        return '<article class="review-pointer">' +
          '<div class="panel-head"><div><div class="panel-kicker">Review</div><div class="panel-title">' + esc(title) + '</div></div></div>' +
          '<div class="chip-row">' + reviewBadges(change) + '</div>' +
          '<p class="small-copy">' + esc(copy) + '</p>' +
          '<div class="link-row">' + textButton('open-review', 'Open review detail', { data: { change: change.id }, icon: 'review' }) + '</div>' +
        '</article>';
      }

      function renderFocusRail(change) {
        const candidate = isCandidate(change);
        const method = methodById(change.methodId);
        const currentVersion = method ? method.currentVersion : null;
        const versionLabel = change.versionId || 'a candidate version';
        const footnote = change.phase === 'unversioned'
          ? 'Seven major stages; review checkpoints and your gates are marked. The change has no formal candidate version yet.'
          : (candidate
            ? 'Seven major stages; review checkpoints and your gates are marked. The current method view stays on ' + (currentVersion ? esc(currentVersion) : 'the finalized version') + ' until ' + esc(versionLabel) + ' is finalized.'
            : 'The full lifecycle is shown. The current method view remains on the finalized version.');
        return '<div class="focus-grid">' +
          '<div class="focus-stack">' +
            '<article class="rail-card">' +
              '<div class="rail-card-head">' +
                '<div>' +
                  '<div class="rail-card-kicker change-kicker">' + icon('change', 12) + ' Change <span class="mono">' + esc(change.id) + '</span></div>' +
                  '<div class="rail-card-title">' + esc(change.summary) + '</div>' +
                '</div>' +
                versionBadge(change) +
              '</div>' +
              '<div class="chip-row">' + changeStatusBadge(change) + '</div>' +
              renderPrimaryClaim(change) +
              renderVersionTrail(change) +
            '</article>' +
            renderReviewPointer(change) +
          '</div>' +
          '<div class="focus-stack">' +
            '<article class="rail-card">' +
              '<div class="rail-card-kicker">' + icon('workflow', 12) + ' Lifecycle</div>' +
              renderStageRail(change) +
              renderRailLegend() +
              renderStageNext(change) +
              '<p class="focus-rail-footnote">' + footnote + '</p>' +
            '</article>' +
          '</div>' +
        '</div>';
      }

      function renderFocusView() {
        const change = selectedChange();
        if (!change) {
          return '<div class="workspace-view"><div class="page-head"><div><div class="page-kicker">Focus</div><h1 class="page-title">Nothing in focus</h1><p class="page-copy">Select a change in Work or Decisions.</p></div></div>' + renderEmptyBand('No change selected', 'Open Work to choose a change.') + '</div>';
        }
        const candidate = isCandidate(change);
        const method = methodById(change.methodId);
        const currentVersion = method ? method.currentVersion : null;
        const subview = state.focusView === 'review' ? 'review' : 'rail';
        const kicker = candidate ? 'candidate change' : (change.closed ? 'closed change' : 'completed change');
        let copy;
        if (candidate) {
          copy = esc(change.summary) + (change.phase === 'unversioned'
            ? ' No formal candidate version is recorded yet; the gate stays unavailable.'
            : ' The current method view stays on ' + (currentVersion ? esc(currentVersion) : 'the finalized version') + ' until ' + esc(change.versionId || 'the candidate') + ' is finalized.');
        } else {
          copy = esc(change.summary) + ' The change is ' + esc(change.status) + '; its review and gate history remain available.';
        }
        return '<div class="workspace-view focus-view">' +
          '<div class="page-head">' +
            '<div>' +
              '<div class="page-kicker">' + icon('target', 13) + ' Focus · ' + kicker + '</div>' +
              '<h1 class="page-title" id="focus-title">' + esc(change.title) + '</h1>' +
              '<p class="page-copy">' + copy + '</p>' +
              '<div class="page-head-meta">' + changeStatusBadge(change) + '</div>' +
            '</div>' +
            '<div class="page-actions">' +
              '<div class="seg-tabs" role="group" aria-label="Focus view">' +
                '<button class="seg-tab' + (subview === 'rail' ? ' is-active' : '') + '" type="button" data-action="set-focus-view" data-focus-view="rail" aria-pressed="' + (subview === 'rail') + '">' + icon('workflow', 12) + 'Rail</button>' +
                '<button class="seg-tab' + (subview === 'review' ? ' is-active' : '') + '" type="button" data-action="set-focus-view" data-focus-view="review" aria-pressed="' + (subview === 'review') + '">' + icon('review', 12) + 'Review</button>' +
              '</div>' +
              headerRefreshButton() +
            '</div>' +
          '</div>' +
          (subview === 'review' ? renderReviewDetail(change) : renderFocusRail(change)) +
        '</div>';
      }

      function renderGateHistory(change) {
        const events = change.reviewEvents || [];
        if (events.length === 0) {
          const empty = !change.versionId
            ? 'No candidate version is recorded; there is no version-scoped review history.'
            : 'No version-scoped review events are recorded yet.';
          return '<p class="gate-history-empty">' + empty + '</p>' +
            (isCandidate(change) ? '<p class="gate-history-empty">Later gates are not reached yet.</p>' : '');
        }
        return '<div class="gate-history">' + events.map((event) =>
          '<div class="gate-history-row">' + icon(event.verdict === 'ready' ? 'check' : 'warning', 13) +
            '<div class="gate-history-main"><div class="gate-history-gate">' + esc(labelForGate(event.gate)) + '</div>' +
            '<div class="gate-history-meta">round ' + event.round + ' · ' + esc(event.reviewer) + ' · ' + esc(event.reviewedAtDisplay || event.reviewedAt) + ' · ' + esc(event.verdict) + '</div></div>' +
          '</div>'
        ).join('') + '</div>' + (isCandidate(change) ? '<p class="gate-history-empty">Later gates are not reached yet.</p>' : '');
      }

      function renderReviewDetail(change) {
        const review = change.review || null;
        const versionId = change.versionId || '—';
        const hasVersion = Boolean(change.versionId);
        let title = 'Pre-approval review complete';
        let titleWarn = false;
        if (!hasVersion) {
          title = 'No candidate version recorded';
          titleWarn = true;
        } else if (change.state === 'needs-revision' || (review && review.verdict === 'revise')) {
          title = 'Pre-approval review changes requested';
          titleWarn = true;
        } else if (review === null) {
          title = 'Pre-approval review pending';
          titleWarn = true;
        } else if (!review.gateReady) {
          title = chatReviewPendingTitle(review);
          titleWarn = true;
        }
        const meta = [versionId];
        if (review) {
          if (review.round !== null && review.round !== undefined) meta.push('round ' + review.round);
          if (review.reviewer) meta.push(review.reviewer);
          if (review.reviewedAtDisplay) meta.push(review.reviewedAtDisplay);
        }
        let verdictChips = '';
        if (!hasVersion) {
          verdictChips = badge('No candidate version', 'idle', 'dot');
        } else if (!review) {
          verdictChips = badge('Pre-approval review pending', 'idle', 'clock');
        } else {
          verdictChips += badge(
            'Verdict: ' + review.verdict,
            review.verdict === 'ready' && review.gateReady ? 'success' : 'warn',
            review.verdict === 'ready' && review.gateReady ? 'check' : 'clock',
          );
          if (review.verdict === 'revise' || change.state === 'needs-revision') {
            verdictChips += badge('Changes requested', 'warn', 'warning');
          } else if (review.gateReady) {
            verdictChips += badge('No blocking findings', 'success', 'check');
          } else {
            verdictChips += badge(chatReviewPendingTitle(review), 'warn', 'clock');
          }
        }
        const notes = review && Array.isArray(review.notes) ? review.notes : [];
        let notesHtml;
        if (!hasVersion) {
          notesHtml = '<p>No candidate version is recorded, so there is no version-scoped pre-approval review.</p>';
        } else if (!review) {
          notesHtml = '<p>No pre-approval review summary is recorded yet.</p>';
        } else if (notes.length > 0) {
          notesHtml = '<ul class="review-notes">' + notes.map((note) => '<li>' + esc(note) + '</li>').join('') + '</ul>';
        } else {
          notesHtml = '<p>No non-blocking findings are recorded in the version manifest.</p>';
        }
        const links = '<div class="link-row">' +
          (change.changePath ? textButton('open-change-record', 'Open change record', { data: { path: change.changePath }, icon: 'file' }) : '') +
          (change.versionsPath ? textButton('open-manifest', 'Version manifest', { data: { path: change.versionsPath }, icon: 'file' }) : '') +
          (change.methodId ? textButton('open-method', 'Open method', { data: { method: change.methodId }, icon: 'method' }) : '') +
        '</div>';
        const pendingCopy = hasVersion && review && !review.gateReady
          ? '<p class="small-copy">' + esc(chatReviewPendingCopy(review, versionId)) + '</p>'
          : '';
        const structural = change.structuralNotes && change.structuralNotes.length > 0
          ? '<section class="detail-section"><h3>Structural notes</h3><ul class="structural-notes">' +
            change.structuralNotes.map((note) => '<li>' + esc(note) + '</li>').join('') +
            '</ul></section>'
          : '';
        return '<div class="review-grid">' +
          '<article class="review-panel">' +
            '<button class="detail-back" type="button" data-action="set-focus-view" data-focus-view="rail">' + icon('chevronLeft', 14) + 'Rail</button>' +
            '<div class="detail-kicker">' + icon('shield', 13) + ' Pre-approval review</div>' +
            '<h2 class="detail-title" id="focus-review-title" tabindex="-1">Review for <span class="mono">' + esc(versionId) + '</span></h2>' +
            '<p class="detail-subtitle">' + esc(change.title) + ' · <span class="mono">' + esc(change.id) + '</span></p>' +
            '<div class="review-verdict-card' + (titleWarn ? ' recorded' : '') + '">' +
              '<span class="verdict-seal' + (titleWarn ? ' warn' : '') + '">' + icon(titleWarn ? 'clock' : 'check', 15) + '</span>' +
              '<div class="review-verdict-main">' +
                '<div class="review-verdict-title">' + esc(title) + '</div>' +
                '<div class="review-verdict-meta">' + esc(meta.join(' · ')) + '</div>' +
                '<div class="chip-row">' + verdictChips + '</div>' +
              '</div>' +
            '</div>' +
            pendingCopy +
            '<section class="detail-section"><h3>What the reviewer checked</h3><p>The method change, contribution and novelty, literature rationale, code plan, experiment briefs, and the frozen ' + esc(versionId) + ' snapshot.</p></section>' +
            '<section class="detail-section"><h3>Version</h3><p><span class="mono">' + esc(versionId) + '</span> ' + esc(versionStateLabel(change)) + ' · ' + esc(change.changeClass) + ' change' + (change.summary ? ' · ' + esc(change.summary) : '') + '</p></section>' +
            '<section class="detail-section"><h3>Gate history</h3>' + renderGateHistory(change) + '</section>' +
          '</article>' +
          '<article class="review-panel">' +
            '<section class="detail-section"><h3>Non-blocking findings</h3>' + notesHtml + '</section>' +
            '<section class="detail-section"><h3>Author response</h3><p>The full review findings and author response are in the change record.</p>' + links + '</section>' +
            '<section class="detail-section"><h3>Later gates</h3><p>Design review, end-design-loop, experiment implementation, code review, run request, finalization review, and finalize change appear on the seven-stage rail. They are read-only; only the method-change gate has actions.</p></section>' +
            structural +
          '</article>' +
        '</div>';
      }

      function renderTreeItem(method, shared) {
        const candidate = methodCandidate(method);
        const active = state.selectedMethodId === method.id;
        const candidateText = candidate ? (candidate.versionId ? candidate.versionId + ' candidate' : 'no candidate version') : '';
        return '<button class="tree-item' + (active ? ' is-active' : '') + '" type="button" data-action="select-method" data-method="' + esc(method.id) + '"' + (active ? ' aria-current="true"' : '') + '>' +
          '<span class="object-icon method" aria-hidden="true">' + icon('method', 14) + '</span>' +
          '<span class="tree-main">' +
            '<span class="tree-title">' + esc(method.title) + '</span>' +
            '<span class="tree-meta">' + (method.currentVersion ? '<span>' + esc(method.currentVersion) + ' current</span>' : '<span>no current version</span>') + (candidate ? '<span>· ' + esc(candidateText) + '</span>' : '') + (shared ? '<span class="tree-shared">Shared</span>' : '') + '</span>' +
          '</span>' +
        '</button>';
      }

      function renderMethodTree() {
        const nodes = Array.isArray(DATA.tree) ? DATA.tree : [];
        return '<aside class="method-tree-panel" aria-label="Method composition">' +
          '<div class="method-tree-head"><div class="method-tree-title">Method composition</div><span class="section-count">' + DATA.methods.length + '</span></div>' +
          (nodes.length > 0
            ? '<div class="method-tree">' + nodes.map((node) => {
                const method = methodById(node.id);
                if (!method) return '';
                const children = (node.children || []).map((childId) => methodById(childId)).filter(Boolean);
                return '<div class="method-tree-group">' + renderTreeItem(method, false) +
                  (children.length
                    ? '<div class="tree-children">' + children.map((child) => renderTreeItem(child, (DATA.parentCount.get(child.id) || 0) > 1)).join('') + '</div>'
                    : '') +
                '</div>';
              }).join('') + '</div>'
            : '<p class="method-tree-empty">No methods are recorded yet.</p>') +
        '</aside>';
      }

      function renderMethodOverview(method) {
        const candidate = methodCandidate(method);
        const currentChange = methodCurrentChange(method);
        const changes = changesForMethod(method.id);
        const experiments = experimentsForMethod(method.id);
        const claims = claimsForMethod(method.id);
        const docs = method.docs || [];
        const current = method.currentVersion;
        const composed = (method.composedOf || []).map((id) => methodById(id)).filter(Boolean);
        const usedBy = (method.usedBy || []).map((id) => methodById(id)).filter(Boolean);
        return (candidate
          ? '<div class="note-strip">' + icon('clock', 13) + '<span>A candidate ' + esc(candidate.versionId || 'change') + ' is in flight for this method. The current method view stays on ' + esc(current || 'its current version') + ' until the candidate is finalized.</span></div>'
          : '') +
          '<div class="fact-grid">' +
            '<div class="fact"><div class="fact-label">Current version</div><div class="fact-value">' + esc(current || '—') + '</div></div>' +
            '<div class="fact"><div class="fact-label">Current change</div><div class="fact-value">' + (currentChange ? '<span class="mono">' + esc(currentChange.id) + '</span>' : '—') + '</div></div>' +
            '<div class="fact"><div class="fact-label">Candidate</div><div class="fact-value">' + (candidate ? (candidate.versionId ? '<span class="mono">' + esc(candidate.versionId) + '</span>' : 'No candidate version') : '—') + '</div></div>' +
            '<div class="fact"><div class="fact-label">Records</div><div class="fact-value">' + changes.length + ' changes · ' + experiments.length + ' experiments · ' + claims.length + ' claims</div></div>' +
          '</div>' +
          '<article class="panel"><div class="panel-head"><div><div class="panel-kicker">Current view</div><div class="panel-title">' + esc(method.title) + '</div></div>' +
            (current ? badge(current + ' current', 'success', 'check') : badge('No current version', 'idle', 'dot')) +
          '</div>' +
            '<p class="panel-copy">' + esc(method.description || 'No description text is loaded from the current view yet.') + '</p>' +
            (docs.length ? '<div class="docs-row">' + docs.map((doc) => '<button class="text-btn" type="button" data-action="open-source" data-path="' + esc(doc.path) + '">' + icon('file', 12) + esc(doc.label) + '</button>').join('') + '</div>' : '') +
          '</article>' +
          (candidate
            ? '<article class="panel"><div class="panel-head"><div><div class="panel-kicker">In flight</div><div class="panel-title">' + esc(candidate.title) + '</div></div>' + versionBadge(candidate) + '</div><p class="panel-copy">' + esc(candidate.summary) + '</p><div class="link-row">' + textButton('open-change', 'Open in Focus', { data: { change: candidate.id }, icon: 'target' }) + textButton('open-review', 'Open review', { data: { change: candidate.id }, icon: 'review' }) + '</div></article>'
            : '') +
          (composed.length
            ? '<article class="panel"><div class="panel-head"><div><div class="panel-kicker">Composition</div><div class="panel-title">Composed methods</div></div></div><p class="panel-copy">' + composed.map((child) => esc(child.title)).join(', ') + '. Select any component in the tree to inspect its current view and records.</p><div class="link-row">' + composed.map((child) => textButton('open-method', child.title, { data: { method: child.id }, icon: 'method' })).join('') + '</div></article>'
            : '') +
          (usedBy.length
            ? '<article class="panel"><div class="panel-head"><div><div class="panel-kicker">Composition</div><div class="panel-title">Used by</div></div></div><p class="panel-copy">' + usedBy.map((parent) => esc(parent.title)).join(', ') + '.</p><div class="link-row">' + usedBy.map((parent) => textButton('open-method', parent.title, { data: { method: parent.id }, icon: 'method' })).join('') + '</div></article>'
            : '');
      }

      function renderMethodChanges(method) {
        const changes = changesForMethod(method.id);
        if (changes.length === 0) return '<div class="panel method-empty">No changes are recorded for this method.</div>';
        return '<div class="change-list">' + changes.map(renderChangeRow).join('') + '</div>';
      }

      function renderMethodExperiments(method) {
        const experiments = experimentsForMethod(method.id);
        if (experiments.length === 0) return '<div class="panel method-empty">No experiments are recorded for this method.</div>';
        return '<div class="panel"><div class="record-list">' + experiments.map((experiment) => {
          const design = experiment.designReview;
          const designReady = design !== null && design !== undefined && design.verdict === 'ready';
          const experimentVisual = lifecycleStatusVisual(experiment.status);
          const designBadge = design
            ? badge(
                designReady ? 'Design review ready' : 'Design review needs revision',
                designReady ? 'success' : 'warn',
                designReady ? 'check' : 'warning',
              )
            : badge('Design review not recorded', 'idle', 'clock');
          const action = experiment.status === 'designing'
            ? '<div class="link-row">' + (designReady
                ? button('approve-design', 'End design loop', {
                    variant: 'gate',
                    icon: 'shield',
                    data: { experiment: experiment.id },
                    disabled: !state.bound,
                    title: state.bound
                      ? 'Approve the experiment design only; implementation and execution require separate requests.'
                      : 'Open the Workflow tab in fullscreen from the active conversation to act on this gate.',
                  })
                : '<span class="muted">The design review must be ready before this gate can be decided.</span>') + '</div>'
            : '';
          return '<div class="record-row">' +
            '<span class="object-icon" aria-hidden="true">' + icon('target', 14) + '</span>' +
            '<div class="record-main"><div class="record-title">' + esc(experiment.title) + '</div><div class="record-meta"><span class="mono">' + esc(experiment.id) + '</span> · change <span class="mono">' + esc(experiment.changeId) + '</span></div>' +
              (experiment.status === 'designing' ? designBadge : '') +
              action +
            '</div>' +
            '<div class="record-side">' + badge(experiment.status, experimentVisual.tone, experimentVisual.icon) + '</div>' +
          '</div>';
        }).join('') + '</div></div>';
      }

      function renderMethodClaims(method) {
        const claims = claimsForMethod(method.id);
        if (claims.length === 0) return '<div class="panel method-empty">No claims are recorded for this method.</div>';
        return '<div class="panel"><div class="record-list">' + claims.map((claim) =>
          '<div class="record-row">' +
            '<span class="object-icon" aria-hidden="true">' + icon('target', 14) + '</span>' +
            '<div class="record-main"><div class="record-title"><span class="mono">' + esc(claim.id) + '</span></div><div class="record-statement">' + esc(claim.statement) + '</div><div class="record-meta">Status: ' + esc(claim.status) + ' · evidence: ' + esc(claim.evidence) + '</div></div>' +
            '<div class="record-side">' + badge(claim.status, statusTone(claim.status), statusIcon(claim.status)) + badge(claim.evidence, claim.evidence === 'none' ? 'idle' : 'info', claim.evidence === 'none' ? 'dot' : 'check') + '</div>' +
          '</div>'
        ).join('') + '</div></div>';
      }

      function renderMethodSource(method) {
        const files = method.files || [];
        if (files.length === 0) return '<div class="panel method-empty">No source files are recorded for this method.</div>';
        const selected = files.includes(state.sourceFile) ? state.sourceFile : (files.includes(method.sourceFile) ? method.sourceFile : files[0]);
        return '<div class="panel"><div class="panel-kicker">Source files</div><div class="file-list">' + files.map((path) =>
          '<button class="file-row' + (path === selected ? ' is-active' : '') + '" type="button" data-action="select-file" data-path="' + esc(path) + '"' + (path === selected ? ' aria-current="true"' : '') + '>' + icon('file', 11) + '<span class="file-name">' + esc(path) + '</span></button>'
        ).join('') + '</div><p class="panel-copy">Select a file to open it in the DSH file viewer in the split file pane; additional files open as tabs there.</p></div>';
      }

      function renderMethodDetail() {
        const method = methodById(state.selectedMethodId);
        if (!method) return '<div class="panel method-empty">Select a method from the tree.</div>';
        const candidate = methodCandidate(method);
        const currentChange = methodCurrentChange(method);
        const current = method.currentVersion;
        const tabs = [
          ['overview', 'Overview', 0],
          ['changes', 'Changes', changesForMethod(method.id).length],
          ['experiments', 'Experiments', experimentsForMethod(method.id).length],
          ['claims', 'Claims', claimsForMethod(method.id).length],
          ['source', 'Source', method.files.length],
        ];
        const tab = tabs.some(([key]) => key === state.methodTab) ? state.methodTab : 'overview';
        let content = '';
        if (tab === 'overview') content = renderMethodOverview(method);
        else if (tab === 'changes') content = renderMethodChanges(method);
        else if (tab === 'experiments') content = renderMethodExperiments(method);
        else if (tab === 'claims') content = renderMethodClaims(method);
        else content = renderMethodSource(method);
        return '<section class="method-detail">' +
          '<div class="method-detail-head">' +
            '<div>' +
              '<div class="page-kicker">' + icon('method', 13) + ' Method</div>' +
              '<h2 class="method-detail-title" id="method-detail-title">' + esc(method.title) + '</h2>' +
              '<div class="method-detail-badges">' +
                (current ? badge(current + ' current', 'success', 'check') : badge('No current version', 'idle', 'dot')) +
                (candidate ? badge(candidate.versionId ? candidate.versionId + ' candidate' : 'No candidate version', 'idle', 'dot') : '') +
                '<span class="kind-pill">' + esc(method.kind) + '</span>' +
              '</div>' +
              '<p class="method-detail-copy">' + esc(method.description || 'No description text is loaded from the current view yet.') + '</p>' +
            '</div>' +
            '<div class="page-actions">' +
              (candidate ? button('open-change', 'Open candidate', { variant: 'secondary', icon: 'target', data: { change: candidate.id } }) : '') +
              (currentChange ? button('open-change', 'Open current change', { variant: 'secondary', icon: 'change', data: { change: currentChange.id } }) : '') +
            '</div>' +
          '</div>' +
          '<div class="method-tabs" role="tablist" aria-label="Method records">' + tabs.map(([key, label, count]) =>
            '<button class="method-tab' + (tab === key ? ' is-active' : '') + '" type="button" role="tab" aria-selected="' + (tab === key) + '" data-action="set-method-tab" data-tab="' + key + '">' + label + (count ? '<span class="tab-count">' + count + '</span>' : '') + '</button>'
          ).join('') + '</div>' +
          '<div>' + content + '</div>' +
        '</section>';
      }

      function renderDecisionShortcut() {
        const waiting = waitingChanges();
        const candidate = candidateChange();
        if (!candidate) return '';
        if (candidate.phase === 'unversioned') return button('set-view', 'No candidate version', { variant: 'secondary', icon: 'clock', data: { view: 'decisions' } });
        if (isWaiting(candidate)) return button('set-view', waiting.length > 1 ? waiting.length + ' waiting on you' : '1 waiting on you', { variant: 'gate', icon: 'shield', data: { view: 'decisions' } });
        if (isRevising(candidate)) return button('set-view', 'Next version requested', { variant: 'secondary', icon: 'clock', data: { view: 'decisions' } });
        if (isReviewPending(candidate)) return button('set-view', 'Review pending', { variant: 'secondary', icon: 'clock', data: { view: 'decisions' } });
        if (isApproved(candidate)) return button('set-view', isImplementing(candidate) ? 'Implementation requested' : 'Method change approved', { variant: 'secondary', icon: 'check', data: { view: 'decisions' } });
        return '';
      }

      function renderMethodsView() {
        return '<div class="workspace-view methods-view">' +
          '<div class="page-head">' +
            '<div>' +
              '<div class="page-kicker">' + icon('method', 13) + ' Methods · ' + esc(DATA.repo) + '</div>' +
              '<h1 class="page-title">Methods</h1>' +
              '<p class="page-copy">Current method views, changes, experiments, claims, and source records. The current view stays on the finalized version while a candidate is reviewed.</p>' +
            '</div>' +
            '<div class="page-actions">' +
              renderDecisionShortcut() +
              '<button class="btn btn-secondary" type="button" data-action="set-view" data-view="work">' + icon('grid', 14) + '<span>Back to Work</span></button>' +
              headerRefreshButton() +
            '</div>' +
          '</div>' +
          '<div class="methods-layout">' + renderMethodTree() + renderMethodDetail() + '</div>' +
        '</div>';
      }

      function headerRefreshButton() {
        const loading = state.loading === true;
        return '<button class="icon-btn home-head-refresh' + (loading ? ' is-loading' : '') + '" type="button" data-action="refresh" aria-label="Refresh workflow records" title="Refresh workflow records"' + (loading ? ' disabled' : '') + '>' + icon('refresh', 15) + '</button>';
      }

      function renderWarnings() {
        if (!Array.isArray(DATA.warnings) || DATA.warnings.length === 0) return '';
        return '<div class="note-strip warning home-warning" role="status">' +
          icon('warning', 14) +
          '<span>' + DATA.warnings.map((warning) => esc(warning)).join('<br>') + '</span>' +
        '</div>';
      }

      function renderView() {
        if (state.view === 'decisions') return renderDecisionsView();
        if (state.view === 'focus') return renderFocusView();
        if (state.view === 'methods') return renderMethodsView();
        return renderWorkView();
      }

      return {
        render(data, ui) {
          Object.assign(DATA, data);
          Object.assign(state, {
            view: 'work',
            focusView: 'rail',
            selectedChangeId: null,
            selectedMethodId: null,
            methodTab: 'overview',
            completedFilter: 'all',
            sourceFile: null,
          }, ui);
          return renderView();
        },
      };
    })()

    const HOME_FULL_PAGE_STYLES = `
      .mlwf-root.mlwf-home {
        border-top: 1px solid var(--dsw-alias-border-l1);
        container-type: inline-size;
        container-name: mlwf-home;
      }
      .mlwf-root.mlwf-home .inflight-card.approved,
      .mlwf-root.mlwf-home .inflight-card.approved:hover {
        border-color: var(--dsw-alias-border-l2);
        background: var(--dsw-alias-bg-layer-1);
      }
      .mlwf-root.mlwf-home .inflight-card.approved:hover {
        background: var(--dsw-alias-bg-layer-2);
      }
      .mlwf-root.mlwf-home .decision-panel.approved {
        border-color: var(--dsw-alias-border-l2);
        background: var(--dsw-alias-bg-layer-1);
      }
      .mlwf-root.mlwf-home .decision-callout.approved {
        border-color: color-mix(in srgb, var(--info) 28%, transparent);
        background: color-mix(in srgb, var(--info-bg) 62%, var(--dsw-alias-bg-layer-1));
      }
      .mlwf-root.mlwf-home .decision-callout.approved > .icon { color: var(--info); }
      .mlwf-root.mlwf-home .home-frame {
        padding: 0;
      }
      .mlwf-root.mlwf-home .workspace-shell {
        margin: 0;
        border: 0;
        border-radius: 0;
        box-shadow: none;
      }
      .mlwf-root.mlwf-home .home-stale-warning {
        margin: 12px clamp(16px, 2.2vw, 28px) 0;
      }
      .mlwf-root.mlwf-home .workspace-view .home-warning {
        margin: 12px 0 10px;
      }
      .mlwf-root.mlwf-home .rail-tools {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 5px;
        padding-top: 6px;
      }
      .mlwf-root.mlwf-home .rail-tool:disabled {
        opacity: 0.55;
        cursor: default;
      }
      .mlwf-root.mlwf-home .context-head-actions {
        display: flex;
        align-items: center;
        gap: 6px;
        flex: none;
      }
      .mlwf-root.mlwf-home .home-head-refresh.is-loading .icon {
        animation: mlwf-spin 0.9s linear infinite;
      }
      .mlwf-root.mlwf-home .home-head-refresh:disabled {
        opacity: 0.55;
        cursor: default;
      }
      .mlwf-root.mlwf-home .context-binding {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px;
        padding: 10px 15px;
      }
      .mlwf-root.mlwf-home .context-binding .text-btn { font-size: 10.5px; }
      @media (max-width: 980px) {
        .mlwf-root.mlwf-home .rail-tools {
          flex-direction: row;
          width: auto;
          padding-top: 0;
        }
      }
      @container mlwf-home (min-width: 981px) {
        .mlwf-root.mlwf-home .rail-tools {
          display: none;
        }
      }
      @container mlwf-home (max-width: 1220px) {
        .mlwf-root.mlwf-home .workspace-shell {
          grid-template-columns: 66px minmax(0, 1fr) 340px;
        }
        .mlwf-root.mlwf-home .metric-grid {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }
        .mlwf-root.mlwf-home .methods-layout {
          grid-template-columns: 230px minmax(0, 1fr);
        }
        .mlwf-root.mlwf-home .focus-grid,
        .mlwf-root.mlwf-home .review-grid {
          grid-template-columns: 1fr;
        }
      }
      @container mlwf-home (max-width: 980px) {
        .mlwf-root.mlwf-home .home-frame {
          overflow: auto;
        }
        .mlwf-root.mlwf-home .workspace-shell {
          display: grid;
          flex: 0 0 auto;
          grid-template-columns: 1fr;
          height: auto;
          min-height: 0;
          overflow: visible;
        }
        .mlwf-root.mlwf-home .workspace-shell.no-context {
          grid-template-columns: 1fr;
        }
        .mlwf-root.mlwf-home .workspace-rail {
          flex-direction: row;
          flex-wrap: nowrap;
          align-items: center;
          justify-content: flex-start;
          gap: 2px;
          height: 38px;
          padding: 4px 10px;
          overflow-x: auto;
          border-right: 0;
          border-bottom: 0.5px solid var(--dsw-alias-border-l3);
        }
        .mlwf-root.mlwf-home .rail-mark,
        .mlwf-root.mlwf-home .rail-rule,
        .mlwf-root.mlwf-home .rail-spacer,
        .mlwf-root.mlwf-home .rail-avatar {
          display: none;
        }
        .mlwf-root.mlwf-home .rail-tools {
          flex-direction: row;
          width: auto;
          padding-top: 0;
        }
        .mlwf-root.mlwf-home .rail-nav {
          flex: 1 1 auto;
          flex-direction: row;
          flex-wrap: nowrap;
          align-items: center;
          justify-content: flex-start;
          width: auto;
          min-width: 0;
          margin: 0;
        }
        .mlwf-root.mlwf-home .rail-tools {
          flex: 0 0 auto;
          margin-left: auto;
        }
        .mlwf-root.mlwf-home .rail-tools .rail-label {
          display: none;
        }
        .mlwf-root.mlwf-home .rail-tools .rail-nav-item {
          padding: 4px 7px;
        }
        .mlwf-root.mlwf-home .rail-nav-item {
          flex-direction: row;
          width: auto;
          min-height: 28px;
          padding: 4px 8px;
          gap: 5px;
          flex-shrink: 0;
        }
        .mlwf-root.mlwf-home .rail-nav .rail-nav-item {
          flex: 1 1 0;
          justify-content: center;
          min-width: 0;
        }
        .mlwf-root.mlwf-home .workspace-main {
          min-height: 0;
        }
        .mlwf-root.mlwf-home .workspace-main-scroll {
          max-height: none;
          overflow: visible;
          padding: 18px 16px 26px;
        }
        .mlwf-root.mlwf-home .workspace-context {
          border-left: 0;
          border-top: 1px solid var(--dsw-alias-border-l1);
        }
        .mlwf-root.mlwf-home .context-scroll {
          max-height: none;
          overflow: visible;
          padding: 16px 16px 26px;
        }
        .mlwf-root.mlwf-home .page-title { font-size: 25px; }
        .mlwf-root.mlwf-home .methods-layout { grid-template-columns: 1fr; }
        .mlwf-root.mlwf-home .method-tree-panel { position: static; }
        .mlwf-root.mlwf-home .decision-callout-meta,
        .mlwf-root.mlwf-home .change-row-side { display: none; }
        .mlwf-root.mlwf-home .source-layout { grid-template-columns: 1fr; }
        .mlwf-root.mlwf-home .fact-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        .mlwf-root.mlwf-home .home-head-refresh { display: none; }
      }
      @container mlwf-home (max-width: 620px) {
        .mlwf-root.mlwf-home .metric-grid { grid-template-columns: 1fr 1fr; }
        .mlwf-root.mlwf-home .inflight-card { grid-template-columns: 1fr; }
        .mlwf-root.mlwf-home .inflight-side {
          flex-direction: row;
          align-items: center;
          justify-content: space-between;
        }
        .mlwf-root.mlwf-home .page-head { flex-direction: column; gap: 10px; }
        .mlwf-root.mlwf-home .page-actions { width: 100%; }
        .mlwf-root.mlwf-home .section-head { flex-wrap: wrap; }
        .mlwf-root.mlwf-home .scenario-switch { display: none; }
      }
    `

    function HomeStyles() {
      return h('style', null, HOME_STYLES + HOME_FULL_PAGE_STYLES)
    }

    function useHomeOnScreenSession(sidebarRight) {
      return useSyncExternalStore(
        useCallback((listener) => {
          const mounted = sidebarRight?.mounted
          if (!mounted || typeof mounted.subscribe !== 'function') return () => {}
          return mounted.subscribe(listener)
        }, [sidebarRight]),
        useCallback(() => {
          const mounted = sidebarRight?.mounted
          if (!mounted || typeof mounted.getSnapshot !== 'function') return undefined
          return mounted.getSnapshot()
        }, [sidebarRight]),
        () => undefined,
      )
    }

    async function homeFetchSource(scope, path, signal) {
      const query = new URLSearchParams({ path })
      if (scope.kind === 'session') query.set('session', scope.sessionId)
      else if (scope.workspaceId !== null && scope.workspaceId !== undefined) {
        query.set('workspace', scope.workspaceId)
      }
      const { response, body } = await fetchJson(`${SOURCE_PATH}?${query}`, signal)
      if (!response.ok) {
        const failure = classifyFailure(response, body)
        throw makeUiError(failure.key, failure.message || 'The source file could not be read.')
      }
      if (
        body === null ||
        typeof body !== 'object' ||
        typeof body.path !== 'string' ||
        typeof body.content !== 'string'
      ) {
        throw makeUiError('source')
      }
      return body
    }

    function HomeContextEmpty({ onWork }) {
      return h(
        'article',
        { className: 'side-card context-empty' },
        h(
          'div',
          { className: 'gate-head' },
          h('span', { className: 'gate-icon' }, h(ChatIcon, { name: 'clock', size: 17 })),
          h(
            'div',
            { className: 'gate-copy' },
            h('div', { className: 'gate-kicker' }, 'Your next decision'),
            h('div', { className: 'gate-title' }, 'Nothing waiting'),
            h('div', { className: 'gate-meta' }, 'Workspace'),
          ),
        ),
        h(
          'p',
          { className: 'side-copy' },
          'No versioned method change is waiting for approval. Work still lists the completed changes and the method records; the Decisions view will fill in when a candidate is proposed.',
        ),
        h(
          'div',
          { className: 'actions' },
          h(
            'button',
            { type: 'button', className: 'btn btn-secondary', onClick: onWork },
            h(ChatIcon, { name: 'grid', size: 14 }),
            h('span', null, 'Open Work'),
          ),
        ),
      )
    }

    function HomeUnversionedCard({ change, onFocus, busy, onReject, onDefer }) {
      return h(
        'article',
        { className: 'side-card gate' },
        h(
          'div',
          { className: 'gate-head' },
          h('span', { className: 'gate-icon' }, h(ChatIcon, { name: 'clock', size: 17 })),
          h(
            'div',
            { className: 'gate-copy' },
            h('div', { className: 'gate-kicker' }, 'In flight'),
            h('div', { className: 'gate-title' }, 'No formal candidate version'),
            h(
              'div',
              { className: 'gate-meta' },
              h('span', { className: 'mono' }, change.id),
              ' · ',
              change.summary,
            ),
          ),
        ),
        h(
          'p',
          { className: 'side-copy' },
          'A version and a ready pre-approval review are required before the approval gate is available. The change record is still visible in Focus and Methods.',
        ),
        h(
          'div',
          { className: 'link-row' },
          h(
            'button',
            { type: 'button', className: 'text-btn', onClick: () => onFocus(change.id) },
            'Open focus ',
            h(ChatIcon, { name: 'arrowRight', size: 12 }),
          ),
        ),
        h(ChatCloseActions, {
          change,
          busy,
          onReject,
          onDefer,
        }),
      )
    }

    function HomeCompletedCard({ change, onFocus, onReview, busy, onReject, onDefer, onFinalize }) {
      const finalized = change.status === 'finalized'
      const closed = change.closed
      const statusVisual = lifecycleStatusVisual(change.status)
      const versionVisual = lifecycleStatusVisual(change.versionStateLabel)
      const title = closed
        ? 'Method change ' + change.status
        : finalized
          ? 'Method change finalized'
          : 'Method implementation complete'
      const kicker = closed
        ? 'Closed'
        : finalized
          ? 'Finalization recorded'
          : 'Implementation recorded'
      const copy = closed
        ? 'The change is ' + change.status + '. The current method view was not changed; the review and gate history remain available.'
        : finalized
          ? 'The current method view is on ' + (change.versionId || 'the finalized version') + '. The review history and the seven-stage rail remain available.'
          : 'Method implementation is complete. The design loop is the next stage; later gates are shown on the rail.'
      return h(
        'article',
        { className: 'side-card' + (finalized ? ' approved' : '') },
        h(
          'div',
          { className: 'gate-head' },
          h(
            'span',
            { className: 'gate-icon ' + statusVisual.tone },
            h(ChatIcon, { name: statusVisual.icon, size: 17 }),
          ),
          h(
            'div',
            { className: 'gate-copy' },
            h('div', { className: 'gate-kicker' }, kicker),
            h('div', { className: 'gate-title' }, title),
            h(
              'div',
              { className: 'gate-meta' },
              h('span', { className: 'mono' }, change.id),
              ' · ',
              h('span', { className: 'mono' }, change.versionId || 'no candidate version'),
              ' · ',
              change.summary,
            ),
          ),
        ),
        h(
          'div',
          { className: 'chip-row' },
          change.versionId
            ? chatBadge(
                versionVisual.tone,
                versionVisual.icon,
                change.versionId + ' ' + change.versionStateLabel,
              )
            : null,
          chatBadge(
            statusVisual.tone,
            statusVisual.icon,
            change.status.charAt(0).toUpperCase() + change.status.slice(1),
          ),
        ),
        h('p', { className: 'side-copy' }, copy),
        change.status === 'implemented' && onFinalize
          ? h(
              'div',
              { className: 'actions' },
              h(
                'button',
                {
                  type: 'button',
                  className: 'btn btn-gate',
                  onClick: () => onFinalize(change),
                  disabled: busy,
                },
                h(ChatIcon, { name: 'shield', size: 14 }),
                h('span', null, 'Finalize change'),
              ),
            )
          : null,
        h(
          'div',
          { className: 'link-row' },
          h(
            'button',
            { type: 'button', className: 'text-btn', onClick: () => onFocus(change.id) },
            'Open focus ',
            h(ChatIcon, { name: 'arrowRight', size: 12 }),
          ),
          h(
            'button',
            { type: 'button', className: 'text-btn', onClick: () => onReview(change.id) },
            'Review history',
          ),
        ),
        change.status === 'implemented'
          ? h(ChatCloseActions, {
              change,
              busy,
              onReject,
              onDefer,
            })
          : null,
      )
    }

    function HomeCurrentMethodCard({ method, onOpen }) {
      if (!method) return null
      const candidate = (method.candidateChanges || []).find((item) => item.gateable) ||
        (method.candidateChanges || [])[0] ||
        null
      return h(
        React.Fragment,
        null,
        h('div', { className: 'section-label context-current-label' }, 'Current method'),
        h(
          'article',
          { className: 'side-card compact context-current-card' },
          h(
            'div',
            { className: 'object-row' },
            h(
              'span',
              { className: 'object-icon method', 'aria-hidden': true },
              h(ChatIcon, { name: 'method', size: 15 }),
            ),
            h(
              'div',
              { className: 'object-main' },
              h('div', { className: 'object-title' }, method.title),
              h(
                'div',
                { className: 'object-meta' },
                h('span', { className: 'kind-pill' }, method.kind),
                method.currentVersion
                  ? h('span', { className: 'mono' }, method.currentVersion)
                  : h('span', null, 'no current version'),
                candidate
                  ? h(
                      'span',
                      { className: 'mono' },
                      candidate.versionId
                        ? candidate.versionId + ' candidate'
                        : 'no candidate version',
                    )
                  : null,
              ),
            ),
          ),
          h(
            'div',
            { className: 'link-row' },
            h(
              'button',
              { type: 'button', className: 'text-btn', onClick: () => onOpen(method.id) },
              'Open method ',
              h(ChatIcon, { name: 'arrowRight', size: 12 }),
            ),
          ),
        ),
      )
    }

    function MethodWorkflowsHomePage({ t, sidebarRight, sessions, initialSessionId, openFile }) {
      const onScreenSession = useHomeOnScreenSession(sidebarRight)
      const [scope, setScope] = useState(() => {
        if (typeof initialSessionId === 'string' && initialSessionId !== '') {
          return { kind: 'session', sessionId: initialSessionId }
        }
        if (typeof onScreenSession === 'string' && onScreenSession !== '') {
          return { kind: 'session', sessionId: onScreenSession }
        }
        return { kind: 'workspace', workspaceId: null }
      })
      const [workflowView, setWorkflowView] = useState(null)
      const [repository, setRepository] = useState('')
      const [fetchedAt, setFetchedAt] = useState(null)
      const [loading, setLoading] = useState(true)
      const [error, setError] = useState(null)
      const [stale, setStale] = useState(false)
      const [homeView, setHomeView] = useState('work')
      const [focusView, setFocusView] = useState('rail')
      const [selectedChangeId, setSelectedChangeId] = useState(null)
      const [selectedMethodId, setSelectedMethodId] = useState(null)
      const [methodTab, setMethodTab] = useState('overview')
      const [completedFilter, setCompletedFilter] = useState('all')
      const [sourceFile, setSourceFile] = useState(null)
      const [descriptions, setDescriptions] = useState({})

      const controllerRef = useRef(null)
      const inFlightRef = useRef(null)
      const mountedRef = useRef(true)
      const sequenceRef = useRef(0)
      const hasViewRef = useRef(false)
      const lastSuccessRef = useRef(0)
      const mainScrollRef = useRef(null)
      const feedbackChangeRef = useRef(null)
      const previousInitialSessionRef = useRef(initialSessionId)

      const scopeKey = scope.kind === 'session'
        ? 'session:' + scope.sessionId
        : 'workspace:' + (scope.workspaceId ?? '')
      const actionSessionId =
        scope.kind === 'session' &&
        typeof onScreenSession === 'string' &&
        onScreenSession === scope.sessionId &&
        sessions &&
        typeof sessions.scope === 'function'
          ? scope.sessionId
          : null
      const requestVersion = useSyncExternalStore(
        subscribeChatRequests,
        getChatRequestVersion,
        getChatRequestVersion,
      )

      const baseData = useMemo(
        () => (workflowView ? homeBuildData(workflowView, repository) : null),
        [workflowView, repository],
      )
      const selectedMethod = useMemo(
        () => (baseData ? homePickMethod(baseData.methods, selectedMethodId) : null),
        [baseData, selectedMethodId],
      )
      const selectedSourcePath = selectedMethod
        ? (selectedMethod.files.includes(sourceFile)
            ? sourceFile
            : selectedMethod.sourceFile || selectedMethod.files[0] || null)
        : null

      const reload = useCallback(async (options = {}) => {
        const requestKey = scopeKey
        if (
          controllerRef.current !== null &&
          inFlightRef.current === requestKey &&
          options.reset !== true
        ) {
          return
        }
        controllerRef.current?.abort()
        const controller = new AbortController()
        controllerRef.current = controller
        inFlightRef.current = requestKey
        sequenceRef.current += 1
        const sequence = sequenceRef.current
        if (mountedRef.current) setLoading(true)
        try {
          const query = new URLSearchParams()
          if (scope.kind === 'session') query.set('session', scope.sessionId)
          else if (scope.workspaceId !== null && scope.workspaceId !== undefined) {
            query.set('workspace', scope.workspaceId)
          }
          const url = query.toString() === '' ? API_PATH : `${API_PATH}?${query}`
          const { response, body } = await fetchJson(url, controller.signal)
          if (!response.ok) {
            const failure = classifyFailure(response, body)
            throw makeUiError(failure.key, failure.message)
          }
          if (
            body === null ||
            typeof body !== 'object' ||
            body.view === null ||
            typeof body.view !== 'object' ||
            body.view.schema_version !== SCHEMA_VERSION
          ) {
            throw makeUiError('schema')
          }
          if (!mountedRef.current || sequenceRef.current !== sequence) return
          setWorkflowView(body.view)
          setRepository(typeof body.repository === 'string' ? body.repository : '')
          setFetchedAt(typeof body.fetched_at === 'string' ? body.fetched_at : null)
          setError(null)
          setStale(false)
          hasViewRef.current = true
          lastSuccessRef.current = Date.now()
        } catch (cause) {
          if (cause?.name === 'AbortError') return
          if (!mountedRef.current || sequenceRef.current !== sequence) return
          setError({
            key: cause?.workflowKey ?? 'network',
            message: cause instanceof Error ? cause.message : String(cause),
          })
          setStale(hasViewRef.current)
        } finally {
          if (controllerRef.current === controller) {
            controllerRef.current = null
            inFlightRef.current = null
          }
          if (mountedRef.current && sequenceRef.current === sequence) setLoading(false)
        }
      }, [scope, scopeKey])

      const sendPrompt = useCallback(async (text) => {
        if (!actionSessionId) {
          throw new Error('This workflow is not bound to the active conversation.')
        }
        const scoped = sessions?.scope?.(actionSessionId)
        const conversation = scoped?.get?.('conversation')
        if (!conversation || typeof conversation.send !== 'function') {
          throw new Error('This DSH session cannot accept a message.')
        }
        await conversation.send(text)
      }, [actionSessionId, sessions])

      const model = useMemo(() => {
        if (!baseData) return null
        const methods = baseData.methods.map((method) => {
          const description = descriptions[method.id]
          let text = method.description
          if (description) {
            text = description.status === 'ready'
              ? description.text
              : description.status === 'loading'
                ? 'Loading the current method description…'
                : 'The current method description could not be loaded. Open a current-view source file below.'
          }
          return { ...method, description: text }
        })
        const changes = baseData.changes.map((change) => ({
          ...change,
          request: actionSessionId ? chatRequestFor(actionSessionId, change) : null,
        }))
        return { ...baseData, methods, changes }
      }, [baseData, descriptions, actionSessionId, requestVersion])

      const currentChange = model
        ? homeView === 'focus'
          ? homePickChange(model.changes, selectedChangeId)
          : homeView === 'methods'
            ? null
            : homePrimaryInFlight(model.changes)
        : null
      const actionChange = currentChange && currentChange.gateable ? currentChange : null
      const actionContextMethod = currentChange && currentChange.methodId
        ? model?.methods.find((method) => method.id === currentChange.methodId) ?? null
        : null
      const refreshAfterAction = useCallback(() => reload({ reset: true }), [reload])
      const actions = useChatActions(actionSessionId, sendPrompt, refreshAfterAction)
      const actionRequest = useChatRequest(actionSessionId, actionChange)
      const dialogRequest = useChatRequest(actionSessionId, actions.dialog?.change ?? null)

      useEffect(() => {
        mountedRef.current = true
        return () => {
          mountedRef.current = false
          controllerRef.current?.abort()
          controllerRef.current = null
          inFlightRef.current = null
        }
      }, [])

      useEffect(() => {
        if (previousInitialSessionRef.current === initialSessionId) return
        previousInitialSessionRef.current = initialSessionId
        if (typeof initialSessionId === 'string' && initialSessionId !== '') {
          setScope({ kind: 'session', sessionId: initialSessionId })
        }
      }, [initialSessionId])

      useEffect(() => {
        controllerRef.current?.abort()
        controllerRef.current = null
        inFlightRef.current = null
        hasViewRef.current = false
        setWorkflowView(null)
        setRepository('')
        setFetchedAt(null)
        setLoading(true)
        setError(null)
        setStale(false)
        setSelectedChangeId(null)
        setSelectedMethodId(null)
        setMethodTab('overview')
        setSourceFile(null)
        setDescriptions({})
      }, [scopeKey])

      useEffect(() => {
        void reload()
      }, [reload])

      useEffect(() => {
        if (typeof document === 'undefined' || typeof window === 'undefined') return undefined
        const maybeRefresh = () => {
          if (document.visibilityState !== 'visible') return
          if (hasViewRef.current && Date.now() - lastSuccessRef.current >= 30_000) {
            void reload()
          }
        }
        document.addEventListener('visibilitychange', maybeRefresh)
        window.addEventListener('focus', maybeRefresh)
        return () => {
          document.removeEventListener('visibilitychange', maybeRefresh)
          window.removeEventListener('focus', maybeRefresh)
        }
      }, [reload])

      useEffect(() => {
        if (!baseData) return
        if (!selectedMethodId || !baseData.methods.some((method) => method.id === selectedMethodId)) {
          const focus = homePickChange(baseData.changes, selectedChangeId)
          const preferred = focus && focus.methodId
            ? baseData.methods.find((method) => method.id === focus.methodId)
            : null
          setSelectedMethodId((preferred ?? baseData.methods[0])?.id ?? null)
        }
      }, [baseData, selectedChangeId, selectedMethodId])

      useEffect(() => {
        if (!baseData) return
        if (selectedChangeId && !baseData.changes.some((change) => change.id === selectedChangeId)) {
          setSelectedChangeId(null)
        }
      }, [baseData, selectedChangeId])

      useEffect(() => {
        if (!baseData || !selectedMethodId) return undefined
        const method = baseData.methods.find((item) => item.id === selectedMethodId)
        if (!method) return undefined
        const descriptionDoc = method.docs.find((doc) => /(^|\/)description\.md$/i.test(doc.path)) ||
          method.docs[0] ||
          null
        const path = descriptionDoc?.path || method.path || null
        if (!path) {
          setDescriptions((current) => ({
            ...current,
            [method.id]: {
              path: null,
              status: 'error',
              text: '',
              error: 'No current-view description is recorded.',
            },
          }))
          return undefined
        }
        const controller = new AbortController()
        let cancelled = false
        setDescriptions((current) => ({
          ...current,
          [method.id]: { path, status: 'loading', text: '', error: null },
        }))
        void (async () => {
          try {
            const source = await homeFetchSource(scope, path, controller.signal)
            if (cancelled) return
            setDescriptions((current) => ({
              ...current,
              [method.id]: {
                path,
                status: 'ready',
                text: homeSummaryText(source.content) || 'No description text is recorded in this current-view file.',
                error: null,
              },
            }))
          } catch (cause) {
            if (cancelled || cause?.name === 'AbortError') return
            setDescriptions((current) => ({
              ...current,
              [method.id]: {
                path,
                status: 'error',
                text: '',
                error: cause instanceof Error ? cause.message : String(cause),
              },
            }))
          }
        })()
        return () => {
          cancelled = true
          controller.abort()
        }
      }, [baseData, selectedMethodId, scope])

      useEffect(() => {
        const feedbackChangeId = actionChange?.id ?? null
        if (feedbackChangeRef.current !== feedbackChangeId) {
          feedbackChangeRef.current = feedbackChangeId
          actions.clearFeedback()
          return
        }
        if (actions.feedback?.tone !== 'error') actions.clearFeedback()
      }, [actionChange?.id, fetchedAt, actions.clearFeedback])

      useEffect(() => {
        if (actions.dialog === null || actions.busy) return
        if (actions.dialog.kind !== 'implement' && actions.dialog.kind !== 'only') return
        if (actions.dialog.change?.id !== actionChange?.id) actions.cancel()
      }, [actionChange?.id, actions.dialog, actions.busy, actions.cancel])

      useEffect(() => {
        if (actionSessionId === null && actions.dialog !== null && !actions.busy) {
          actions.cancel()
        }
      }, [actionSessionId, actions.dialog, actions.busy, actions.cancel])

      useEffect(() => {
        if (dialogRequest !== null && actions.dialog !== null) actions.cancel()
      }, [dialogRequest, actions.dialog, actions.cancel])

      useEffect(() => {
        const node = mainScrollRef.current
        if (node === null) return
        node.scrollTop = 0
      }, [homeView, selectedChangeId, selectedMethodId])

      const goView = useCallback((view) => {
        if (!['work', 'decisions', 'focus', 'methods'].includes(view)) return
        setHomeView(view)
        if (view === 'focus') setFocusView('rail')
      }, [])

      const selectChange = useCallback((changeId, review = false) => {
        if (typeof changeId === 'string' && changeId !== '') setSelectedChangeId(changeId)
        setHomeView('focus')
        setFocusView(review ? 'review' : 'rail')
      }, [])

      const selectMethod = useCallback((methodId) => {
        if (typeof methodId !== 'string' || methodId === '') return
        const method = model?.methods.find((item) => item.id === methodId)
        setSelectedMethodId(methodId)
        setMethodTab('overview')
        setSourceFile(method?.sourceFile ?? null)
        setHomeView('methods')
      }, [model])

      const openNativeFile = useCallback((path) => {
        if (typeof path !== 'string' || path === '') return
        try {
          openFile?.(path)
        } catch {
          // The native file viewer reports its own open failures.
        }
      }, [openFile])

      const handleHomeClick = useCallback((event) => {
        const trigger = event.target?.closest?.('[data-action]')
        if (!trigger) return
        const action = trigger.dataset.action
        if (action === 'refresh') void reload({ reset: true })
        else if (action === 'set-view') goView(trigger.dataset.view)
        else if (action === 'open-change') selectChange(trigger.dataset.change)
        else if (action === 'open-focus') selectChange(trigger.dataset.change)
        else if (action === 'open-review') selectChange(trigger.dataset.change, true)
        else if (action === 'open-change-review') selectChange(trigger.dataset.change, true)
        else if (action === 'open-method') selectMethod(trigger.dataset.method)
        else if (action === 'select-method') selectMethod(trigger.dataset.method)
        else if (action === 'set-method-tab') setMethodTab(trigger.dataset.tab)
        else if (action === 'select-file') {
          const path = trigger.dataset.path
          if (typeof path === 'string') setSourceFile(path)
          openNativeFile(path)
        }
        else if (action === 'set-completed-filter') setCompletedFilter(trigger.dataset.filter)
        else if (action === 'set-focus-view') setFocusView(trigger.dataset.focusView === 'review' ? 'review' : 'rail')
        else if (action === 'open-source') {
          setSourceFile(trigger.dataset.path)
          openNativeFile(trigger.dataset.path)
        } else if (action === 'open-manifest' || action === 'open-change-record') {
          openNativeFile(trigger.dataset.path)
        } else if (action === 'open-approve-implement') {
          if (actionChange) actions.approve('implement', actionChange)
        } else if (action === 'open-approve-only') {
          if (actionChange) actions.approve('only', actionChange)
        } else if (action === 'ask-revise') {
          if (actionChange) void actions.askRevise(actionChange)
        } else if (action === 'ask-implement') {
          if (actionChange) void actions.askImplement(actionChange)
        } else if (action === 'approve-design') {
          const experimentId = trigger.dataset.experiment
          const experiment = model?.experiments.find((item) => item.id === experimentId)
          if (experiment && actionSessionId !== null) actions.approveDesign(experiment)
        }
      }, [actionChange, actionSessionId, actions, goView, model, openNativeFile, reload, selectChange, selectMethod])

      const useConversation = useCallback(() => {
        if (typeof onScreenSession !== 'string' || onScreenSession === '') return
        setScope({ kind: 'session', sessionId: onScreenSession })
      }, [onScreenSession])


      const modelForRender = useMemo(() => {
        if (!model) return null
        return {
          ...model,
          methods: model.methods.map((method) => ({
            ...method,
            description: method.description,
          })),
        }
      }, [model])

      const viewHtml = useMemo(() => {
        if (!modelForRender) return ''
        return homeRenderer.render(modelForRender, {
          view: homeView,
          focusView,
          selectedChangeId,
          selectedMethodId,
          methodTab,
          completedFilter,
          sourceFile: selectedSourcePath,
          bound: actionSessionId !== null,
          loading,
        })
      }, [modelForRender, homeView, focusView, selectedChangeId, selectedMethodId, methodTab, completedFilter, selectedSourcePath, actionSessionId, loading])

      const waitingCount = model
        ? model.changes.filter((change) => change.inFlight && change.gateable && change.state === 'pending-gate').length
        : 0

      const renderContextPane = () => {
        if (homeView === 'methods') return null
        const change = currentChange
        const method = actionContextMethod
        const actionNote = actionSessionId === null
          ? scope.kind === 'session'
            ? 'Approval and close actions are disabled while this page is not bound to the active conversation. Reopen it from the Workflow tab or use the current conversation to record decisions.'
            : 'This page can read records, but approval and close actions need the active conversation. Open it from the Workflow tab, or use the current conversation when one is available.'
          : null
        let body
        if (!change) {
          body = h(HomeContextEmpty, { onWork: () => goView('work') })
        } else if (change.gateable && actionChange) {
          body = h(
            React.Fragment,
            null,
            h(ChatGateCard, {
              key: change.id,
              change,
              request: actionRequest,
              variant: 'decision',
              busy: actions.busy || actionSessionId === null,
              onApprove: actions.approve,
              onOpenReview: (changeId) => selectChange(changeId, true),
              onAskRevise: actions.askRevise,
              onAskImplement: actions.askImplement,
              onOpenFocus: (changeId) => selectChange(changeId),
              onReject: actions.reject,
              onDefer: actions.defer,
            }),
            actions.feedback
              ? h(
                  'p',
                  {
                    className: 'home-feedback' + (actions.feedback.tone === 'error' ? ' error' : ''),
                    role: actions.feedback.tone === 'error' ? 'alert' : 'status',
                  },
                  actions.feedback.text,
                )
              : null,
            actionNote ? h('p', { className: 'home-action-note' }, actionNote) : null,
            h(HomeCurrentMethodCard, {
              method,
              onOpen: selectMethod,
            }),
          )
        } else if (change.inFlight) {
          body = h(
            React.Fragment,
            null,
            h(HomeUnversionedCard, {
              change,
              onFocus: (changeId) => selectChange(changeId),
              busy: actions.busy || actionSessionId === null,
              onReject: actions.reject,
              onDefer: actions.defer,
            }),
            actionNote ? h('p', { className: 'home-action-note' }, actionNote) : null,
            h(HomeCurrentMethodCard, { method, onOpen: selectMethod }),
          )
        } else {
          body = h(
            React.Fragment,
            null,
            h(HomeCompletedCard, {
              change,
              onFocus: (changeId) => selectChange(changeId),
              onReview: (changeId) => selectChange(changeId, true),
              busy: actions.busy || actionSessionId === null,
              onReject: actions.reject,
              onDefer: actions.defer,
              onFinalize: actions.finalize,
            }),
            actions.feedback
              ? h(
                  'p',
                  {
                    className: 'home-feedback' + (actions.feedback.tone === 'error' ? ' error' : ''),
                    role: actions.feedback.tone === 'error' ? 'alert' : 'status',
                  },
                  actions.feedback.text,
                )
              : null,
            change.status === 'implemented' && actionNote
              ? h('p', { className: 'home-action-note' }, actionNote)
              : null,
            h(HomeCurrentMethodCard, { method, onOpen: selectMethod }),
          )
        }
        return h(
          'aside',
          { className: 'workspace-context' },
          h(
            'div',
            { className: 'context-head' },
            h(
              'div',
              null,
              h('div', { className: 'context-kicker' }, 'Context'),
              h('div', { className: 'context-title', title: change ? change.id : 'Workspace' }, change ? change.id : 'Workspace'),
            ),
            h(
              'div',
              { className: 'context-head-actions' },
              change && homeView !== 'focus'
                ? h(
                    'button',
                    { type: 'button', className: 'text-btn', onClick: () => selectChange(change.id) },
                    'Focus ',
                    h(ChatIcon, { name: 'arrowRight', size: 12 }),
                  )
                : null,
            ),
          ),
          h(
            'div',
            { className: 'context-binding' },
            h(
              'span',
              { className: 'session-pill' },
              h(ChatIcon, { name: 'shield', size: 11 }),
              sessionLabel,
            ),
            canBind
              ? h(
                  'button',
                  {
                    type: 'button',
                    className: 'text-btn',
                    title: 'Bind this page to the current conversation',
                    onClick: useConversation,
                  },
                  h(ChatIcon, { name: 'target', size: 12 }),
                  'Use conversation',
                )
              : null,
          ),
          h('div', { className: 'context-scroll' }, body),
        )
      }

      const railItems = [
        { view: 'work', label: 'Work', icon: 'grid' },
        { view: 'decisions', label: 'Decisions', icon: 'shield', count: waitingCount },
        { view: 'focus', label: 'Focus', icon: 'target' },
        { view: 'methods', label: 'Methods', icon: 'method' },
      ]

      const canBind = typeof onScreenSession === 'string' && onScreenSession !== '' &&
        !(scope.kind === 'session' && scope.sessionId === onScreenSession)
      const sessionLabel = actionSessionId
        ? 'Conversation bound'
        : scope.kind === 'session'
          ? 'Conversation not active'
          : 'No conversation bound'
      const showFullLoading = workflowView === null && loading
      const showFullError = workflowView === null && error !== null && !loading
      const showStale = workflowView !== null && error !== null

      let content
      if (showFullLoading) {
        content = h(
          'div',
          { className: 'home-page-state' },
          h(
            'div',
            { className: 'mlwf-empty-state' },
            h('div', { className: 'kicker' }, 'Workflow'),
            h('h2', { className: 'mlwf-empty-title' }, t('loading')),
            h('p', { className: 'mlwf-empty-copy' }, 'Reading the current working tree.'),
          ),
        )
      } else if (showFullError) {
        content = h(
          'div',
          { className: 'home-page-state' },
          h(
            'div',
            { className: 'mlwf-empty-state' },
            h('div', { className: 'kicker' }, 'Workflow'),
            h('h2', { className: 'mlwf-empty-title' }, t('error.title')),
            h('p', { className: 'mlwf-empty-copy' }, describeError(error, t)),
            error?.key === 'reader' && error.message
              ? h('pre', { className: 'mlwf-diagnostic' }, error.message)
              : null,
            h(
              'button',
              { type: 'button', className: 'btn btn-secondary', onClick: () => void reload({ reset: true }), disabled: loading },
              t('error.retry'),
            ),
          ),
        )
      } else if (workflowView === null) {
        content = h(
          'div',
          { className: 'home-page-state' },
          h(
            'div',
            { className: 'mlwf-empty-state' },
            h('div', { className: 'kicker' }, 'Workflow'),
            h('h2', { className: 'mlwf-empty-title' }, 'No repository selected'),
            h('p', { className: 'mlwf-empty-copy' }, 'Select a workspace or open the Workflow tab from a conversation.'),
          ),
        )
      } else {
        content = h(
          'div',
          { className: 'workspace-shell' + (homeView === 'methods' ? ' no-context' : '') },
          h(
            'nav',
            { className: 'workspace-rail', 'aria-label': 'Workflow views' },
            h('span', { className: 'rail-mark', 'aria-hidden': true }, h(ChatIcon, { name: 'workflow', size: 19 })),
            h('span', { className: 'rail-rule', 'aria-hidden': true }),
            h(
              'div',
              { className: 'rail-nav' },
              railItems.map((item) =>
                h(
                  'button',
                  {
                    key: item.view,
                    type: 'button',
                    className: 'rail-nav-item' + (homeView === item.view ? ' is-active' : ''),
                    'aria-current': homeView === item.view ? 'page' : undefined,
                    title: item.label,
                    onClick: () => goView(item.view),
                  },
                  h(ChatIcon, { name: item.icon, size: 17 }),
                  h('span', { className: 'rail-label' }, item.label),
                  item.count > 0
                    ? h('span', { className: 'rail-badge' }, item.count)
                    : null,
                  item.count > 0
                    ? h('span', { className: 'sr-only' }, ' waiting decisions')
                    : null,
                ),
              ),
            ),
            h('span', { className: 'rail-spacer' }),
            h(
              'div',
              { className: 'rail-tools' },
              h(
                'button',
                {
                  type: 'button',
                  className: 'rail-nav-item rail-tool',
                  title: 'Refresh workflow records',
                  'aria-label': 'Refresh workflow records',
                  onClick: () => void reload({ reset: true }),
                  disabled: loading,
                },
                h(ChatIcon, { name: 'refresh', size: 17 }),
                h('span', { className: 'rail-label' }, loading ? 'Refreshing' : 'Refresh'),
              ),
            ),
          ),
          h(
            'main',
            { className: 'workspace-main' },
            h('div', {
              className: 'workspace-main-scroll',
              ref: mainScrollRef,
              onClick: handleHomeClick,
              dangerouslySetInnerHTML: { __html: viewHtml },
            }),
          ),
          renderContextPane(),
        )
      }

      return h(
        'div',
        { className: 'mlwf-root mlwf-home' },
        h(ChatStyles),
        h(HomeStyles),
        h(
          'div',
          { className: 'home-frame' },
          showStale
            ? h(
                'div',
                { className: 'note-strip warning home-warning home-stale-warning', role: 'alert' },
                h(ChatIcon, { name: 'warning', size: 14 }),
                h('span', null, 'Showing an earlier view. ', describeError(error, t)),
              )
            : null,
          content,
        ),
        actions.dialog
          ? h(ChatActionDialog, {
              dialog: actions.dialog,
              busy: actions.busy,
              feedback: actions.feedback,
              onCancel: actions.cancel,
              onConfirm: actions.confirm,
            })
          : null,
      )
    }

    async function sendPromptInSession(ctx, sessionId, text) {
      const scoped = ctx.sessions.scope(sessionId)
      const conversation = scoped?.get('conversation')
      if (!conversation) throw new Error('This DSH session cannot accept a message.')
      await conversation.send(text)
    }

    function ChatWorkflowGlyph({ size = 16, className = '' }) {
      return h(ChatIcon, { name: 'workflow', size, className })
    }

    function chatWorkflowTabDefinition() {
      return {
        id: CHAT_TAB_ID,
        kind: CHAT_TAB_KIND,
        keepMounted: true,
        title: () => 'Workflow',
        guide: [
          {
            id: 'open-workflow',
            order: 35,
            title: () => 'Workflow',
            description: () => 'Decisions, work, and focus for method changes.',
            icon: ChatWorkflowGlyph,
          },
        ],
      }
    }

    function WorkflowTab(props) {
      const tabInfo = props.useTabInfo()
      if (tabInfo?.sidebar?.fullscreen === true) {
        return h(MethodWorkflowsHomePage, {
          t: props.t,
          sidebarRight: props.sidebarRight,
          sessions: props.sessions,
          initialSessionId: props.sessionId,
          openFile: props.openFile,
        })
      }
      return h(WorkflowTabBody, props)
    }

    function WorkflowTabBody(props) {
      const { sessionId, t, useTabInfo, enterFullscreen, openFile, sendPrompt } = props
      const tabInfo = useTabInfo()
      const initialParams = tabInfo?.tab?.navigation?.params
      const initialMode = initialParams?.mode === 'work' ||
        initialParams?.mode === 'focus' ||
        initialParams?.mode === 'decisions'
        ? initialParams.mode
        : 'decisions'
      const initialReview = initialMode === 'focus' && initialParams?.view === 'review'
      const [mode, setMode] = useState(initialMode)
      const [focusView, setFocusView] = useState(initialReview ? 'review' : 'rail')
      const [selectedChangeId, setSelectedChangeId] = useState(
        typeof initialParams?.changeId === 'string' ? initialParams.changeId : null,
      )
      const [openError, setOpenError] = useState(null)
      const live = tabInfo?.tab?.visible === true
      const { data: workflowData, error, loading, refresh } = useChatWorkflow(sessionId, { live })
      const data = workflowData !== null && workflowData.sessionId === sessionId
        ? workflowData
        : null
      const actions = useChatActions(sessionId, sendPrompt, refresh)
      const dialogRequest = useChatRequest(sessionId, actions.dialog?.change ?? null)
      const panelId = useId()
      const focusTitleRef = useRef(null)
      const detailTitleRef = useRef(null)
      const previousSessionRef = useRef(sessionId)
      const feedbackChangeRef = useRef(null)
      const hasData = data !== null
      const navigationRevision = tabInfo?.tab?.navigation?.revision
      const signature = useMemo(
        () => (data?.changes ?? []).map(chatCardKey).join(';'),
        [data],
      )
      const selected = useMemo(() => {
        const changes = data?.changes ?? []
        return changes.find((change) => change.id === selectedChangeId) ?? data?.lead ?? null
      }, [data, selectedChangeId])

      useEffect(() => {
        if (previousSessionRef.current === sessionId) return
        previousSessionRef.current = sessionId
        setMode('decisions')
        setFocusView('rail')
        setSelectedChangeId(null)
        setOpenError(null)
        actions.clearFeedback()
        actions.cancel()
      }, [sessionId, actions.cancel, actions.clearFeedback])

      useEffect(() => {
        const params = tabInfo?.tab?.navigation?.params
        if (!params || typeof params !== 'object') return
        if (params.mode === 'decisions' || params.mode === 'work' || params.mode === 'focus') {
          setMode(params.mode)
        }
        if (params.mode === 'focus') {
          setFocusView(params.view === 'review' ? 'review' : 'rail')
        }
        if (typeof params.changeId === 'string') setSelectedChangeId(params.changeId)
      }, [navigationRevision])

      useEffect(() => {
        if (mode !== 'focus' || !hasData) return
        const node = focusView === 'review' ? detailTitleRef.current : focusTitleRef.current
        if (node && typeof node.focus === 'function') node.focus({ preventScroll: false })
      }, [mode, focusView, selectedChangeId, hasData])

      useEffect(() => {
        const feedbackChangeId = selected?.id ?? null
        if (feedbackChangeRef.current !== feedbackChangeId) {
          feedbackChangeRef.current = feedbackChangeId
          actions.clearFeedback()
          setOpenError(null)
          return
        }
        if (actions.feedback?.tone !== 'error') actions.clearFeedback()
        setOpenError(null)
      }, [signature, selected?.id, actions.clearFeedback])

      useEffect(() => {
        if (actions.feedback) setOpenError(null)
      }, [actions.feedback])

      useEffect(() => {
        if (dialogRequest !== null && actions.dialog !== null) actions.cancel()
      }, [dialogRequest, actions.dialog, actions.cancel])

      const openReview = useCallback((changeId) => {
        if (typeof changeId === 'string') setSelectedChangeId(changeId)
        setMode('focus')
        setFocusView('review')
      }, [])

      const openFocus = useCallback((changeId) => {
        if (typeof changeId === 'string') setSelectedChangeId(changeId)
        setMode('focus')
        setFocusView('rail')
      }, [])

      const openSource = useCallback((path) => {
        if (typeof path !== 'string' || path === '') return
        actions.clearFeedback()
        try {
          openFile(path)
          setOpenError(null)
        } catch {
          setOpenError('Could not open the source file.')
        }
      }, [openFile, actions.clearFeedback])

      const openWorkflow = useCallback(() => {
        try {
          enterFullscreen()
          setOpenError(null)
        } catch {
          setOpenError('Could not open the fullscreen workflow view.')
        }
      }, [enterFullscreen])

      const selectMode = (next) => {
        setMode(next)
        if (next === 'focus') setFocusView('rail')
      }

      const pendingCount = data?.pendingGates.length ?? 0
      const modes = [
        ['decisions', 'Decisions', 'shield', pendingCount],
        ['work', 'Work', 'grid', 0],
        ['focus', 'Focus', 'target', 0],
      ]
      const feedback = openError
        ? { tone: 'error', text: openError }
        : actions.feedback

      let body = null
      if (loading && data === null) {
        body = h(ChatLoading)
      } else if (error) {
        body = h(ChatErrorState, {
          t,
          error,
          loading,
          onRetry: () => {
            void refresh()
          },
        })
      } else if (data === null) {
        body = h(ChatLoading)
      } else if (data.changes.length === 0) {
        body = h(ChatEmptyState, {
          title: 'Nothing in flight',
          copy: 'No versioned method changes are waiting for approval or implementation. Open this Workflow tab in fullscreen to inspect later gates and method records.',
          actionLabel: 'Open in fullscreen',
          actionIcon: 'external',
          onAction: openWorkflow,
        })
      } else if (mode === 'work') {
        body = h(ChatWorkView, {
          sessionId,
          data,
          selected,
          onFocus: openFocus,
          onOpenFull: openWorkflow,
        })
      } else if (mode === 'focus' && selected !== null) {
        if (focusView === 'review') {
          body = h(ChatReviewDetail, {
            sessionId,
            change: selected,
            titleRef: detailTitleRef,
            busy: actions.busy,
            onApprove: actions.approve,
            onOpenReview: openReview,
            onAskRevise: actions.askRevise,
            onAskImplement: actions.askImplement,
            onReject: actions.reject,
            onDefer: actions.defer,
            onBack: () => setFocusView('rail'),
            onOpenManifest: () => openSource(selected.manifestPath),
            onOpenSource: openSource,
          })
        } else {
          body = h(ChatFocusView, {
            sessionId,
            change: selected,
            titleRef: focusTitleRef,
            busy: actions.busy,
            onApprove: actions.approve,
            onOpenReview: openReview,
            onAskRevise: actions.askRevise,
            onAskImplement: actions.askImplement,
            onReject: actions.reject,
            onDefer: actions.defer,
            onOpenManifest: () => openSource(selected.manifestPath),
          })
        }
      } else if (mode === 'focus') {
        body = h(ChatEmptyState, {
          title: 'No versioned change in focus',
          copy: 'Open this Workflow tab in fullscreen to inspect every recorded change.',
          actionLabel: 'Open in fullscreen',
          actionIcon: 'external',
          onAction: openWorkflow,
        })
      } else {
        body = h(ChatDecisionsView, {
          sessionId,
          data,
          busy: actions.busy,
          onApprove: actions.approve,
          onOpenReview: openReview,
          onAskRevise: actions.askRevise,
          onAskImplement: actions.askImplement,
          onOpenFocus: openFocus,
          onReject: actions.reject,
          onDefer: actions.defer,
        })
      }

      return h(
        'div',
        {
          className: 'mlwf-root mlwf-tab',
          'aria-label': 'Workflow',
        },
        h(ChatStyles),
        h(
          'div',
          { className: 'side-head' },
          h(
            'div',
            { className: 'side-modes', role: 'group', 'aria-label': 'Workflow view' },
            modes.map(([value, label, iconName, count]) => {
              const active = mode === value
              return h(
                'button',
                {
                  key: value,
                  type: 'button',
                  className: 'mode-btn' + (active ? ' is-active' : ''),
                  'aria-pressed': active,
                  'aria-controls': panelId,
                  onClick: () => selectMode(value),
                },
                h(ChatIcon, { name: iconName, size: 13 }),
                h('span', null, label),
                count > 0
                  ? h(
                      React.Fragment,
                      null,
                      h('span', { className: 'tab-count' }, count),
                      h('span', { className: 'sr-only' }, ' pending decisions'),
                    )
                  : null,
              )
            }),
            chatIconButton('Refresh workflow records', {
              icon: 'refresh',
              onClick: () => {
                void refresh()
              },
            }),
          ),
        ),
        h(
          'div',
          { className: 'side-scroll', id: panelId },
          body,
        ),
        feedback
          ? h('div', { className: 'mlwf-feedback-wrap' }, h(ChatFeedback, { feedback }))
          : null,
        actions.dialog && dialogRequest === null
          ? h(ChatActionDialog, {
              dialog: actions.dialog,
              busy: actions.busy,
              feedback: actions.feedback,
              onCancel: actions.cancel,
              onConfirm: actions.confirm,
            })
          : null,
      )
    }

    const chatTailSeen = new Map()

    function WorkflowTail(props) {
      const { turn, useChat } = props
      const latestCompletedTurn = useChat((snapshot) => {
        const ends = snapshot?.legacy?.turnEnds
        const items = snapshot?.navigation?.items?.()
        if (!ends || typeof ends.keys !== 'function' || !Array.isArray(items)) return undefined
        const answered = new Set()
        for (const item of items) {
          if (typeof item?.turn === 'number' && typeof item.response === 'string' && item.response !== '') {
            answered.add(item.turn)
          }
        }
        let latest
        for (const value of ends.keys()) {
          if (typeof value !== 'number' || !answered.has(value)) continue
          if (latest === undefined || value > latest) latest = value
        }
        return latest
      })
      const closing = turn?.data?.get?.('turn-tail')?.closing
      if (turn?.end === undefined || closing === undefined || closing === null) return null
      if (latestCompletedTurn !== turn.turn) return null
      return h(ChatTailCard, props)
    }

    function ChatTailCard({ sessionId, openTab, sendPrompt }) {
      const { data: workflowData, refresh } = useChatWorkflow(sessionId, { live: false })
      const data = workflowData !== null && workflowData.sessionId === sessionId
        ? workflowData
        : null
      const actions = useChatActions(sessionId, sendPrompt, refresh)
      const [shownKey, setShownKey] = useState(null)
      const [openError, setOpenError] = useState(null)
      const feedbackChangeRef = useRef(null)
      const change = data?.lead ?? null
      const request = useChatRequest(sessionId, change)
      const key = chatCardKey(change)
      const seen = key !== null && chatTailSeen.get(sessionId) === key
      const visible = key !== null && (shownKey === key || !seen)

      useEffect(() => {
        if (key === null) return
        if (chatTailSeen.get(sessionId) === key) return
        chatTailSeen.set(sessionId, key)
        setShownKey(key)
      }, [sessionId, key])

      useEffect(() => {
        const feedbackChangeId = change?.id ?? null
        if (feedbackChangeRef.current !== feedbackChangeId) {
          feedbackChangeRef.current = feedbackChangeId
          actions.clearFeedback()
          setOpenError(null)
          return
        }
        if (actions.feedback?.tone !== 'error') actions.clearFeedback()
        setOpenError(null)
      }, [key, change?.id, actions.clearFeedback])

      useEffect(() => {
        if (actions.feedback) setOpenError(null)
      }, [actions.feedback])

      useEffect(() => {
        if (request !== null && actions.dialog !== null) actions.cancel()
      }, [request, actions.dialog, actions.cancel])

      if (!visible) return null

      const versionId = change.activeVersion.id
      let title = 'Pre-approval review complete'
      let copy = `The ${versionId} pre-approval review is complete with no blocking findings. Approve the method change and begin method implementation, or approve only to pause the start.`
      if (change.state === 'needs-revision') {
        title = 'Changes requested'
        copy = 'The pre-approval review requested changes. The candidate version stays recorded until the next candidate is reviewed.'
      } else if (change.state === 'review-pending') {
        if (change.review) {
          title = chatReviewPendingTitle(change.review)
          copy = chatReviewPendingCopy(change.review, versionId)
        } else {
          title = 'Pre-approval review pending'
          copy = 'The candidate version is waiting for the independent pre-approval review.'
        }
      } else if (change.state === 'approved') {
        const implementRequested = request !== null &&
          (request.kind === 'approve-implement' || request.kind === 'implement')
        title = implementRequested ? 'Method implementation requested' : 'Method change approved'
        copy = implementRequested
          ? 'The agent was asked to start method implementation. The version remains approved until the implementation is recorded.'
          : `The method change is approved at ${versionId}. Method implementation is not yet marked complete; ask the agent when you are ready.`
      }
      const dismiss = () => {
        if (key === null) return
        chatTailSeen.set(sessionId, key)
        setShownKey(null)
      }
      const openReview = (changeId) => {
        try {
          openTab({ mode: 'focus', view: 'review', changeId })
          setOpenError(null)
        } catch {
          setOpenError('Could not open the workflow tab.')
        }
      }
      const feedback = openError
        ? { tone: 'error', text: openError }
        : actions.feedback
      return h(
        'div',
        { className: 'mlwf-root' },
        h(ChatStyles),
        h(
          'article',
          {
            className: 'workflow-card decision',
            'aria-label': 'Workflow update',
          },
          h(
            'div',
            { className: 'card-topline' },
            h(
              'div',
              { className: 'card-kicker' },
              h(ChatIcon, { name: 'workflow', size: 13 }),
              'Workflow update · ',
              versionId,
            ),
            h(
              'button',
              { type: 'button', className: 'not-now', onClick: dismiss },
              'Not now',
            ),
          ),
          h('h3', { className: 'card-title' }, title),
          h('p', { className: 'card-copy' }, copy),
          change.state === 'approved'
            ? null
            : h(ChatVerdictStrip, { change, variant: 'decision' }),
          h(ChatMiniRail, { change, request }),
          h(
            'div',
            { className: 'card-footer' },
            h(ChatGateActions, {
              change,
              request,
              includeReview: true,
              busy: actions.busy,
              onApprove: actions.approve,
              onOpenReview: openReview,
              onAskRevise: actions.askRevise,
              onAskImplement: actions.askImplement,
              onReject: actions.reject,
              onDefer: actions.defer,
            }),
          ),
          feedback ? h(ChatFeedback, { feedback }) : null,
        ),
        actions.dialog && request === null
          ? h(ChatActionDialog, {
              dialog: actions.dialog,
              busy: actions.busy,
              feedback: actions.feedback,
              onCancel: actions.cancel,
              onConfirm: actions.confirm,
            })
          : null,
      )
    }

    return {
      inject: [
        'slots',
        'locale',
        'sessions',
        'sidebarRight',
        'sidebarRightTabs',
      ],
      apply(ctx) {
        ctx.effect(
          () => ctx.locale.register(NS, { en }),
          'mlproject-workflows: locale dictionary',
        )
        ctx.effect(
          () => ctx.sidebarRightTabs.register(chatWorkflowTabDefinition()),
          'mlproject-workflows: workflow tab type',
        )
        const t = ctx.locale.bind(NS)
        ctx.slots.inject('sidebar.right.pane.tab', () =>
          ctx.slots.register(
            {
              name: 'sidebar.right.pane.tab',
              key: CHAT_TAB_ID,
              locale: NS,
              inject: (sessionId) => ({
                sessionId,
                enterFullscreen: () => ctx.sidebarRight.enterFullscreen(),
                sidebarRight: ctx.sidebarRight,
                sessions: ctx.sessions,
                openFile: (path) => {
                  openChatFile(ctx, sessionId, path)
                },
                sendPrompt: (text) => sendPromptInSession(ctx, sessionId, text),
              }),
            },
            WorkflowTab,
          ),
        )
        ctx.slots.inject('conversation.chat.turnTail', () =>
          ctx.slots.register(
            {
              name: 'conversation.chat.turnTail',
              id: 'mlproject-workflow-update',
              order: -5,
              locale: NS,
              inject: (sessionId) => ({
                sessionId,
                openTab: (params) => {
                  ctx.sidebarRight.openTab(CHAT_TAB_KIND, { params })
                },
                sendPrompt: (text) => sendPromptInSession(ctx, sessionId, text),
              }),
            },
            WorkflowTail,
          ),
        )
      },
    }
  },
})
