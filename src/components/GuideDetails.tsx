"use client";

import { useEffect } from "react";

/** 기존 헌금 바로가기와 인쇄 시에도 접혀 있는 안내를 읽을 수 있게 합니다. */
export default function GuideDetails() {
  useEffect(() => {
    const followLink = () => {
      const hash = window.location.hash;
      if (!["#offering", "#gw-giving", "#gw-ready"].includes(hash)) return;
      const id = hash === "#offering" ? "gw-giving" : hash.slice(1);
      const panel = document.getElementById(id);
      if (panel instanceof HTMLDetailsElement) {
        panel.open = true;
        panel.scrollIntoView({ behavior: "instant" });
      }
    };
    let closed: HTMLDetailsElement[] = [];
    const expand = () => {
      closed = Array.from(document.querySelectorAll<HTMLDetailsElement>("#grace-worship details:not([open])"));
      closed.forEach((panel) => {
        panel.open = true;
      });
    };
    const restore = () => {
      closed.forEach((panel) => {
        panel.open = false;
      });
      closed = [];
    };

    followLink();
    window.addEventListener("hashchange", followLink);
    window.addEventListener("beforeprint", expand);
    window.addEventListener("afterprint", restore);
    return () => {
      window.removeEventListener("hashchange", followLink);
      window.removeEventListener("beforeprint", expand);
      window.removeEventListener("afterprint", restore);
    };
  }, []);
  return null;
}
