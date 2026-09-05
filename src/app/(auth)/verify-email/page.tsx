import { VerifyButton } from "@/components/forms";

export default async function VerifyPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;
  return (
    <div>
      <h1 className="font-display text-4xl">Verify your email</h1>
      <p className="mt-2 text-ink-soft">
        In production this arrives by email. Here, confirm the token from registration.
      </p>
      <div className="mt-8">
        <VerifyButton token={token ?? ""} />
      </div>
    </div>
  );
}
