import Link from "next/link";
export default function NotFound() {
  return (
    <div className="mx-auto max-w-md px-4 py-24 text-center">
      <div className="text-6xl">🧭</div>
      <h1 className="h2 mt-4">Page not found</h1>
      <Link href="/" className="btn-primary mt-6">Back to shop</Link>
    </div>
  );
}
