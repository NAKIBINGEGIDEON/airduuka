import { NextResponse, type NextRequest } from "next/server";
import { ADMIN_COOKIE, adminToken } from "./lib/auth";

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (pathname === "/admin/login" || pathname === "/api/admin/login") return NextResponse.next();
  const ok = req.cookies.get(ADMIN_COOKIE)?.value === (await adminToken());
  if (ok) return NextResponse.next();
  if (pathname.startsWith("/api/")) return new NextResponse("unauthorized", { status: 401 });
  const login = new URL("/admin/login", req.url);
  login.searchParams.set("next", pathname); // the browser keeps any #grab=… data across this redirect
  return NextResponse.redirect(login);
}

export const config = { matcher: ["/admin/:path*", "/api/admin/:path*"] };
