import { test } from "node:test";
import assert from "node:assert/strict";
import { categoryQueryView } from "../src/lib/category-query-state";

const server = { data: undefined, isPending: true, isError: false };
const success = { data: { data: [{ id: "test", name: "Footwear" }], meta: { totalPages: 2 } }, isPending: false, isError: false };
const failure = { data: undefined, isPending: false, isError: true };
const empty = { data: { data: [], meta: { totalPages: 1 } }, isPending: false, isError: false };

test("server and first browser hydration snapshot match with a warm category cache", () => {
  assert.deepEqual(categoryQueryView(false, server), categoryQueryView(false, success));
  assert.deepEqual(categoryQueryView(false, success), server);
});
test("cached error and empty response cannot change the initial hydration markup", () => {
  assert.deepEqual(categoryQueryView(false, failure), server);
  assert.deepEqual(categoryQueryView(false, empty), server);
});
test("after hydration success, loading, error and empty states remain visible", () => {
  for (const query of [server, success, failure, empty]) {
    assert.deepEqual(categoryQueryView(true, query), query);
  }
  assert.equal(categoryQueryView(true, success).data, success.data);
});
