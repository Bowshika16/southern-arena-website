import HeaderScroll from "./HeaderScroll";
import Link from "next/link";
import Logo from "./Logo";
import HeaderNav from "./HeaderNav";
import { currentUser } from "@/lib/auth";

export default async function Header() {
  const user = await currentUser();
  return (
    <header className="site-header sticky top-0 z-40 bg-navy text-white">
      <HeaderScroll />
      <div className="wrap-wide flex items-center justify-between gap-4 py-3">
        <Link href="/" className="flex items-center gap-3">
          <Logo size={54} />
          <span className="flex flex-col leading-[1.05]">
            <span className="text-[18px] font-bold">Southern Arena<br />Stadium</span>
            <span className="mt-1 text-[11px] tracking-[0.24em] text-mist">BO, SIERRA LEONE</span>
          </span>
        </Link>
        <HeaderNav signedIn={!!user} firstName={user ? user.name.split(" ")[0] : ""} />
      </div>
    </header>
  );
}
