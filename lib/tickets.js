import QRCode from "qrcode";
import Code128 from "jsbarcode/bin/barcodes/CODE128/CODE128_AUTO.js";
import fs from "node:fs";
import path from "node:path";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { dateLong, timeShort } from "./format";

/** The QR code carries only an opaque ticket token. No name, email or phone is encoded. */
export const qrPayload = (token) => `SA1:${token}`;

export async function qrSvg(token) {
  return QRCode.toString(qrPayload(token), { type: "svg", margin: 0, errorCorrectionLevel: "M", color: { dark: "#071B32", light: "#FFFFFF" } });
}

/** A QR code for the sample confirmation page. It carries no ticket token, so the gate rejects it. */
export async function sampleQrSvg() {
  return QRCode.toString("SAMPLE TICKET - NOT VALID FOR ENTRY", { type: "svg", margin: 0, errorCorrectionLevel: "M", color: { dark: "#071B32", light: "#FFFFFF" } });
}

/** Code 128 barcode of the ticket number, as bar runs: [[x, width], ...] plus the total width in modules. */
export function barcodeBars(text) {
  const Enc = Code128.default || Code128;
  const bits = new Enc(String(text), {}).encode().data;
  const bars = [];
  for (let i = 0; i < bits.length; i++) {
    if (bits[i] !== "1") continue;
    let w = 1;
    while (bits[i + w] === "1") w++;
    bars.push([i, w]);
    i += w;
  }
  return { bars, width: bits.length };
}

export function barcodeSvg(text) {
  const { bars, width } = barcodeBars(text);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} 40" preserveAspectRatio="none" shape-rendering="crispEdges">${bars.map(([x, w]) => `<rect x="${x}" y="0" width="${w}" height="40" fill="#071B32"/>`).join("")}</svg>`;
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
    const bc = barcodeBars(t.number), unit = 164 / bc.width;
    for (const [x, w] of bc.bars) page.drawRectangle({ x: 214 + x * unit, y: 58, width: w * unit, height: 22, color: NAVY });
    page.drawText("Tickets are valid only after verified payment. southern arena stadium - bo, sierra leone", { x: 28, y: 24, size: 7, font: reg, color: GREY });
  }
  return pdf.save();
}
