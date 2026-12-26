"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { church, navItems } from "@/data/church";
import NewBadge, { type NewsKind } from "@/components/NewBadge";
import { createClient } from "@/lib/supabase/client";
import { logout } from "@/lib/actions/auth";
import Container from "./Container";
import InstallAppButton from "./InstallAppButton";

type AuthInfo = { loggedIn: boolean; isAdmin: boolean; isLeader: boolean };

const ALL_NEWS: NewsKind[] = ["notice", "bulletin", "prayers", "album"];
/** 교회소식 하위 메뉴 → 새 글 종류 */
const newsKindOf = (href: string): NewsKind | null =>
  href.includes("tab=notice") ? "notice" : href.includes("tab=bulletin") ? "bulletin" : href.includes("/news/prayers") ? "prayers" : href.includes("tab=album") ? "album" : null;

export default function Header() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  // 휴대폰 메뉴: 하위 메뉴 펼침 (교회 소식 등)
  const [expanded, setExpanded] = useState<string | null>(null);
  const [auth, setAuth] = useState<AuthInfo>({ loggedIn: false, isAdmin: false, isLeader: false });

  // 페이지 이동 시 모바일 메뉴 닫기
  useEffect(() => {
    setOpen(false);
    setExpanded(null);
  }, [pathname]);

  // 로그인 상태 / 관리자 여부
  useEffect(() => {
    const supabase = createClient();
    if (!supabase) return; // Supabase 설정 전: 로그인 버튼만 표시
    const load = async () => {
      const { data } = await supabase.auth.getUser();
      if (!data.user) return setAuth({ loggedIn: false, isAdmin: false, isLeader: false });
      const { data: p } = await supabase
        .from("profiles")
        .select("role, status, is_cell_leader")
        .eq("id", data.user.id)
        .maybeSingle();
      const approved = p?.status === "approved";
      setAuth({ loggedIn: true, isAdmin: approved && p?.role === "admin", isLeader: approved && !!p?.is_cell_leader });
    };
    load();
    const { data: sub } = supabase.auth.onAuthStateChange(() => {
      load();
    });
    return () => sub.subscription.unsubscribe();
  }, [pathname]);

  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
  // '교회소식'(/news)은 GRACE+S·온라인헌금처럼 따로 메뉴가 있는 /news 하위 페이지에서는 표시하지 않음
  const itemActive = (item: (typeof navItems)[number]) =>
    item.base ? isActive(item.base) && !navItems.some((o) => o !== item && !o.base && isActive(o.href)) : isActive(item.href);
  const activeCls = (active: boolean) =>
    `whitespace-nowrap rounded-md px-2 py-2 text-sm font-medium transition-colors xl:px-3 ${
      active ? "bg-brand-50 text-brand-700" : "text-gray-600 hover:bg-gray-50 hover:text-brand-700"
    }`;
  const linkCls = (href: string) =>
    `whitespace-nowrap rounded-md px-2 py-2 text-sm font-medium transition-colors xl:px-3 ${
      isActive(href) ? "bg-brand-50 text-brand-700" : "text-gray-600 hover:bg-gray-50 hover:text-brand-700"
    }`;

  const authLinks = auth.loggedIn ? (
    <>
      {auth.isLeader && (
        <Link href="/cell-report" className={linkCls("/cell-report")}>
          셀보고서
        </Link>
      )}
      {auth.isAdmin && (
        <Link href="/admin" className={linkCls("/admin")}>
          관리자
        </Link>
      )}
      {/* PC 는 이름 옆 'on' 표시를 눌러 '내 정보'로 (메뉴 폭 유지), 휴대폰 메뉴는 글자로 */}
      <Link href="/account" className={`${linkCls("/account")} lg:hidden`}>
        내 정보
      </Link>
      <form action={logout}>
        <button className="rounded-md px-3 py-2 text-sm text-gray-500 hover:bg-gray-50">로그아웃</button>
      </form>
    </>
  ) : (
    <Link href="/login" className="rounded-md bg-brand-600 px-3 py-2 text-sm font-semibold text-white hover:bg-brand-700">
      로그인
    </Link>
  );

  return (
    <header className="sticky top-0 z-50 border-b border-gray-100 bg-white/95 backdrop-blur">
      <Container className="flex h-16 items-center justify-between">
        <Link href="/" className="flex items-center gap-2 font-bold text-brand-800">
          <Image src="/logo.png" alt="" width={36} height={36} priority />
          <span className="flex flex-col leading-tight">
            <span className="text-[11px] font-medium text-gray-500">{church.denomination}</span>
            <span className="text-lg">{church.name}</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-0.5 lg:flex" aria-label="주 메뉴">
          {navItems.map((item) =>
            item.children ? (
              // 마우스를 올리면 하위 메뉴, 누르면 대표 페이지
              <div key={item.href} className="group relative">
                <Link href={item.href} className={`${activeCls(itemActive(item))} relative`} aria-haspopup="true">
                  {item.label}
                  {item.base === "/news" && <NewBadge kinds={ALL_NEWS} className="absolute -right-1 -top-1.5 scale-90" />}
                </Link>
                <div className="invisible absolute left-1/2 top-full z-50 -translate-x-1/2 pt-2 opacity-0 transition-opacity group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100">
                  <ul className="min-w-40 overflow-hidden rounded-xl border border-gray-100 bg-white py-1.5 shadow-lg">
                    {item.children.map((c) => (
                      <li key={c.href}>
                        <Link href={c.href} className="flex items-center gap-1.5 whitespace-nowrap px-4 py-2 text-sm text-gray-700 hover:bg-brand-50 hover:text-brand-700">
                          {c.label}
                          {newsKindOf(c.href) && <NewBadge kind={newsKindOf(c.href)!} />}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ) : (
              <Link key={item.href} href={item.href} className={activeCls(itemActive(item))}>
                {item.label}
              </Link>
            ),
          )}
          <span className="mx-2 h-5 w-px bg-gray-200" />
          {auth.loggedIn && (
            <Link
              href="/account"
              className="mr-1 flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-accent-500 px-1.5 py-1 text-[11px] font-bold leading-none text-white hover:bg-accent-700 xl:px-2"
              title="내 정보 보기·고치기"
              aria-label="내 정보"
            >
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden>
                <circle cx="12" cy="8" r="4" />
                <path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" />
              </svg>
              <span className="hidden xl:inline">내 정보</span>
            </Link>
          )}
          {authLinks}
        </nav>

        <button
          type="button"
          className="relative rounded-md p-2 text-gray-700 lg:hidden"
          aria-label={`${open ? "메뉴 닫기" : "메뉴 열기"}${auth.loggedIn ? " (로그인됨)" : ""}`}
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
          </svg>
          {/* 로그인 상태 표시 */}
          {auth.loggedIn && (
            <span className="absolute -top-1 left-1/2 -translate-x-1/2 rounded-full bg-accent-500 px-1.5 text-[10px] font-bold leading-4 text-white shadow-sm">
              on
            </span>
          )}
        </button>
      </Container>

      {open && (
        <nav className="border-t border-gray-100 px-4 pb-2 lg:hidden" aria-label="모바일 메뉴">
          <ul className="py-1">
            {navItems.map((item) => (
              <li key={item.href}>
                <div className="flex items-center gap-1">
                  <Link
                    href={item.href}
                    className={`block flex-1 rounded-md px-3 py-1.5 text-base ${
                      itemActive(item) ? "bg-brand-50 font-semibold text-brand-700" : "text-gray-700"
                    }`}
                  >
                    {item.label}
                    {item.base === "/news" && <NewBadge kinds={ALL_NEWS} className="ml-1.5 align-middle" />}
                  </Link>
                  {item.children && (
                    <button
                      type="button"
                      onClick={() => setExpanded((v) => (v === item.href ? null : item.href))}
                      aria-expanded={expanded === item.href}
                      aria-label={`${item.label} 하위 메뉴 ${expanded === item.href ? "닫기" : "펼치기"}`}
                      className="rounded-md p-2 text-gray-500 hover:bg-gray-50"
                    >
                      <svg
                        width="18"
                        height="18"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        className={`transition-transform ${expanded === item.href ? "rotate-180" : ""}`}
                      >
                        <path d="M6 9l6 6 6-6" />
                      </svg>
                    </button>
                  )}
                </div>
                {item.children && expanded === item.href && (
                  <ul className={`mb-1 ml-3 grid gap-x-2 border-l border-gray-100 pl-2 ${item.children.some((c) => c.label.length > 12) ? "grid-cols-1" : "grid-cols-2"}`}>
                    {item.children.map((c) => (
                      <li key={c.href}>
                        <Link href={c.href} onClick={() => setOpen(false)} className="flex items-center gap-1.5 rounded-md px-2 py-1 text-sm text-gray-600 hover:text-brand-700">
                          {c.label}
                          {newsKindOf(c.href) && <NewBadge kind={newsKindOf(c.href)!} />}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>
          <div className="border-t border-gray-100 py-0.5">
            <InstallAppButton variant="menu" onDone={() => setOpen(false)} />
          </div>
          <div className="flex items-center gap-2 border-t border-gray-100 pt-1.5">{authLinks}</div>
        </nav>
      )}
    </header>
  );
}
