/* eslint-disable react/prop-types */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render } from "@testing-library/react";
import {
  QueryClient,
  QueryClientProvider,
  useQuery,
} from "@tanstack/react-query";
import AddDataset from "../add-dataset";

// ---------------------------------------------------------------------------
// Regression test for #1072 — "Add to dataset" drawer used a project-agnostic
// React Query cache key ("observationFields"), so the field list from the first
// project visited was served from cache for every other project, producing a
// wrong column mapping. The key must be scoped by the active project id.
// ---------------------------------------------------------------------------

// The active project id comes from the router params (same source the parent
// trace-detail-drawer uses).
let mockParams = {};
vi.mock("react-router", () => ({
  useParams: () => mockParams,
}));

// The observation-span-fields endpoint has no project id in its URL — the
// backend resolves the active project from the request context. Mock it to a
// constant so that only the React Query cache key varies with the project.
vi.mock("src/utils/axios", () => ({
  default: {
    get: vi.fn(() => Promise.resolve({ data: { result: [] } })),
  },
  endpoints: {
    develop: { getDatasetList: () => "/datasets" },
    project: { getObservationSpanField: "/observation-span-fields" },
  },
}));

// This test only cares about the query keys AddDataset registers, so render the
// child dataset forms and icons as no-ops.
vi.mock("../AddExistingDataset", () => ({ default: () => null }));
vi.mock("../AddNewDataset", () => ({ default: () => null }));
vi.mock("../../iconify", () => ({ default: () => null }));

// Spy on useQuery so we can inspect the keys it is called with, while keeping
// the real implementation (and the real QueryClientProvider) working.
vi.mock("@tanstack/react-query", async (importActual) => {
  const actual = await importActual();
  return { ...actual, useQuery: vi.fn(actual.useQuery) };
});

function renderDrawer() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 } },
  });
  return render(
    <QueryClientProvider client={client}>
      <AddDataset actionToDataset handleClose={() => {}} />
    </QueryClientProvider>,
  );
}

function observationFieldsKeys() {
  return useQuery.mock.calls
    .map(([options]) => options?.queryKey)
    .filter((key) => Array.isArray(key) && key[0] === "observationFields");
}

describe("AddDataset — observationFields query key", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockParams = {};
  });

  it("scopes the observationFields query key by the active project id", () => {
    mockParams = { projectId: "proj-A" };
    renderDrawer();

    const keys = observationFieldsKeys();
    expect(keys.length).toBeGreaterThan(0);
    expect(keys.every((key) => key.includes("proj-A"))).toBe(true);
  });

  it("uses a different cache key per project (no cross-project field leak)", () => {
    mockParams = { projectId: "proj-A" };
    renderDrawer();
    mockParams = { projectId: "proj-B" };
    renderDrawer();

    const keys = observationFieldsKeys().map((key) => JSON.stringify(key));
    expect(keys).toContain(JSON.stringify(["observationFields", "proj-A"]));
    expect(keys).toContain(JSON.stringify(["observationFields", "proj-B"]));
  });

  it("falls back to observeId when projectId param is absent", () => {
    mockParams = { observeId: "observe-9" };
    renderDrawer();

    const keys = observationFieldsKeys();
    expect(keys.some((key) => key.includes("observe-9"))).toBe(true);
  });
});
