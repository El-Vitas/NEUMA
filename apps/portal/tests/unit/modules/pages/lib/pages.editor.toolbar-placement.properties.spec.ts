import { describe, expect, it } from 'bun:test';
import { assert, integer, property } from 'fast-check';
import {
  SELECTION_TOOLBAR_HORIZONTAL_MARGIN_PX,
  SELECTION_TOOLBAR_VERTICAL_GAP_PX,
} from '@/modules/pages/editor/constants/pages.editor.constants';
import { computeSelectionToolbarPlacement } from '@/modules/pages/editor/lib/pages.editor.lib';

const NUM_RUNS = 500;

const surfaceTopArbitrary = integer({ max: 2000, min: -2000 });
const selectionTopArbitrary = integer({ max: 3000, min: -1000 });
const selectionHeightArbitrary = integer({ max: 300, min: 1 });
const selectionLeftArbitrary = integer({ max: 2000, min: 0 });
const toolbarHeightArbitrary = integer({ max: 300, min: 1 });
const toolbarWidthArbitrary = integer({ max: 2000, min: 1 });
const surfaceWidthArbitrary = integer({ max: 2000, min: 0 });

describe('computeSelectionToolbarPlacement, whatever the selection and the surface', () => {
  it('never overlaps the selected text vertically', async () => {
    await assert(
      property(
        surfaceTopArbitrary,
        selectionTopArbitrary,
        selectionHeightArbitrary,
        selectionLeftArbitrary,
        toolbarHeightArbitrary,
        toolbarWidthArbitrary,
        surfaceWidthArbitrary,
        (surfaceTop, selectionTop, selectionHeight, selectionLeft, toolbarHeight, toolbarWidth, surfaceWidth) => {
          const selectionCoords = {
            bottom: selectionTop + selectionHeight,
            left: selectionLeft,
            right: selectionLeft + 100,
            top: selectionTop,
          };
          const placement = computeSelectionToolbarPlacement({
            selectionEndCoords: selectionCoords,
            selectionStartCoords: selectionCoords,
            surfaceRect: { left: 0, top: surfaceTop, width: surfaceWidth },
            toolbarHeight,
            toolbarWidth,
          });

          if (placement.placement === 'above') {
            expect(placement.top + toolbarHeight).toBeLessThanOrEqual(
              selectionTop - surfaceTop - SELECTION_TOOLBAR_VERTICAL_GAP_PX,
            );
            return;
          }
          expect(placement.top).toBeGreaterThanOrEqual(
            selectionCoords.bottom - surfaceTop + SELECTION_TOOLBAR_VERTICAL_GAP_PX,
          );
        },
      ),
      { numRuns: NUM_RUNS },
    );
  });

  it('keeps the toolbar inside the visible top of the viewport when it places it above', async () => {
    await assert(
      property(
        surfaceTopArbitrary,
        selectionTopArbitrary,
        selectionHeightArbitrary,
        toolbarHeightArbitrary,
        (surfaceTop, selectionTop, selectionHeight, toolbarHeight) => {
          const selectionCoords = { bottom: selectionTop + selectionHeight, left: 0, right: 100, top: selectionTop };
          const placement = computeSelectionToolbarPlacement({
            selectionEndCoords: selectionCoords,
            selectionStartCoords: selectionCoords,
            surfaceRect: { left: 0, top: surfaceTop, width: 800 },
            toolbarHeight,
            toolbarWidth: 220,
          });

          if (placement.placement !== 'above') return;
          expect(surfaceTop + placement.top).toBeGreaterThanOrEqual(Math.max(surfaceTop, 0));
        },
      ),
      { numRuns: NUM_RUNS },
    );
  });

  it('keeps the toolbar within the horizontal margins whenever it fits', async () => {
    await assert(
      property(
        selectionLeftArbitrary,
        toolbarWidthArbitrary,
        surfaceWidthArbitrary,
        (selectionLeft, toolbarWidth, surfaceWidth) => {
          const selectionCoords = { bottom: 100, left: selectionLeft, right: selectionLeft + 100, top: 80 };
          const placement = computeSelectionToolbarPlacement({
            selectionEndCoords: selectionCoords,
            selectionStartCoords: selectionCoords,
            surfaceRect: { left: 0, top: 0, width: surfaceWidth },
            toolbarHeight: 44,
            toolbarWidth,
          });

          expect(placement.left).toBeGreaterThanOrEqual(SELECTION_TOOLBAR_HORIZONTAL_MARGIN_PX);
          if (toolbarWidth > surfaceWidth - SELECTION_TOOLBAR_HORIZONTAL_MARGIN_PX * 2) return;
          expect(placement.left + toolbarWidth).toBeLessThanOrEqual(
            surfaceWidth - SELECTION_TOOLBAR_HORIZONTAL_MARGIN_PX,
          );
        },
      ),
      { numRuns: NUM_RUNS },
    );
  });
});
