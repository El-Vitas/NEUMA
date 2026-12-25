import { PAGE_PROPOSAL_DECISION, PAGE_PROPOSAL_STATUS } from '@neuma/shared';

export const PAGE_PROPOSAL_STATUS_LABEL_KEY = {
  [PAGE_PROPOSAL_STATUS.applied]: 'statusApplied',
  [PAGE_PROPOSAL_STATUS.changesRequested]: 'statusChangesRequested',
  [PAGE_PROPOSAL_STATUS.draft]: 'statusDraft',
  [PAGE_PROPOSAL_STATUS.open]: 'statusOpen',
  [PAGE_PROPOSAL_STATUS.rejected]: 'statusRejected',
} as const;

export const PAGE_PROPOSAL_DECISION_LABEL_KEY = {
  [PAGE_PROPOSAL_DECISION.approved]: 'answeredApproved',
  [PAGE_PROPOSAL_DECISION.changesRequested]: 'answeredChangesRequested',
  [PAGE_PROPOSAL_DECISION.rejected]: 'answeredRejected',
} as const;

export const PAGE_PROPOSAL_CHANGE_LABEL_KEY = {
  added: 'changeAdded',
  changed: 'changeChanged',
  moved: 'changeMoved',
  removed: 'changeRemoved',
} as const;

export const PAGE_PROPOSAL_EMPTY_VALUE = '—';
