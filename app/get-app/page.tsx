import type { Metadata } from "next";
import { IosSteps, InstallButton } from "@/components/InstallApp";

export const metadata: Metadata = {
  title: "Get the app",
  description: "Install the Airduuka app on your Android phone or iPhone. Free, no app store needed.",
};

export default function GetApp() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <div className="flex flex-col items-center text-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/icons/icon-192.png" alt="Airduuka app icon" className="h-24 w-24 rounded-3xl shadow-card" />
        <h1 className="h2 mt-6">Get the Airduuka app</h1>
        <p className="mt-3 max-w-lg text-ink-500">
          Shop China from your home screen. No app store, no big download: it installs in a few seconds, uses less data, and you can still look at pages you opened before when the network is weak.
        </p>
        <div className="mt-8"><InstallButton /></div>
      </div>

      <div className="mt-14 grid gap-6 md:grid-cols-2">
        <section className="rounded-2xl p-6 ring-1 ring-ink-100">
          <h2 className="text-lg font-bold">🤖 Android (Chrome)</h2>
          <ol className="mt-4 space-y-3 text-sm">
            <li className="flex gap-3"><b className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-brand-500 text-xs text-white">1</b><span>Open the Airduuka website in <b>Chrome</b>.</span></li>
            <li className="flex gap-3"><b className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-brand-500 text-xs text-white">2</b><span>Tap <b>Install app</b> on the purple banner, or the button above. No banner? Tap the <b>⋮</b> menu and choose <b>Install app</b> (or <b>Add to Home screen</b>).</span></li>
            <li className="flex gap-3"><b className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-brand-500 text-xs text-white">3</b><span>Tap <b>Install</b>. Airduuka now opens from your app drawer like any other app.</span></li>
          </ol>
        </section>
        <section className="rounded-2xl p-6 ring-1 ring-ink-100">
          <h2 className="text-lg font-bold">📱 iPhone &amp; iPad (Safari)</h2>
          <div className="mt-4"><IosSteps compact /></div>
        </section>
      </div>

      <p className="mt-10 text-center text-sm text-ink-500">
        Payments still go through Flutterwave&apos;s secure page, exactly like on the website. Your cart stays on your phone.
      </p>
    </div>
  );
}
