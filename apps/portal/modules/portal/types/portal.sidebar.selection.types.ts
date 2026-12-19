export interface PortalSidebarPageSelectionController {
  readonly announcement: string;
  readonly clearSelection: () => void;
  readonly isActive: boolean;
  readonly selectedIds: ReadonlySet<string>;
  /** Starts with these pages already picked. */
  readonly start: (pageIds?: readonly string[]) => void;
  readonly stop: () => void;
  readonly toggle: (pageId: string) => void;
}

export interface PortalPageBatchOutcome {
  readonly failedIds: readonly string[];
  readonly succeededIds: readonly string[];
}

export type PortalSidebarSelectionOutcomeKind = 'partial' | 'success';

export interface PortalSidebarSelectionOutcomeSummary {
  readonly failedCount: number;
  readonly kind: PortalSidebarSelectionOutcomeKind;
  readonly succeededCount: number;
}
