"use client";

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { photos, type PhotoName } from "@/data/about";
import styles from "./about.module.css";

type SectionLink = { id: string; label: string };

export function SectionNav({ links, years = false }: { links: SectionLink[]; years?: boolean }) {
  const nav = useRef<HTMLElement>(null);
  const [active, setActive] = useState("");
  useEffect(() => {
    const bar = nav.current!;
    const sections = links.map(({ id }) => document.getElementById(id)!);
    const update = () => {
      if (!bar.offsetHeight) return;
      const threshold = bar.getBoundingClientRect().bottom + 65;
      const here = sections.filter((s) => s.getBoundingClientRect().top <= threshold).pop();
      const bottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
      setActive((bottom ? sections[sections.length - 1] : here)?.id ?? "");
    };
    const observer = new ResizeObserver(update);
    observer.observe(bar);
    window.addEventListener("scroll", update, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", update);
    };
  }, [links]);

  return (
    <nav ref={nav} className={styles.nav} aria-label={years ? "연혁 시기별 바로가기" : "교회소개 바로가기"}>
      <div className={years ? styles.periods : styles.topics}>
        {links.map(({ id, label }) => (
          <a key={id} href={`#${id}`} aria-current={active === id ? "location" : undefined}>{label}</a>
        ))}
      </div>
    </nav>
  );
}

const OpenPhoto = createContext<((name: PhotoName) => void) | null>(null);

export function Photo({ name, caption = false, className = "" }: {
  name: PhotoName; caption?: boolean; className?: string;
}) {
  const open = useContext(OpenPhoto);
  const photo = photos[name];
  const src = `/about/${name}.jpg`;
  return (
    <figure className={className}>
      <a href={src} className={styles.photo} aria-label={`${photo.date} ${photo.caption} 사진 확대`}
        onClick={(event) => {
          if (!open || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
          event.preventDefault();
          open(name);
        }}>
        <img src={src} alt={photo.alt} width={photo.width} height={photo.height} loading="lazy" decoding="async" />
        <span aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="w-5">
            <circle cx="10" cy="10" r="7" /><path d="M15 15l6 6M6.5 10h7M10 6.5v7" />
          </svg>
        </span>
      </a>
      {caption && (
        <figcaption className="mt-2 text-sm leading-relaxed">
          <b className="mr-2.5 inline-block tabular-nums">{photo.date}</b>{photo.caption}
        </figcaption>
      )}
    </figure>
  );
}

export function Gallery({ names, children }: { names: PhotoName[]; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const touch = useRef({ x: 0, y: 0 });
  const [index, setIndex] = useState<number | null>(null);
  const move = (step: number) => setIndex((i) => i === null ? null : (i + step + names.length) % names.length);
  useEffect(() => {
    const close = () => dialog.current?.close();
    window.addEventListener("hashchange", close);
    return () => window.removeEventListener("hashchange", close);
  }, []);
  const name = index === null ? null : names[index];
  const photo = name && photos[name];
  return (
    <OpenPhoto.Provider value={(key) => {
      setIndex(names.indexOf(key));
      dialog.current?.showModal();
    }}>
      {children}
      <dialog ref={dialog} className={styles.dialog} aria-label="교회 사진 크게 보기"
        onClose={() => setIndex(null)}
        onClick={(event) => { if (event.target === event.currentTarget) dialog.current?.close(); }}
        onKeyDown={(event) => {
          if (event.key === "ArrowRight") move(1);
          if (event.key === "ArrowLeft") move(-1);
        }}>
        <div className="flex items-center justify-between gap-2 p-2 pl-4">
          <p aria-live="polite">{photo && `${photo.date}  ${photo.caption}`}</p>
          <button type="button" onClick={() => dialog.current?.close()}>닫기</button>
        </div>
        {photo && (
          <img key={name} src={`/about/${name}.jpg`} alt={photo.alt} width={photo.width} height={photo.height}
            onTouchStart={({ touches }) => { touch.current = { x: touches[0].clientX, y: touches[0].clientY }; }}
            onTouchEnd={({ changedTouches }) => {
              const dx = changedTouches[0].clientX - touch.current.x;
              const dy = changedTouches[0].clientY - touch.current.y;
              if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.6) move(dx > 0 ? -1 : 1);
            }} />
        )}
        <div className="flex items-center justify-between p-2">
          <button type="button" onClick={() => move(-1)}>이전 사진</button>
          <span className="tabular-nums">{index !== null && `${index + 1} / ${names.length}`}</span>
          <button type="button" onClick={() => move(1)}>다음 사진</button>
        </div>
      </dialog>
    </OpenPhoto.Provider>
  );
}
