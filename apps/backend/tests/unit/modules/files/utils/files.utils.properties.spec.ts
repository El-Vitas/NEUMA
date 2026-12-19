import { describe, expect, it } from 'bun:test';
import { assert, constantFrom, integer, oneof, property, string } from 'fast-check';
import { readRequestedByteRange } from '../../../../../src/modules/files/utils/files.utils';

const NUM_RUNS = 1000;
const sizeArbitrary = integer({ max: 5_000_000, min: 0 });
const figureArbitrary = integer({ max: 10_000_000, min: 0 });

describe('readRequestedByteRange, whatever the header and the size', () => {
  it('only ever answers with bytes the file has, from start to end in order', async () => {
    await assert(
      property(
        sizeArbitrary,
        oneof(
          figureArbitrary.chain((from) => figureArbitrary.map((to) => `bytes=${String(from)}-${String(to)}`)),
          figureArbitrary.map((from) => `bytes=${String(from)}-`),
          figureArbitrary.map((count) => `bytes=-${String(count)}`),
        ),
        (size, header) => {
          const range = readRequestedByteRange(header, size);
          if (range.kind !== 'part') return;
          expect(range.start).toBeGreaterThanOrEqual(0);
          expect(range.start).toBeLessThanOrEqual(range.end);
          expect(range.end).toBeLessThan(size);
        },
      ),
      { numRuns: NUM_RUNS },
    );
  });

  it('answers a header that is not a single byte range as if none was sent', async () => {
    await assert(
      property(
        sizeArbitrary,
        oneof(
          string().filter((text) => !/^bytes=\d*-\d*$/.test(text)),
          constantFrom('bytes=0-1,5-9', 'items=0-5', 'bytes=a-b', 'bytes=1-2-3'),
        ),
        (size, header) => {
          expect(readRequestedByteRange(header, size)).toEqual({ kind: 'whole' });
        },
      ),
      { numRuns: NUM_RUNS },
    );
  });

  it('never answers a part of an empty file', async () => {
    await assert(
      property(figureArbitrary, figureArbitrary, (from, to) => {
        expect(readRequestedByteRange(`bytes=${String(from)}-${String(to)}`, 0).kind).not.toBe('part');
      }),
    );
  });

  it('a range that starts at or past the end is never answered with bytes', async () => {
    await assert(
      property(sizeArbitrary, figureArbitrary, (size, extra) => {
        expect(readRequestedByteRange(`bytes=${String(size + extra)}-`, size).kind).toBe('unsatisfiable');
      }),
      { numRuns: NUM_RUNS },
    );
  });
});
