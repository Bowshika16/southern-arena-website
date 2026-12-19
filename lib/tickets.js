import QRCode from "qrcode";
import fs from "node:fs";
import path from "node:path";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { dateLong, timeShort } from "./format";

/** The QR code carries only an opaque ticket token. No name, email or phone is encoded. */
export const qrPayload = (token) => `SA1:${token}`;

export async function qrSvg(token) {
  return QRCode.toString(qrPayload(token), { type: "svg", margin: 0, errorCorrectionLevel: "M", color: { dark: "#071B32", light: "#FFFFFF" } });
}

const NAVY = rgb(7 / 255, 27 / 255, 50 / 255), YELLOW = rgb(1, 217 / 255, 0), GREEN = rgb(8 / 255, 122 / 255, 69 / 255), GREY = rgb(61 / 255, 74 / 255, 92 / 255), WHITE = rgb(1, 1, 1), PANEL = rgb(243 / 255, 246 / 255, 244 / 255);
const safe = (s) => String(s ?? "").replace(/[^\x20-\x7E\u00A0-\u00FF]/g, "-");

/** One PDF page per ticket. */
export async function ticketsPdf(booking, tickets) {
  const pdf = await PDFDocument.create();
  pdf.setTitle(`Southern Arena tickets ${booking.reference}`);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const reg = await pdf.embedFont(StandardFonts.Helvetica);
  let logo = null;
  try { logo = await pdf.embedJpg(fs.readFileSync(path.join(process.cwd(), "public/images/logo.jpg"))); } catch {}
  const m = booking.match;

  for (const [i, t] of tickets.entries()) {
    const page = pdf.addPage([420, 640]);
    page.drawRectangle({ x: 0, y: 520, width: 420, height: 120, color: NAVY });
    page.drawRectangle({ x: 0, y: 516, width: 420, height: 4, color: YELLOW });
    if (logo) { page.drawRectangle({ x: 24, y: 548, width: 84, height: 64, color: WHITE }); page.drawImage(logo, { x: 30, y: 554, width: 72, height: 48 }); }
    page.drawText("Southern Arena Stadium", { x: 122, y: 590, size: 17, font: bold, color: WHITE });
    page.drawText("OFFICIAL MATCH TICKET", { x: 122, y: 570, size: 9, font: bold, color: YELLOW });
    page.drawText("Bo, Sierra Leone", { x: 122, y: 554, size: 9, font: reg, color: WHITE });

    page.drawText(safe(m.competition), { x: 28, y: 486, size: 10, font: bold, color: GREEN });
    page.drawText(safe(m.title), { x: 28, y: 462, size: 19, font: bold, color: NAVY });

    const field = (label, value, x, y) => {
      page.drawText(label, { x, y, size: 7.5, font: bold, color: GREY });
      page.drawText(safe(value), { x, y: y - 15, size: 11.5, font: bold, color: NAVY });
    };
    field("DATE AND KICKOFF", `${dateLong(m.kickoffAt)} - ${timeShort(m.kickoffAt)}`, 28, 428);
    field("VENUE", m.venue, 28, 388);
    field("CATEGORY", t.category, 28, 348);
    field("SEAT", t.seat.replace(" · ", ", "), 210, 348);
    field("TICKET HOLDER", t.holder, 28, 308);
    field("BOOKING REFERENCE", booking.reference, 210, 308);
    field("TICKET NUMBER", t.number, 28, 268);
    field("STATUS", t.status === "used" ? "USED" : "VALID - NOT USED", 210, 268);

    page.drawRectangle({ x: 28, y: 44, width: 364, height: 184, color: PANEL });
    const png = await pdf.embedPng(await QRCode.toBuffer(qrPayload(t.token), { margin: 1, width: 480, errorCorrectionLevel: "M" }));
    page.drawImage(png, { x: 44, y: 60, width: 152, height: 152 });
    page.drawText(`Ticket ${i + 1} of ${tickets.length}`, { x: 214, y: 192, size: 12, font: bold, color: NAVY });
    const lines = ["Show this QR code at the gate,", "on your phone or printed.", "", "One person per ticket.", "Each ticket is scanned once only.", "Do not share your QR code."];
    lines.forEach((l, k) => page.drawText(l, { x: 214, y: 170 - k * 14, size: 9.5, font: reg, color: GREY }));
    page.drawText("Tickets are valid only after verified payment. southern arena stadium - bo, sierra leone", { x: 28, y: 24, size: 7, font: reg, color: GREY });
  }
  return pdf.save();
}
