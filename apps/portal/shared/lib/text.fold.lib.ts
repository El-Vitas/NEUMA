import { DIACRITIC_MARKS } from '@/shared/constants/text.constants';

/** For matching what somebody types: accents and case do not count. */
export const foldAccentsAndCase = (text: string): string =>
  text.normalize('NFD').replaceAll(DIACRITIC_MARKS, '').toLowerCase();
