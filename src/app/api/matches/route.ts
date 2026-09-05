import { getCurrentUser } from "@/lib/auth";
import { jsonError, jsonOk } from "@/lib/http";
import { matchAgainstUser } from "@/lib/queries";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) return jsonError("Unauthorized", 401);
  const url = new URL(request.url);
  const results = await matchAgainstUser(user.id, {
    skillId: Number(url.searchParams.get("skillId") || 0) || undefined,
    categoryId: Number(url.searchParams.get("categoryId") || 0) || undefined,
    level: url.searchParams.get("level") || undefined,
    location: url.searchParams.get("location") || undefined,
    language: url.searchParams.get("language") || undefined,
    mode: url.searchParams.get("mode") || undefined,
    minRating: Number(url.searchParams.get("minRating") || 0) || undefined,
    minMatch: Number(url.searchParams.get("minMatch") || 0) || undefined,
    q: url.searchParams.get("q") || undefined,
  });
  return jsonOk({
    matches: results.slice(0, 40).map((item) => ({
      user: {
        id: item.row.id,
        name: item.row.name,
        username: item.row.username,
        photoUrl: item.row.photoUrl,
        bio: item.row.bio,
        location: item.row.location,
        trustScore: item.row.trustScore,
        averageRating: item.row.averageRating,
      },
      score: item.match.score,
      reasons: item.match.reasons,
      skills: item.person.skills,
    })),
  });
}
