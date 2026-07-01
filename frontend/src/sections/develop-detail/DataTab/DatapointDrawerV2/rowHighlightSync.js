// Helpers that keep the data table's `active-row` highlight in sync with the
// datapoint shown in the drawer while navigating with Prev/Next (or J/K).
//
// The highlight contract (see `getRowClass` in DevelopDataV2) is that
// `datapoint.index` in the drawer store equals the grid `node.rowIndex` of
// the row being shown. Two things are needed on every navigation:
//
// 1. Store the target row's actual grid rowIndex (resolved from its row id),
//    not the drawer's local array index — the two diverge once navigation
//    fetches rows the grid has not rendered.
// 2. Redraw the affected rows. AG Grid re-evaluates `getRowClass` only when
//    a row is redrawn, and it never removes a previously applied row class
//    otherwise — without an explicit redraw the highlight stays stuck on the
//    originally clicked row.

/**
 * Resolve the grid rowIndex for a row id, falling back to the drawer's local
 * index when the row is not (or no longer) rendered by the grid.
 */
export const resolveGridRowIndex = (api, rowId, fallbackIndex) => {
  if (!api || rowId === null || rowId === undefined) return fallbackIndex;
  const node = api.getRowNode(String(rowId));
  return node?.rowIndex ?? fallbackIndex;
};

/**
 * Redraw the previously highlighted row and the newly targeted row so the
 * `active-row` class moves with the drawer, and scroll the target into view.
 */
export const refreshRowHighlight = (api, previousIndex, targetIndex) => {
  if (!api) return;
  const rowNodes = [previousIndex, targetIndex]
    .filter((index) => index !== null && index !== undefined)
    .map((index) => api.getDisplayedRowAtIndex(index))
    .filter(Boolean);
  if (rowNodes.length > 0) {
    api.redrawRows({ rowNodes });
  }
  const targetNode =
    targetIndex !== null && targetIndex !== undefined
      ? api.getDisplayedRowAtIndex(targetIndex)
      : null;
  if (targetNode) {
    api.ensureNodeVisible(targetNode, "middle");
  }
};
