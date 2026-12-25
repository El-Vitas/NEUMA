import type { PageReviewDecision, PageReviewEventKind, PageVerificationStatus } from '@neuma/shared';
import { BadgeCheck, CircleAlert, ShieldQuestion } from 'lucide-react';

export const PAGE_VERIFICATION_STATUS_ICON: Record<PageVerificationStatus, typeof BadgeCheck> = {
  EXPIRED: CircleAlert,
  UNVERIFIED: ShieldQuestion,
  VERIFIED: BadgeCheck,
};

export const PAGE_VERIFICATION_STATUS_TEXT_CLASS: Record<PageVerificationStatus, string> = {
  EXPIRED: 'text-warning',
  UNVERIFIED: 'text-muted-foreground',
  VERIFIED: 'text-success',
};

export const PAGE_REVIEW_EVENT_LABEL_KEY: Record<PageReviewEventKind, string> = {
  APPROVERS_CHANGED: 'eventChanged',
  APPROVERS_REMOVED: 'eventRemoved',
  VERIFICATION_REMOVED: 'eventSealRemoved',
};

export const PAGE_REVIEW_DECISION_LABEL_KEY: Record<PageReviewDecision, string> = {
  ACCEPTED: 'decisionAccepted',
  PENDING: 'decisionPending',
  REJECTED: 'decisionRejected',
};

export const PAGE_REVIEW_DECISION_TEXT_CLASS: Record<PageReviewDecision, string> = {
  ACCEPTED: 'text-success',
  PENDING: 'text-muted-foreground',
  REJECTED: 'text-destructive',
};

export const PAGE_VERIFICATION_STATUS_LABEL_KEY: Record<PageVerificationStatus, string> = {
  EXPIRED: 'statusExpired',
  UNVERIFIED: 'statusUnverified',
  VERIFIED: 'statusVerified',
};
