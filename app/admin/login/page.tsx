import { LoginForm } from "@/components/admin";
export const metadata = { title: "Seller login", robots: { index: false } };
export default function Page() {
  return <div className="px-4"><LoginForm /></div>;
}
