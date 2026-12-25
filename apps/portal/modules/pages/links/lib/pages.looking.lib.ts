import { foldAccentsAndCase } from '@/shared/lib/text.fold.lib';

export const foldPageLookingText = (text: string): string => {
  let folded = '';
  for (const unit of text.split('')) folded += foldAccentsAndCase(unit);
  return folded;
};
