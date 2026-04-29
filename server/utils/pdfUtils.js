import QRCodeLib from "qrcode";

export const generateTicketPdfBuffer = async ({
  eventName,
  eventDate,
  location,
  ticketTypeName,
  bookingReference,
  attendeeName,
  attendeeEmail,
  qrData,
}) => {
  const { default: PDFDocument } = await import("pdfkit");

  const qrImageBuffer = await QRCodeLib.toBuffer(qrData, {
    width: 200,
    margin: 2,
    color: { dark: "#000000", light: "#ffffff" },
  });

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: "A6", margin: 30 });
    const buffers = [];
    doc.on("data", (chunk) => buffers.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(buffers)));
    doc.on("error", reject);

    const dateStr = eventDate ? new Date(eventDate).toLocaleString([], { dateStyle: "medium", timeStyle: "short" }) : "TBD";

    // Header bar
    doc.rect(0, 0, doc.page.width, 50).fill("#0f766e");
    doc.fillColor("white")
      .font("Helvetica-Bold")
      .fontSize(16)
      .text("EventSphere", 30, 16, { align: "center" });

    // Title
    doc.fillColor("#0f1629")
      .font("Helvetica-Bold")
      .fontSize(13)
      .text(eventName, 30, 60, { width: doc.page.width - 60, align: "center" });

    // Details
    const y0 = 88;
    doc.font("Helvetica").fontSize(9).fillColor("#64748b");
    doc.text("Date & Time", 30, y0);
    doc.fillColor("#0f1629").font("Helvetica-Bold").fontSize(10).text(dateStr, 30, y0 + 12);

    doc.fillColor("#64748b").font("Helvetica").fontSize(9).text("Location", 30, y0 + 30);
    doc.fillColor("#0f1629").font("Helvetica-Bold").fontSize(10).text(location || "TBD", 30, y0 + 42);

    doc.fillColor("#64748b").font("Helvetica").fontSize(9).text("Ticket Type", 30, y0 + 60);
    doc.fillColor("#0f1629").font("Helvetica-Bold").fontSize(10).text(ticketTypeName || "General", 30, y0 + 72);

    doc.fillColor("#64748b").font("Helvetica").fontSize(9).text("Attendee", 30, y0 + 90);
    doc.fillColor("#0f1629").font("Helvetica-Bold").fontSize(10).text(attendeeName, 30, y0 + 102);
    doc.fillColor("#64748b").font("Helvetica").fontSize(8).text(attendeeEmail, 30, y0 + 115);

    // Reference
    doc.fillColor("#64748b").font("Helvetica").fontSize(9).text("Booking Reference", 30, y0 + 130);
    doc.fillColor("#0f766e").font("Helvetica-Bold").fontSize(10).text(bookingReference, 30, y0 + 142);

    // Divider
    doc.moveTo(30, y0 + 160).lineTo(doc.page.width - 30, y0 + 160).strokeColor("#e5e7eb").lineWidth(1).stroke();

    // QR code
    doc.image(qrImageBuffer, (doc.page.width - 120) / 2, y0 + 168, { width: 120 });

    doc.fillColor("#64748b").font("Helvetica").fontSize(8)
      .text("Scan this QR code at the event entrance", 30, y0 + 295, { align: "center", width: doc.page.width - 60 });

    // Footer
    doc.rect(0, doc.page.height - 30, doc.page.width, 30).fill("#f1f5f9");
    doc.fillColor("#94a3b8").font("Helvetica").fontSize(7)
      .text("EventSphere — Event Management Platform", 0, doc.page.height - 20, { align: "center", width: doc.page.width });

    doc.end();
  });
};
