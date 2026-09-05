import { and, eq, inArray, or } from "drizzle-orm";
import { db } from "@/db";
import { exchangeRequests, exchanges, skills, users } from "@/db/schema";
import { notify } from "@/lib/notify";
import { getOrCreateConversation } from "@/lib/policies";
import { minutesToHundredths } from "@/lib/credits";
import { getCreditBalance } from "@/lib/auth";
import { ACTIVE_REQUEST, isDuplicateActiveRequest } from "@/lib/rules";

export { ACTIVE_REQUEST, isDuplicateActiveRequest };

export async function createExchangeRequest(input: {
  senderId: number;
  receiverId: number;
  skillOfferedId: number;
  skillRequestedId: number;
  message: string;
  proposedMinutes: number;
}) {
  if (input.senderId === input.receiverId) {
    throw new Error("You cannot send a request to yourself.");
  }
  const existing = await db
    .select()
    .from(exchangeRequests)
    .where(
      and(
        eq(exchangeRequests.senderId, input.senderId),
        eq(exchangeRequests.receiverId, input.receiverId),
        inArray(exchangeRequests.status, [...ACTIVE_REQUEST]),
      ),
    );
  if (
    isDuplicateActiveRequest(existing, {
      senderId: input.senderId,
      receiverId: input.receiverId,
      skillOfferedId: input.skillOfferedId,
      skillRequestedId: input.skillRequestedId,
    })
  ) {
    throw new Error("You already have an active request for this skill pair.");
  }

  const [row] = await db
    .insert(exchangeRequests)
    .values({
      ...input,
      status: "pending",
      lastActorId: input.senderId,
    })
    .returning();

  await getOrCreateConversation(input.senderId, input.receiverId);
  const [sender] = await db.select().from(users).where(eq(users.id, input.senderId)).limit(1);
  await notify({
    userId: input.receiverId,
    type: "new_request",
    title: "New exchange request",
    body: `${sender?.name ?? "Someone"} wants to trade skills with you.`,
    link: "/requests",
  });
  return row;
}

export async function acceptExchangeRequest(requestId: number, actorId: number) {
  const [request] = await db
    .select()
    .from(exchangeRequests)
    .where(eq(exchangeRequests.id, requestId))
    .limit(1);
  if (!request) throw new Error("Request not found");
  if (!["pending", "countered"].includes(request.status)) {
    throw new Error("This request is no longer active.");
  }
  const waitingOn =
    request.status === "countered" ? request.senderId : request.receiverId;
  if (actorId !== waitingOn && actorId !== request.receiverId) {
    throw new Error("You cannot accept this request.");
  }
  if (request.status === "pending" && actorId !== request.receiverId) {
    throw new Error("Only the recipient can accept this request.");
  }

  const [exchange] = await db
    .insert(exchanges)
    .values({
      requestId: request.id,
      userAId: request.senderId,
      userBId: request.receiverId,
      skillAToBId: request.skillOfferedId,
      skillBToAId: request.skillRequestedId,
      status: "scheduled",
      plannedMinutes: request.proposedMinutes * 2,
      completedMinutes: 0,
    })
    .returning();

  await db
    .update(exchangeRequests)
    .set({ status: "accepted", lastActorId: actorId, updatedAt: new Date() })
    .where(eq(exchangeRequests.id, request.id));

  await getOrCreateConversation(request.senderId, request.receiverId);
  const otherId = actorId === request.senderId ? request.receiverId : request.senderId;
  await notify({
    userId: otherId,
    type: "request_accepted",
    title: "Request accepted",
    body: "Your skill exchange is on. Schedule the first session when you are ready.",
    link: `/exchanges/${exchange.id}`,
  });
  return exchange;
}

export async function rejectExchangeRequest(requestId: number, actorId: number) {
  const [request] = await db
    .select()
    .from(exchangeRequests)
    .where(eq(exchangeRequests.id, requestId))
    .limit(1);
  if (!request) throw new Error("Request not found");
  if (request.receiverId !== actorId && request.senderId !== actorId) {
    throw new Error("Forbidden");
  }
  if (!["pending", "countered"].includes(request.status)) {
    throw new Error("This request is no longer active.");
  }
  await db
    .update(exchangeRequests)
    .set({ status: "rejected", lastActorId: actorId, updatedAt: new Date() })
    .where(eq(exchangeRequests.id, request.id));
  const otherId = actorId === request.senderId ? request.receiverId : request.senderId;
  await notify({
    userId: otherId,
    type: "request_rejected",
    title: "Request declined",
    body: "An exchange request was declined.",
    link: "/requests",
  });
  return request;
}

export async function counterExchangeRequest(
  requestId: number,
  actorId: number,
  input: { message: string; proposedMinutes: number },
) {
  const [request] = await db
    .select()
    .from(exchangeRequests)
    .where(eq(exchangeRequests.id, requestId))
    .limit(1);
  if (!request) throw new Error("Request not found");
  if (request.receiverId !== actorId && request.senderId !== actorId) {
    throw new Error("Forbidden");
  }
  if (!["pending", "countered"].includes(request.status)) {
    throw new Error("This request is no longer active.");
  }
  const [updated] = await db
    .update(exchangeRequests)
    .set({
      message: input.message,
      proposedMinutes: input.proposedMinutes,
      status: "countered",
      lastActorId: actorId,
      updatedAt: new Date(),
    })
    .where(eq(exchangeRequests.id, request.id))
    .returning();
  const otherId = actorId === request.senderId ? request.receiverId : request.senderId;
  await notify({
    userId: otherId,
    type: "counter_proposal",
    title: "Counter proposal",
    body: "Your partner suggested a different session length.",
    link: "/requests",
  });
  return updated;
}

export async function cancelExchangeRequest(requestId: number, actorId: number) {
  const [request] = await db
    .select()
    .from(exchangeRequests)
    .where(eq(exchangeRequests.id, requestId))
    .limit(1);
  if (!request) throw new Error("Request not found");
  if (request.senderId !== actorId) throw new Error("Only the sender can cancel.");
  if (!["pending", "countered"].includes(request.status)) {
    throw new Error("This request is no longer active.");
  }
  await db
    .update(exchangeRequests)
    .set({ status: "cancelled", lastActorId: actorId, updatedAt: new Date() })
    .where(eq(exchangeRequests.id, request.id));
  return request;
}

export async function assertLearnerCanAfford(learnerId: number, minutes: number) {
  const balance = await getCreditBalance(learnerId);
  const need = minutesToHundredths(minutes);
  if (balance < need) {
    throw new Error("The learner does not have enough time credits for this session.");
  }
}

export async function userCanSeeExchange(userId: number, exchangeId: number) {
  const [exchange] = await db
    .select()
    .from(exchanges)
    .where(
      and(
        eq(exchanges.id, exchangeId),
        or(eq(exchanges.userAId, userId), eq(exchanges.userBId, userId)),
      ),
    )
    .limit(1);
  return exchange ?? null;
}

export async function skillName(id: number) {
  const [row] = await db.select().from(skills).where(eq(skills.id, id)).limit(1);
  return row?.name ?? "Skill";
}
