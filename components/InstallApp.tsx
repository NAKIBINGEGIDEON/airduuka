"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";

/* Install-the-app support:
 * - registers the service worker (public/sw.js),
 * - keeps Chrome/Android's "beforeinstallprompt" so our own button can open the install dialog,
 * - shows a friendly banner (Android: one-tap install; iPhone: "Add to Home Screen" steps).
 */

type BIPEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };

let deferred: BIPEvent | null = null;
let installed = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const subscribe = (l: () => void) => { listeners.add(l); return () => listeners.delete(l); };

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); deferred = e as BIPEvent; emit(); });
  window.addEventListener("appinstalled", () => { deferred = null; installed = true; emit(); });
}

function isStandalone() {
  return window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
}
function isIos() {
  const ua = navigator.userAgent;
  return /iPhone|iPad|iPod/.test(ua) || (ua.includes("Macintosh") && navigator.maxTouchPoints > 1);
}

export type InstallState = "unknown" | "installed" | "android" | "ios" | "unsupported";

export function useInstall() {
  const ready = useSyncExternalStore(subscribe, () => (deferred ? 1 : 0) + (installed ? 2 : 0), () => -1);
  const [state, setState] = useState<InstallState>("unknown");
  useEffect(() => {
    if (installed || isStandalone()) setState("installed");
    else if (deferred) setState("android");
    else if (isIos()) setState("ios");
    else setState("unsupported");
  }, [ready]);
  const install = async () => {
    if (!deferred) return false;
    const e = deferred;
    deferred = null;
    await e.prompt();
    const { outcome } = await e.userChoice;
    if (outcome === "accepted") installed = true;
    emit();
    return outcome === "accepted";
  };
  return { state, install };
}

export function IosSteps({ compact = false }: { compact?: boolean }) {
  const share = (
    <svg viewBox="0 0 24 24" className="inline h-5 w-5 -translate-y-0.5 text-[#007aff]" fill="none" stroke="currentColor" strokeWidth="2" aria-label="Share">
      <path d="M12 3v12M7 8l5-5 5 5" strokeLinecap="round" strokeLinejoin="round" /><path d="M5 12v7a2 2 0 002 2h10a2 2 0 002-2v-7" strokeLinecap="round" />
    </svg>
  );
  return (
    <ol className={`space-y-3 text-left ${compact ? "text-sm" : ""}`}>
      <li className="flex gap-3"><b className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-brand-500 text-xs text-white">1</b><span>Open this page in <b>Safari</b> and tap the Share button {share} at the bottom (on iPad it&apos;s at the top).</span></li>
      <li className="flex gap-3"><b className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-brand-500 text-xs text-white">2</b><span>Scroll down and tap <b>Add to Home Screen</b> <span className="rounded border border-ink-300 px-1 text-xs">＋</span></span></li>
      <li className="flex gap-3"><b className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-brand-500 text-xs text-white">3</b><span>Tap <b>Add</b>. The purple Airduuka icon appears on your home screen.</span></li>
    </ol>
  );
}

const HIDE_ON = [/^\/admin/, /^\/checkout/, /^\/pay/, /^\/order/, /^\/products\/[^/]+/, /^\/get-app/];
const SNOOZE_KEY = "airduuka-install-snooze";
const SNOOZE_DAYS = 7;

export default function InstallApp() {
  const pathname = usePathname();
  const { state, install } = useInstall();
  const [show, setShow] = useState(false);
  const [steps, setSteps] = useState(false);

  useEffect(() => {
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {});
    }
  }, []);

  useEffect(() => {
    if (state !== "android" && state !== "ios") return setShow(false);
    if (HIDE_ON.some((r) => r.test(pathname))) return setShow(false);
    const until = Number(localStorage.getItem(SNOOZE_KEY) || 0);
    if (Date.now() < until) return;
    const t = setTimeout(() => setShow(true), 6000); // let people see the shop first
    return () => clearTimeout(t);
  }, [state, pathname]);

  useEffect(() => {
    document.body.classList.toggle("install-open", show);
  }, [show]);

  const snooze = () => {
    localStorage.setItem(SNOOZE_KEY, String(Date.now() + SNOOZE_DAYS * 864e5));
    setShow(false);
    setSteps(false);
  };

  if (!show) return null;
  return (
    <div className="install-banner fixed inset-x-0 bottom-0 z-50 p-3 sm:bottom-4 sm:left-4 sm:right-auto sm:w-[380px] sm:p-0" role="dialog" aria-label="Install the Airduuka app">
      <div className="rounded-2xl bg-white p-4 shadow-[0_8px_40px_rgba(0,0,0,.25)] ring-1 ring-ink-100">
        <div className="flex items-start gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/icons/icon-192.png" alt="" className="h-12 w-12 shrink-0 rounded-xl" />
          <div className="min-w-0 flex-1">
            <p className="font-bold text-ink-900">Get the Airduuka app</p>
            <p className="mt-0.5 text-sm text-ink-500">Free, tiny download. Opens straight from your home screen, uses less data and tracks your orders.</p>
          </div>
          <button onClick={snooze} className="-m-1 p-1 text-xl leading-none text-ink-300 hover:text-ink-700" aria-label="Close">×</button>
        </div>
        {steps && <div className="mt-4 rounded-xl bg-brand-50 p-4"><IosSteps compact /></div>}
        <div className="mt-4 flex gap-2">
          {state === "android" ? (
            <button onClick={async () => { await install(); setShow(false); }} className="btn-primary flex-1">Install app</button>
          ) : !steps ? (
            <button onClick={() => setSteps(true)} className="btn-primary flex-1">Show me how</button>
          ) : (
            <Link href="/get-app" className="btn-primary flex-1" onClick={() => setShow(false)}>More help</Link>
          )}
          <button onClick={snooze} className="btn-ghost">Not now</button>
        </div>
      </div>
    </div>
  );
}

/** Button for the /get-app page: installs on Android/Chrome, otherwise shows the right instructions. */
export function InstallButton() {
  const { state, install } = useInstall();
  const [done, setDone] = useState(false);
  if (state === "installed" || done) return <p className="rounded-xl bg-brand-50 p-4 font-semibold text-brand-700">✓ Airduuka is installed on this device. Look for the purple icon on your home screen.</p>;
  if (state === "android") return <button onClick={async () => setDone(await install())} className="btn-primary px-8 py-4 text-base">Install Airduuka app</button>;
  if (state === "ios") return <div className="rounded-2xl bg-brand-50 p-5"><IosSteps /></div>;
  if (state === "unknown") return null;
  return (
    <p className="rounded-xl bg-ink-100/60 p-4 text-sm text-ink-700">
      Open <b>airduuka</b> in <b>Chrome</b> on Android, or <b>Safari</b> on iPhone, to install it. On a computer, look for the install icon ⊕ at the right of Chrome&apos;s address bar.
    </p>
  );
}
