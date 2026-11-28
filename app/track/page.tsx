import { redirect } from "next/navigation";
import { findOrderByRef } from "@/lib/orders";

export const dynamic = "force-dynamic";

export default async function Track({ searchParams }: { searchParams: Promise<{ ref?: string }> }) {
  const { ref } = await searchParams;
  let notFound = false;
  if (ref) {
    const o = await findOrderByRef(ref.trim().toUpperCase());
    if (o) redirect(`/order/${o.id}`);
    notFound = true;
  }
  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <form className="card p-8">
        <h1 className="text-xl font-bold">Track your order</h1>
        <p className="mt-1 text-sm text-ink-500">Enter the order number we sent you, e.g. AD-7K2Q9XAB.</p>
        <input name="ref" defaultValue={ref} className="input mt-4" placeholder="AD-XXXXXX" required />
        {notFound && <p className="mt-2 text-sm text-red-500">We couldn&apos;t find that order.</p>}
        <button className="btn-primary mt-4 w-full">Track</button>
      </form>
    </div>
  );
}
