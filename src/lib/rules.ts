export const ACTIVE_REQUEST = ["pending", "countered"] as const;

export function isDuplicateActiveRequest(
  rows: { senderId: number; receiverId: number; skillOfferedId: number; skillRequestedId: number; status: string }[],
  input: { senderId: number; receiverId: number; skillOfferedId: number; skillRequestedId: number },
) {
  return rows.some(
    (row) =>
      row.senderId === input.senderId &&
      row.receiverId === input.receiverId &&
      row.skillOfferedId === input.skillOfferedId &&
      row.skillRequestedId === input.skillRequestedId &&
      ACTIVE_REQUEST.includes(row.status as (typeof ACTIVE_REQUEST)[number]),
  );
}

type Actor = {
  role: string;
  status: string;
} | null;

export function isAdmin(user: Actor) {
  return user?.role === "admin";
}

export function canAccessAdmin(user: Actor) {
  return Boolean(user && user.role === "admin" && user.status === "active");
}
