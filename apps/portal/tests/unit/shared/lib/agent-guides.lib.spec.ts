import { describe, expect, it } from 'bun:test';
import { findAgentGuides, splitAgentGuides } from '@/shared/lib/agent-guides.lib';

const WRITING = { id: 'writing', summary: 'Cómo escribir documentos', title: 'Redacción' };
const REVIEW = { id: 'review', summary: 'What to check before merging', title: 'Code review' };
const OPTIONS = [WRITING, REVIEW];

describe('splitAgentGuides', () => {
  it('keeps the order in which the guides were chosen', () => {
    expect(splitAgentGuides(OPTIONS, ['review', 'writing']).chosen).toEqual([
      { guide: REVIEW, id: 'review' },
      { guide: WRITING, id: 'writing' },
    ]);
  });

  it('offers only what is not chosen, and keeps a chosen guide that is no longer available', () => {
    expect(splitAgentGuides(OPTIONS, ['writing', 'deleted'])).toEqual({
      chosen: [
        { guide: WRITING, id: 'writing' },
        { guide: null, id: 'deleted' },
      ],
      offered: [REVIEW],
    });
  });
});

describe('findAgentGuides', () => {
  it('offers everything while nothing is written', () => {
    expect(findAgentGuides(OPTIONS, '  ')).toEqual(OPTIONS);
  });

  it('looks in the title and the summary, without minding case or accents', () => {
    expect(findAgentGuides(OPTIONS, 'REDACCION')).toEqual([WRITING]);
    expect(findAgentGuides(OPTIONS, 'merging')).toEqual([REVIEW]);
  });

  it('asks for every word, in any order', () => {
    expect(findAgentGuides(OPTIONS, 'check code')).toEqual([REVIEW]);
    expect(findAgentGuides(OPTIONS, 'code escribir')).toEqual([]);
  });
});
