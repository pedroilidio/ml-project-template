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
    const PANEL_ID = 'mlproject-workflows'
    const API_PATH = '/api/mlproject-workflows/status'
    const SOURCE_PATH = '/api/mlproject-workflows/source'
    const WORKSPACES_PATH = '/api/mlproject-workflows/workspaces'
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

    function chatRequestWorkspace(workspaceId) {
      chatPendingWorkspaceId = typeof workspaceId === 'string' && workspaceId !== ''
        ? workspaceId
        : null
      if (typeof window !== 'undefined') {
        window.dispatchEvent(
          new CustomEvent('mlwf-request-workspace', {
            detail: { workspaceId: chatPendingWorkspaceId },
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

    const CHAT_STYLES = "\n.mlwf-root {\n  --success: var(--dsw-alias-state-success-primary);\n  --warn: var(--dsw-alias-state-warn-primary);\n  --error: var(--dsw-alias-state-error-primary);\n  --idle: var(--dsw-alias-state-idle-primary);\n  --info: var(--dsw-alias-brand-primary);\n  --success-bg: color-mix(in srgb, var(--success) 11%, transparent);\n  --warn-bg: color-mix(in srgb, var(--warn) 12%, transparent);\n  --error-bg: color-mix(in srgb, var(--error) 11%, transparent);\n  --idle-bg: color-mix(in srgb, var(--idle) 12%, transparent);\n  --info-bg: color-mix(in srgb, var(--info) 12%, transparent);\n  --cta-bg: var(--dsw-alias-brand-primary);\n  --cta-label: var(--dsw-alias-bg-base);\n  --focus-ring: var(--dsw-alias-brand-primary);\n  --mono: ui-monospace, SFMono-Regular, Consolas, \"Liberation Mono\", Menlo, monospace;\n  --sans: -apple-system, BlinkMacSystemFont, \"Segoe UI\", \"Helvetica Neue\", Arial, sans-serif;\n  --shadow-card: none;\n  --shadow-pop: 0 20px 60px color-mix(in srgb, var(--dsw-alias-label-primary) 18%, transparent);\n  --side-fill: var(--dsw-specific-sidebar-fill);\n  --chat-fill: var(--dsw-alias-bg-base);\n  --rail-fill: var(--dsw-alias-bg-base);\n  --page-bg: var(--dsw-alias-bg-base);\n  --page-glow: transparent;\n  --user-bubble: var(--dsw-alias-bg-layer-2);\n  --composer-fill: var(--dsw-alias-bg-layer-1);\n  --input-border: var(--dsw-alias-border-l2);\n  --avatar-fill: var(--dsw-alias-bg-layer-2);\n  color: var(--dsw-alias-label-primary);\n  font-family: var(--sans);\n  font-size: 13px;\n  line-height: 1.5;\n}\n.mlwf-root *{ box-sizing: border-box; }\n.mlwf-root button{ font: inherit; color: inherit; }\n.mlwf-root button, .mlwf-root [role=\"button\"]{ -webkit-tap-highlight-color: transparent; }\n.mlwf-root button:focus-visible, .mlwf-root [tabindex]:focus-visible{\n      outline: 2px solid var(--focus-ring);\n      outline-offset: 2px;\n    }\n.mlwf-root .icon{ flex: 0 0 auto; display: block; }\n.mlwf-root .mono{ font-family: var(--mono); font-size: 0.93em; letter-spacing: -0.01em; }\n.mlwf-root .muted{ color: var(--dsw-alias-label-secondary); }\n.mlwf-root .tertiary{ color: var(--dsw-alias-label-tertiary); }\n.mlwf-root .sr-only{\n      position: absolute;\n      width: 1px;\n      height: 1px;\n      padding: 0;\n      margin: -1px;\n      overflow: hidden;\n      clip: rect(0, 0, 0, 0);\n      white-space: nowrap;\n      border: 0;\n    }\n.mlwf-root .mock-page{\n      width: 100%;\n      max-width: 1500px;\n      margin: 0 auto;\n      padding: 18px clamp(16px, 2.5vw, 32px) 42px;\n    }\n.mlwf-root .mock-top{\n      display: flex;\n      flex-wrap: wrap;\n      align-items: center;\n      justify-content: space-between;\n      gap: 14px 22px;\n      margin-bottom: 8px;\n    }\n.mlwf-root .brand-lockup{ display: flex; align-items: center; gap: 11px; min-width: 0; }\n.mlwf-root .brand-mark{\n      display: grid;\n      place-items: center;\n      width: 36px;\n      height: 36px;\n      border: 1px solid var(--dsw-alias-border-l2);\n      border-radius: 12px;\n      background: var(--dsw-alias-bg-layer-1);\n      color: var(--dsw-alias-label-primary);\n      box-shadow: 0 8px 22px rgba(0, 0, 0, 0.12);\n    }\n.mlwf-root .brand-copy{ display: flex; flex-direction: column; gap: 1px; min-width: 0; }\n.mlwf-root .brand-title{ display: inline-flex; flex-wrap: wrap; align-items: center; gap: 8px; font-size: 14px; font-weight: 600; }\n.mlwf-root .brand-sub{ color: var(--dsw-alias-label-secondary); font-size: 12px; }\n.mlwf-root .mock-pill{\n      display: inline-flex;\n      align-items: center;\n      padding: 1px 7px;\n      border: 1px solid var(--dsw-alias-border-l1);\n      border-radius: 999px;\n      background: var(--dsw-alias-bg-layer-1);\n      color: var(--dsw-alias-label-secondary);\n      font-size: 10.5px;\n      font-weight: 500;\n      letter-spacing: 0.02em;\n    }\n.mlwf-root .top-controls{ display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }\n.mlwf-root .concept-switch{\n      display: flex;\n      gap: 2px;\n      padding: 3px;\n      border: 1px solid var(--dsw-alias-border-l1);\n      border-radius: 11px;\n      background: var(--dsw-alias-bg-layer-1);\n    }\n.mlwf-root .concept-btn{\n      display: inline-flex;\n      align-items: center;\n      gap: 6px;\n      padding: 6px 9px;\n      border: 0;\n      border-radius: 8px;\n      background: transparent;\n      color: var(--dsw-alias-label-secondary);\n      font-size: 12px;\n      line-height: 1.35;\n      white-space: nowrap;\n      cursor: pointer;\n    }\n.mlwf-root .concept-btn.is-active{\n      background: var(--dsw-alias-bg-layer-2);\n      color: var(--dsw-alias-label-primary);\n      box-shadow: inset 0 0 0 1px var(--dsw-alias-border-l1);\n    }\n.mlwf-root .concept-letter{\n      display: inline-grid;\n      place-items: center;\n      width: 17px;\n      height: 17px;\n      border-radius: 5px;\n      background: var(--dsw-alias-bg-layer-2);\n      color: var(--dsw-alias-label-secondary);\n      font-size: 10px;\n      font-weight: 700;\n    }\n.mlwf-root .concept-btn.is-active .concept-letter{ background: var(--cta-bg); color: var(--cta-label); }\n.mlwf-root .control-btn{\n      display: inline-flex;\n      align-items: center;\n      gap: 6px;\n      height: 32px;\n      padding: 0 10px;\n      border: 1px solid var(--dsw-alias-border-l1);\n      border-radius: 9px;\n      background: transparent;\n      color: var(--dsw-alias-label-secondary);\n      font-size: 12px;\n      cursor: pointer;\n    }\n.mlwf-root .control-btn .icon{ color: currentColor; }\n.mlwf-root .concept-note{\n      display: flex;\n      flex-wrap: wrap;\n      align-items: center;\n      gap: 8px;\n      min-height: 22px;\n      margin: 4px 2px 16px;\n      color: var(--dsw-alias-label-secondary);\n      font-size: 12.5px;\n    }\n.mlwf-root .guardrail{\n      display: inline-flex;\n      align-items: center;\n      gap: 5px;\n      padding: 2px 7px;\n      border: 1px solid color-mix(in srgb, var(--warn) 28%, transparent);\n      border-radius: 999px;\n      background: var(--warn-bg);\n      color: var(--dsw-alias-label-primary);\n      font-size: 10.5px;\n      white-space: nowrap;\n    }\n.mlwf-root .guardrail .icon{ color: var(--warn); }\n.mlwf-root .app-shell{\n      display: grid;\n      grid-template-columns: 52px minmax(0, 1fr) 380px;\n      width: 100%;\n      height: clamp(640px, calc(100vh - 172px), 870px);\n      margin: 0 auto;\n      overflow: hidden;\n      border: 1px solid var(--dsw-alias-border-l2);\n      border-radius: 20px;\n      background: var(--chat-fill);\n      box-shadow: var(--shadow-card);\n    }\n.mlwf-root .rail{\n      display: flex;\n      flex-direction: column;\n      align-items: center;\n      gap: 7px;\n      padding: 12px 0;\n      border-right: 1px solid var(--dsw-alias-border-l1);\n      background: var(--rail-fill);\n    }\n.mlwf-root .rail-logo{\n      display: grid;\n      place-items: center;\n      width: 30px;\n      height: 30px;\n      margin-bottom: 2px;\n      border: 1px solid var(--dsw-alias-border-l1);\n      border-radius: 10px;\n      background: var(--dsw-alias-bg-layer-1);\n      color: var(--dsw-alias-label-primary);\n    }\n.mlwf-root .rail-rule{ width: 23px; height: 1px; margin: 5px 0; background: var(--dsw-alias-border-l1); }\n.mlwf-root .rail-item{\n      display: grid;\n      place-items: center;\n      width: 32px;\n      height: 32px;\n      border-radius: 9px;\n      color: var(--dsw-alias-label-tertiary);\n    }\n.mlwf-root .rail-item.is-active{ background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); }\n.mlwf-root .rail-avatar{\n      display: grid;\n      place-items: center;\n      width: 26px;\n      height: 26px;\n      margin-top: auto;\n      border: 1px solid var(--dsw-alias-border-l2);\n      border-radius: 50%;\n      background: var(--dsw-alias-bg-layer-2);\n      color: var(--dsw-alias-label-secondary);\n      font-size: 10px;\n      font-weight: 600;\n    }\n.mlwf-root .chat{\n      display: flex;\n      flex-direction: column;\n      min-width: 0;\n      min-height: 0;\n      background: var(--chat-fill);\n    }\n.mlwf-root .chat-head{\n      display: flex;\n      align-items: center;\n      justify-content: space-between;\n      gap: 12px;\n      padding: 14px 26px;\n      border-bottom: 1px solid var(--dsw-alias-border-l1);\n    }\n.mlwf-root .chat-head-copy{ min-width: 0; }\n.mlwf-root .chat-title{ overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 13.5px; font-weight: 600; }\n.mlwf-root .chat-sub{\n      display: flex;\n      align-items: center;\n      gap: 5px;\n      margin-top: 2px;\n      overflow: hidden;\n      color: var(--dsw-alias-label-tertiary);\n      font-size: 11.5px;\n      text-overflow: ellipsis;\n      white-space: nowrap;\n    }\n.mlwf-root .chat-head-actions{ display: flex; align-items: center; gap: 7px; flex: 0 0 auto; }\n.mlwf-root .chat-scroll{\n      display: flex;\n      flex: 1;\n      flex-direction: column;\n      gap: 18px;\n      overflow: auto;\n      padding: 26px 32px 14px;\n      scrollbar-color: var(--dsw-alias-border-l2) transparent;\n    }\n.mlwf-root .chat-scroll::-webkit-scrollbar, .mlwf-root .side-scroll::-webkit-scrollbar{ width: 8px; }\n.mlwf-root .chat-scroll::-webkit-scrollbar-thumb, .mlwf-root .side-scroll::-webkit-scrollbar-thumb{\n      border: 2px solid transparent;\n      border-radius: 999px;\n      background: var(--dsw-alias-border-l2);\n      background-clip: content-box;\n    }\n.mlwf-root .msg-user{ display: flex; flex-direction: column; align-items: flex-end; align-self: flex-end; gap: 5px; max-width: min(580px, 82%); }\n.mlwf-root .msg-label{ color: var(--dsw-alias-label-tertiary); font-size: 10.5px; font-weight: 600; letter-spacing: 0.07em; text-transform: uppercase; }\n.mlwf-root .user-bubble{\n      padding: 10px 14px;\n      border: 1px solid var(--dsw-alias-border-l1);\n      border-radius: 16px 16px 6px 16px;\n      background: var(--user-bubble);\n      color: var(--dsw-alias-label-primary);\n      font-size: 13.5px;\n      line-height: 1.55;\n    }\n.mlwf-root .msg-assistant{ display: grid; grid-template-columns: 30px minmax(0, 1fr); gap: 11px; align-items: start; }\n.mlwf-root .assistant-avatar{\n      display: grid;\n      place-items: center;\n      width: 28px;\n      height: 28px;\n      border: 1px solid var(--dsw-alias-border-l1);\n      border-radius: 9px;\n      background: var(--avatar-fill);\n      color: var(--dsw-alias-label-primary);\n    }\n.mlwf-root .assistant-copy{ min-width: 0; }\n.mlwf-root .assistant-name{ margin-bottom: 4px; color: var(--dsw-alias-label-tertiary); font-size: 10.5px; font-weight: 600; letter-spacing: 0.07em; text-transform: uppercase; }\n.mlwf-root .assistant-text{ max-width: 760px; }\n.mlwf-root .assistant-text p{ margin: 0 0 10px; font-size: 13.5px; line-height: 1.65; }\n.mlwf-root .assistant-text p:last-child{ margin-bottom: 0; }\n.mlwf-root .assistant-text strong{ font-weight: 600; }\n.mlwf-root .turn-tail{ display: flex; flex-direction: column; gap: 12px; margin-left: 41px; min-width: 0; }\n.mlwf-root .composer-wrap{\n      padding: 12px 26px 16px;\n      border-top: 1px solid var(--dsw-alias-border-l1);\n      background: var(--chat-fill);\n    }\n.mlwf-root .composer{\n      display: flex;\n      align-items: center;\n      gap: 9px;\n      min-height: 44px;\n      padding: 7px 8px 7px 10px;\n      border: 1px solid var(--input-border);\n      border-radius: 15px;\n      background: var(--composer-fill);\n    }\n.mlwf-root .composer-plus{\n      display: grid;\n      place-items: center;\n      width: 26px;\n      height: 26px;\n      border-radius: 8px;\n      color: var(--dsw-alias-label-tertiary);\n    }\n.mlwf-root .composer-placeholder{ flex: 1; color: var(--dsw-alias-label-tertiary); font-size: 12.5px; }\n.mlwf-root .send-btn{\n      display: grid;\n      place-items: center;\n      width: 28px;\n      height: 28px;\n      border: 0;\n      border-radius: 8px;\n      background: var(--cta-bg);\n      color: var(--cta-label);\n      opacity: 0.55;\n      cursor: default;\n    }\n.mlwf-root .composer-note{ margin-top: 6px; color: var(--dsw-alias-label-tertiary); font-size: 10.5px; text-align: center; }\n.mlwf-root .side{\n      display: flex;\n      flex-direction: column;\n      min-width: 0;\n      min-height: 0;\n      border-left: 1px solid var(--dsw-alias-border-l1);\n      background: var(--side-fill);\n    }\n.mlwf-root .side-head{\n      display: flex;\n      align-items: center;\n      justify-content: space-between;\n      gap: 8px;\n      height: 51px;\n      padding: 0 13px;\n      border-bottom: 1px solid var(--dsw-alias-border-l1);\n    }\n.mlwf-root .side-tab{\n      display: inline-flex;\n      align-items: center;\n      gap: 7px;\n      padding: 5px 8px;\n      border: 1px solid var(--dsw-alias-border-l1);\n      border-radius: 8px;\n      background: var(--dsw-alias-bg-layer-1);\n      color: var(--dsw-alias-label-primary);\n      font-size: 12px;\n      font-weight: 600;\n      outline-offset: 2px;\n    }\n.mlwf-root .side-tab > .icon{ color: var(--dsw-alias-label-secondary); }\n.mlwf-root .tab-count{\n      display: inline-grid;\n      place-items: center;\n      min-width: 17px;\n      height: 17px;\n      padding: 0 5px;\n      border-radius: 999px;\n      background: var(--warn-bg);\n      color: var(--warn);\n      font-size: 10.5px;\n      font-weight: 650;\n      line-height: 1;\n    }\n.mlwf-root .icon-btn{\n      display: grid;\n      place-items: center;\n      width: 28px;\n      height: 28px;\n      border: 0;\n      border-radius: 8px;\n      background: transparent;\n      color: var(--dsw-alias-label-secondary);\n      cursor: pointer;\n    }\n.mlwf-root .side-scroll{\n      display: flex;\n      flex: 1;\n      flex-direction: column;\n      gap: 18px;\n      overflow: auto;\n      padding: 16px 14px 24px;\n      scrollbar-color: var(--dsw-alias-border-l2) transparent;\n    }\n.mlwf-root .side-section{ min-width: 0; }\n.mlwf-root .section-label{\n      display: flex;\n      align-items: center;\n      gap: 6px;\n      margin: 0 0 8px;\n      color: var(--dsw-alias-label-secondary);\n      font-size: 10.5px;\n      font-weight: 650;\n      letter-spacing: 0.085em;\n      line-height: 1.4;\n      text-transform: uppercase;\n    }\n.mlwf-root .section-label .section-count{\n      display: inline-grid;\n      place-items: center;\n      min-width: 15px;\n      height: 15px;\n      border-radius: 999px;\n      background: var(--warn-bg);\n      color: var(--warn);\n      font-size: 9.5px;\n      letter-spacing: 0;\n    }\n.mlwf-root .side-card{\n      min-width: 0;\n      padding: 12px;\n      border: 1px solid var(--dsw-alias-border-l1);\n      border-radius: 14px;\n      background: var(--dsw-alias-bg-layer-1);\n    }\n.mlwf-root .side-card + .side-card{ margin-top: 8px; }\n.mlwf-root .side-card.gate{ border-color: color-mix(in srgb, var(--warn) 32%, var(--dsw-alias-border-l1)); }\n.mlwf-root .side-card.approved{ border-color: color-mix(in srgb, var(--success) 28%, var(--dsw-alias-border-l1)); }\n.mlwf-root .review-gate-card{ margin-top: 17px; }\n.mlwf-root .gate-head{ display: flex; align-items: flex-start; gap: 10px; }\n.mlwf-root .gate-icon{\n      display: grid;\n      flex: 0 0 auto;\n      place-items: center;\n      width: 33px;\n      height: 33px;\n      border-radius: 10px;\n      background: var(--warn-bg);\n      color: var(--warn);\n    }\n.mlwf-root .gate-icon.success{ background: var(--success-bg); color: var(--success); }\n.mlwf-root .gate-copy{ min-width: 0; }\n.mlwf-root .gate-kicker{ color: var(--dsw-alias-label-secondary); font-size: 10.5px; font-weight: 650; letter-spacing: 0.075em; text-transform: uppercase; }\n.mlwf-root .gate-title{ margin-top: 1px; font-size: 13.5px; font-weight: 600; line-height: 1.4; }\n.mlwf-root .gate-meta{ margin-top: 3px; color: var(--dsw-alias-label-secondary); font-size: 11.5px; line-height: 1.45; overflow-wrap: anywhere; }\n.mlwf-root .side-copy{ margin: 10px 0 0; color: var(--dsw-alias-label-secondary); font-size: 12.5px; line-height: 1.55; }\n.mlwf-root .small-copy{ margin: 6px 0 0; color: var(--dsw-alias-label-secondary); font-size: 11.5px; line-height: 1.5; }\n.mlwf-root .chip-row{ display: flex; flex-wrap: wrap; align-items: center; gap: 5px; margin-top: 10px; }\n.mlwf-root .badge{\n      --tone: var(--idle);\n      display: inline-flex;\n      align-items: center;\n      gap: 4px;\n      max-width: 100%;\n      padding: 2px 7px;\n      border: 1px solid color-mix(in srgb, var(--tone) 30%, transparent);\n      border-radius: 999px;\n      background: color-mix(in srgb, var(--tone) 11%, transparent);\n      color: var(--dsw-alias-label-primary);\n      font-size: 10.5px;\n      font-weight: 500;\n      line-height: 1.55;\n      white-space: nowrap;\n    }\n.mlwf-root .badge .icon{ color: var(--tone); }\n.mlwf-root .badge-success{ --tone: var(--success); }\n.mlwf-root .badge-warn{ --tone: var(--warn); }\n.mlwf-root .badge-info{ --tone: var(--info); }\n.mlwf-root .badge-idle{ --tone: var(--idle); }\n.mlwf-root .badge-error{ --tone: var(--error); }\n.mlwf-root .actions{ display: flex; flex-wrap: wrap; align-items: center; gap: 7px; margin-top: 12px; }\n.mlwf-root .btn{\n      display: inline-flex;\n      align-items: center;\n      justify-content: center;\n      gap: 6px;\n      height: 31px;\n      padding: 0 10px;\n      border: 1px solid transparent;\n      border-radius: 8px;\n      font-size: 12px;\n      font-weight: 550;\n      line-height: 1;\n      white-space: nowrap;\n      cursor: pointer;\n    }\n.mlwf-root .btn .icon{ color: currentColor; }\n.mlwf-root .btn-primary{ background: var(--cta-bg); color: var(--cta-label); }\n.mlwf-root .btn-secondary{ border-color: var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); }\n.mlwf-root .btn-ghost{ border-color: transparent; background: transparent; color: var(--dsw-alias-label-secondary); }\n.mlwf-root .btn[disabled]{ opacity: 0.44; cursor: default; }\n.mlwf-root .btn-gate{\n      border-color: color-mix(in srgb, var(--warn) 30%, transparent);\n      background: color-mix(in srgb, var(--warn) 11%, transparent);\n      color: var(--dsw-alias-label-primary);\n    }\n.mlwf-root .btn-gate .icon{ color: var(--warn); }\n.mlwf-root .text-btn{\n      display: inline-flex;\n      align-items: center;\n      gap: 4px;\n      padding: 0;\n      border: 0;\n      background: transparent;\n      color: var(--dsw-alias-label-secondary);\n      font-size: 11.5px;\n      line-height: 1.4;\n      cursor: pointer;\n    }\n.mlwf-root .text-btn:hover{ color: var(--dsw-alias-label-primary); }\n.mlwf-root .link-row{ display: flex; flex-wrap: wrap; align-items: center; gap: 12px; margin-top: 10px; }\n.mlwf-root .object-row{ display: flex; align-items: flex-start; gap: 10px; min-width: 0; }\n.mlwf-root .object-icon{\n      display: grid;\n      flex: 0 0 auto;\n      place-items: center;\n      width: 31px;\n      height: 31px;\n      border: 1px solid var(--dsw-alias-border-l1);\n      border-radius: 10px;\n      background: var(--dsw-alias-bg-layer-2);\n      color: var(--dsw-alias-label-secondary);\n    }\n.mlwf-root .object-icon.method{ color: var(--info); background: var(--info-bg); border-color: color-mix(in srgb, var(--info) 24%, transparent); }\n.mlwf-root .object-main{ min-width: 0; }\n.mlwf-root .object-title{ color: var(--dsw-alias-label-primary); font-size: 12.5px; font-weight: 600; line-height: 1.45; overflow-wrap: anywhere; }\n.mlwf-root .object-meta{ display: flex; flex-wrap: wrap; align-items: center; gap: 5px; margin-top: 4px; color: var(--dsw-alias-label-secondary); font-size: 10.5px; line-height: 1.4; }\n.mlwf-root .kind-pill{\n      padding: 0 5px;\n      border: 1px solid var(--dsw-alias-border-l1);\n      border-radius: 5px;\n      color: var(--dsw-alias-label-secondary);\n      font-size: 10px;\n      letter-spacing: 0.02em;\n    }\n.mlwf-root .side-card.compact{ padding: 10px; }\n.mlwf-root .side-card.compact .object-icon{ width: 28px; height: 28px; border-radius: 9px; }\n.mlwf-root .side-card.compact .object-title{ font-size: 12px; }\n.mlwf-root .working{\n      display: flex;\n      align-items: flex-start;\n      gap: 7px;\n      margin-top: 10px;\n      color: var(--dsw-alias-label-secondary);\n      font-size: 11.5px;\n      line-height: 1.5;\n      outline-offset: 3px;\n    }\n.mlwf-root .working .spinner{\n      flex: 0 0 auto;\n      width: 12px;\n      height: 12px;\n      margin-top: 2px;\n      border: 1.5px solid color-mix(in srgb, var(--info) 28%, transparent);\n      border-top-color: var(--info);\n      border-radius: 50%;\n      animation: mlwf-spin 0.9s linear infinite;\n    }\n.mlwf-root .working.is-done .icon{ color: var(--success); margin-top: 2px; }\n@keyframes mlwf-spin{ to { transform: rotate(360deg); } }\n.mlwf-root .attention-intro{ display: flex; align-items: flex-end; justify-content: space-between; gap: 10px; margin-bottom: 10px; }\n.mlwf-root .attention-intro .side-title{ font-size: 18px; }\n.mlwf-root .attention-intro .kicker{ margin-bottom: 2px; color: var(--dsw-alias-label-secondary); font-size: 10.5px; font-weight: 650; letter-spacing: 0.08em; text-transform: uppercase; }\n.mlwf-root .side-title{ margin: 0; font-size: 18px; font-weight: 600; letter-spacing: -0.015em; line-height: 1.25; }\n.mlwf-root .attention-intro .side-copy{ margin: 0; max-width: 230px; font-size: 11.5px; }\n.mlwf-root .verdict-strip{\n      display: flex;\n      align-items: center;\n      gap: 9px;\n      margin-top: 11px;\n      padding: 9px;\n      border: 1px solid var(--dsw-alias-border-l1);\n      border-radius: 11px;\n      background: var(--dsw-alias-bg-layer-2);\n    }\n.mlwf-root .verdict-seal{\n      display: grid;\n      flex: 0 0 auto;\n      place-items: center;\n      width: 28px;\n      height: 28px;\n      border-radius: 50%;\n      background: var(--success-bg);\n      color: var(--success);\n    }\n.mlwf-root .verdict-seal.warn{ background: var(--warn-bg); color: var(--warn); }\n.mlwf-root .verdict-strip.warn{\n      border-color: color-mix(in srgb, var(--warn) 24%, var(--dsw-alias-border-l1));\n      background: color-mix(in srgb, var(--warn-bg) 50%, var(--dsw-alias-bg-layer-2));\n    }\n.mlwf-root .verdict-name{ font-size: 11.5px; font-weight: 600; line-height: 1.35; }\n.mlwf-root .verdict-detail{ color: var(--dsw-alias-label-secondary); font-size: 10.5px; line-height: 1.4; }\n.mlwf-root .approved-card .gate-head{ align-items: center; }\n.mlwf-root .approved-copy{ margin: 9px 0 0; color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 1.5; }\n.mlwf-root .rail-card{ min-width: 0; padding: 12px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 14px; background: var(--dsw-alias-bg-layer-1); }\n.mlwf-root .rail-card-head{ display: flex; align-items: flex-start; justify-content: space-between; gap: 8px; }\n.mlwf-root .rail-card-kicker{ color: var(--dsw-alias-label-secondary); font-size: 10.5px; font-weight: 650; letter-spacing: 0.08em; text-transform: uppercase; }\n.mlwf-root .rail-card-title{ margin-top: 2px; font-size: 13px; font-weight: 600; line-height: 1.4; }\n.mlwf-root .stage-rail{ display: flex; flex-direction: column; gap: 0; margin: 14px 0 0; padding: 0; list-style: none; }\n.mlwf-root .stage-item{ position: relative; display: grid; grid-template-columns: 20px minmax(0, 1fr); column-gap: 9px; min-height: 37px; }\n.mlwf-root .stage-item::before{\n      content: \"\";\n      position: absolute;\n      top: 18px;\n      bottom: 0;\n      left: 9px;\n      width: 1px;\n      background: var(--dsw-alias-border-l2);\n    }\n.mlwf-root .stage-item:last-child::before{ display: none; }\n.mlwf-root .stage-dot{\n      position: relative;\n      z-index: 1;\n      display: grid;\n      place-items: center;\n      width: 19px;\n      height: 19px;\n      border: 1px solid var(--dsw-alias-border-l2);\n      border-radius: 50%;\n      background: var(--side-fill);\n      color: var(--dsw-alias-label-tertiary);\n    }\n.mlwf-root .stage-item.done .stage-dot{ border-color: color-mix(in srgb, var(--success) 40%, transparent); background: var(--success-bg); color: var(--success); }\n.mlwf-root .stage-item.current .stage-dot{ border-color: color-mix(in srgb, var(--warn) 60%, transparent); background: var(--warn-bg); color: var(--warn); box-shadow: 0 0 0 3px color-mix(in srgb, var(--warn) 10%, transparent); }\n.mlwf-root .stage-item.approved .stage-dot{ border-color: color-mix(in srgb, var(--success) 55%, transparent); background: var(--success-bg); color: var(--success); }\n.mlwf-root .stage-label{ padding-top: 1px; font-size: 12px; font-weight: 550; line-height: 1.4; }\n.mlwf-root .stage-note{ margin-top: 1px; color: var(--dsw-alias-label-tertiary); font-size: 10.5px; line-height: 1.35; }\n.mlwf-root .stage-item.current .stage-label{ color: var(--dsw-alias-label-primary); font-weight: 600; }\n.mlwf-root .stage-item.done .stage-label, .mlwf-root .stage-item.approved .stage-label{ color: var(--dsw-alias-label-secondary); }\n.mlwf-root .stage-next{ margin-top: 4px; padding-top: 12px; border-top: 1px solid var(--dsw-alias-border-l1); }\n.mlwf-root .stage-next p{ margin: 0; color: var(--dsw-alias-label-secondary); font-size: 11.5px; line-height: 1.5; }\n.mlwf-root .stage-rail-footnote{ margin: 12px 0 0; color: var(--dsw-alias-label-tertiary); font-size: 10.5px; line-height: 1.45; }\n.mlwf-root .workflow-card{\n      min-width: 0;\n      padding: 15px 17px 16px;\n      border: 1px solid var(--dsw-alias-border-l2);\n      border-radius: 16px;\n      background: var(--dsw-alias-bg-layer-1);\n      box-shadow: 0 10px 26px rgba(0, 0, 0, 0.10);\n    }\n.mlwf-root .workflow-card.decision{ border-color: color-mix(in srgb, var(--warn) 26%, var(--dsw-alias-border-l2)); }\n.mlwf-root .workflow-card.stage{ border-color: color-mix(in srgb, var(--info) 22%, var(--dsw-alias-border-l2)); }\n.mlwf-root .card-topline{ display: flex; align-items: center; justify-content: space-between; gap: 12px; }\n.mlwf-root .card-kicker{ display: inline-flex; align-items: center; gap: 6px; color: var(--dsw-alias-label-secondary); font-size: 10.5px; font-weight: 650; letter-spacing: 0.08em; text-transform: uppercase; }\n.mlwf-root .card-kicker .icon{ color: var(--dsw-alias-label-secondary); }\n.mlwf-root .not-now{ border: 0; background: transparent; color: var(--dsw-alias-label-secondary); font-size: 11.5px; cursor: pointer; padding: 2px 0; }\n.mlwf-root .not-now:hover{ color: var(--dsw-alias-label-primary); }\n.mlwf-root .card-title{ margin: 10px 0 0; color: var(--dsw-alias-label-primary); font-size: 15px; font-weight: 600; line-height: 1.4; letter-spacing: -0.01em; }\n.mlwf-root .card-copy{ margin: 5px 0 0; color: var(--dsw-alias-label-secondary); font-size: 12.5px; line-height: 1.6; }\n.mlwf-root .card-delta{ display: flex; align-items: center; gap: 6px; margin-top: 10px; color: var(--dsw-alias-label-secondary); font-size: 11.5px; line-height: 1.45; }\n.mlwf-root .card-delta .icon{ color: var(--success); }\n.mlwf-root .card-delta.warn .icon{ color: var(--warn); }\n.mlwf-root .card-footer{ display: flex; flex-wrap: wrap; align-items: center; gap: 9px 8px; margin-top: 13px; }\n.mlwf-root .card-footer .not-now{ margin-left: auto; }\n.mlwf-root .decision-verdict{\n      display: flex;\n      align-items: center;\n      gap: 10px;\n      margin-top: 11px;\n      padding: 10px 11px;\n      border: 1px solid var(--dsw-alias-border-l1);\n      border-radius: 11px;\n      background: var(--dsw-alias-bg-layer-2);\n    }\n.mlwf-root .decision-verdict .verdict-seal{ width: 30px; height: 30px; }\n.mlwf-root .decision-verdict.warn{\n      border-color: color-mix(in srgb, var(--warn) 24%, var(--dsw-alias-border-l1));\n      background: color-mix(in srgb, var(--warn-bg) 50%, var(--dsw-alias-bg-layer-2));\n    }\n.mlwf-root .decision-verdict-name{ font-size: 12px; font-weight: 600; line-height: 1.35; }\n.mlwf-root .decision-verdict-detail{ margin-top: 1px; color: var(--dsw-alias-label-secondary); font-size: 11px; line-height: 1.4; }\n.mlwf-root .decision-verdict .badge{ margin-left: auto; }\n.mlwf-root .stage-change{\n      display: inline-flex;\n      align-items: center;\n      gap: 6px;\n      margin-top: 10px;\n      padding: 4px 8px;\n      border: 1px solid color-mix(in srgb, var(--info) 22%, transparent);\n      border-radius: 7px;\n      background: var(--info-bg);\n      color: var(--dsw-alias-label-primary);\n      font-size: 10.5px;\n      line-height: 1.4;\n    }\n.mlwf-root .stage-change .icon{ color: var(--info); }\n.mlwf-root .card-working{ margin-top: 10px; padding-top: 10px; border-top: 1px solid var(--dsw-alias-border-l1); }\n.mlwf-root .changed-card{\n      min-width: 0;\n      padding: 10px 12px;\n      border: 1px solid var(--dsw-alias-border-l1);\n      border-radius: 13px;\n      background: color-mix(in srgb, var(--dsw-alias-bg-layer-1) 66%, transparent);\n    }\n.mlwf-root .changed-head{ display: flex; align-items: center; gap: 7px; color: var(--dsw-alias-label-secondary); font-size: 11.5px; }\n.mlwf-root .changed-head .count{ color: var(--dsw-alias-label-primary); font-weight: 550; }\n.mlwf-root .changed-head .add{ margin-left: auto; color: var(--success); font-variant-numeric: tabular-nums; }\n.mlwf-root .changed-head .del{ color: var(--error); font-variant-numeric: tabular-nums; }\n.mlwf-root .changed-list{ display: flex; flex-direction: column; gap: 5px; margin: 8px 0 0; padding: 0; list-style: none; }\n.mlwf-root .changed-row{ display: flex; align-items: center; gap: 7px; min-width: 0; color: var(--dsw-alias-label-secondary); font-size: 10.5px; }\n.mlwf-root .changed-row .icon{ color: var(--dsw-alias-label-tertiary); }\n.mlwf-root .changed-path{ min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-family: var(--mono); font-size: 10.5px; }\n.mlwf-root .changed-row .add{ margin-left: auto; color: var(--success); font-variant-numeric: tabular-nums; }\n.mlwf-root .changed-row .del{ color: var(--error); font-variant-numeric: tabular-nums; }\n.mlwf-root .detail-back{ display: inline-flex; align-items: center; gap: 3px; margin: 0 0 13px; padding: 0; border: 0; background: transparent; color: var(--dsw-alias-label-secondary); font-size: 11.5px; cursor: pointer; }\n.mlwf-root .detail-back:hover{ color: var(--dsw-alias-label-primary); }\n.mlwf-root .detail-kicker{ display: flex; align-items: center; gap: 6px; color: var(--dsw-alias-label-secondary); font-size: 10.5px; font-weight: 650; letter-spacing: 0.08em; text-transform: uppercase; }\n.mlwf-root .detail-kicker .icon{ color: var(--warn); }\n.mlwf-root .detail-title{ margin: 6px 0 0; color: var(--dsw-alias-label-primary); font-size: 18px; font-weight: 600; line-height: 1.3; letter-spacing: -0.015em; outline-offset: 3px; }\n.mlwf-root .detail-subtitle{ margin: 4px 0 0; color: var(--dsw-alias-label-secondary); font-size: 12.5px; line-height: 1.5; }\n.mlwf-root .review-verdict-card{\n      display: flex;\n      align-items: flex-start;\n      gap: 10px;\n      margin-top: 14px;\n      padding: 11px;\n      border: 1px solid color-mix(in srgb, var(--success) 25%, var(--dsw-alias-border-l1));\n      border-radius: 13px;\n      background: color-mix(in srgb, var(--success-bg) 55%, var(--dsw-alias-bg-layer-1));\n    }\n.mlwf-root .review-verdict-card .verdict-seal{ width: 30px; height: 30px; }\n.mlwf-root .review-verdict-card.recorded{\n      border-color: color-mix(in srgb, var(--warn) 26%, var(--dsw-alias-border-l1));\n      background: color-mix(in srgb, var(--warn-bg) 45%, var(--dsw-alias-bg-layer-1));\n    }\n.mlwf-root .review-verdict-main{ min-width: 0; }\n.mlwf-root .review-verdict-title{ font-size: 12.5px; font-weight: 600; line-height: 1.35; }\n.mlwf-root .review-verdict-meta{ margin-top: 2px; color: var(--dsw-alias-label-secondary); font-size: 10.5px; line-height: 1.45; }\n.mlwf-root .detail-section{ margin-top: 17px; }\n.mlwf-root .detail-section h3{ margin: 0 0 6px; color: var(--dsw-alias-label-secondary); font-size: 10.5px; font-weight: 650; letter-spacing: 0.08em; text-transform: uppercase; }\n.mlwf-root .detail-section p{ margin: 0; color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 1.6; }\n.mlwf-root .review-notes{ margin: 0; padding-left: 17px; color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 1.55; }\n.mlwf-root .review-notes li + li{ margin-top: 4px; }\n.mlwf-root .detail-meta-list{ display: flex; flex-direction: column; gap: 8px; margin: 0; }\n.mlwf-root .detail-meta-row{ display: grid; grid-template-columns: 78px minmax(0, 1fr); gap: 8px; font-size: 11.5px; line-height: 1.45; }\n.mlwf-root .detail-meta-row dt{ color: var(--dsw-alias-label-tertiary); }\n.mlwf-root .detail-meta-row dd{ margin: 0; color: var(--dsw-alias-label-secondary); overflow-wrap: anywhere; }\n.mlwf-root .detail-actions{ display: flex; flex-wrap: wrap; align-items: center; gap: 7px; margin-top: 16px; }\n.mlwf-root .modal-layer{\n      position: fixed;\n      inset: 0;\n      z-index: 100;\n      display: grid;\n      place-items: center;\n      padding: 20px;\n      background: rgba(4, 6, 10, 0.62);\n      backdrop-filter: blur(3px);\n    }\n.mlwf-root .dialog{\n      position: relative;\n      width: min(450px, 100%);\n      max-height: min(620px, calc(100vh - 40px));\n      overflow: auto;\n      padding: 22px;\n      border: 1px solid var(--dsw-alias-border-l2);\n      border-radius: 18px;\n      background: var(--dsw-alias-bg-layer-1);\n      color: var(--dsw-alias-label-primary);\n      box-shadow: var(--shadow-pop);\n    }\n.mlwf-root .dialog-close{ position: absolute; top: 13px; right: 13px; }\n.mlwf-root .dialog-icon{\n      display: grid;\n      place-items: center;\n      width: 42px;\n      height: 42px;\n      margin-bottom: 14px;\n      border: 1px solid color-mix(in srgb, var(--warn) 28%, transparent);\n      border-radius: 12px;\n      background: var(--warn-bg);\n      color: var(--warn);\n    }\n.mlwf-root .dialog-title{ margin: 0; font-size: 18px; font-weight: 600; line-height: 1.3; letter-spacing: -0.015em; }\n.mlwf-root .dialog-copy{ margin: 8px 0 0; color: var(--dsw-alias-label-secondary); font-size: 13px; line-height: 1.6; }\n.mlwf-root .dialog-review{ display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin-top: 14px; }\n.mlwf-root .dialog-note{ margin: 14px 0 0; padding-top: 13px; border-top: 1px solid var(--dsw-alias-border-l1); color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 1.55; }\n.mlwf-root .dialog-actions{ display: flex; justify-content: flex-end; flex-wrap: wrap; gap: 8px; margin-top: 18px; }\n.mlwf-root .dialog-footnote{ margin: 13px 0 0; color: var(--dsw-alias-label-tertiary); font-size: 10.5px; line-height: 1.45; }\n.mlwf-root .toast{\n      position: fixed;\n      bottom: 24px;\n      left: 50%;\n      z-index: 90;\n      max-width: min(520px, calc(100vw - 32px));\n      padding: 10px 14px;\n      border: 1px solid var(--dsw-alias-border-l2);\n      border-radius: 11px;\n      background: var(--dsw-alias-bg-overlay);\n      color: var(--dsw-alias-label-primary);\n      font-size: 12px;\n      line-height: 1.45;\n      box-shadow: var(--shadow-pop);\n      opacity: 0;\n      pointer-events: none;\n      transform: translate(-50%, 10px);\n      transition: opacity 0.16s ease, transform 0.16s ease;\n    }\n.mlwf-root .toast.is-visible{ opacity: 1; transform: translate(-50%, 0); }\n@media (hover: hover){.mlwf-root .control-btn:hover, .mlwf-root .icon-btn:hover, .mlwf-root .concept-btn:hover:not(.is-active){ background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); }\n.mlwf-root .btn-primary:hover:not([disabled]){ filter: brightness(0.96); }\n.mlwf-root .btn-gate:hover:not([disabled]){ border-color: color-mix(in srgb, var(--warn) 40%, transparent); background: color-mix(in srgb, var(--warn) 16%, transparent); }\n.mlwf-root .btn-secondary:hover:not([disabled]), .mlwf-root .btn-ghost:hover:not([disabled]){ background: var(--dsw-alias-bg-overlay); }\n.mlwf-root .workflow-card:hover{ border-color: var(--dsw-alias-border-l2); }}\n@media (prefers-reduced-motion: reduce){.mlwf-root *, .mlwf-root *::before, .mlwf-root *::after{ scroll-behavior: auto !important; transition-duration: 0.01ms !important; animation-duration: 0.01ms !important; animation-iteration-count: 1 !important; }}\n.mlwf-root .side-head{\n      display: flex;\n      flex-direction: column;\n      align-items: stretch;\n      justify-content: flex-start;\n      gap: 0;\n      height: auto;\n      padding: 0;\n      border-bottom: 0;\n    }\n.mlwf-root .side-tab-row{\n      display: flex;\n      align-items: center;\n      justify-content: space-between;\n      gap: 8px;\n      height: 51px;\n      padding: 0 13px;\n    }\n.mlwf-root .side-modes{\n      display: grid;\n      grid-template-columns: repeat(3, minmax(0, 1fr));\n      gap: 3px;\n      padding: 1px 9px 8px;\n      border-bottom: 1px solid var(--dsw-alias-border-l1);\n    }\n.mlwf-root .mode-btn{\n      display: inline-flex;\n      align-items: center;\n      justify-content: center;\n      gap: 5px;\n      min-width: 0;\n      padding: 6px 5px;\n      border: 1px solid transparent;\n      border-radius: 8px;\n      background: transparent;\n      color: var(--dsw-alias-label-secondary);\n      font: inherit;\n      font-size: 11px;\n      font-weight: 600;\n      line-height: 1.3;\n      white-space: nowrap;\n      cursor: pointer;\n    }\n.mlwf-root .mode-btn > .icon{ color: currentColor; }\n.mlwf-root .mode-btn:hover:not(.is-active){ background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); }\n.mlwf-root .mode-btn.is-active{\n      border-color: var(--dsw-alias-border-l1);\n      background: var(--dsw-alias-bg-layer-1);\n      color: var(--dsw-alias-label-primary);\n      box-shadow: 0 1px 2px rgba(0, 0, 0, 0.08);\n    }\n.mlwf-root .mode-btn .tab-count{ min-width: 15px; height: 15px; padding: 0 4px; font-size: 9.5px; }\n.mlwf-root .work-item{\n      display: flex;\n      align-items: center;\n      gap: 9px;\n      width: 100%;\n      padding: 10px 11px;\n      border: 1px solid var(--dsw-alias-border-l1);\n      border-radius: 12px;\n      background: var(--dsw-alias-bg-layer-1);\n      color: var(--dsw-alias-label-primary);\n      font: inherit;\n      text-align: left;\n      cursor: pointer;\n    }\n.mlwf-root .work-item:hover{ border-color: var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-layer-2); }\n.mlwf-root .work-item-main{ display: flex; flex: 1; flex-direction: column; gap: 3px; min-width: 0; }\n.mlwf-root .work-item-title{ color: var(--dsw-alias-label-primary); font-size: 12.5px; font-weight: 600; line-height: 1.4; overflow-wrap: anywhere; }\n.mlwf-root .work-item-meta{ color: var(--dsw-alias-label-secondary); font-size: 10.5px; line-height: 1.4; }\n.mlwf-root .work-item-meta .warn-text{ color: var(--warn); }\n.mlwf-root .work-item-chevron{ flex: 0 0 auto; color: var(--dsw-alias-label-tertiary); }\n.mlwf-root .all-methods{\n      display: inline-flex;\n      align-items: center;\n      align-self: flex-start;\n      gap: 5px;\n      margin-top: 2px;\n      padding: 0;\n      border: 0;\n      background: transparent;\n      color: var(--dsw-alias-label-secondary);\n      font: inherit;\n      font-size: 11.5px;\n      line-height: 1.4;\n      cursor: pointer;\n    }\n.mlwf-root .all-methods:hover{ color: var(--dsw-alias-label-primary); }\n.mlwf-root .rail-card-kicker{ display: flex; align-items: center; gap: 5px; }\n.mlwf-root .rail-card-title{ margin: 2px 0 0; font-size: 14px; outline-offset: 3px; }\n.mlwf-root .rail-legend{\n      display: flex;\n      flex-wrap: wrap;\n      gap: 7px 11px;\n      margin-top: 13px;\n      color: var(--dsw-alias-label-tertiary);\n      font-size: 10px;\n      line-height: 1.4;\n    }\n.mlwf-root .rail-legend span{ display: inline-flex; align-items: center; gap: 4px; }\n.mlwf-root .rail-legend .icon{ color: var(--dsw-alias-label-secondary); }\n.mlwf-root .rail-legend .lg-gate .icon{ color: var(--warn); }\n.mlwf-root .focus-claim{\n      margin-top: 12px;\n      padding: 9px 10px;\n      border: 1px solid var(--dsw-alias-border-l1);\n      border-radius: 10px;\n      background: var(--dsw-alias-bg-layer-2);\n    }\n.mlwf-root .focus-claim-label{\n      color: var(--dsw-alias-label-secondary);\n      font-size: 10px;\n      font-weight: 650;\n      letter-spacing: 0.08em;\n      line-height: 1.4;\n      text-transform: uppercase;\n    }\n.mlwf-root .focus-claim-text{\n      margin-top: 3px;\n      color: var(--dsw-alias-label-secondary);\n      font-size: 11.5px;\n      line-height: 1.5;\n    }\n.mlwf-root .focus-claim-text .mono{ color: var(--dsw-alias-label-primary); }\n.mlwf-root .rail-card-change{ margin-top: 3px; color: var(--dsw-alias-label-secondary); font-size: 11px; line-height: 1.4; }\n.mlwf-root .version-trail{\n      margin-top: 12px;\n      padding: 9px 10px;\n      border: 1px solid var(--dsw-alias-border-l1);\n      border-radius: 11px;\n      background: var(--dsw-alias-bg-layer-2);\n    }\n.mlwf-root .version-trail-row{ display: flex; align-items: stretch; gap: 6px; }\n.mlwf-root .version-item{\n      display: flex;\n      flex: 1 1 0;\n      flex-direction: column;\n      align-items: flex-start;\n      gap: 2px;\n      min-width: 0;\n      padding: 5px 7px;\n      border: 1px solid var(--dsw-alias-border-l1);\n      border-radius: 6px;\n      background: var(--dsw-alias-bg-layer-1);\n      color: var(--dsw-alias-label-secondary);\n      font-size: 10px;\n      line-height: 1.45;\n      white-space: normal;\n    }\n.mlwf-root .version-item .mono{ color: var(--dsw-alias-label-primary); font-weight: 600; }\n.mlwf-root .version-state{ display: inline-flex; align-items: center; gap: 5px; }\n.mlwf-root .version-summary{ color: var(--dsw-alias-label-secondary); font-size: 10px; line-height: 1.4; }\n.mlwf-root .version-item.is-current{ border-color: color-mix(in srgb, var(--success) 26%, var(--dsw-alias-border-l1)); }\n.mlwf-root .version-item.is-active{\n      border-color: color-mix(in srgb, var(--warn) 30%, var(--dsw-alias-border-l1));\n      background: color-mix(in srgb, var(--warn-bg) 50%, var(--dsw-alias-bg-layer-1));\n      color: var(--dsw-alias-label-primary);\n    }\n.mlwf-root .version-arrow{ display: inline-flex; align-items: center; align-self: center; color: var(--dsw-alias-label-tertiary); }\n.mlwf-root .version-trail .text-btn{ margin-top: 7px; }\n.mlwf-root .object-icon.change{ color: var(--warn); background: var(--warn-bg); border-color: color-mix(in srgb, var(--warn) 24%, transparent); }\n.mlwf-root .stage-item{ min-height: 38px; }\n.mlwf-root .stage-markers{ display: flex; flex-wrap: wrap; gap: 4px; margin-top: 5px; }\n.mlwf-root .stage-marker{\n      display: inline-flex;\n      align-items: center;\n      gap: 3px;\n      padding: 1px 5px;\n      border: 1px solid var(--dsw-alias-border-l1);\n      border-radius: 5px;\n      background: var(--dsw-alias-bg-layer-2);\n      color: var(--dsw-alias-label-secondary);\n      font-size: 9.5px;\n      line-height: 1.45;\n    }\n.mlwf-root .stage-marker .icon{ color: var(--dsw-alias-label-secondary); }\n.mlwf-root .stage-marker.gate .icon{ color: var(--warn); }\n.mlwf-root .stage-marker.request .icon{ color: var(--info); }\n.mlwf-root .mini-rail{\n      display: flex;\n      align-items: center;\n      margin: 13px 11px 0;\n      padding: 0;\n      list-style: none;\n    }\n.mlwf-root .mini-rail-step{\n      display: inline-flex;\n      align-items: center;\n      gap: 6px;\n      min-width: 0;\n      color: var(--dsw-alias-label-tertiary);\n      font-size: 10.5px;\n      font-weight: 550;\n      line-height: 1.35;\n      white-space: nowrap;\n    }\n.mlwf-root .mini-dot{\n      display: grid;\n      flex: 0 0 auto;\n      place-items: center;\n      width: 18px;\n      height: 18px;\n      border: 1px solid var(--dsw-alias-border-l2);\n      border-radius: 50%;\n      background: var(--dsw-alias-bg-layer-2);\n      color: var(--dsw-alias-label-tertiary);\n    }\n.mlwf-root .mini-rail-step.done{ color: var(--dsw-alias-label-secondary); }\n.mlwf-root .mini-rail-step.done .mini-dot{ border-color: color-mix(in srgb, var(--success) 40%, transparent); background: var(--success-bg); color: var(--success); }\n.mlwf-root .mini-rail-step.current{ color: var(--dsw-alias-label-primary); font-weight: 600; }\n.mlwf-root .mini-rail-step.current .mini-dot{ border-color: color-mix(in srgb, var(--warn) 60%, transparent); background: var(--warn-bg); color: var(--warn); }\n.mlwf-root .mini-rail-step.working .mini-dot{ border-color: color-mix(in srgb, var(--info) 45%, transparent); background: var(--info-bg); color: var(--info); }\n.mlwf-root .mini-rail-connector{ flex: 1; min-width: 10px; height: 1px; margin: 0 7px; background: var(--dsw-alias-border-l2); }\n.mlwf-root .guardrail > [aria-hidden=\"true\"]{ color: var(--warn); }\n@media (max-width: 600px){.mlwf-root .mini-rail{ flex-wrap: wrap; gap: 6px 0; }\n.mlwf-root .mini-rail-connector{ display: none; }\n.mlwf-root .mini-rail-step{ width: 100%; }}\n\n.mlwf-root.mlwf-tab {\n  display: flex;\n  flex-direction: column;\n  height: 100%;\n  min-height: 0;\n  background: var(--dsw-specific-sidebar-fill);\n  color: var(--dsw-alias-label-primary);\n}\n.mlwf-root.mlwf-tab > .side-head { flex: 0 0 auto; }\n.mlwf-root.mlwf-tab > .side-scroll {\n  flex: 1 1 auto;\n  min-height: 0;\n  max-height: none;\n}\n.mlwf-root .mlwf-tab-row {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 8px;\n  min-height: 46px;\n  padding: 10px 13px 6px;\n}\n.mlwf-root .mlwf-tab-repo {\n  display: flex;\n  align-items: center;\n  gap: 6px;\n  min-width: 0;\n  color: var(--dsw-alias-label-secondary);\n  font-size: 11px;\n}\n.mlwf-root .mlwf-tab-repo strong {\n  min-width: 0;\n  overflow: hidden;\n  color: var(--dsw-alias-label-primary);\n  font-weight: 600;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n}\n.mlwf-root .mlwf-head-actions {\n  display: flex;\n  flex: none;\n  align-items: center;\n  gap: 1px;\n}\n.mlwf-root .mlwf-empty-state {\n  display: flex;\n  flex-direction: column;\n  align-items: flex-start;\n  gap: 8px;\n  padding: 22px 4px;\n}\n.mlwf-root .mlwf-empty-state .kicker {\n  margin-bottom: 2px;\n  color: var(--dsw-alias-label-secondary);\n  font-size: 10.5px;\n  font-weight: 650;\n  letter-spacing: 0.08em;\n  text-transform: uppercase;\n}\n.mlwf-root .mlwf-empty-title {\n  margin: 0;\n  color: var(--dsw-alias-label-primary);\n  font-size: 18px;\n  font-weight: 600;\n  letter-spacing: -0.015em;\n  line-height: 1.25;\n}\n.mlwf-root .mlwf-empty-copy {\n  max-width: 34em;\n  margin: 0;\n  color: var(--dsw-alias-label-secondary);\n  font-size: 12px;\n  line-height: 1.55;\n}\n.mlwf-root .mlwf-diagnostic {\n  max-width: 100%;\n  margin: 0;\n  padding: 8px 10px;\n  overflow: auto;\n  border: 1px solid var(--dsw-alias-border-l1);\n  border-radius: 8px;\n  background: var(--dsw-alias-bg-layer-2);\n  color: var(--dsw-alias-label-secondary);\n  font-family: var(--mono);\n  font-size: 10.5px;\n  line-height: 1.45;\n  white-space: pre-wrap;\n  overflow-wrap: anywhere;\n}\n.mlwf-root .mlwf-feedback {\n  margin: 8px 0 0;\n  color: var(--dsw-alias-label-secondary);\n  font-size: 11.5px;\n  line-height: 1.45;\n}\n.mlwf-root .mlwf-feedback.error { color: var(--error); }\n.mlwf-root .mlwf-feedback-wrap {\n  flex: 0 0 auto;\n  padding: 0 14px 12px;\n}\n.mlwf-root .mlwf-feedback-wrap .mlwf-feedback { margin-top: 0; }\n.mlwf-root .mlwf-work-list {\n  display: flex;\n  flex-direction: column;\n  gap: 8px;\n}\n.mlwf-root .mlwf-loading { margin-top: 0; }\n.mlwf-root .mlwf-loading .spinner { animation: mlwf-spin 0.9s linear infinite; }\n.mlwf-root dialog.dialog {\n  position: fixed;\n  inset: 0;\n  margin: auto;\n}\n.mlwf-root dialog.dialog::backdrop {\n  background: rgba(4, 6, 10, 0.62);\n  backdrop-filter: blur(3px);\n}\n"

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
      return {
        verdict: chosen.verdict,
        reviewer: chosen.reviewer,
        reviewedAt: chosen.reviewed_at ?? null,
        round: versionReview?.round ?? null,
        note: versionReview?.note ?? null,
        notes: versionReview?.note ? [versionReview.note] : [],
        source: versionReview !== null ? 'version' : 'change',
        versionRecorded: versionReview !== null,
        headerRecorded: headerReview !== null,
        gateReady: chosen.verdict === 'ready' && headerReview?.verdict === 'ready',
      }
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
      return ''
    }

    function chatFileAddress(sessionId, path) {
      const normalized = String(path ?? '').replace(/\\/g, '/').replace(/^(?:\.\/)+/, '')
      const encoded = normalized.split('/').map((segment) =>
        encodeURIComponent(segment).replace(/%3A/gi, ':'),
      ).join('/')
      return `dsh-resource://file/session/${encodeURIComponent(sessionId)}/${encoded}`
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

    function ChatStyles() {
      return h('style', null, CHAT_STYLES)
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
      const approved = version.state === 'approved'
      return chatBadge(
        approved ? 'success' : 'idle',
        approved ? 'check' : 'dot',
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
        return h(
          React.Fragment,
          null,
          chatBadge('success', 'check', 'Pre-approval review recorded'),
          chatBadge('warn', 'clock', 'Change review summary not ready'),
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
        name = 'Pre-approval review recorded'
        detail = review.headerRecorded
          ? `${versionId} · Change review summary is not ready`
          : `${versionId} · Change review summary not yet recorded`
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

    function ChatGateActions({
      change,
      request = null,
      includeReview = true,
      busy = false,
      onApprove,
      onOpenReview,
      onAskRevise,
      onAskImplement,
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
      return h('div', { className: 'actions' }, parts)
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
    }) {
      const state = change.state
      const approved = state === 'approved'
      const pending = state === 'pending-gate'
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
          ? change.review.headerRecorded
            ? `The ${versionId} version review is recorded, but the change record's pre-approval review summary does not record a ready verdict.`
            : `The ${versionId} version review is recorded, but the change record's pre-approval review summary is not yet recorded.`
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
            { className: 'gate-icon' + (approved ? ' success' : '') },
            h(ChatIcon, { name: approved ? 'check' : pending ? 'shield' : 'clock', size: 17 }),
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
        return `Approval sent for ${version}. The agent will record the gate and begin method implementation.`
      }
      if (kind === 'approve-only') {
        return `Approval sent for ${version}. The agent will record the gate without starting method implementation.`
      }
      if (kind === 'revise') {
        return `Revision request sent for ${change.id}. The agent will prepare the next candidate version.`
      }
      return `Implementation request sent for ${version}. The agent will update the records.`
    }

    function useChatActions(sessionId, sendPrompt) {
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
        try {
          await sendPrompt(chatPrompt(kind, change))
          chatSetRequest(sessionId, change, kind)
          setFeedback({ tone: 'success', text: chatFeedbackText(kind, change) })
          if (options.closeDialog === true) setDialog(null)
          return true
        } catch {
          setFeedback({
            tone: 'error',
            text: 'Could not send the request. Nothing was changed.',
          })
          return false
        } finally {
          chatRequestLocks.delete(lockKey)
          setBusy(false)
        }
      }, [busy, sendPrompt, sessionId])
      const approve = useCallback((kind, change) => {
        if (busy || chatRequestFor(sessionId, change) !== null) return
        setFeedback(null)
        setDialog({ kind, change })
      }, [busy, sessionId])
      const cancel = useCallback(() => {
        if (!busy) setDialog(null)
      }, [busy])
      const confirm = useCallback(async () => {
        if (dialog === null) return
        await perform(
          dialog.kind === 'implement' ? 'approve-implement' : 'approve-only',
          dialog.change,
          { closeDialog: true },
        )
      }, [dialog, perform])
      const askRevise = useCallback((change) => {
        void perform('revise', change)
      }, [perform])
      const askImplement = useCallback((change) => {
        void perform('implement', change)
      }, [perform])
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
        ? `This sends your approval of ${change.id} ${version} to the agent and asks it to start method implementation.`
        : `This sends your approval of ${change.id} ${version} to the agent without starting method implementation.`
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
          'The agent records the gate; this view updates from the records.',
        ),
      )
    }

    function ChatStageNext({
      change,
      request = null,
      busy,
      onApprove,
      onOpenReview,
      onAskRevise,
      onAskImplement,
    }) {
      const version = change.activeVersion.id
      const implementRequested = change.state === 'approved' && request !== null &&
        (request.kind === 'approve-implement' || request.kind === 'implement')
      let copy = `The ${version} pre-approval review is complete with no blocking findings. Approve the method change and begin method implementation, or approve only to pause the start.`
      if (change.state === 'review-pending') {
        copy = change.review
          ? change.review.headerRecorded
            ? 'The version review is recorded, but the change record\'s pre-approval review summary does not record a ready verdict.'
            : 'The version review is recorded, but the change record\'s pre-approval review summary is not yet recorded.'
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
        }),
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
      const { sessionId, t, useTabInfo, openFull, openFile, sendPrompt } = props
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
      const actions = useChatActions(sessionId, sendPrompt)
      const dialogRequest = useChatRequest(sessionId, actions.dialog?.change ?? null)
      const panelId = useId()
      const focusTitleRef = useRef(null)
      const detailTitleRef = useRef(null)
      const previousSessionRef = useRef(sessionId)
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
        actions.clearFeedback()
        setOpenError(null)
      }, [signature, actions.clearFeedback])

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
        if (data?.pageRepository === 'unregistered') {
          setOpenError(
            'This session\'s repository is not a registered DSH workspace, so the full page cannot open it.',
          )
          return
        }
        try {
          openFull(data?.workspaceId ?? null, tabInfo?.sidebar?.fullscreen === true)
          setOpenError(null)
        } catch {
          setOpenError('Could not open the full Method workflows page.')
        }
      }, [
        openFull,
        tabInfo?.sidebar?.fullscreen,
        data?.pageRepository,
        data?.workspaceId,
      ])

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
          copy: 'No versioned method changes are waiting for approval or implementation. Later gates are in the full Method workflows page.',
          actionLabel: 'Open the full Method workflows page',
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
            onOpenManifest: () => openSource(selected.manifestPath),
          })
        }
      } else if (mode === 'focus') {
        body = h(ChatEmptyState, {
          title: 'No versioned change in focus',
          copy: 'Open the full Method workflows page to inspect every recorded change.',
          actionLabel: 'Open the full Method workflows page',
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
        })
      }

      const repository = data?.repository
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
            { className: 'mlwf-tab-row' },
            h(
              'div',
              { className: 'mlwf-tab-repo', title: repository || 'Workflow' },
              h(ChatIcon, { name: 'grid', size: 12 }),
              h('strong', { title: repository || 'Workflow' }, repository || 'Workflow'),
            ),
            h(
              'div',
              { className: 'mlwf-head-actions' },
              chatIconButton('Refresh workflow records', {
                icon: 'refresh',
                onClick: () => {
                  void refresh()
                },
              }),
              chatIconButton('Open the full Method workflows page', {
                icon: 'external',
                disabled: data === null,
                onClick: openWorkflow,
              }),
            ),
          ),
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
          ? h(ChatApprovalDialog, {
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
      const { data: workflowData } = useChatWorkflow(sessionId, { live: false })
      const data = workflowData !== null && workflowData.sessionId === sessionId
        ? workflowData
        : null
      const actions = useChatActions(sessionId, sendPrompt)
      const [shownKey, setShownKey] = useState(null)
      const [openError, setOpenError] = useState(null)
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
        actions.clearFeedback()
        setOpenError(null)
      }, [key, actions.clearFeedback])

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
          title = 'Review summary not ready'
          copy = change.review.headerRecorded
            ? `The ${versionId} version review is recorded, but the change record's pre-approval review summary does not record a ready verdict.`
            : `The ${versionId} version review is recorded, but the change record's pre-approval review summary is not yet recorded.`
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
            }),
          ),
          feedback ? h(ChatFeedback, { feedback }) : null,
        ),
        actions.dialog && request === null
          ? h(ChatApprovalDialog, {
              dialog: actions.dialog,
              busy: actions.busy,
              feedback: actions.feedback,
              onCancel: actions.cancel,
              onConfirm: actions.confirm,
            })
          : null,
      )
    }

    function WorkflowIcon({ size = 16 }) {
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
        },
        h('circle', { cx: 5, cy: 6, r: 2 }),
        h('path', { d: 'M7 6h4a2 2 0 0 1 2 2v4a2 2 0 0 0 2 2h4' }),
        h('circle', { cx: 5, cy: 12, r: 2 }),
        h('path', { d: 'M7 12h4a2 2 0 0 1 2 2' }),
        h('circle', { cx: 5, cy: 18, r: 2 }),
        h('path', { d: 'M7 18h9' }),
      )
    }

    return {
      inject: [
        'slots',
        'locale',
        'sessions',
        'layout',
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
        ctx.slots.inject('main', () =>
          ctx.slots.register(
            {
              name: 'main',
              key: PANEL_ID,
              locale: NS,
            },
            WorkflowPage,
          ),
        )
        ctx.slots.inject('sidebar.panellist', () =>
          ctx.slots.register(
            {
              name: 'sidebar.panellist',
              id: PANEL_ID,
              order: 15,
              locale: NS,
              label: () => t('panel.label'),
            },
            WorkflowIcon,
          ),
        )
        ctx.slots.inject('sidebar.right.pane.tab', () =>
          ctx.slots.register(
            {
              name: 'sidebar.right.pane.tab',
              key: CHAT_TAB_ID,
              locale: NS,
              inject: (sessionId) => ({
                sessionId,
                openFull: (workspaceId, closeSidebar = false) => {
                  chatRequestWorkspace(workspaceId)
                  ctx.layout.selectPanel(PANEL_ID)
                  if (closeSidebar) ctx.layout.closeRightbar()
                },
                openFile: (path) => {
                  ctx.sidebarRight.openResource(chatFileAddress(sessionId, path))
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
