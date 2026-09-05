import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { canAccessAdmin, isAdmin } from "@/lib/rules";

const user = (partial: { role?: string; status?: string }) => ({
  role: "user",
  status: "active",
  ...partial,
});

describe("authorization", () => {
  it("keeps members out of admin", () => {
    assert.equal(isAdmin(user({ role: "user" })), false);
    assert.equal(canAccessAdmin(user({ role: "user" })), false);
  });

  it("allows active admins only", () => {
    assert.equal(canAccessAdmin(user({ role: "admin" })), true);
    assert.equal(canAccessAdmin(user({ role: "admin", status: "suspended" })), false);
    assert.equal(canAccessAdmin(null), false);
  });
});
