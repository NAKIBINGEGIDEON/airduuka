import Link from "next/link";

const LINKS = [["/admin", "Dashboard"], ["/admin/import", "Import product"], ["/admin/products", "Products & prices"], ["/admin/orders", "Orders"], ["/admin/marketing", "AI marketing & socials"]];

export default function AdminNav({ active }: { active: string }) {
  return (
    <div className="border-b border-ink-100 bg-white">
      <div className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-4 py-2 text-sm">
        {LINKS.map(([href, label]) => (
          <Link key={href} href={href} className={`whitespace-nowrap rounded-full px-4 py-2 ${active === href ? "bg-ink-900 text-white" : "hover:bg-ink-100"}`}>{label}</Link>
        ))}
      </div>
    </div>
  );
}
