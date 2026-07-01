import { describe, it, expect, vi } from "vitest";
import { resolveGridRowIndex, refreshRowHighlight } from "../rowHighlightSync";

const makeApi = ({ nodesById = {}, nodesByIndex = {} } = {}) => ({
  getRowNode: vi.fn((id) => nodesById[id] ?? undefined),
  getDisplayedRowAtIndex: vi.fn((index) => nodesByIndex[index] ?? undefined),
  redrawRows: vi.fn(),
  ensureNodeVisible: vi.fn(),
});

describe("resolveGridRowIndex", () => {
  it("returns the grid rowIndex for a rendered row id", () => {
    const api = makeApi({ nodesById: { "row-1": { rowIndex: 4 } } });
    expect(resolveGridRowIndex(api, "row-1", 9)).toBe(4);
  });

  it("falls back to the local index when the row is not in the grid", () => {
    const api = makeApi();
    expect(resolveGridRowIndex(api, "not-rendered", 7)).toBe(7);
  });

  it("falls back when the api or row id is missing", () => {
    expect(resolveGridRowIndex(undefined, "row-1", 3)).toBe(3);
    const api = makeApi({ nodesById: { "row-1": { rowIndex: 4 } } });
    expect(resolveGridRowIndex(api, null, 3)).toBe(3);
    expect(api.getRowNode).not.toHaveBeenCalled();
  });
});

describe("refreshRowHighlight", () => {
  it("redraws both the previous and the target row and scrolls to the target", () => {
    const prevNode = { rowIndex: 1 };
    const targetNode = { rowIndex: 2 };
    const api = makeApi({ nodesByIndex: { 1: prevNode, 2: targetNode } });

    refreshRowHighlight(api, 1, 2);

    expect(api.redrawRows).toHaveBeenCalledWith({
      rowNodes: [prevNode, targetNode],
    });
    expect(api.ensureNodeVisible).toHaveBeenCalledWith(targetNode, "middle");
  });

  it("skips rows the grid is not displaying", () => {
    const targetNode = { rowIndex: 0 };
    const api = makeApi({ nodesByIndex: { 0: targetNode } });

    refreshRowHighlight(api, 99, 0);

    expect(api.redrawRows).toHaveBeenCalledWith({ rowNodes: [targetNode] });
  });

  it("does not redraw when neither row is displayed", () => {
    const api = makeApi();
    refreshRowHighlight(api, 50, 51);
    expect(api.redrawRows).not.toHaveBeenCalled();
    expect(api.ensureNodeVisible).not.toHaveBeenCalled();
  });

  it("is a no-op without a grid api", () => {
    expect(() => refreshRowHighlight(undefined, 0, 1)).not.toThrow();
  });

  it("treats index 0 as a valid row index", () => {
    const node = { rowIndex: 0 };
    const api = makeApi({ nodesByIndex: { 0: node } });
    refreshRowHighlight(api, null, 0);
    expect(api.redrawRows).toHaveBeenCalledWith({ rowNodes: [node] });
  });
});
