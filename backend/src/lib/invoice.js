const path = require("path");
const PDFDocument = require("pdfkit");

// ---- Brand palette (mirrors the front-end's gold/forest theme) ----
const GOLD = "#c8992f";
const GOLD_DARK = "#a87f26";
const DARK = "#1f2a24";
const MUTED = "#6b7368";
const CREAM = "#faf7ef";
const BORDER = "#e2dcc9";

const LOGO_PATH = path.join(__dirname, "..", "assets", "logo.png");

const HOTEL = {
  name: "KooraKotta",
  tagline: "Eco Resort · Reconnect With Nature. Rediscover Yourself.",
  address: "KooraKotta Village Road, Near Forest Range, Tamil Nadu, India",
  phone: "+91 98765 43210",
  email: "reservations@koorakotta.com",
  website: "www.koorakotta.com",
};

const PAGE_WIDTH = 595.28; // A4 in points
const MARGIN = 50;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN * 2;
const RIGHT_EDGE = PAGE_WIDTH - MARGIN;

function formatDate(d) {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

function formatMoney(n) {
  const amount = Number(n) || 0;
  return `Rs. ${amount.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

// Number of billable nights/days between check-in and check-out — mirrors
// the calculation used when the booking's totalPrice is first computed.
function computeDays(checkIn, checkOut) {
  const ms = new Date(checkOut) - new Date(checkIn);
  return Math.max(1, Math.ceil(ms / (1000 * 60 * 60 * 24)));
}

// Booking.status doesn't track a real payment gateway (this app simulates
// payment), so the payment status shown is derived from the booking's
// lifecycle status rather than fabricated.
function paymentStatusFor(status) {
  switch (status) {
    case "CONFIRMED":
    case "CHECKED_IN":
    case "CHECKED_OUT":
      return { label: "Paid", color: "#1f7a3d" };
    case "LOCKED":
      return { label: "Payment Pending", color: "#a87f26" };
    case "CANCELLED":
      return { label: "Cancelled", color: "#b3261e" };
    case "EXPIRED":
      return { label: "Expired", color: "#b3261e" };
    default:
      return { label: status || "—", color: MUTED };
  }
}

// Deterministic invoice number derived from the booking's own reference
// code, so re-downloading the same booking's invoice always yields the
// same invoice number without needing separate persisted state.
function invoiceNumberFor(booking) {
  const suffix = (booking.bookingCode || "").replace(/^KK-/, "");
  return `INV-${suffix || booking.id.slice(0, 8).toUpperCase()}`;
}

function drawDivider(doc, y, color = BORDER) {
  doc.moveTo(MARGIN, y).lineTo(RIGHT_EDGE, y).strokeColor(color).lineWidth(1).stroke();
}

// Renders a professional, hotel-style booking invoice as a PDF and returns
// the PDFDocument stream (caller pipes it to an HTTP response or file).
function renderInvoicePdf(booking) {
  const doc = new PDFDocument({ size: "A4", margins: { top: MARGIN, bottom: 24, left: MARGIN, right: MARGIN } });

  const guestName = booking.guestName || booking.user?.name || "Guest";
  const guestMobile = booking.guestMobile || booking.user?.phone || null;
  const guestEmail = booking.user?.email || null;
  const days = computeDays(booking.checkIn, booking.checkOut);
  const ratePerDay = Number(booking.room.price) || 0;
  const roomSubtotal = ratePerDay * days;
  const amenities = Array.isArray(booking.selectedAmenities) ? booking.selectedAmenities : [];
  const amenitiesTotal = Number(booking.amenitiesTotal) || 0;
  const subtotal = roomSubtotal + amenitiesTotal;
  const total = Number(booking.totalPrice) || subtotal;
  const taxes = Math.max(0, total - subtotal);
  const payment = paymentStatusFor(booking.status);

  // ---------------------------------------------------------------
  // Header band: logo + hotel name on the left, invoice title on the right
  // ---------------------------------------------------------------
  doc.rect(0, 0, PAGE_WIDTH, 130).fill(CREAM);

  try {
    doc.image(LOGO_PATH, MARGIN, 34, { width: 62, height: 62 });
  } catch (err) {
    // If the logo asset is ever missing, the invoice should still render.
  }

  doc
    .fillColor(DARK)
    .font("Helvetica-Bold")
    .fontSize(22)
    .text(HOTEL.name, MARGIN + 74, 40, { width: 260 });
  doc
    .fillColor(GOLD_DARK)
    .font("Helvetica")
    .fontSize(9)
    .text(HOTEL.tagline, MARGIN + 74, 66, { width: 260 });

  doc
    .fillColor(GOLD_DARK)
    .font("Helvetica-Bold")
    .fontSize(18)
    .text("BOOKING INVOICE", MARGIN, 40, { width: CONTENT_WIDTH, align: "right" });
  doc
    .fillColor(MUTED)
    .font("Helvetica")
    .fontSize(9.5)
    .text(`Invoice No: ${invoiceNumberFor(booking)}`, MARGIN, 66, { width: CONTENT_WIDTH, align: "right" })
    .text(`Booking ID: ${booking.bookingCode}`, MARGIN, 80, { width: CONTENT_WIDTH, align: "right" })
    .text(`Invoice Date: ${formatDate(booking.createdAt)}`, MARGIN, 94, { width: CONTENT_WIDTH, align: "right" });

  drawDivider(doc, 130, BORDER);

  // ---------------------------------------------------------------
  // Guest details / stay details — two columns
  // ---------------------------------------------------------------
  let y = 155;
  const colLeftX = MARGIN;
  const colRightX = MARGIN + CONTENT_WIDTH / 2 + 10;
  const colWidth = CONTENT_WIDTH / 2 - 10;

  doc.fillColor(GOLD_DARK).font("Helvetica-Bold").fontSize(10.5).text("BILLED TO", colLeftX, y);
  doc.fillColor(GOLD_DARK).font("Helvetica-Bold").fontSize(10.5).text("STAY DETAILS", colRightX, y);
  y += 18;

  const headingTop = y;

  doc.font("Helvetica-Bold").fontSize(11);
  const guestNameHeight = doc.heightOfString(guestName, { width: colWidth });
  doc.fillColor(DARK).text(guestName, colLeftX, headingTop, { width: colWidth });

  const roomHeading = `Room ${booking.room.roomNumber} — ${booking.room.roomType}`;
  const roomHeadingHeight = doc.heightOfString(roomHeading, { width: colWidth });
  doc.fillColor(DARK).text(roomHeading, colRightX, headingTop, { width: colWidth });

  let yLeft = headingTop + guestNameHeight + 6;
  const leftLines = [];
  if (guestMobile) leftLines.push(guestMobile);
  if (guestEmail) leftLines.push(guestEmail);
  doc.font("Helvetica").fontSize(9.5);
  leftLines.forEach((line) => {
    doc.fillColor(MUTED).text(line, colLeftX, yLeft, { width: colWidth });
    yLeft += 14;
  });

  let yRight = headingTop + roomHeadingHeight + 6;
  const rightLines = [
    `Check-in: ${formatDate(booking.checkIn)}`,
    `Check-out: ${formatDate(booking.checkOut)}`,
    `Guests: ${booking.guestCount ?? "—"}`,
  ];
  doc.font("Helvetica").fontSize(9.5);
  rightLines.forEach((line) => {
    doc.fillColor(MUTED).text(line, colRightX, yRight, { width: colWidth });
    yRight += 14;
  });

  y = Math.max(yLeft, yRight) + 14;

  drawDivider(doc, y, BORDER);
  y += 20;

  // ---------------------------------------------------------------
  // Charges table
  // ---------------------------------------------------------------
  const tableX = MARGIN;
  const colDesc = tableX;
  const colRate = tableX + 250;
  const colDays = tableX + 340;
  const colAmount = tableX + 410;
  const tableRight = RIGHT_EDGE;

  doc.rect(tableX, y, CONTENT_WIDTH, 22).fill(DARK);
  doc.fillColor("#ffffff").font("Helvetica-Bold").fontSize(9.5);
  doc.text("DESCRIPTION", colDesc + 8, y + 6);
  doc.text("RATE / DAY", colRate, y + 6, { width: 80, align: "right" });
  doc.text("DAYS", colDays, y + 6, { width: 50, align: "right" });
  doc.text("AMOUNT", colAmount, y + 6, { width: tableRight - colAmount, align: "right" });
  y += 22;

  doc.rect(tableX, y, CONTENT_WIDTH, 26).fill(CREAM);
  doc.fillColor(DARK).font("Helvetica").fontSize(10);
  doc.text(`${booking.room.roomType} Room (#${booking.room.roomNumber})`, colDesc + 8, y + 7, { width: 230 });
  doc.text(formatMoney(ratePerDay), colRate, y + 7, { width: 80, align: "right" });
  doc.text(String(days), colDays, y + 7, { width: 50, align: "right" });
  doc.font("Helvetica-Bold").text(formatMoney(roomSubtotal), colAmount, y + 7, { width: tableRight - colAmount, align: "right" });
  y += 26;

  // One row per selected amenity/add-on (flat one-time cost, so RATE/DAY
  // and DAYS columns are left blank for these rows).
  amenities.forEach((a, i) => {
    doc.rect(tableX, y, CONTENT_WIDTH, 24).fill(i % 2 === 0 ? "#ffffff" : CREAM);
    doc.fillColor(DARK).font("Helvetica").fontSize(9.5);
    doc.text(`Add-on: ${a.name}`, colDesc + 8, y + 6, { width: 230 });
    doc.text("—", colDays, y + 6, { width: 50, align: "right" });
    doc.font("Helvetica-Bold").text(formatMoney(a.price), colAmount, y + 6, { width: tableRight - colAmount, align: "right" });
    y += 24;
  });

  doc.rect(tableX, y, CONTENT_WIDTH, 1).fill(BORDER);
  y += 14;

  // Subtotal / taxes / total summary, right-aligned
  const summaryLabelX = tableX + 300;
  const summaryValueW = tableRight - colAmount;

  doc.font("Helvetica").fontSize(10).fillColor(MUTED);
  doc.text("Room Subtotal", summaryLabelX, y, { width: colAmount - summaryLabelX, align: "right" });
  doc.fillColor(DARK).text(formatMoney(roomSubtotal), colAmount, y, { width: summaryValueW, align: "right" });
  y += 18;

  if (amenitiesTotal > 0) {
    doc.fillColor(MUTED).text("Amenities & Add-ons", summaryLabelX, y, { width: colAmount - summaryLabelX, align: "right" });
    doc.fillColor(DARK).text(formatMoney(amenitiesTotal), colAmount, y, { width: summaryValueW, align: "right" });
    y += 18;
  }

  doc.fillColor(MUTED).text("Taxes", summaryLabelX, y, { width: colAmount - summaryLabelX, align: "right" });
  doc
    .fillColor(DARK)
    .text(taxes > 0 ? formatMoney(taxes) : "Inclusive", colAmount, y, { width: summaryValueW, align: "right" });
  y += 22;

  doc.rect(summaryLabelX - 10, y, tableRight - (summaryLabelX - 10), 30).fill(DARK);
  doc
    .fillColor("#ffffff")
    .font("Helvetica-Bold")
    .fontSize(11)
    .text("TOTAL PAID", summaryLabelX, y + 9, { width: colAmount - summaryLabelX, align: "right" });
  doc
    .fillColor(GOLD)
    .fontSize(13)
    .text(formatMoney(total), colAmount, y + 8, { width: summaryValueW, align: "right" });
  y += 46;

  // ---------------------------------------------------------------
  // Payment status
  // ---------------------------------------------------------------
  doc.fillColor(MUTED).font("Helvetica-Bold").fontSize(9.5).text("Payment Status:", MARGIN, y);
  doc.fillColor(payment.color).font("Helvetica-Bold").fontSize(9.5).text(payment.label, MARGIN + 90, y);
  y += 24;

  if (booking.specialRequests) {
    drawDivider(doc, y, BORDER);
    y += 14;
    doc.fillColor(GOLD_DARK).font("Helvetica-Bold").fontSize(9.5).text("SPECIAL REQUESTS", MARGIN, y);
    y += 14;
    doc.fillColor(DARK).font("Helvetica").fontSize(9.5).text(booking.specialRequests, MARGIN, y, { width: CONTENT_WIDTH });
    y += 30;
  }

  // ---------------------------------------------------------------
  // Thank-you note
  // ---------------------------------------------------------------
  const thankYouY = Math.max(y + 10, 600);
  drawDivider(doc, thankYouY - 16, BORDER);
  doc
    .fillColor(GOLD_DARK)
    .font("Helvetica-Bold")
    .fontSize(11)
    .text("Thank you for choosing KooraKotta", MARGIN, thankYouY, { width: CONTENT_WIDTH, align: "center" });
  doc
    .fillColor(MUTED)
    .font("Helvetica")
    .fontSize(9)
    .text("We look forward to welcoming you back for another peaceful stay in nature.", MARGIN, thankYouY + 16, {
      width: CONTENT_WIDTH,
      align: "center",
    });

  // ---------------------------------------------------------------
  // Footer: branding + contact details (pinned near the bottom, but never
  // above the thank-you note even if the content above ran long)
  // ---------------------------------------------------------------
  const footerY = Math.max(742, thankYouY + 46);
  doc.rect(0, footerY - 12, PAGE_WIDTH, 82).fill(CREAM);
  doc
    .fillColor(DARK)
    .font("Helvetica-Bold")
    .fontSize(10)
    .text(HOTEL.name, MARGIN, footerY, { width: CONTENT_WIDTH, align: "center" });
  doc
    .fillColor(MUTED)
    .font("Helvetica")
    .fontSize(8.5)
    .text(HOTEL.address, MARGIN, footerY + 14, { width: CONTENT_WIDTH, align: "center" })
    .text(`${HOTEL.phone}  ·  ${HOTEL.email}  ·  ${HOTEL.website}`, MARGIN, footerY + 27, {
      width: CONTENT_WIDTH,
      align: "center",
    })
    .text(
      "This is a system-generated invoice. For any queries regarding this booking, please contact our reservations team quoting the Booking ID above.",
      MARGIN,
      footerY + 44,
      { width: CONTENT_WIDTH, align: "center" }
    );

  doc.end();
  return doc;
}

module.exports = { renderInvoicePdf };
