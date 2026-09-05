"use client";

export default function AppError({
  error,
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
  return (
    <div className="card p-8">
      <h1 className="font-display text-3xl">Something broke</h1>
      <p className="mt-2 text-ink-soft">{error.message}</p>
      <button className="btn btn-primary mt-4" onClick={reset}>
        Try again
      </button>
    </div>
  );
}
