"use client";
import { useEffect } from "react";

/** Marks the page as scrolled, so the floating home-page header can turn solid once you leave the top. */
export default function HeaderScroll() {
  useEffect(() => {
    const set = () => document.documentElement.toggleAttribute("data-scrolled", window.scrollY > 24);
    set();
    window.addEventListener("scroll", set, { passive: true });
    return () => window.removeEventListener("scroll", set);
  }, []);
  return null;
}
