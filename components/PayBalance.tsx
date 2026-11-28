"use client";
import { useState } from "react";

export default function PayBalance({ orderId, label }: { orderId: string; label: string }) {
  const [busy, setBusy] = useState(false);
  return (
    <button
      disabled={busy}
      className="btn-primary mt-5"
      onClick={async () => {
        setBusy(true);
        const r = await fetch("/api/orders/balance", { method: "POST", body: JSON.stringify({ orderId }) });
        const j = await r.json();
        if (j.payUrl) location.href = j.payUrl;
        else setBusy(false);
      }}
    >
      {busy ? "Connecting…" : label}
    </button>
  );
}
