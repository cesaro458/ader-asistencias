import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { COOKIE_NAME, verificarToken } from "@/lib/session-token";

export function proxy(request: NextRequest) {
  const autenticado = verificarToken(request.cookies.get(COOKIE_NAME)?.value);
  const { pathname } = request.nextUrl;

  if (pathname.startsWith("/panel") && !autenticado) {
    return NextResponse.redirect(new URL("/", request.url), 303);
  }

  if (pathname === "/" && autenticado) {
    return NextResponse.redirect(new URL("/panel", request.url), 303);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/", "/panel/:path*"],
};
