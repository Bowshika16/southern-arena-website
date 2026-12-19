"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import Icon from "./Icon";

const LINKS = [["/", "Home"], ["/matches", "Matches"], ["/tickets", "Tickets"], ["/about", "About Us"], ["/contact", "Contact Us"]];

export default function HeaderNav({ signedIn }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [path]);
  const active = (href) => (href === "/" ? path === "/" : path.startsWith(href));
  const account = signedIn ? ["/account", "My Account"] : ["/signin", "Sign In"];

  return (
    <>
      <nav aria-label="Main" className="hidden flex-1 justify-center gap-1 text-[15px] font-medium lg:flex">
        {LINKS.map(([href, label]) => (
          <Link key={href} href={href} aria-current={active(href) ? "page" : undefined}
            className={`border-b-[3px] px-3 pb-2 pt-3 transition-colors hover:text-eagle ${active(href) ? "border-eagle" : "border-transparent"}`}>{label}</Link>
        ))}
      </nav>
      <div className="hidden items-center gap-2 lg:flex">
        <Link href={account[0]} className="flex items-center gap-2 px-2 py-3 text-[15px] font-medium transition-colors hover:text-eagle"><Icon name="user" size={22} />{account[1]}</Link>
        <Link href="/matches" className="btn btn-yellow !min-h-[46px] !px-5 !text-[14px]"><Icon name="ticket" />Book Tickets</Link>
      </div>

      <button type="button" className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/10 lg:hidden" aria-expanded={open} aria-controls="mobile-menu" aria-label={open ? "Close menu" : "Open menu"} onClick={() => setOpen(!open)}>
        <Icon name={open ? "close" : "menu"} size={26} />
      </button>
      {open && (
        <nav id="mobile-menu" aria-label="Main menu" className="rise absolute inset-x-0 top-full z-50 flex flex-col bg-navy px-6 pb-6 pt-1 lg:hidden">
          {[...LINKS, account].map(([href, label]) => (
            <Link key={href} href={href} aria-current={active(href) ? "page" : undefined} className={`py-3.5 text-[16px] font-medium ${active(href) ? "text-eagle" : ""}`}>{label}</Link>
          ))}
          <Link href="/matches" className="btn btn-yellow mt-3"><Icon name="ticket" />Book Tickets</Link>
        </nav>
      )}
    </>
  );
}
