import Icon from "./Icon";
import Logo from "./Logo";
import { qrSvg, sampleQrSvg, barcodeSvg } from "@/lib/tickets";
import { dateLong, timeShort } from "@/lib/format";

const F = ({ k, v }) => <div><div className="text-[11px] font-semibold tracking-[0.1em] text-muted">{k}</div><div className="text-[14px] font-semibold">{v}</div></div>;

/** One digital ticket with its QR code. Rendered on the server so the QR token never ships as data. */
export default async function TicketCard({ booking, ticket, index, total, holderFallback, gateOpening, sample = false }) {
  const m = booking.match;
  const used = ticket.status === "used", void_ = ticket.status !== "valid" && !used;
  const svg = sample ? await sampleQrSvg() : await qrSvg(ticket.token);
  const bars = barcodeSvg(ticket.number);
  return (
    <article className="flex flex-wrap overflow-hidden rounded-[20px] bg-panel">
      <div className="flex min-w-0 flex-[999_1_380px] flex-col">
        <div className="flex items-center justify-between gap-3 bg-navy px-6 py-4 text-white">
          <span className="flex items-center gap-3"><Logo size={40} /><span className="text-[13px] font-bold leading-tight">Southern Arena Stadium<span className="block text-[11px] font-semibold tracking-[0.14em] text-eagle">OFFICIAL MATCH TICKET</span></span></span>
          <span className="flex shrink-0 flex-col items-end gap-1 whitespace-nowrap text-[11px] text-mist sm:flex-row sm:items-center">{sample && <span className="rounded bg-eagle sm:mr-1 px-1.5 py-0.5 font-bold tracking-[0.1em] text-navy">SAMPLE</span>}Ticket {index + 1} of {total ?? booking.tickets.length}</span>
        </div>
        <div className="flex flex-col gap-4 p-6">
          <div><div className="text-[12px] font-semibold text-pitch">{m.competition}</div><div className="text-[19px] font-bold leading-tight text-navy">{m.title}</div></div>
          <div className="grid grid-cols-2 gap-x-6 gap-y-3.5 sm:grid-cols-3">
            <F k="DATE" v={dateLong(m.kickoffAt)} /><F k="KICKOFF" v={timeShort(m.kickoffAt)} /><F k="GATES OPEN" v={gateOpening} />
            <F k="CATEGORY" v={<span className="flex items-center gap-2"><span aria-hidden="true" className="h-3 w-3 rounded-full" style={{ background: ticket.color }} />{ticket.category}</span>} />
            <F k="SEAT" v={ticket.seat} /><F k="TICKET HOLDER" v={ticket.holder || holderFallback} />
            <F k="TICKET NUMBER" v={ticket.number} /><F k="BOOKING REF" v={booking.reference} /><F k="VENUE" v={m.venue} />
          </div>
          <div className="flex flex-col gap-1.5 pt-1">
            <div className="h-[52px] w-full max-w-[340px] rounded-lg bg-white px-3 py-2 [&>svg]:block [&>svg]:h-full [&>svg]:w-full" role="img" aria-label={`Barcode for ticket ${ticket.number}`} dangerouslySetInnerHTML={{ __html: bars }} />
            <div className="text-[11px] font-semibold tracking-[0.22em] text-muted">{ticket.number}</div>
          </div>
        </div>
      </div>
      <div className="flex flex-[1_1_220px] flex-col items-center justify-center gap-3 bg-white p-6 text-center">
        <div className={`qr relative h-[168px] w-[168px] ${used || void_ ? "opacity-25" : ""}`} role="img" aria-label={`QR code for ticket ${ticket.number}`} dangerouslySetInnerHTML={{ __html: svg }} />
        {sample ? <span className="chip chip-amber">Sample · not valid for entry</span> : used ? <span className="chip chip-grey">Used at the gate</span> : void_ ? <span className="chip chip-red">Not valid</span> : <span className="chip chip-green"><Icon name="check" size={14} stroke={3} />Valid for one entry</span>}
        {sample ? <span className="text-[12px] leading-normal text-muted">Your real QR code appears here after payment.</span> : <a href={`/api/bookings/${booking.reference}/pdf?ticket=${ticket.number}`} className="link flex min-h-11 items-center gap-1.5 text-[13px]"><Icon name="download" size={18} />Download this ticket</a>}
      </div>
    </article>
  );
}
