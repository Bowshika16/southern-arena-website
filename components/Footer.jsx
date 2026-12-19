import Link from "next/link";
import Logo from "./Logo";
import Icon from "./Icon";
import Weave from "./Weave";
import { stadium } from "@/lib/config";

const Col = ({ title, children }) => (
  <div className="flex min-w-[150px] flex-1 flex-col gap-2">
    <div className="text-[11px] font-semibold tracking-[0.08em] text-eagle">{title}</div>
    {children}
  </div>
);
const L = ({ href, children }) => <Link href={href} className="transition-colors hover:text-white">{children}</Link>;

export default function Footer() {
  return (
    <footer className="site-footer relative overflow-hidden text-[13px] leading-relaxed text-[#D5E2EC]">
      <Weave id="foot-weave-g" color="#3FD17A" className="foot-weave foot-weave-l absolute inset-y-0 left-0 h-full w-[55%] max-md:w-full" />
      <Weave id="foot-weave-b" color="#4FB0FF" rotate={8} className="foot-weave foot-weave-r absolute inset-y-0 right-0 h-full w-[55%] max-md:hidden" />
      <div className="wrap relative flex flex-wrap gap-x-14 gap-y-9 pb-12 pt-16">
        <div className="flex min-w-[280px] flex-[2] flex-col gap-3.5">
          <div className="flex items-center gap-3">
            <Logo size={52} />
            <span className="text-[18px] font-bold leading-tight text-white">Southern Arena Stadium<span className="mt-1 block text-[11px] font-normal tracking-[0.22em] text-mist">BO, SIERRA LEONE</span></span>
          </div>
          <p className="max-w-[340px]">The home of live football in Bo, Sierra Leone. Book official match tickets online and enter with your digital QR ticket.</p>
          <p className="text-[11px] text-[#B9C9D8]">Payments: mobile money and debit or credit cards, subject to merchant confirmation.</p>
        </div>
        <Col title="EXPLORE"><L href="/">Home</L><L href="/matches">Upcoming matches</L><L href="/tickets">Tickets and prices</L><L href="/seating-plan">Seating plan</L><L href="/about">About us</L></Col>
        <Col title="SUPPORT"><L href="/contact">Contact us</L><L href="/contact#faq">FAQs</L><L href="/contact#policy">Refunds and cancellations</L><L href="/account">My account</L><L href="/signin">Sign in or register</L></Col>
        <Col title="CONTACT">
          <span className="flex items-start gap-2"><Icon name="pin" size={18} color="#FFD900" className="mt-1" />Southern Arena Stadium, {stadium.location}</span>
          <span className="flex items-center gap-2"><Icon name="phone" size={18} color="#FFD900" />{stadium.supportPhone}</span>
          <span className="flex items-center gap-2"><Icon name="mail" size={18} color="#FFD900" />{stadium.supportEmail}</span>
        </Col>
      </div>
      <div className="relative bg-black/25">
        <div className="wrap flex flex-wrap justify-between gap-x-6 gap-y-2 py-4 text-[11px] text-[#B9C9D8]">
          <span>© {new Date().getFullYear()} Southern Arena Stadium. All rights reserved.</span>
          <span className="flex gap-4"><L href="/contact#policy">Terms of sale</L><L href="/contact#policy">Refund policy</L></span>
        </div>
      </div>
    </footer>
  );
}
