'use client';

import { useTranslations } from 'next-intl';
import type { ChangeEvent, KeyboardEvent, RefObject } from 'react';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import { getEmojiMenuQuery } from '../../editor/menus/lib/pages.editor.slash-menu.lib';
import { findEmojiCandidates } from '../../editor/text/lib/pages.editor.emoji.lib';
import type { PageEmojiEntry } from '../../editor/text/types/pages.editor.emoji.types';
import {
  PAGE_TITLE_FIELD_BOX_CLASS,
  PAGE_TITLE_FIELD_SIZER_CLASS,
  PAGE_TITLE_FIELD_STACK_CLASS,
  PAGE_TITLE_LINE_BREAKS,
} from '../constants/pages.title.constants';

interface IProps {
  readonly ariaLabel: string;
  readonly className: string;
  readonly disabled: boolean;
  readonly id: string;
  readonly inputRef: RefObject<HTMLTextAreaElement | null>;
  readonly onChange: (title: string) => void;
  readonly onLeave: () => void;
  readonly placeholder: string;
  readonly value: string;
}

export const PagesHeaderEmojiField = ({
  ariaLabel,
  className,
  disabled,
  id,
  inputRef,
  onChange,
  onLeave,
  placeholder,
  value,
}: IProps) => {
  const t = useTranslations('pages.emoji');
  const listboxId = useId();
  const describeEmojiCandidate = (entry: PageEmojiEntry): string => `${entry.character} ${entry.names[0] ?? ''}`;
  const pendingCaretRef = useRef<number | null>(null);
  const [triggerQuery, setTriggerQuery] = useState<string | null>(null);
  const [selectedIndex, setSelectedIndex] = useState(0);

  const candidates = useMemo(() => (triggerQuery === null ? [] : findEmojiCandidates(triggerQuery)), [triggerQuery]);

  useEffect(() => {
    const input = inputRef.current;
    if (input === null || pendingCaretRef.current === null || input.value !== value) return;
    input.setSelectionRange(pendingCaretRef.current, pendingCaretRef.current);
    pendingCaretRef.current = null;
  }, [inputRef, value]);

  const syncTrigger = (input: HTMLTextAreaElement): void => {
    const caret = input.selectionStart ?? input.value.length;
    setTriggerQuery(getEmojiMenuQuery(input.value.slice(0, caret)));
    setSelectedIndex(0);
  };

  const closeTrigger = (): void => {
    setTriggerQuery(null);
    setSelectedIndex(0);
  };

  const chooseEmoji = (character: string): void => {
    const input = inputRef.current;
    if (input === null || triggerQuery === null) return;
    const caret = input.selectionStart ?? value.length;
    const triggerStart = caret - triggerQuery.length - 1;
    if (triggerStart < 0) return;
    pendingCaretRef.current = triggerStart + character.length;
    onChange(`${value.slice(0, triggerStart)}${character}${value.slice(caret)}`);
    closeTrigger();
  };

  const handleChange = (event: ChangeEvent<HTMLTextAreaElement>): void => {
    onChange(event.target.value.replace(PAGE_TITLE_LINE_BREAKS, ' '));
    syncTrigger(event.target);
  };

  const moveSelectedIndex = (direction: 1 | -1): void => {
    if (candidates.length === 0) return;
    setSelectedIndex((previous) => (previous + direction + candidates.length) % candidates.length);
  };

  const chooseHighlightedCandidate = (): void => {
    const candidate = candidates[selectedIndex];
    if (candidate !== undefined) chooseEmoji(candidate.character);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>): void => {
    if (triggerQuery === null) {
      if (event.key !== 'Enter') return;
      event.preventDefault();
      onLeave();
      return;
    }
    switch (event.key) {
      case 'Escape':
        event.preventDefault();
        closeTrigger();
        return;
      case 'ArrowDown':
        event.preventDefault();
        moveSelectedIndex(1);
        return;
      case 'ArrowUp':
        event.preventDefault();
        moveSelectedIndex(-1);
        return;
      case 'Enter':
        event.preventDefault();
        chooseHighlightedCandidate();
        return;
      default:
    }
  };

  const isOpen = triggerQuery !== null;
  const activeCandidate = candidates[selectedIndex];
  const listboxOpen = isOpen && activeCandidate !== undefined;
  const comboboxAttributes = listboxOpen
    ? {
        'aria-activedescendant': `${listboxId}-${selectedIndex}`,
        'aria-controls': listboxId,
        'aria-expanded': true as const,
        role: 'combobox' as const,
      }
    : {};

  return (
    <div className="relative grid grid-cols-1">
      {/* A space after the text keeps the line that a trailing space or an empty title would take. */}
      <div
        aria-hidden="true"
        className={cn(className, PAGE_TITLE_FIELD_STACK_CLASS, PAGE_TITLE_FIELD_SIZER_CLASS)}
        data-value={`${value || placeholder} `}
      />
      <textarea
        {...comboboxAttributes}
        aria-label={ariaLabel}
        className={cn(className, PAGE_TITLE_FIELD_STACK_CLASS, PAGE_TITLE_FIELD_BOX_CLASS)}
        disabled={disabled}
        id={id}
        onBlur={closeTrigger}
        onChange={handleChange}
        onClick={(event) => syncTrigger(event.currentTarget)}
        onKeyDown={handleKeyDown}
        onKeyUp={(event) => {
          if (triggerQuery !== null) syncTrigger(event.currentTarget);
        }}
        placeholder={placeholder}
        ref={inputRef}
        rows={1}
        value={value}
      />
      {isOpen &&
        (candidates.length === 0 ? (
          <p className="border-border bg-surface text-muted-foreground absolute top-full left-0 z-10 mt-1 border px-3 py-2 text-sm">
            {t('none')}
          </p>
        ) : (
          <div
            aria-label={t('candidates')}
            className="border-border bg-surface absolute top-full left-0 z-10 mt-1 max-h-64 w-64 overflow-y-auto border p-1 shadow-lg"
            id={listboxId}
            role="listbox"
          >
            {candidates.map((candidate, index) => (
              <button
                aria-selected={index === selectedIndex}
                className="hover:bg-muted focus-visible:ring-ring aria-selected:bg-primary/10 aria-selected:text-primary flex min-h-11 w-full items-center gap-2 px-3 text-left text-sm focus-visible:ring-2 focus-visible:outline-none"
                id={`${listboxId}-${index}`}
                key={candidate.character}
                onClick={() => chooseEmoji(candidate.character)}
                onMouseDown={(event) => event.preventDefault()}
                role="option"
                type="button"
              >
                {describeEmojiCandidate(candidate)}
              </button>
            ))}
          </div>
        ))}
    </div>
  );
};
