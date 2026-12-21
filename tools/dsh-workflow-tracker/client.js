window.__ModuleLoader__.load({
  id: '@local/mlproject-workflow-tracker',
  factory(require) {
    const React = require('react')
    const { useCallback, useEffect, useMemo, useRef, useState } = React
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
      const [selectedWorkspaceId, setSelectedWorkspaceId] = useState(null)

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
      const workspaceIdRef = useRef(null)

      useEffect(() => {
        mountedRef.current = true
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
      inject: ['slots', 'locale'],
      apply(ctx) {
        ctx.effect(
          () => ctx.locale.register(NS, { en }),
          'mlproject-workflows: locale dictionary',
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
      },
    }
  },
})
