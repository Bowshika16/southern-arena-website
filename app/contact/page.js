import Icon from "@/components/Icon";
import Reveal from "@/components/Reveal";
import PageHero from "@/components/PageHero";
import ContactForm from "@/components/ContactForm";
import { stadium, config } from "@/lib/config";

export const metadata = { title: "Contact us" };

export default function ContactPage() {
  const FAQ = [
    ["How do I get my tickets?", "As soon as your payment is verified, one QR ticket per ticket bought appears on the confirmation page and in My Account. You can also download them as a PDF."],
    ["I paid but I do not see my tickets. What should I do?", "Do not pay again. Open My Account and check the booking: if it says payment pending, we are still waiting for the payment provider. If it stays pending, contact us with your booking reference."],
    ["How long are my tickets held?", `Tickets are held for ${config.holdMinutes} minutes once you reach the payment step. If you do not pay in that time they are released and you can start again.`],
    ["Can I book without an account?", "You can browse matches and choose tickets without an account. You sign in or create one before payment so your tickets are kept safe for you."],
    ["How many tickets can I buy?", `Up to ${config.maxPerCategory} tickets per category in one booking, subject to availability.`],
    ["Can someone else use my ticket?", "Each QR code admits one person and can be scanned once. Do not share screenshots of your codes."],
    ["I lost my tickets. Can I get them again?", "Yes. Sign in, open My Account and choose the booking to view or download the tickets again."],
    ["Which payment methods can I use?", "Mobile money and debit or credit cards, depending on the stadium's confirmed merchant account."],
  ];
  return (
    <>
      <PageHero crumb="Contact Us" title="We are here" accent="to help" text="Questions about a booking, payment or match day? Send us a message or use the details below." image="/images/stand-side.jpg" />
      <section className="wrap flex flex-col gap-14 pb-24 pt-12">
        <div className="flex flex-wrap items-start gap-8">
          <Reveal className="card flex-[999_1_480px]"><h2 className="mb-1 text-[23px] font-bold text-navy">Send us a message</h2><p className="mb-5 text-[14px] text-muted">Include your booking reference if you have one. It starts with SA-.</p><ContactForm /></Reveal>
          <div className="flex flex-[1_1_320px] flex-col gap-5">
            <Reveal className="flex flex-col gap-4 rounded-[20px] bg-navy p-8 text-white">
              <h2 className="text-[19px] font-bold">Booking assistance</h2>
              {[["phone", "Phone", stadium.supportPhone], ["mail", "Email", stadium.supportEmail], ["clock", "Support hours", stadium.supportHours], ["pin", "Address", `Southern Arena Stadium, ${stadium.address}, ${stadium.location}`]].map(([i, k, v]) => (
                <div key={k} className="flex items-start gap-3"><Icon name={i} size={22} color="#FFD900" className="mt-0.5" /><div><div className="text-[11px] tracking-[0.1em] text-mist">{k.toUpperCase()}</div><div className="text-[15px] font-semibold">{v}</div></div></div>
              ))}
            </Reveal>
            <Reveal delay={80} className="card !p-6"><h3 className="text-[17px] font-bold text-navy">Problem at the gate?</h3><p className="mt-1 text-[13px] leading-relaxed text-muted">Go to the ticket help desk at the main entrance with your booking reference and a photo ID.</p></Reveal>
          </div>
        </div>

        <div id="faq" className="flex scroll-mt-6 flex-col gap-4">
          <Reveal><h2 className="h2">Frequently asked questions</h2><div aria-hidden="true" className="rule bg-eagle" /></Reveal>
          <div className="flex flex-col gap-2.5">
            {FAQ.map(([q, a]) => (
              <details key={q} className="group rounded-[16px] bg-panel">
                <summary className="flex min-h-[60px] items-center justify-between gap-4 px-6 py-4 text-[16px] font-semibold">{q}<span aria-hidden="true" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white text-[19px] text-pitch transition-transform duration-300 group-open:rotate-45">+</span></summary>
                <p className="px-6 pb-5 text-[14px] leading-relaxed text-muted">{a}</p>
              </details>
            ))}
          </div>
        </div>

        <div id="policy" className="flex scroll-mt-6 flex-col gap-4">
          <Reveal><h2 className="h2">Refunds, cancellations and terms of sale</h2><div aria-hidden="true" className="rule bg-pitch" /></Reveal>
          <div className="grid gap-5 md:grid-cols-2">
            <div className="card"><h3 className="mb-2 text-[18px] font-bold text-navy">Refund and cancellation policy</h3><p className="text-[14px] leading-relaxed text-muted">Sample policy for testing: tickets are non-refundable once issued, unless the match is cancelled or moved to another date. If a match is cancelled you are refunded the ticket price to the payment method you used within 14 days. If a match is rescheduled your tickets stay valid for the new date, or you can ask for a refund up to 48 hours before the new kickoff. Ticket holders are contacted using the details on their booking.</p></div>
            <div className="card"><h3 className="mb-2 text-[18px] font-bold text-navy">Terms of sale</h3><ul className="list-disc pl-5 text-[14px] leading-[1.7] text-muted"><li>Tickets are issued only after payment is verified.</li><li>Each QR ticket is valid for one entry to the match shown on it.</li><li>Prices and fees are shown before you pay.</li><li>Tickets may not be resold above face value.</li><li>The stadium may refuse entry for a ticket that has already been scanned.</li><li>Sample terms for testing, to be replaced by the stadium&apos;s approved wording.</li></ul></div>
          </div>
        </div>
      </section>
    </>
  );
}
