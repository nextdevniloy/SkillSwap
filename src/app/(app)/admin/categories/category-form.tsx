"use client";

import { useRouter } from "next/navigation";

export function CategoryForm() {
  const router = useRouter();
  return (
    <form
      className="grid gap-3 md:grid-cols-[1fr_1fr_auto]"
      onSubmit={async (e) => {
        e.preventDefault();
        const el = e.currentTarget;
        const form = new FormData(el);
        const res = await fetch("/api/admin/categories", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: form.get("name"),
            description: form.get("description"),
          }),
        });
        if (!res.ok) return;
        el.reset();
        router.refresh();
      }}
    >
      <input name="name" placeholder="Category name" required />
      <input name="description" placeholder="Description" />
      <button className="btn btn-primary py-2">Add</button>
    </form>
  );
}
