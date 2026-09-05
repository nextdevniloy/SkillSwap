import { relations, sql } from "drizzle-orm";
import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  real,
  serial,
  text,
  timestamp,
  uniqueIndex,
  varchar,
} from "drizzle-orm/pg-core";

export type SkillType = "teach" | "learn";
export type SkillLevel = "beginner" | "intermediate" | "advanced" | "expert";
export type UserRole = "user" | "admin";
export type UserStatus = "active" | "suspended";
export type MeetingMode = "online" | "offline" | "hybrid";

export type Availability = {
  days: string[];
  windows: string[];
  mode: MeetingMode;
};

export type SocialLinks = {
  github?: string;
  linkedin?: string;
  twitter?: string;
  website?: string;
};

export type RequestStatus =
  | "pending"
  | "countered"
  | "accepted"
  | "rejected"
  | "cancelled"
  | "completed";

export type ExchangeStatus =
  | "scheduled"
  | "active"
  | "completed"
  | "cancelled"
  | "disputed";

export type SessionStatus =
  | "scheduled"
  | "in_progress"
  | "completed"
  | "cancelled"
  | "no_show";

export type CreditDirection = "earn" | "spend" | "adjust" | "signup";

export type ReportReason =
  | "spam"
  | "harassment"
  | "fake_profile"
  | "scam"
  | "inappropriate"
  | "other";

export type ReportStatus = "open" | "reviewing" | "resolved" | "dismissed";

export const users = pgTable(
  "users",
  {
    id: serial("id").primaryKey(),
    name: varchar("name", { length: 120 }).notNull(),
    username: varchar("username", { length: 40 }).notNull(),
    email: varchar("email", { length: 255 }).notNull(),
    passwordHash: text("password_hash").notNull(),
    role: varchar("role", { length: 16 }).$type<UserRole>().notNull().default("user"),
    status: varchar("status", { length: 16 }).$type<UserStatus>().notNull().default("active"),
    emailVerifiedAt: timestamp("email_verified_at", { withTimezone: true }),
    lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("users_email_idx").on(table.email),
    uniqueIndex("users_username_idx").on(table.username),
    index("users_status_idx").on(table.status),
    index("users_role_idx").on(table.role),
  ],
);

export const profiles = pgTable(
  "profiles",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    photoUrl: text("photo_url"),
    bio: text("bio"),
    location: varchar("location", { length: 160 }),
    timezone: varchar("timezone", { length: 64 }).notNull().default("UTC"),
    languages: jsonb("languages").$type<string[]>().notNull().default(sql`'[]'::jsonb`),
    overallLevel: varchar("overall_level", { length: 20 }).$type<SkillLevel>().default("intermediate"),
    availability: jsonb("availability")
      .$type<Availability>()
      .notNull()
      .default(sql`'{"days":["monday","tuesday","wednesday","thursday","friday"],"windows":["evening"],"mode":"online"}'::jsonb`),
    socialLinks: jsonb("social_links").$type<SocialLinks>().notNull().default(sql`'{}'::jsonb`),
    completedSessions: integer("completed_sessions").notNull().default(0),
    cancelledSessions: integer("cancelled_sessions").notNull().default(0),
    noShowSessions: integer("no_show_sessions").notNull().default(0),
    successfulExchanges: integer("successful_exchanges").notNull().default(0),
    reviewCount: integer("review_count").notNull().default(0),
    averageRating: real("average_rating").notNull().default(0),
    trustScore: real("trust_score").notNull().default(50),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("profiles_user_id_idx").on(table.userId),
    index("profiles_location_idx").on(table.location),
    index("profiles_trust_idx").on(table.trustScore),
  ],
);

export const skillCategories = pgTable(
  "skill_categories",
  {
    id: serial("id").primaryKey(),
    name: varchar("name", { length: 80 }).notNull(),
    slug: varchar("slug", { length: 80 }).notNull(),
    description: text("description"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [uniqueIndex("skill_categories_slug_idx").on(table.slug)],
);

export const skills = pgTable(
  "skills",
  {
    id: serial("id").primaryKey(),
    name: varchar("name", { length: 80 }).notNull(),
    slug: varchar("slug", { length: 80 }).notNull(),
    categoryId: integer("category_id")
      .notNull()
      .references(() => skillCategories.id, { onDelete: "restrict" }),
    description: text("description"),
    status: varchar("status", { length: 16 }).notNull().default("active"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("skills_slug_idx").on(table.slug),
    uniqueIndex("skills_name_idx").on(table.name),
    index("skills_category_idx").on(table.categoryId),
    index("skills_status_idx").on(table.status),
  ],
);

export const userSkills = pgTable(
  "user_skills",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    skillId: integer("skill_id")
      .notNull()
      .references(() => skills.id, { onDelete: "restrict" }),
    skillType: varchar("skill_type", { length: 12 }).$type<SkillType>().notNull(),
    level: varchar("level", { length: 20 }).$type<SkillLevel>().notNull(),
    yearsExperience: integer("years_experience").notNull().default(0),
    description: text("description"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("user_skills_unique_idx").on(table.userId, table.skillId, table.skillType),
    index("user_skills_user_idx").on(table.userId),
    index("user_skills_skill_idx").on(table.skillId),
    index("user_skills_type_idx").on(table.skillType),
  ],
);

export const userAvailability = pgTable(
  "user_availability",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    dayOfWeek: integer("day_of_week").notNull(),
    startMinute: integer("start_minute").notNull(),
    endMinute: integer("end_minute").notNull(),
  },
  (table) => [
    index("user_availability_user_idx").on(table.userId),
    uniqueIndex("user_availability_slot_idx").on(
      table.userId,
      table.dayOfWeek,
      table.startMinute,
      table.endMinute,
    ),
  ],
);

export const authSessions = pgTable(
  "auth_sessions",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    remember: boolean("remember").notNull().default(false),
    userAgent: text("user_agent"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("auth_sessions_token_idx").on(table.tokenHash),
    index("auth_sessions_user_idx").on(table.userId),
  ],
);

export const emailVerificationTokens = pgTable(
  "email_verification_tokens",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    usedAt: timestamp("used_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [uniqueIndex("email_verification_token_idx").on(table.tokenHash)],
);

export const passwordResetTokens = pgTable(
  "password_reset_tokens",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    usedAt: timestamp("used_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [uniqueIndex("password_reset_token_idx").on(table.tokenHash)],
);

export const timeCreditAccounts = pgTable(
  "time_credit_accounts",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    balanceHundredths: integer("balance_hundredths").notNull().default(0),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [uniqueIndex("time_credit_accounts_user_idx").on(table.userId)],
);

export const timeCreditTransactions = pgTable(
  "time_credit_transactions",
  {
    id: serial("id").primaryKey(),
    accountId: integer("account_id")
      .notNull()
      .references(() => timeCreditAccounts.id, { onDelete: "cascade" }),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    direction: varchar("direction", { length: 16 }).$type<CreditDirection>().notNull(),
    amountHundredths: integer("amount_hundredths").notNull(),
    balanceAfter: integer("balance_after").notNull(),
    sessionId: integer("session_id"),
    description: text("description").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("credit_tx_user_idx").on(table.userId),
    index("credit_tx_account_idx").on(table.accountId),
    index("credit_tx_session_idx").on(table.sessionId),
  ],
);

export const exchangeRequests = pgTable(
  "exchange_requests",
  {
    id: serial("id").primaryKey(),
    senderId: integer("sender_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    receiverId: integer("receiver_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    skillOfferedId: integer("skill_offered_id")
      .notNull()
      .references(() => skills.id, { onDelete: "restrict" }),
    skillRequestedId: integer("skill_requested_id")
      .notNull()
      .references(() => skills.id, { onDelete: "restrict" }),
    message: text("message").notNull(),
    proposedMinutes: integer("proposed_minutes").notNull().default(60),
    status: varchar("status", { length: 16 }).$type<RequestStatus>().notNull().default("pending"),
    lastActorId: integer("last_actor_id").references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("exchange_requests_sender_idx").on(table.senderId),
    index("exchange_requests_receiver_idx").on(table.receiverId),
    index("exchange_requests_status_idx").on(table.status),
  ],
);

export const exchanges = pgTable(
  "exchanges",
  {
    id: serial("id").primaryKey(),
    requestId: integer("request_id").references(() => exchangeRequests.id, { onDelete: "set null" }),
    userAId: integer("user_a_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    userBId: integer("user_b_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    skillAToBId: integer("skill_a_to_b_id")
      .notNull()
      .references(() => skills.id, { onDelete: "restrict" }),
    skillBToAId: integer("skill_b_to_a_id")
      .notNull()
      .references(() => skills.id, { onDelete: "restrict" }),
    startDate: timestamp("start_date", { withTimezone: true }).defaultNow().notNull(),
    status: varchar("status", { length: 16 }).$type<ExchangeStatus>().notNull().default("scheduled"),
    plannedMinutes: integer("planned_minutes").notNull().default(120),
    completedMinutes: integer("completed_minutes").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("exchanges_user_a_idx").on(table.userAId),
    index("exchanges_user_b_idx").on(table.userBId),
    index("exchanges_status_idx").on(table.status),
  ],
);

export const learningSessions = pgTable(
  "learning_sessions",
  {
    id: serial("id").primaryKey(),
    exchangeId: integer("exchange_id")
      .notNull()
      .references(() => exchanges.id, { onDelete: "cascade" }),
    teacherId: integer("teacher_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    learnerId: integer("learner_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    skillId: integer("skill_id")
      .notNull()
      .references(() => skills.id, { onDelete: "restrict" }),
    startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
    endsAt: timestamp("ends_at", { withTimezone: true }).notNull(),
    durationMinutes: integer("duration_minutes").notNull(),
    meetingUrl: text("meeting_url"),
    notes: text("notes"),
    status: varchar("status", { length: 16 }).$type<SessionStatus>().notNull().default("scheduled"),
    reminderSent: boolean("reminder_sent").notNull().default(false),
    creditsApplied: boolean("credits_applied").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("sessions_exchange_idx").on(table.exchangeId),
    index("sessions_teacher_idx").on(table.teacherId),
    index("sessions_learner_idx").on(table.learnerId),
    index("sessions_starts_idx").on(table.startsAt),
    index("sessions_status_idx").on(table.status),
  ],
);

export const reviews = pgTable(
  "reviews",
  {
    id: serial("id").primaryKey(),
    sessionId: integer("session_id")
      .notNull()
      .references(() => learningSessions.id, { onDelete: "cascade" }),
    reviewerId: integer("reviewer_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    revieweeId: integer("reviewee_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    rating: integer("rating").notNull(),
    communication: integer("communication").notNull(),
    knowledge: integer("knowledge").notNull(),
    reliability: integer("reliability").notNull(),
    punctuality: integer("punctuality").notNull(),
    comment: text("comment").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("reviews_session_reviewer_idx").on(table.sessionId, table.reviewerId),
    index("reviews_reviewee_idx").on(table.revieweeId),
  ],
);

export const conversations = pgTable(
  "conversations",
  {
    id: serial("id").primaryKey(),
    userAId: integer("user_a_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    userBId: integer("user_b_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    lastMessageAt: timestamp("last_message_at", { withTimezone: true }).defaultNow().notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("conversations_pair_idx").on(table.userAId, table.userBId),
    index("conversations_last_idx").on(table.lastMessageAt),
  ],
);

export const messages = pgTable(
  "messages",
  {
    id: serial("id").primaryKey(),
    conversationId: integer("conversation_id")
      .notNull()
      .references(() => conversations.id, { onDelete: "cascade" }),
    senderId: integer("sender_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    body: text("body").notNull(),
    readAt: timestamp("read_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("messages_conversation_idx").on(table.conversationId),
    index("messages_sender_idx").on(table.senderId),
  ],
);

export const notifications = pgTable(
  "notifications",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    type: varchar("type", { length: 40 }).notNull(),
    title: varchar("title", { length: 160 }).notNull(),
    body: text("body").notNull(),
    link: varchar("link", { length: 200 }),
    readAt: timestamp("read_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("notifications_user_idx").on(table.userId),
    index("notifications_read_idx").on(table.userId, table.readAt),
  ],
);

export const reports = pgTable(
  "reports",
  {
    id: serial("id").primaryKey(),
    reporterId: integer("reporter_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    reportedUserId: integer("reported_user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    reason: varchar("reason", { length: 32 }).$type<ReportReason>().notNull(),
    details: text("details").notNull(),
    status: varchar("status", { length: 16 }).$type<ReportStatus>().notNull().default("open"),
    adminNotes: text("admin_notes"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("reports_status_idx").on(table.status),
    index("reports_reported_idx").on(table.reportedUserId),
  ],
);

export const usersRelations = relations(users, ({ one, many }) => ({
  profile: one(profiles, { fields: [users.id], references: [profiles.userId] }),
  skills: many(userSkills),
  availability: many(userAvailability),
  creditAccount: one(timeCreditAccounts, {
    fields: [users.id],
    references: [timeCreditAccounts.userId],
  }),
  sessions: many(authSessions),
}));

export const profilesRelations = relations(profiles, ({ one }) => ({
  user: one(users, { fields: [profiles.userId], references: [users.id] }),
}));

export const skillCategoriesRelations = relations(skillCategories, ({ many }) => ({
  skills: many(skills),
}));

export const skillsRelations = relations(skills, ({ one, many }) => ({
  category: one(skillCategories, { fields: [skills.categoryId], references: [skillCategories.id] }),
  userSkills: many(userSkills),
}));

export const userSkillsRelations = relations(userSkills, ({ one }) => ({
  user: one(users, { fields: [userSkills.userId], references: [users.id] }),
  skill: one(skills, { fields: [userSkills.skillId], references: [skills.id] }),
}));

export const userAvailabilityRelations = relations(userAvailability, ({ one }) => ({
  user: one(users, { fields: [userAvailability.userId], references: [users.id] }),
}));

export const authSessionsRelations = relations(authSessions, ({ one }) => ({
  user: one(users, { fields: [authSessions.userId], references: [users.id] }),
}));

export const timeCreditAccountsRelations = relations(timeCreditAccounts, ({ one, many }) => ({
  user: one(users, { fields: [timeCreditAccounts.userId], references: [users.id] }),
  transactions: many(timeCreditTransactions),
}));

export const timeCreditTransactionsRelations = relations(timeCreditTransactions, ({ one }) => ({
  account: one(timeCreditAccounts, {
    fields: [timeCreditTransactions.accountId],
    references: [timeCreditAccounts.id],
  }),
  user: one(users, { fields: [timeCreditTransactions.userId], references: [users.id] }),
}));

export const exchangeRequestsRelations = relations(exchangeRequests, ({ one }) => ({
  sender: one(users, { fields: [exchangeRequests.senderId], references: [users.id], relationName: "requestSender" }),
  receiver: one(users, { fields: [exchangeRequests.receiverId], references: [users.id], relationName: "requestReceiver" }),
  skillOffered: one(skills, { fields: [exchangeRequests.skillOfferedId], references: [skills.id], relationName: "offeredSkill" }),
  skillRequested: one(skills, { fields: [exchangeRequests.skillRequestedId], references: [skills.id], relationName: "requestedSkill" }),
}));

export const exchangesRelations = relations(exchanges, ({ one, many }) => ({
  userA: one(users, { fields: [exchanges.userAId], references: [users.id], relationName: "exchangeA" }),
  userB: one(users, { fields: [exchanges.userBId], references: [users.id], relationName: "exchangeB" }),
  skillAToB: one(skills, { fields: [exchanges.skillAToBId], references: [skills.id], relationName: "skillAB" }),
  skillBToA: one(skills, { fields: [exchanges.skillBToAId], references: [skills.id], relationName: "skillBA" }),
  sessions: many(learningSessions),
}));

export const learningSessionsRelations = relations(learningSessions, ({ one, many }) => ({
  exchange: one(exchanges, { fields: [learningSessions.exchangeId], references: [exchanges.id] }),
  teacher: one(users, { fields: [learningSessions.teacherId], references: [users.id], relationName: "sessionTeacher" }),
  learner: one(users, { fields: [learningSessions.learnerId], references: [users.id], relationName: "sessionLearner" }),
  skill: one(skills, { fields: [learningSessions.skillId], references: [skills.id] }),
  reviews: many(reviews),
}));

export const reviewsRelations = relations(reviews, ({ one }) => ({
  session: one(learningSessions, { fields: [reviews.sessionId], references: [learningSessions.id] }),
  reviewer: one(users, { fields: [reviews.reviewerId], references: [users.id], relationName: "reviewer" }),
  reviewee: one(users, { fields: [reviews.revieweeId], references: [users.id], relationName: "reviewee" }),
}));

export const conversationsRelations = relations(conversations, ({ one, many }) => ({
  userA: one(users, { fields: [conversations.userAId], references: [users.id], relationName: "convoA" }),
  userB: one(users, { fields: [conversations.userBId], references: [users.id], relationName: "convoB" }),
  messages: many(messages),
}));

export const messagesRelations = relations(messages, ({ one }) => ({
  conversation: one(conversations, { fields: [messages.conversationId], references: [conversations.id] }),
  sender: one(users, { fields: [messages.senderId], references: [users.id] }),
}));

export const notificationsRelations = relations(notifications, ({ one }) => ({
  user: one(users, { fields: [notifications.userId], references: [users.id] }),
}));

export const reportsRelations = relations(reports, ({ one }) => ({
  reporter: one(users, { fields: [reports.reporterId], references: [users.id], relationName: "reporter" }),
  reportedUser: one(users, { fields: [reports.reportedUserId], references: [users.id], relationName: "reported" }),
}));
