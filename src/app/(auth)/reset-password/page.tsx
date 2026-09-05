import { ResetForm } from "@/components/forms";

export default async function ResetPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;
  return (
    <div>
      <h1 className="font-display text-4xl">Choose a new password</h1>
      <div className="mt-8">
        <ResetForm token={token ?? ""} />
      </div>
    </div>
  );
}
