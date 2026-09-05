import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { isDuplicateActiveRequest } from "@/lib/rules";

describe("exchange requests", () => {
  it("blocks duplicate active requests for the same pair and skills", () => {
    const rows = [
      {
        senderId: 1,
        receiverId: 2,
        skillOfferedId: 10,
        skillRequestedId: 20,
        status: "pending",
      },
    ];
    assert.equal(
      isDuplicateActiveRequest(rows, {
        senderId: 1,
        receiverId: 2,
        skillOfferedId: 10,
        skillRequestedId: 20,
      }),
      true,
    );
    assert.equal(
      isDuplicateActiveRequest(rows, {
        senderId: 1,
        receiverId: 2,
        skillOfferedId: 10,
        skillRequestedId: 21,
      }),
      false,
    );
  });

  it("allows a new request after the previous one was rejected", () => {
    const rows = [
      {
        senderId: 1,
        receiverId: 2,
        skillOfferedId: 10,
        skillRequestedId: 20,
        status: "rejected",
      },
    ];
    assert.equal(
      isDuplicateActiveRequest(rows, {
        senderId: 1,
        receiverId: 2,
        skillOfferedId: 10,
        skillRequestedId: 20,
      }),
      false,
    );
  });
});
