import { NextResponse, type NextRequest } from "next/server";

const PROTECTED = [
  "/dashboard",
  "/discover",
  "/matches",
  "/skills",
  "/requests",
  "/exchanges",
  "/sessions",
  "/credits",
  "/messages",
  "/notifications",
  "/settings",
  "/admin",
  "/reports",
];

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get("ss_session")?.value;
  const needsAuth = PROTECTED.some((path) => pathname === path || pathname.startsWith(`${path}/`));

  if (needsAuth && !token) {
    const login = new URL("/login", request.url);
    login.searchParams.set("next", pathname);
    return NextResponse.redirect(login);
  }

  if (token && (pathname === "/login" || pathname === "/register")) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|images|api/health).*)"],
};
