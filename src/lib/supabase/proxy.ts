import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { isSupabaseConfigured, SUPABASE_KEY, SUPABASE_URL } from "./env";

const PROTECTED = ["/meditation", "/admin", "/pending", "/cell-report", "/reading", "/talents", "/account"];

const isProtected = (path: string) => PROTECTED.some((p) => path === p || path.startsWith(`${p}/`));

function redirectToLogin(request: NextRequest, extra: Record<string, string> = {}) {
  const url = request.nextUrl.clone();
  url.pathname = "/login";
  url.search = "";
  url.searchParams.set("next", request.nextUrl.pathname);
  for (const [k, v] of Object.entries(extra)) url.searchParams.set(k, v);
  return NextResponse.redirect(url);
}

/** 요청마다 로그인 세션을 갱신하고, 보호된 경로는 로그인 페이지로 보냄 */
export async function updateSession(request: NextRequest) {
  // Supabase 설정 전: 공개 페이지는 그대로, 회원 전용 페이지는 안내와 함께 로그인 화면으로
  if (!isSupabaseConfigured) {
    return isProtected(request.nextUrl.pathname)
      ? redirectToLogin(request, { error: "setup" })
      : NextResponse.next({ request });
  }

  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    SUPABASE_URL,
    SUPABASE_KEY,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        },
      },
    },
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user && isProtected(request.nextUrl.pathname)) return redirectToLogin(request);

  return response;
}
