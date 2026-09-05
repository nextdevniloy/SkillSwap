import { z } from "zod";

export const registerSchema = z.object({
  name: z.string().min(2).max(120),
  username: z
    .string()
    .min(3)
    .max(32)
    .regex(/^[a-zA-Z0-9_]+$/, "Username may contain letters, numbers, and underscores"),
  email: z.string().email(),
  password: z.string().min(8).max(72),
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
  remember: z.boolean().optional(),
});

export const forgotSchema = z.object({
  email: z.string().email(),
});

export const resetSchema = z.object({
  token: z.string().min(10),
  password: z.string().min(8).max(72),
});

export const profileSchema = z.object({
  name: z.string().min(2).max(120),
  bio: z.string().max(800).optional().default(""),
  location: z.string().max(160).optional().default(""),
  timezone: z.string().min(2).max(64),
  languages: z.array(z.string().min(2)).max(8),
  overallLevel: z.enum(["beginner", "intermediate", "advanced", "expert"]),
  availability: z.object({
    days: z.array(z.string()),
    windows: z.array(z.string()),
    mode: z.enum(["online", "offline", "hybrid"]),
  }),
  socialLinks: z.object({
    github: z.string().optional(),
    linkedin: z.string().optional(),
    twitter: z.string().optional(),
    website: z.string().optional(),
  }),
  photoUrl: z.string().optional(),
});

export const userSkillSchema = z.object({
  skillId: z.number().int().positive(),
  skillType: z.enum(["teach", "learn"]),
  level: z.enum(["beginner", "intermediate", "advanced", "expert"]),
  yearsExperience: z.number().int().min(0).max(40),
  description: z.string().max(400).optional().default(""),
});

export const exchangeRequestSchema = z.object({
  receiverId: z.number().int().positive(),
  skillOfferedId: z.number().int().positive(),
  skillRequestedId: z.number().int().positive(),
  message: z.string().min(10).max(1000),
  proposedMinutes: z.number().int().min(30).max(480),
});

export const counterSchema = z.object({
  message: z.string().min(4).max(1000),
  proposedMinutes: z.number().int().min(30).max(480),
});

export const sessionSchema = z.object({
  exchangeId: z.number().int().positive(),
  teacherId: z.number().int().positive(),
  learnerId: z.number().int().positive(),
  skillId: z.number().int().positive(),
  startsAt: z.string().min(8),
  durationMinutes: z.number().int().min(30).max(240),
  meetingUrl: z.string().optional(),
  notes: z.string().max(1000).optional(),
});

export const reviewSchema = z.object({
  sessionId: z.number().int().positive(),
  rating: z.number().int().min(1).max(5),
  communication: z.number().int().min(1).max(5),
  knowledge: z.number().int().min(1).max(5),
  reliability: z.number().int().min(1).max(5),
  punctuality: z.number().int().min(1).max(5),
  comment: z.string().min(8).max(800),
});

export const messageSchema = z.object({
  userId: z.number().int().positive(),
  body: z.string().min(1).max(2000),
});

export const reportSchema = z.object({
  reportedUserId: z.number().int().positive(),
  reason: z.enum(["spam", "harassment", "fake_profile", "scam", "inappropriate", "other"]),
  details: z.string().min(8).max(1000),
});

export const skillAdminSchema = z.object({
  name: z.string().min(2).max(80),
  categoryId: z.number().int().positive(),
  description: z.string().max(400).optional().default(""),
  status: z.enum(["active", "archived"]).optional(),
});
