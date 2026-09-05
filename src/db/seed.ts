import "dotenv/config";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import {
  conversations,
  emailVerificationTokens,
  exchangeRequests,
  exchanges,
  learningSessions,
  messages,
  notifications,
  passwordResetTokens,
  profiles,
  reports,
  reviews,
  skillCategories,
  skills,
  timeCreditAccounts,
  timeCreditTransactions,
  userAvailability,
  userSkills,
  users,
  type Availability,
  type SkillLevel,
} from "@/db/schema";
import { SIGNUP_BONUS_HUNDREDTHS } from "@/lib/credits";
import { hashToken } from "@/lib/auth";
import { recalculateReputation } from "@/lib/services";

const PHOTOS = [
  "https://images.pexels.com/photos/4311291/pexels-photo-4311291.jpeg?auto=compress&cs=tinysrgb&w=800",
  "https://images.pexels.com/photos/5398927/pexels-photo-5398927.jpeg?auto=compress&cs=tinysrgb&w=800",
  "https://images.pexels.com/photos/8154425/pexels-photo-8154425.jpeg?auto=compress&cs=tinysrgb&w=800",
  "https://images.pexels.com/photos/7023362/pexels-photo-7023362.jpeg?auto=compress&cs=tinysrgb&w=800",
  "https://images.pexels.com/photos/6076115/pexels-photo-6076115.jpeg?auto=compress&cs=tinysrgb&w=800",
  "https://images.pexels.com/photos/897059/pexels-photo-897059.jpeg?auto=compress&cs=tinysrgb&w=800",
  "https://images.pexels.com/photos/5384445/pexels-photo-5384445.jpeg?auto=compress&cs=tinysrgb&w=800",
  "https://images.pexels.com/photos/32846944/pexels-photo-32846944.jpeg?auto=compress&cs=tinysrgb&w=800",
  "https://images.pexels.com/photos/37862664/pexels-photo-37862664.jpeg?auto=compress&cs=tinysrgb&w=800",
  "https://images.pexels.com/photos/21792037/pexels-photo-21792037.jpeg?auto=compress&cs=tinysrgb&w=800",
  "https://images.pexels.com/photos/7902184/pexels-photo-7902184.jpeg?auto=compress&cs=tinysrgb&w=800",
  "https://images.pexels.com/photos/29811345/pexels-photo-29811345.jpeg?auto=compress&cs=tinysrgb&w=800",
  "https://images.pexels.com/photos/30494318/pexels-photo-30494318.jpeg?auto=compress&cs=tinysrgb&w=800",
  "https://images.pexels.com/photos/8872747/pexels-photo-8872747.jpeg?auto=compress&cs=tinysrgb&w=800",
  "https://images.pexels.com/photos/7682737/pexels-photo-7682737.jpeg?auto=compress&cs=tinysrgb&w=800",
  "https://images.pexels.com/photos/5876695/pexels-photo-5876695.jpeg?auto=compress&cs=tinysrgb&w=800",
  "https://images.pexels.com/photos/39284039/pexels-photo-39284039.jpeg?auto=compress&cs=tinysrgb&w=800",
  "https://images.pexels.com/photos/7014705/pexels-photo-7014705.jpeg?auto=compress&cs=tinysrgb&w=800",
  "https://images.pexels.com/photos/26953802/pexels-photo-26953802.jpeg?auto=compress&cs=tinysrgb&w=800",
  "https://images.pexels.com/photos/26425562/pexels-photo-26425562.jpeg?auto=compress&cs=tinysrgb&w=800",
  "https://images.pexels.com/photos/14255520/pexels-photo-14255520.jpeg?auto=compress&cs=tinysrgb&w=800",
];

const CATEGORIES = [
  { name: "Web Development", slug: "web-development", description: "Frontend, backend, and full-stack web engineering." },
  { name: "Mobile Development", slug: "mobile-development", description: "Native and cross-platform app building." },
  { name: "Data & AI", slug: "data-ai", description: "Analytics, machine learning, and applied AI." },
  { name: "Design", slug: "design", description: "Interface, product, and visual design." },
  { name: "DevOps & Cloud", slug: "devops-cloud", description: "Infrastructure, delivery, and reliability." },
  { name: "Languages", slug: "languages", description: "Human languages for work and travel." },
  { name: "Business", slug: "business", description: "Product, operations, and career skills." },
  { name: "Creative", slug: "creative", description: "Photography, music, and storytelling." },
  { name: "Career", slug: "career", description: "Communication, interviewing, and leadership." },
  { name: "Databases", slug: "databases", description: "Relational and document data systems." },
];

const SKILLS: { name: string; slug: string; category: string; description: string }[] = [
  { name: "Laravel", slug: "laravel", category: "web-development", description: "PHP framework for elegant backend APIs and apps." },
  { name: "PHP", slug: "php", category: "web-development", description: "Server-side language behind countless web products." },
  { name: "React", slug: "react", category: "web-development", description: "Component-driven UI library for modern web apps." },
  { name: "Next.js", slug: "nextjs", category: "web-development", description: "React framework for production web applications." },
  { name: "Vue.js", slug: "vuejs", category: "web-development", description: "Progressive framework for approachable UI work." },
  { name: "Angular", slug: "angular", category: "web-development", description: "Full-featured TypeScript framework for large apps." },
  { name: "Node.js", slug: "nodejs", category: "web-development", description: "JavaScript runtime for APIs and tooling." },
  { name: "TypeScript", slug: "typescript", category: "web-development", description: "Typed JavaScript for safer application code." },
  { name: "JavaScript", slug: "javascript", category: "web-development", description: "The language of the web platform." },
  { name: "HTML & CSS", slug: "html-css", category: "web-development", description: "Structure and visual layout of the web." },
  { name: "Tailwind CSS", slug: "tailwind-css", category: "web-development", description: "Utility-first styling for product teams." },
  { name: "GraphQL", slug: "graphql", category: "web-development", description: "Query language for flexible client-driven APIs." },
  { name: "Python", slug: "python", category: "data-ai", description: "Versatile language for data, backend, and scripting." },
  { name: "Django", slug: "django", category: "web-development", description: "Batteries-included Python web framework." },
  { name: "FastAPI", slug: "fastapi", category: "web-development", description: "High-performance Python APIs with type hints." },
  { name: "Machine Learning", slug: "machine-learning", category: "data-ai", description: "Models that learn patterns from data." },
  { name: "SQL", slug: "sql", category: "databases", description: "Query language for relational data." },
  { name: "MySQL", slug: "mysql", category: "databases", description: "Widely used relational database engine." },
  { name: "PostgreSQL", slug: "postgresql", category: "databases", description: "Advanced open-source relational database." },
  { name: "Redis", slug: "redis", category: "databases", description: "In-memory data store for caching and queues." },
  { name: "MongoDB", slug: "mongodb", category: "databases", description: "Document database for flexible schemas." },
  { name: "Prisma", slug: "prisma", category: "databases", description: "Type-safe ORM for Node and TypeScript." },
  { name: "Docker", slug: "docker", category: "devops-cloud", description: "Containers for reproducible environments." },
  { name: "Kubernetes", slug: "kubernetes", category: "devops-cloud", description: "Orchestration for container workloads." },
  { name: "AWS", slug: "aws", category: "devops-cloud", description: "Cloud infrastructure and managed services." },
  { name: "Linux", slug: "linux", category: "devops-cloud", description: "Operating system fundamentals for servers." },
  { name: "Terraform", slug: "terraform", category: "devops-cloud", description: "Infrastructure as code across clouds." },
  { name: "Cybersecurity", slug: "cybersecurity", category: "devops-cloud", description: "Defensive security and threat awareness." },
  { name: "Go", slug: "go", category: "web-development", description: "Concise language for networked services." },
  { name: "Rust", slug: "rust", category: "web-development", description: "Systems language focused on safety and speed." },
  { name: "Java", slug: "java", category: "web-development", description: "Enterprise language for large backends." },
  { name: "Spring Boot", slug: "spring-boot", category: "web-development", description: "Java framework for production services." },
  { name: "C#", slug: "csharp", category: "web-development", description: "Microsoft language for web and desktop apps." },
  { name: "Ruby on Rails", slug: "ruby-on-rails", category: "web-development", description: "Convention-driven framework for web products." },
  { name: "Swift", slug: "swift", category: "mobile-development", description: "Native language for Apple platforms." },
  { name: "Kotlin", slug: "kotlin", category: "mobile-development", description: "Modern language for Android and backends." },
  { name: "Flutter", slug: "flutter", category: "mobile-development", description: "Cross-platform UI toolkit from Google." },
  { name: "React Native", slug: "react-native", category: "mobile-development", description: "Mobile apps with React primitives." },
  { name: "UI/UX", slug: "ui-ux", category: "design", description: "Research, flows, and interface craft." },
  { name: "Figma", slug: "figma", category: "design", description: "Collaborative interface design tool." },
  { name: "Product Design", slug: "product-design", category: "design", description: "End-to-end design for product teams." },
  { name: "Graphic Design", slug: "graphic-design", category: "design", description: "Visual systems, layout, and brand." },
  { name: "Accessibility", slug: "accessibility", category: "design", description: "Inclusive interfaces for every user." },
  { name: "SEO", slug: "seo", category: "business", description: "Search visibility and content structure." },
  { name: "Content Writing", slug: "content-writing", category: "career", description: "Clear writing for products and stories." },
  { name: "Public Speaking", slug: "public-speaking", category: "career", description: "Presenting ideas with confidence." },
  { name: "Spanish", slug: "spanish", category: "languages", description: "Conversational and professional Spanish." },
  { name: "French", slug: "french", category: "languages", description: "Conversational and professional French." },
  { name: "Mandarin", slug: "mandarin", category: "languages", description: "Mandarin for work and travel." },
  { name: "Guitar", slug: "guitar", category: "creative", description: "Rhythm, melody, and songcraft." },
  { name: "Photography", slug: "photography", category: "creative", description: "Light, composition, and visual storytelling." },
  { name: "Video Editing", slug: "video-editing", category: "creative", description: "Cutting and finishing narrative video." },
  { name: "Excel", slug: "excel", category: "business", description: "Spreadsheets, models, and analysis." },
  { name: "Product Management", slug: "product-management", category: "business", description: "Discovery, roadmaps, and delivery." },
  { name: "Scrum", slug: "scrum", category: "business", description: "Iterative delivery with agile teams." },
];

type SeedSkill = {
  skill: string;
  type: "teach" | "learn";
  level: SkillLevel;
  years: number;
  description: string;
};

type SeedUser = {
  name: string;
  username: string;
  email: string;
  role?: "user" | "admin";
  bio: string;
  location: string;
  timezone: string;
  languages: string[];
  overallLevel: SkillLevel;
  availability: Availability;
  social: { github?: string; linkedin?: string; website?: string };
  skills: SeedSkill[];
};

const PEOPLE: SeedUser[] = [
  {
    name: "Maya Okonkwo",
    username: "maya",
    email: "admin@skillswap.dev",
    role: "admin",
    bio: "I run community operations at SkillSwap and still teach product discovery on Thursday evenings. Previously launched two marketplace teams in London.",
    location: "London, United Kingdom",
    timezone: "Europe/London",
    languages: ["English", "Yoruba"],
    overallLevel: "expert",
    availability: { days: ["tuesday", "thursday", "sunday"], windows: ["evening"], mode: "hybrid" },
    social: { linkedin: "https://linkedin.com/in/maya-okonkwo", website: "https://skillswap.dev" },
    skills: [
      { skill: "Product Management", type: "teach", level: "expert", years: 9, description: "Marketplace discovery, trust systems, and community ops." },
      { skill: "Scrum", type: "teach", level: "advanced", years: 6, description: "Facilitation for mixed-skill working groups." },
      { skill: "Public Speaking", type: "learn", level: "intermediate", years: 2, description: "Want tighter conference storytelling." },
    ],
  },
  {
    name: "Alex Chen",
    username: "alex",
    email: "alex@skillswap.dev",
    bio: "Backend engineer who still writes Laravel like it is 2018 — in a good way. Looking for a React partner who can be honest about my JSX.",
    location: "New York, USA",
    timezone: "America/New_York",
    languages: ["English", "Mandarin"],
    overallLevel: "advanced",
    availability: { days: ["monday", "wednesday", "thursday", "saturday"], windows: ["evening"], mode: "online" },
    social: { github: "https://github.com/alexc", website: "https://alexc.dev" },
    skills: [
      { skill: "Laravel", type: "teach", level: "expert", years: 8, description: "APIs, queues, policies, and testing discipline." },
      { skill: "PHP", type: "teach", level: "advanced", years: 10, description: "Modern PHP, packaging, and performance." },
      { skill: "MySQL", type: "teach", level: "advanced", years: 7, description: "Indexing, query plans, and careful migrations." },
      { skill: "React", type: "learn", level: "beginner", years: 0, description: "Need a patient frontend partner." },
      { skill: "Next.js", type: "learn", level: "beginner", years: 0, description: "Want to ship a hybrid app without cargo-culting." },
      { skill: "UI/UX", type: "learn", level: "beginner", years: 0, description: "My interfaces currently look like phpMyAdmin." },
    ],
  },
  {
    name: "Jordan Reyes",
    username: "jordan",
    email: "jordan@skillswap.dev",
    bio: "Product-minded frontend engineer. I can teach React until the hooks make sense, and I want a Laravel coach who cares about domain modeling.",
    location: "New York, USA",
    timezone: "America/New_York",
    languages: ["English", "Spanish"],
    overallLevel: "advanced",
    availability: { days: ["monday", "wednesday", "thursday", "friday"], windows: ["evening"], mode: "online" },
    social: { github: "https://github.com/jreyes", linkedin: "https://linkedin.com/in/jordanreyes" },
    skills: [
      { skill: "React", type: "teach", level: "expert", years: 7, description: "Hooks, data flow, and accessible component APIs." },
      { skill: "Next.js", type: "teach", level: "advanced", years: 4, description: "App Router, caching, and realistic production patterns." },
      { skill: "TypeScript", type: "teach", level: "advanced", years: 6, description: "Types that help, not types that fight you." },
      { skill: "Laravel", type: "learn", level: "beginner", years: 0, description: "Need Eloquent and policy design, not just CRUD." },
      { skill: "PHP", type: "learn", level: "beginner", years: 0, description: "Coming from JavaScript with an open mind." },
    ],
  },
  {
    name: "Priya Nair",
    username: "priya",
    email: "priya@skillswap.dev",
    bio: "Applied ML engineer who would rather explain a model to a designer than hide behind a notebook. Trading Python hours for frontend craft.",
    location: "Bengaluru, India",
    timezone: "Asia/Kolkata",
    languages: ["English", "Hindi", "Malayalam"],
    overallLevel: "advanced",
    availability: { days: ["tuesday", "thursday", "sunday"], windows: ["morning", "evening"], mode: "online" },
    social: { github: "https://github.com/priyanair" },
    skills: [
      { skill: "Python", type: "teach", level: "expert", years: 8, description: "Clean modeling pipelines and evaluation." },
      { skill: "Machine Learning", type: "teach", level: "advanced", years: 6, description: "Practical ML without the hype slides." },
      { skill: "SQL", type: "teach", level: "advanced", years: 7, description: "Warehouse queries that finish before lunch." },
      { skill: "React", type: "learn", level: "beginner", years: 1, description: "Want to prototype model UIs myself." },
      { skill: "UI/UX", type: "learn", level: "beginner", years: 0, description: "Need better defaults for data-heavy screens." },
    ],
  },
  {
    name: "Diego Alvarez",
    username: "diego",
    email: "diego@skillswap.dev",
    bio: "Product designer who still writes CSS by hand. Happy to trade critique sessions for React mentoring.",
    location: "Mexico City, Mexico",
    timezone: "America/Mexico_City",
    languages: ["Spanish", "English"],
    overallLevel: "advanced",
    availability: { days: ["monday", "tuesday", "thursday"], windows: ["afternoon", "evening"], mode: "hybrid" },
    social: { website: "https://diego.design" },
    skills: [
      { skill: "UI/UX", type: "teach", level: "expert", years: 9, description: "Flows, critique, and product taste." },
      { skill: "Figma", type: "teach", level: "expert", years: 6, description: "Systems, variables, and handoff that engineers like." },
      { skill: "Product Design", type: "teach", level: "advanced", years: 7, description: "Research through launch." },
      { skill: "React", type: "learn", level: "beginner", years: 0, description: "Want to implement my own prototypes." },
      { skill: "HTML & CSS", type: "learn", level: "intermediate", years: 2, description: "Need layout muscle beyond auto-layout." },
    ],
  },
  {
    name: "Hannah Berg",
    username: "hannah",
    email: "hannah@skillswap.dev",
    bio: "Platform engineer. I will happily debug your Dockerfile if you help me write more idiomatic Go.",
    location: "Berlin, Germany",
    timezone: "Europe/Berlin",
    languages: ["German", "English"],
    overallLevel: "advanced",
    availability: { days: ["tuesday", "wednesday", "sunday"], windows: ["evening"], mode: "online" },
    social: { github: "https://github.com/hberg" },
    skills: [
      { skill: "Docker", type: "teach", level: "expert", years: 7, description: "Images that are small, boring, and reproducible." },
      { skill: "Kubernetes", type: "teach", level: "advanced", years: 5, description: "Workloads, not YAML poetry." },
      { skill: "Linux", type: "teach", level: "advanced", years: 10, description: "Debugging with logs, not folklore." },
      { skill: "Go", type: "learn", level: "intermediate", years: 1, description: "Want concurrency patterns that age well." },
      { skill: "Rust", type: "learn", level: "beginner", years: 0, description: "Curious, slightly afraid, still in." },
    ],
  },
  {
    name: "Kenji Sato",
    username: "kenji",
    email: "kenji@skillswap.dev",
    bio: "iOS engineer in Tokyo looking for an Android counterpart. I teach Swift the way I wish someone had taught me.",
    location: "Tokyo, Japan",
    timezone: "Asia/Tokyo",
    languages: ["Japanese", "English"],
    overallLevel: "advanced",
    availability: { days: ["wednesday", "friday", "saturday"], windows: ["morning", "evening"], mode: "online" },
    social: { github: "https://github.com/ksato" },
    skills: [
      { skill: "Swift", type: "teach", level: "expert", years: 8, description: "SwiftUI, architecture, and App Store realism." },
      { skill: "Kotlin", type: "learn", level: "beginner", years: 0, description: "Need an Android mental model." },
      { skill: "Flutter", type: "learn", level: "beginner", years: 0, description: "Evaluating cross-platform for a side project." },
    ],
  },
  {
    name: "Amina Diallo",
    username: "amina",
    email: "amina@skillswap.dev",
    bio: "Content strategist who can make a changelog sound like a story. Trading writing hours for speaking coaching.",
    location: "Lagos, Nigeria",
    timezone: "Africa/Lagos",
    languages: ["English", "French"],
    overallLevel: "advanced",
    availability: { days: ["monday", "thursday", "saturday"], windows: ["afternoon"], mode: "online" },
    social: { website: "https://aminawrites.com" },
    skills: [
      { skill: "Content Writing", type: "teach", level: "expert", years: 9, description: "Narrative for products and communities." },
      { skill: "SEO", type: "teach", level: "advanced", years: 6, description: "Search that does not wreck the prose." },
      { skill: "Public Speaking", type: "learn", level: "beginner", years: 1, description: "I write bravely and speak quietly." },
    ],
  },
  {
    name: "Noah Williams",
    username: "noah",
    email: "noah@skillswap.dev",
    bio: "Node engineer who wants to stop waving my hands at data science. I can teach API design until it feels boring — the good kind.",
    location: "Chicago, USA",
    timezone: "America/Chicago",
    languages: ["English"],
    overallLevel: "advanced",
    availability: { days: ["monday", "tuesday", "thursday"], windows: ["evening"], mode: "online" },
    social: { github: "https://github.com/nwilliams" },
    skills: [
      { skill: "Node.js", type: "teach", level: "expert", years: 8, description: "Services, queues, and operational hygiene." },
      { skill: "GraphQL", type: "teach", level: "advanced", years: 4, description: "Schemas that do not become a junk drawer." },
      { skill: "TypeScript", type: "teach", level: "advanced", years: 5, description: "Types as documentation." },
      { skill: "Python", type: "learn", level: "beginner", years: 0, description: "Need notebooks that become products." },
      { skill: "Machine Learning", type: "learn", level: "beginner", years: 0, description: "Want intuition, not just libraries." },
    ],
  },
  {
    name: "Sofia Rossi",
    username: "sofia",
    email: "sofia@skillswap.dev",
    bio: "Photographer and editor. I teach seeing — light, patience, the extra minute. Looking for a design partner who thinks in systems.",
    location: "Milan, Italy",
    timezone: "Europe/Berlin",
    languages: ["Italian", "English"],
    overallLevel: "advanced",
    availability: { days: ["friday", "saturday", "sunday"], windows: ["afternoon"], mode: "hybrid" },
    social: { website: "https://sofiarossi.studio" },
    skills: [
      { skill: "Photography", type: "teach", level: "expert", years: 11, description: "Portrait and editorial lighting." },
      { skill: "Video Editing", type: "teach", level: "advanced", years: 6, description: "Pacing and sound that feel finished." },
      { skill: "UI/UX", type: "learn", level: "beginner", years: 0, description: "Want to design a booking flow for my studio." },
      { skill: "Figma", type: "learn", level: "beginner", years: 0, description: "Need components, not artboards forever." },
    ],
  },
  {
    name: "Liam O'Connor",
    username: "liam",
    email: "liam@skillswap.dev",
    bio: "Java engineer who still believes in boring software. Happy to trade Spring hours for Kubernetes that I do not fear.",
    location: "Dublin, Ireland",
    timezone: "Europe/London",
    languages: ["English"],
    overallLevel: "advanced",
    availability: { days: ["tuesday", "wednesday", "thursday"], windows: ["evening"], mode: "online" },
    social: { github: "https://github.com/loconnor" },
    skills: [
      { skill: "Java", type: "teach", level: "expert", years: 12, description: "Services, testing, and careful concurrency." },
      { skill: "Spring Boot", type: "teach", level: "advanced", years: 8, description: "Production defaults and observability." },
      { skill: "Kubernetes", type: "learn", level: "beginner", years: 1, description: "Want mental models, not copy-pasted YAML." },
    ],
  },
  {
    name: "Mei Lin",
    username: "mei",
    email: "mei@skillswap.dev",
    bio: "I teach Mandarin the way I teach product — with examples you will actually use on a Tuesday. Looking to sharpen long-form English writing.",
    location: "Singapore, Singapore",
    timezone: "Asia/Singapore",
    languages: ["Mandarin", "English"],
    overallLevel: "advanced",
    availability: { days: ["monday", "wednesday", "saturday"], windows: ["evening"], mode: "online" },
    social: { website: "https://withmei.co" },
    skills: [
      { skill: "Mandarin", type: "teach", level: "expert", years: 10, description: "Professional conversation and tones that stick." },
      { skill: "Public Speaking", type: "teach", level: "advanced", years: 5, description: "Calm delivery for mixed-language rooms." },
      { skill: "Content Writing", type: "learn", level: "intermediate", years: 2, description: "Want essays that sound like me, in English." },
    ],
  },
  {
    name: "Omar Haddad",
    username: "omar",
    email: "omar@skillswap.dev",
    bio: "Product lead who still writes user stories by hand. I can teach discovery if you can teach me to stop being afraid of SQL joins.",
    location: "Dubai, United Arab Emirates",
    timezone: "Asia/Dubai",
    languages: ["Arabic", "English"],
    overallLevel: "advanced",
    availability: { days: ["sunday", "tuesday", "thursday"], windows: ["evening"], mode: "online" },
    social: { linkedin: "https://linkedin.com/in/omarhaddad" },
    skills: [
      { skill: "Product Management", type: "teach", level: "expert", years: 11, description: "Discovery, sequencing, and stakeholder calm." },
      { skill: "Scrum", type: "teach", level: "advanced", years: 7, description: "Rituals that earn their calendar slot." },
      { skill: "SQL", type: "learn", level: "beginner", years: 0, description: "Want to pull my own answers." },
    ],
  },
  {
    name: "Elena Popov",
    username: "elena",
    email: "elena@skillswap.dev",
    bio: "Systems programmer who likes small tools that last. Trading Rust and Go for a frontend partner who cares about accessibility.",
    location: "Helsinki, Finland",
    timezone: "Europe/Helsinki",
    languages: ["Finnish", "English", "Russian"],
    overallLevel: "expert",
    availability: { days: ["monday", "wednesday", "friday"], windows: ["evening"], mode: "online" },
    social: { github: "https://github.com/epopov" },
    skills: [
      { skill: "Rust", type: "teach", level: "advanced", years: 5, description: "Ownership, testing, and CLI craft." },
      { skill: "Go", type: "teach", level: "expert", years: 7, description: "Services that stay readable." },
      { skill: "React", type: "learn", level: "beginner", years: 0, description: "Need a UI for an internal tool." },
      { skill: "Accessibility", type: "learn", level: "beginner", years: 0, description: "Want to ship something my dad can use." },
    ],
  },
  {
    name: "Grace Mwangi",
    username: "grace",
    email: "grace@skillswap.dev",
    bio: "Operations lead with a spreadsheet for everything. Teaching Excel modeling and looking for a Python on-ramp that respects beginners.",
    location: "Nairobi, Kenya",
    timezone: "Africa/Nairobi",
    languages: ["English", "Swahili"],
    overallLevel: "intermediate",
    availability: { days: ["tuesday", "thursday", "saturday"], windows: ["morning"], mode: "online" },
    social: { linkedin: "https://linkedin.com/in/gracemwangi" },
    skills: [
      { skill: "Excel", type: "teach", level: "expert", years: 10, description: "Models, lookups, and decision-ready sheets." },
      { skill: "Product Management", type: "learn", level: "beginner", years: 1, description: "Moving from ops into product." },
      { skill: "Python", type: "learn", level: "beginner", years: 0, description: "Want to automate the reports I already run." },
    ],
  },
  {
    name: "Carlos Mendes",
    username: "carlos",
    email: "carlos@skillswap.dev",
    bio: "Cross-platform mobile engineer. I can get a Flutter app on two stores; I want a Swift mentor for the details that matter.",
    location: "São Paulo, Brazil",
    timezone: "America/Sao_Paulo",
    languages: ["Portuguese", "English", "Spanish"],
    overallLevel: "advanced",
    availability: { days: ["monday", "wednesday", "friday"], windows: ["evening"], mode: "online" },
    social: { github: "https://github.com/cmendes" },
    skills: [
      { skill: "Flutter", type: "teach", level: "advanced", years: 5, description: "Navigation, state, and release discipline." },
      { skill: "React Native", type: "teach", level: "advanced", years: 4, description: "When React is already the team language." },
      { skill: "Swift", type: "learn", level: "beginner", years: 0, description: "Need native instincts, not just wrappers." },
    ],
  },
  {
    name: "Nadia Rahman",
    username: "nadia",
    email: "nadia@skillswap.dev",
    bio: "Django developer who ships admin tools that people actually like. Looking for a Docker coach so my laptop stops being a unique snowflake.",
    location: "Dhaka, Bangladesh",
    timezone: "Asia/Dhaka",
    languages: ["Bengali", "English"],
    overallLevel: "advanced",
    availability: { days: ["sunday", "tuesday", "thursday"], windows: ["evening"], mode: "online" },
    social: { github: "https://github.com/nrahman" },
    skills: [
      { skill: "Django", type: "teach", level: "expert", years: 7, description: "ORM, permissions, and pragmatic APIs." },
      { skill: "Python", type: "teach", level: "advanced", years: 8, description: "Readable code and tests that catch real bugs." },
      { skill: "Docker", type: "learn", level: "beginner", years: 0, description: "Want local and prod to stop arguing." },
    ],
  },
  {
    name: "Theo Martin",
    username: "theo",
    email: "theo@skillswap.dev",
    bio: "Musician who teaches French the same way I teach guitar — slowly, with songs you already love.",
    location: "Paris, France",
    timezone: "Europe/Paris",
    languages: ["French", "English"],
    overallLevel: "advanced",
    availability: { days: ["wednesday", "friday", "sunday"], windows: ["afternoon", "evening"], mode: "hybrid" },
    social: { website: "https://theomartin.audio" },
    skills: [
      { skill: "French", type: "teach", level: "expert", years: 12, description: "Conversation for travel and work." },
      { skill: "Guitar", type: "teach", level: "advanced", years: 15, description: "Rhythm first, then the pretty parts." },
      { skill: "Photography", type: "learn", level: "beginner", years: 0, description: "Want better photos of tiny gigs." },
    ],
  },
  {
    name: "Riley Brooks",
    username: "riley",
    email: "riley@skillswap.dev",
    bio: "Cloud engineer in Austin. Terraform is my love language. Looking for a Kubernetes pairing partner who will tell me when I am over-engineering.",
    location: "Austin, USA",
    timezone: "America/Chicago",
    languages: ["English"],
    overallLevel: "advanced",
    availability: { days: ["monday", "tuesday", "thursday"], windows: ["evening"], mode: "online" },
    social: { github: "https://github.com/rbrooks" },
    skills: [
      { skill: "AWS", type: "teach", level: "expert", years: 8, description: "IAM, networking, and cost that does not surprise finance." },
      { skill: "Terraform", type: "teach", level: "advanced", years: 5, description: "Modules you can live with in six months." },
      { skill: "Kubernetes", type: "learn", level: "intermediate", years: 1, description: "Want workload intuition, not just clusters." },
    ],
  },
  {
    name: "Fatima Zahra",
    username: "fatima",
    email: "fatima@skillswap.dev",
    bio: "Brand and interface designer. I will trade a visual system for someone who can walk me through modern frontend without the jargon." ,
    location: "Casablanca, Morocco",
    timezone: "Africa/Lagos",
    languages: ["Arabic", "French", "English"],
    overallLevel: "advanced",
    availability: { days: ["monday", "wednesday", "saturday"], windows: ["evening"], mode: "online" },
    social: { website: "https://studiofatima.co" },
    skills: [
      { skill: "Graphic Design", type: "teach", level: "expert", years: 9, description: "Type, color, and brand systems." },
      { skill: "Figma", type: "teach", level: "advanced", years: 5, description: "Components with constraints that hold." },
      { skill: "HTML & CSS", type: "learn", level: "beginner", years: 0, description: "Want to implement my own landing pages." },
      { skill: "JavaScript", type: "learn", level: "beginner", years: 0, description: "Just enough to make things move." },
    ],
  },
  {
    name: "Ben Park",
    username: "ben",
    email: "ben@skillswap.dev",
    bio: "Android engineer who still reads Kotlin stdlib for fun. Looking for a React Native partner for a family app.",
    location: "Seoul, South Korea",
    timezone: "Asia/Seoul",
    languages: ["Korean", "English"],
    overallLevel: "advanced",
    availability: { days: ["tuesday", "thursday", "sunday"], windows: ["evening"], mode: "online" },
    social: { github: "https://github.com/benpark" },
    skills: [
      { skill: "Kotlin", type: "teach", level: "expert", years: 7, description: "Android architecture and coroutines without the magic." },
      { skill: "Java", type: "teach", level: "advanced", years: 9, description: "Legacy code that still has to ship." },
      { skill: "React Native", type: "learn", level: "beginner", years: 0, description: "Need the React mental model." },
    ],
  },
  {
    name: "Isla Thompson",
    username: "isla",
    email: "isla@skillswap.dev",
    bio: "Accessibility specialist. I teach semantic HTML like it is a kindness. Looking for a React coach so the kindness survives the component tree.",
    location: "Sydney, Australia",
    timezone: "Australia/Sydney",
    languages: ["English"],
    overallLevel: "advanced",
    availability: { days: ["monday", "wednesday", "friday"], windows: ["morning"], mode: "online" },
    social: { website: "https://isla.a11y" },
    skills: [
      { skill: "Accessibility", type: "teach", level: "expert", years: 8, description: "Audits, patterns, and practical repairs." },
      { skill: "HTML & CSS", type: "teach", level: "expert", years: 11, description: "Structure first, decoration second." },
      { skill: "React", type: "learn", level: "beginner", years: 1, description: "Want accessible components, not div soup." },
    ],
  },
  {
    name: "Mateo Silva",
    username: "mateo",
    email: "mateo@skillswap.dev",
    bio: "Database engineer. I can make a slow query confess. Trading Postgres hours for Redis patterns that are not just 'put it in cache'.",
    location: "Bogotá, Colombia",
    timezone: "America/Bogota",
    languages: ["Spanish", "English"],
    overallLevel: "expert",
    availability: { days: ["tuesday", "thursday", "friday"], windows: ["evening"], mode: "online" },
    social: { github: "https://github.com/msilva" },
    skills: [
      { skill: "PostgreSQL", type: "teach", level: "expert", years: 10, description: "Indexing, EXPLAIN, and careful migrations." },
      { skill: "MySQL", type: "teach", level: "advanced", years: 8, description: "When the app already lives there." },
      { skill: "SQL", type: "teach", level: "expert", years: 12, description: "Set-based thinking for application people." },
      { skill: "Redis", type: "learn", level: "intermediate", years: 1, description: "Want the right data structures, not just SET." },
    ],
  },
  {
    name: "Yara Hassan",
    username: "yara",
    email: "yara@skillswap.dev",
    bio: "Security engineer who reviews threat models the way others review PRs. Looking for cloud pairing so the secure path is also the easy path.",
    location: "Cairo, Egypt",
    timezone: "Africa/Cairo",
    languages: ["Arabic", "English"],
    overallLevel: "advanced",
    availability: { days: ["sunday", "monday", "wednesday"], windows: ["evening"], mode: "online" },
    social: { github: "https://github.com/yhassan" },
    skills: [
      { skill: "Cybersecurity", type: "teach", level: "expert", years: 8, description: "Practical threat modeling for product teams." },
      { skill: "Linux", type: "teach", level: "advanced", years: 9, description: "Hardening without breaking the build." },
      { skill: "AWS", type: "learn", level: "beginner", years: 1, description: "Need cloud defaults that are not a trap." },
    ],
  },
  {
    name: "Chris Patel",
    username: "chris",
    email: "chris@skillswap.dev",
    bio: "Full-stack engineer who lives in Next.js. I want a Laravel mentor so I can stop treating PHP as a rumor.",
    location: "Toronto, Canada",
    timezone: "America/Toronto",
    languages: ["English", "Gujarati"],
    overallLevel: "advanced",
    availability: { days: ["monday", "wednesday", "thursday"], windows: ["evening"], mode: "online" },
    social: { github: "https://github.com/cpatel" },
    skills: [
      { skill: "Next.js", type: "teach", level: "expert", years: 5, description: "App Router, data fetching, and production caching." },
      { skill: "TypeScript", type: "teach", level: "advanced", years: 6, description: "Types that survive a refactor." },
      { skill: "React", type: "teach", level: "advanced", years: 7, description: "State, effects, and when not to use either." },
      { skill: "Laravel", type: "learn", level: "beginner", years: 0, description: "Need the Laravel way, not a Node translation." },
    ],
  },
  {
    name: "Leila Farouk",
    username: "leila",
    email: "leila@skillswap.dev",
    bio: "Designer moving into product. I can teach critique and flows; I want a PM who will let me sit in on real tradeoffs.",
    location: "Paris, France",
    timezone: "Europe/Paris",
    languages: ["French", "English", "Arabic"],
    overallLevel: "advanced",
    availability: { days: ["tuesday", "thursday", "saturday"], windows: ["evening"], mode: "hybrid" },
    social: { website: "https://leilaf.design" },
    skills: [
      { skill: "UI/UX", type: "teach", level: "advanced", years: 6, description: "Research-lite, craft-heavy product design." },
      { skill: "Figma", type: "teach", level: "advanced", years: 5, description: "Libraries that do not rot." },
      { skill: "Product Management", type: "learn", level: "beginner", years: 0, description: "Want the decision-making, not just the tickets." },
    ],
  },
  {
    name: "Jonas Eriksson",
    username: "jonas",
    email: "jonas@skillswap.dev",
    bio: "Go engineer who containers everything, including the coffee machine. Looking for a Kubernetes pairing buddy in nearby timezones.",
    location: "Stockholm, Sweden",
    timezone: "Europe/Berlin",
    languages: ["Swedish", "English"],
    overallLevel: "advanced",
    availability: { days: ["tuesday", "wednesday", "sunday"], windows: ["evening"], mode: "online" },
    social: { github: "https://github.com/jeriksson" },
    skills: [
      { skill: "Go", type: "teach", level: "expert", years: 8, description: "Services, testing, and small interfaces." },
      { skill: "Docker", type: "teach", level: "advanced", years: 6, description: "Build pipelines that do not surprise night shift." },
      { skill: "Kubernetes", type: "learn", level: "intermediate", years: 2, description: "Ready for workload design, not just hello-world." },
    ],
  },
  {
    name: "Amara Johnson",
    username: "amara",
    email: "amara@skillswap.dev",
    bio: "Career coach and former classroom teacher. I help people sound like themselves in rooms that were not built for them.",
    location: "Atlanta, USA",
    timezone: "America/New_York",
    languages: ["English"],
    overallLevel: "advanced",
    availability: { days: ["monday", "wednesday", "saturday"], windows: ["afternoon", "evening"], mode: "hybrid" },
    social: { website: "https://withamara.co" },
    skills: [
      { skill: "Public Speaking", type: "teach", level: "expert", years: 12, description: "Talks, interviews, and the pause." },
      { skill: "Content Writing", type: "teach", level: "advanced", years: 7, description: "Voice that survives a committee." },
      { skill: "Excel", type: "learn", level: "beginner", years: 0, description: "Need better workshop metrics." },
    ],
  },
  {
    name: "Hugo Bernard",
    username: "hugo",
    email: "hugo@skillswap.dev",
    bio: "Vue engineer who is finally ready to learn React without the tribalism. I still think single-file components are a gift.",
    location: "Lyon, France",
    timezone: "Europe/Paris",
    languages: ["French", "English"],
    overallLevel: "advanced",
    availability: { days: ["monday", "thursday", "friday"], windows: ["evening"], mode: "online" },
    social: { github: "https://github.com/hbernard" },
    skills: [
      { skill: "Vue.js", type: "teach", level: "expert", years: 7, description: "Composition API and design systems." },
      { skill: "JavaScript", type: "teach", level: "advanced", years: 9, description: "Language fundamentals without the trivia." },
      { skill: "React", type: "learn", level: "beginner", years: 0, description: "Need the idioms, not a translation layer." },
    ],
  },
  {
    name: "Sakura Ito",
    username: "sakura",
    email: "sakura@skillswap.dev",
    bio: "Illustrator moving into product design. I can teach visual composition; I want Figma systems that do not flatten the drawing.",
    location: "Osaka, Japan",
    timezone: "Asia/Tokyo",
    languages: ["Japanese", "English"],
    overallLevel: "intermediate",
    availability: { days: ["wednesday", "friday", "sunday"], windows: ["morning"], mode: "online" },
    social: { website: "https://sakuraito.art" },
    skills: [
      { skill: "Graphic Design", type: "teach", level: "advanced", years: 8, description: "Composition, color, and editorial layout." },
      { skill: "Photography", type: "teach", level: "intermediate", years: 4, description: "Quiet street work and still life." },
      { skill: "Figma", type: "learn", level: "beginner", years: 0, description: "Need components without losing illustration." },
      { skill: "UI/UX", type: "learn", level: "beginner", years: 0, description: "Want product constraints that make work better." },
    ],
  },
  {
    name: "Marco Bianchi",
    username: "marco",
    email: "marco@skillswap.dev",
    bio: "PHP and Laravel developer in Rome. I still believe in server-rendered pages. Looking for Docker so my teammates can run the app on day one.",
    location: "Rome, Italy",
    timezone: "Europe/Berlin",
    languages: ["Italian", "English"],
    overallLevel: "advanced",
    availability: { days: ["tuesday", "thursday", "saturday"], windows: ["evening"], mode: "online" },
    social: { github: "https://github.com/mbianchi" },
    skills: [
      { skill: "PHP", type: "teach", level: "expert", years: 11, description: "Modern PHP, packaging, and testing." },
      { skill: "Laravel", type: "teach", level: "advanced", years: 7, description: "Domain modeling, queues, and policies." },
      { skill: "MySQL", type: "teach", level: "advanced", years: 9, description: "Schema design for growing apps." },
      { skill: "Docker", type: "learn", level: "beginner", years: 0, description: "Want onboarding that is not a wiki page." },
    ],
  },
  {
    name: "Zoe Mitchell",
    username: "zoe",
    email: "zoe@skillswap.dev",
    bio: "ML researcher who wants product instincts. I can teach evaluation and experiment design if you can teach me how teams actually decide.",
    location: "Seattle, USA",
    timezone: "America/Los_Angeles",
    languages: ["English"],
    overallLevel: "advanced",
    availability: { days: ["monday", "wednesday", "friday"], windows: ["afternoon"], mode: "online" },
    social: { github: "https://github.com/zmitchell" },
    skills: [
      { skill: "Machine Learning", type: "teach", level: "expert", years: 7, description: "Evaluation, leakage, and honest metrics." },
      { skill: "Python", type: "teach", level: "advanced", years: 8, description: "Research code that other people can run." },
      { skill: "Product Management", type: "learn", level: "beginner", years: 0, description: "Want to take a model to a roadmap." },
    ],
  },
];

const DAY_INDEX: Record<string, number> = {
  sunday: 0,
  monday: 1,
  tuesday: 2,
  wednesday: 3,
  thursday: 4,
  friday: 5,
  saturday: 6,
};

const WINDOW_MINUTES: Record<string, [number, number]> = {
  morning: [9 * 60, 12 * 60],
  afternoon: [13 * 60, 17 * 60],
  evening: [18 * 60, 21 * 60],
  night: [21 * 60, 23 * 60],
};

function hoursAgo(hours: number) {
  return new Date(Date.now() - hours * 60 * 60 * 1000);
}

function hoursFromNow(hours: number) {
  return new Date(Date.now() + hours * 60 * 60 * 1000);
}

export async function seedDatabase() {
  const existing = await db.select({ id: users.id }).from(users).limit(1);
  if (existing.length > 0) {
    return { seeded: false, message: "Database already has users." };
  }

  const passwordHash = await bcrypt.hash("Password123!", 10);

  const categoryRows = await db.insert(skillCategories).values(CATEGORIES).returning();
  const categoryBySlug = new Map(categoryRows.map((row) => [row.slug, row]));

  const skillRows = await db
    .insert(skills)
    .values(
      SKILLS.map((skill) => ({
        name: skill.name,
        slug: skill.slug,
        categoryId: categoryBySlug.get(skill.category)!.id,
        description: skill.description,
        status: "active",
      })),
    )
    .returning();
  const skillByName = new Map(skillRows.map((row) => [row.name, row]));

  const userRows = await db
    .insert(users)
    .values(
      PEOPLE.map((person) => ({
        name: person.name,
        username: person.username,
        email: person.email,
        passwordHash,
        role: person.role ?? "user",
        status: "active" as const,
        emailVerifiedAt: new Date(),
      })),
    )
    .returning();
  const userByUsername = new Map(userRows.map((row) => [row.username, row]));

  await db.insert(profiles).values(
    PEOPLE.map((person, index) => ({
      userId: userByUsername.get(person.username)!.id,
      photoUrl: PHOTOS[index % PHOTOS.length],
      bio: person.bio,
      location: person.location,
      timezone: person.timezone,
      languages: person.languages,
      overallLevel: person.overallLevel,
      availability: person.availability,
      socialLinks: person.social,
    })),
  );

  const skillRecords = PEOPLE.flatMap((person) =>
    person.skills.map((item) => ({
      userId: userByUsername.get(person.username)!.id,
      skillId: skillByName.get(item.skill)!.id,
      skillType: item.type,
      level: item.level,
      yearsExperience: item.years,
      description: item.description,
    })),
  );
  await db.insert(userSkills).values(skillRecords);

  const availabilityRows = PEOPLE.flatMap((person) => {
    const userId = userByUsername.get(person.username)!.id;
    return person.availability.days.flatMap((day) =>
      person.availability.windows.map((windowName) => {
        const [startMinute, endMinute] = WINDOW_MINUTES[windowName];
        return {
          userId,
          dayOfWeek: DAY_INDEX[day],
          startMinute,
          endMinute,
        };
      }),
    );
  });
  await db.insert(userAvailability).values(availabilityRows);

  const accounts = await db
    .insert(timeCreditAccounts)
    .values(userRows.map((user) => ({ userId: user.id, balanceHundredths: SIGNUP_BONUS_HUNDREDTHS })))
    .returning();
  const accountByUser = new Map(accounts.map((row) => [row.userId, row]));
  await db.insert(timeCreditTransactions).values(
    accounts.map((account) => ({
      accountId: account.id,
      userId: account.userId,
      direction: "signup" as const,
      amountHundredths: SIGNUP_BONUS_HUNDREDTHS,
      balanceAfter: SIGNUP_BONUS_HUNDREDTHS,
      description: "Welcome bonus — 3.00 time credits",
    })),
  );

  const alex = userByUsername.get("alex")!;
  const jordan = userByUsername.get("jordan")!;
  const priya = userByUsername.get("priya")!;
  const noah = userByUsername.get("noah")!;
  const hannah = userByUsername.get("hannah")!;
  const jonas = userByUsername.get("jonas")!;
  const diego = userByUsername.get("diego")!;
  const isla = userByUsername.get("isla")!;
  const marco = userByUsername.get("marco")!;
  const chris = userByUsername.get("chris")!;
  const amina = userByUsername.get("amina")!;
  const amara = userByUsername.get("amara")!;
  const kenji = userByUsername.get("kenji")!;
  const carlos = userByUsername.get("carlos")!;

  const laravel = skillByName.get("Laravel")!;
  const react = skillByName.get("React")!;
  const python = skillByName.get("Python")!;
  const node = skillByName.get("Node.js")!;
  const docker = skillByName.get("Docker")!;
  const go = skillByName.get("Go")!;
  const uiux = skillByName.get("UI/UX")!;
  const a11y = skillByName.get("Accessibility")!;
  const speaking = skillByName.get("Public Speaking")!;
  const writing = skillByName.get("Content Writing")!;
  const swift = skillByName.get("Swift")!;
  const flutter = skillByName.get("Flutter")!;

  const [reqAlexJordan] = await db
    .insert(exchangeRequests)
    .values({
      senderId: alex.id,
      receiverId: jordan.id,
      skillOfferedId: laravel.id,
      skillRequestedId: react.id,
      message:
        "Your React teaching notes from the community board caught my eye. I can walk you through Laravel policies and queues if you will rescue my component tree.",
      proposedMinutes: 90,
      status: "accepted",
      lastActorId: jordan.id,
    })
    .returning();

  const [reqPriyaNoah] = await db
    .insert(exchangeRequests)
    .values({
      senderId: priya.id,
      receiverId: noah.id,
      skillOfferedId: python.id,
      skillRequestedId: node.id,
      message: "I can demystify model evaluation if you help me ship a small Node service that is not a notebook.",
      proposedMinutes: 60,
      status: "accepted",
      lastActorId: noah.id,
    })
    .returning();

  await db.insert(exchangeRequests).values([
    {
      senderId: diego.id,
      receiverId: isla.id,
      skillOfferedId: uiux.id,
      skillRequestedId: a11y.id,
      message: "I would love a ruthless accessibility pass on a booking flow. I can trade a full UX critique.",
      proposedMinutes: 60,
      status: "pending",
      lastActorId: diego.id,
    },
    {
      senderId: chris.id,
      receiverId: marco.id,
      skillOfferedId: react.id,
      skillRequestedId: laravel.id,
      message: "Need a Laravel mental model. Happy to teach App Router in return.",
      proposedMinutes: 90,
      status: "pending",
      lastActorId: chris.id,
    },
    {
      senderId: amina.id,
      receiverId: amara.id,
      skillOfferedId: writing.id,
      skillRequestedId: speaking.id,
      message: "I can edit your workshop copy if you coach me through a 10-minute talk.",
      proposedMinutes: 60,
      status: "countered",
      lastActorId: amara.id,
    },
    {
      senderId: kenji.id,
      receiverId: carlos.id,
      skillOfferedId: swift.id,
      skillRequestedId: flutter.id,
      message: "SwiftUI for Flutter — even trade?",
      proposedMinutes: 75,
      status: "rejected",
      lastActorId: carlos.id,
    },
  ]);

  const [exAlex] = await db
    .insert(exchanges)
    .values({
      requestId: reqAlexJordan.id,
      userAId: alex.id,
      userBId: jordan.id,
      skillAToBId: laravel.id,
      skillBToAId: react.id,
      startDate: hoursAgo(20 * 24),
      status: "active",
      plannedMinutes: 240,
      completedMinutes: 120,
    })
    .returning();
  const [exPriya] = await db
    .insert(exchanges)
    .values({
      requestId: reqPriyaNoah.id,
      userAId: priya.id,
      userBId: noah.id,
      skillAToBId: python.id,
      skillBToAId: node.id,
      startDate: hoursAgo(12 * 24),
      status: "completed",
      plannedMinutes: 120,
      completedMinutes: 120,
    })
    .returning();
  const [exHannah] = await db
    .insert(exchanges)
    .values({
      userAId: hannah.id,
      userBId: jonas.id,
      skillAToBId: docker.id,
      skillBToAId: go.id,
      startDate: hoursAgo(8 * 24),
      status: "scheduled",
      plannedMinutes: 120,
      completedMinutes: 0,
    })
    .returning();

  const pastStart = hoursAgo(10 * 24);
  const pastEnd = new Date(pastStart.getTime() + 90 * 60 * 1000);
  const pastStart2 = hoursAgo(6 * 24);
  const pastEnd2 = new Date(pastStart2.getTime() + 90 * 60 * 1000);
  const priyaStart = hoursAgo(9 * 24);
  const priyaEnd = new Date(priyaStart.getTime() + 60 * 60 * 1000);
  const noahStart = hoursAgo(5 * 24);
  const noahEnd = new Date(noahStart.getTime() + 60 * 60 * 1000);

  const [session1] = await db
    .insert(learningSessions)
    .values({
      exchangeId: exAlex.id,
      teacherId: alex.id,
      learnerId: jordan.id,
      skillId: laravel.id,
      startsAt: pastStart,
      endsAt: pastEnd,
      durationMinutes: 90,
      meetingUrl: "https://meet.skillswap.dev/alex-jordan-laravel",
      notes: "Covered service containers, form requests, and policy design.",
      status: "completed",
      reminderSent: true,
      creditsApplied: true,
    })
    .returning();
  const [session2] = await db
    .insert(learningSessions)
    .values({
      exchangeId: exAlex.id,
      teacherId: jordan.id,
      learnerId: alex.id,
      skillId: react.id,
      startsAt: pastStart2,
      endsAt: pastEnd2,
      durationMinutes: 90,
      meetingUrl: "https://meet.skillswap.dev/jordan-alex-react",
      notes: "Built a match card component and talked through state.",
      status: "completed",
      reminderSent: true,
      creditsApplied: true,
    })
    .returning();
  const [session3] = await db
    .insert(learningSessions)
    .values({
      exchangeId: exPriya.id,
      teacherId: priya.id,
      learnerId: noah.id,
      skillId: python.id,
      startsAt: priyaStart,
      endsAt: priyaEnd,
      durationMinutes: 60,
      meetingUrl: "https://meet.skillswap.dev/priya-noah-python",
      notes: "Train/test splits and leakage.",
      status: "completed",
      reminderSent: true,
      creditsApplied: true,
    })
    .returning();
  const [session4] = await db
    .insert(learningSessions)
    .values({
      exchangeId: exPriya.id,
      teacherId: noah.id,
      learnerId: priya.id,
      skillId: node.id,
      startsAt: noahStart,
      endsAt: noahEnd,
      durationMinutes: 60,
      meetingUrl: "https://meet.skillswap.dev/noah-priya-node",
      notes: "A tiny service with tests.",
      status: "completed",
      reminderSent: true,
      creditsApplied: true,
    })
    .returning();

  const upcomingStart = hoursFromNow(30);
  const upcomingEnd = new Date(upcomingStart.getTime() + 90 * 60 * 1000);
  await db.insert(learningSessions).values([
    {
      exchangeId: exAlex.id,
      teacherId: alex.id,
      learnerId: jordan.id,
      skillId: laravel.id,
      startsAt: upcomingStart,
      endsAt: upcomingEnd,
      durationMinutes: 90,
      meetingUrl: "https://meet.skillswap.dev/alex-jordan-queues",
      notes: "Queues, jobs, and failed job handling.",
      status: "scheduled",
      reminderSent: false,
      creditsApplied: false,
    },
    {
      exchangeId: exHannah.id,
      teacherId: hannah.id,
      learnerId: jonas.id,
      skillId: docker.id,
      startsAt: hoursFromNow(8),
      endsAt: new Date(hoursFromNow(8).getTime() + 60 * 60 * 1000),
      durationMinutes: 60,
      meetingUrl: "https://meet.skillswap.dev/hannah-jonas-docker",
      notes: "Multi-stage builds.",
      status: "scheduled",
      reminderSent: false,
      creditsApplied: false,
    },
  ]);

  async function applySeedTransfer(teacherId: number, learnerId: number, minutes: number, sessionId: number) {
    const amount = Math.round((minutes / 60) * 100);
    const teacherAccount = accountByUser.get(teacherId)!;
    const learnerAccount = accountByUser.get(learnerId)!;
    const learnerNext = learnerAccount.balanceHundredths - amount;
    const teacherNext = teacherAccount.balanceHundredths + amount;
    learnerAccount.balanceHundredths = learnerNext;
    teacherAccount.balanceHundredths = teacherNext;
    await db
      .update(timeCreditAccounts)
      .set({ balanceHundredths: learnerNext })
      .where(eq(timeCreditAccounts.id, learnerAccount.id));
    await db
      .update(timeCreditAccounts)
      .set({ balanceHundredths: teacherNext })
      .where(eq(timeCreditAccounts.id, teacherAccount.id));
    await db.insert(timeCreditTransactions).values([
      {
        accountId: learnerAccount.id,
        userId: learnerId,
        direction: "spend",
        amountHundredths: amount,
        balanceAfter: learnerNext,
        sessionId,
        description: `Spent on learning session #${sessionId}`,
      },
      {
        accountId: teacherAccount.id,
        userId: teacherId,
        direction: "earn",
        amountHundredths: amount,
        balanceAfter: teacherNext,
        sessionId,
        description: `Earned teaching session #${sessionId}`,
      },
    ]);
  }

  await applySeedTransfer(alex.id, jordan.id, 90, session1.id);
  await applySeedTransfer(jordan.id, alex.id, 90, session2.id);
  await applySeedTransfer(priya.id, noah.id, 60, session3.id);
  await applySeedTransfer(noah.id, priya.id, 60, session4.id);

  await db.insert(reviews).values([
    {
      sessionId: session1.id,
      reviewerId: jordan.id,
      revieweeId: alex.id,
      rating: 5,
      communication: 5,
      knowledge: 5,
      reliability: 5,
      punctuality: 4,
      comment: "Alex made Laravel policies feel obvious. Came prepared with a tiny app we could break together.",
    },
    {
      sessionId: session1.id,
      reviewerId: alex.id,
      revieweeId: jordan.id,
      rating: 5,
      communication: 5,
      knowledge: 4,
      reliability: 5,
      punctuality: 5,
      comment: "Jordan asked precise questions and took notes I could reuse. Easy to teach.",
    },
    {
      sessionId: session2.id,
      reviewerId: alex.id,
      revieweeId: jordan.id,
      rating: 5,
      communication: 5,
      knowledge: 5,
      reliability: 5,
      punctuality: 5,
      comment: "Best React explanation I have had. We shipped a real component, not a todo list.",
    },
    {
      sessionId: session2.id,
      reviewerId: jordan.id,
      revieweeId: alex.id,
      rating: 4,
      communication: 5,
      knowledge: 4,
      reliability: 5,
      punctuality: 4,
      comment: "Curious learner, a little ambitious on time, still a great pairing.",
    },
    {
      sessionId: session3.id,
      reviewerId: noah.id,
      revieweeId: priya.id,
      rating: 5,
      communication: 5,
      knowledge: 5,
      reliability: 5,
      punctuality: 5,
      comment: "Priya destroyed my sloppy split without making me feel small. Rare combo.",
    },
    {
      sessionId: session4.id,
      reviewerId: priya.id,
      revieweeId: noah.id,
      rating: 5,
      communication: 4,
      knowledge: 5,
      reliability: 5,
      punctuality: 5,
      comment: "Practical Node service, tests included. I left with something running.",
    },
  ]);

  const [convoAJ] = await db
    .insert(conversations)
    .values({ userAId: alex.id, userBId: jordan.id, lastMessageAt: hoursAgo(2) })
    .returning();
  const [convoPN] = await db
    .insert(conversations)
    .values({ userAId: Math.min(priya.id, noah.id), userBId: Math.max(priya.id, noah.id), lastMessageAt: hoursAgo(20) })
    .returning();

  await db.insert(messages).values([
    {
      conversationId: convoAJ.id,
      senderId: alex.id,
      body: "Thanks for yesterday — I refactored the match card like you suggested.",
      createdAt: hoursAgo(5),
      readAt: hoursAgo(4),
    },
    {
      conversationId: convoAJ.id,
      senderId: jordan.id,
      body: "Looks cleaner already. Want to keep Thursday for queues, or swap to testing?",
      createdAt: hoursAgo(4),
      readAt: hoursAgo(3),
    },
    {
      conversationId: convoAJ.id,
      senderId: alex.id,
      body: "Queues. I keep losing jobs in local and I am tired of pretending it is fine.",
      createdAt: hoursAgo(2),
      readAt: null,
    },
    {
      conversationId: convoPN.id,
      senderId: priya.id,
      body: "I pushed the evaluation notebook with comments. Ignore the last chart, it is theatrical.",
      createdAt: hoursAgo(22),
      readAt: hoursAgo(21),
    },
    {
      conversationId: convoPN.id,
      senderId: noah.id,
      body: "Theatrical charts are my weakness. Service is up — sending the repo.",
      createdAt: hoursAgo(20),
      readAt: hoursAgo(19),
    },
  ]);

  const maya = userByUsername.get("maya")!;
  await db.insert(exchangeRequests).values({
    senderId: diego.id,
    receiverId: maya.id,
    skillOfferedId: uiux.id,
    skillRequestedId: skillByName.get("Product Management")!.id,
    message:
      "Maya — would love your eyes on a community onboarding flow. I can trade a full UX critique session.",
    proposedMinutes: 60,
    status: "pending",
    lastActorId: diego.id,
  });
  const [convoMD] = await db
    .insert(conversations)
    .values({ userAId: maya.id, userBId: diego.id, lastMessageAt: hoursAgo(3) })
    .returning();
  await db.insert(messages).values({
    conversationId: convoMD.id,
    senderId: diego.id,
    body: "Hi Maya! Sent you a request — happy to start with an onboarding audit.",
    createdAt: hoursAgo(3),
  });

  await db.insert(notifications).values([
    {
      userId: jordan.id,
      type: "request_accepted",
      title: "Exchange accepted",
      body: "Alex accepted your skill exchange. You can now schedule sessions.",
      link: `/exchanges/${exAlex.id}`,
      createdAt: hoursAgo(19 * 24),
    },
    {
      userId: alex.id,
      type: "session_scheduled",
      title: "Session scheduled",
      body: "A Laravel session is on the calendar.",
      link: "/sessions",
      createdAt: hoursAgo(2),
    },
    {
      userId: isla.id,
      type: "new_request",
      title: "New exchange request",
      body: "Diego Alvarez wants to swap UI/UX for Accessibility.",
      link: "/requests",
      createdAt: hoursAgo(6),
    },
    {
      userId: marco.id,
      type: "new_request",
      title: "New exchange request",
      body: "Chris Patel wants to learn Laravel.",
      link: "/requests",
      createdAt: hoursAgo(8),
    },
  ]);

  await db.insert(reports).values([
    {
      reporterId: isla.id,
      reportedUserId: kenji.id,
      reason: "other",
      details: "Session notes mentioned a third-party paid course dump. Might be nothing — flagging for review.",
      status: "open",
    },
  ]);

  await db.insert(emailVerificationTokens).values({
    userId: alex.id,
    tokenHash: hashToken("demo-verify-token"),
    expiresAt: hoursFromNow(72),
  });
  await db.insert(passwordResetTokens).values({
    userId: alex.id,
    tokenHash: hashToken("demo-reset-token"),
    expiresAt: hoursFromNow(2),
  });

  for (const person of [alex, jordan, priya, noah, hannah, jonas]) {
    await recalculateReputation(person.id);
  }

  return { seeded: true, users: userRows.length, skills: skillRows.length };
}

async function run() {
  const result = await seedDatabase();
  console.log(result);
  process.exit(0);
}

if (process.argv[1] && process.argv[1].includes("seed")) {
  run().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}
