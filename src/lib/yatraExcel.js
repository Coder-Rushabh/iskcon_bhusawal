// Builds the counsellor's Excel export. Loaded with import() so exceljs (~1 MB)
// is downloaded only when someone clicks "Download Excel".
import ExcelJS from "exceljs";

const MAROON = "FF7A1E1E";
const CATEGORY = { adult: "Adult", child: "Child", infant: "Infant (free)" };
// Excel has no time zones and exceljs writes a Date's UTC clock, so shift to IST (UTC+5:30).
const dateTime = (iso) => (iso ? new Date(Date.parse(iso) + 330 * 60000) : null);

function addSheet(wb, name, columns, rows) {
  const ws = wb.addWorksheet(name, { views: [{ state: "frozen", ySplit: 1 }] });
  ws.columns = columns.map(([header, key, width, numFmt]) => ({ header, key, width, style: numFmt ? { numFmt } : {} }));
  ws.addRows(rows);
  const head = ws.getRow(1);
  head.font = { bold: true, color: { argb: "FFFFFFFF" } };
  head.fill = { type: "pattern", pattern: "solid", fgColor: { argb: MAROON } };
  head.alignment = { vertical: "middle", wrapText: true };
  head.height = 22;
  ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: columns.length } };
  return ws;
}

export async function downloadYatraExcel({ bookings, counsellorName, title, fileName }) {
  const wb = new ExcelJS.Workbook();
  wb.creator = "ISKCON Bhusawal";
  wb.created = new Date();
  const INR = '"₹"#,##0';
  const WHEN = "dd-mmm-yyyy hh:mm";
  const status = (b) => (b.status === "verified" ? "Verified" : "Awaiting verification");
  const payment = (b) => (b.paymentMode === "cash" ? "Cash" : "UPI");

  // One row per person travelling
  let sr = 0;
  const devotees = bookings.flatMap((b) =>
    b.people.map((p) => ({
      sr: ++sr,
      name: p.name,
      age: p.age,
      gender: p.gender === "F" ? "Female" : "Male",
      category: CATEGORY[p.type] || p.type,
      fare: p.price,
      bookedBy: b.user?.name || "",
      mobile: b.mobile,
      city: b.user?.city || "",
      counsellor: counsellorName(b.counsellor),
      payment: payment(b),
      utr: b.utr || "",
      status: status(b),
      note: b.note || "",
    }))
  );
  const ws = addSheet(
    wb,
    "Devotees",
    [
      ["Sr", "sr", 6],
      ["Devotee name", "name", 26],
      ["Age", "age", 7],
      ["Gender", "gender", 9],
      ["Category", "category", 13],
      ["Fare", "fare", 10, INR],
      ["Booked by", "bookedBy", 22],
      ["Mobile", "mobile", 13],
      ["City", "city", 14],
      ["Counsellor", "counsellor", 20],
      ["Payment", "payment", 9],
      ["UTR", "utr", 16],
      ["Status", "status", 20],
      ["Note", "note", 30],
    ],
    devotees
  );
  ws.eachRow((row, i) => {
    if (i > 1 && row.getCell("status").value === "Verified") {
      row.getCell("status").font = { color: { argb: "FF047857" }, bold: true };
    }
  });

  addSheet(
    wb,
    "Bookings",
    [
      ["Booked by", "bookedBy", 22],
      ["Mobile", "mobile", 13],
      ["City", "city", 14],
      ["People", "people", 8],
      ["Names", "names", 40],
      ["Total", "amount", 11, INR],
      ["Received", "received", 11, INR],
      ["Payment", "payment", 9],
      ["UTR", "utr", 16],
      ["Counsellor", "counsellor", 20],
      ["Status", "status", 20],
      ["Verified by", "verifiedBy", 20],
      ["Verified on", "verifiedAt", 18, WHEN],
      ["Booked on", "createdAt", 18, WHEN],
      ["Note", "note", 30],
    ],
    bookings.map((b) => ({
      bookedBy: b.user?.name || "",
      mobile: b.mobile,
      city: b.user?.city || "",
      people: b.people.length,
      names: b.people.map((p) => p.name).join(", "),
      amount: b.amount,
      received: b.status === "verified" ? b.amountReceived ?? b.amount : null,
      payment: payment(b),
      utr: b.utr || "",
      counsellor: counsellorName(b.counsellor),
      status: status(b),
      verifiedBy: b.verifiedBy?.name || "",
      verifiedAt: dateTime(b.verifiedAt),
      createdAt: dateTime(b.createdAt),
      note: b.note || "",
    }))
  );

  const people = devotees.length;
  const count = (t) => devotees.filter((d) => d.category === CATEGORY[t]).length;
  const verified = bookings.filter((b) => b.status === "verified");
  const summary = wb.addWorksheet("Summary");
  summary.columns = [{ width: 28 }, { width: 18 }];
  summary.addRows([
    [title],
    [`Exported ${new Date().toLocaleString("en-IN")}`],
    [],
    ["Bookings", bookings.length],
    ["Devotees travelling", people],
    ["  Adults", count("adult")],
    ["  Children", count("child")],
    ["  Infants (free)", count("infant")],
    [],
    ["Verified bookings", verified.length],
    ["Amount received", verified.reduce((s, b) => s + (b.amountReceived ?? b.amount), 0)],
    ["Awaiting verification", bookings.length - verified.length],
    ["Amount pending", bookings.filter((b) => b.status !== "verified").reduce((s, b) => s + b.amount, 0)],
  ]);
  summary.getCell("A1").font = { bold: true, size: 14, color: { argb: MAROON } };
  summary.getCell("A2").font = { italic: true, color: { argb: "FF78716C" } };
  for (const r of [11, 13]) summary.getCell(`B${r}`).numFmt = INR;
  for (const r of [4, 5, 10, 11, 12, 13]) summary.getCell(`A${r}`).font = { bold: true };

  const buf = await wb.xlsx.writeBuffer();
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }));
  a.download = fileName;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
