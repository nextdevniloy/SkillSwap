import { jsonOk } from "@/lib/http";
import { seedDatabase } from "@/db/seed";

export const dynamic = "force-dynamic";

export async function POST() {
  const result = await seedDatabase();
  return jsonOk(result);
}

export async function GET() {
  const result = await seedDatabase();
  return jsonOk(result);
}
