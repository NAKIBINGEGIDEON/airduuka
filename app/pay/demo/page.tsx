"use client";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";

function Demo() {
  const id = useSearchParams().get("order") ?? "";
  const [busy, setBusy] = useState(false);
  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <div className="card p-8 text-center">
        <div className="text-5xl">📲</div>
        <h1 className="mt-3 text-xl font-bold">Demo payment</h1>
        <p className="mt-2 text-sm text-ink-500">Flutterwave keys are not set yet, so this page simulates the MTN / Airtel Mobile Money prompt. Once keys are added, customers go to the real Flutterwave checkout instead.</p>
        <button
          disabled={busy}
          className="btn-primary mt-6 w-full"
          onClick={async () => {
            setBusy(true);
            await fetch("/api/pay/demo", { method: "POST", body: JSON.stringify({ orderId: id }) });
            location.href = `/order/${id}`;
          }}
        >
          Approve payment (simulate)
        </button>
      </div>
    </div>
  );
}
export default function Page() {
  return <Suspense><Demo /></Suspense>;
}
