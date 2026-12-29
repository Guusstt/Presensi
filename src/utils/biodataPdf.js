import jsPDF from "jspdf";
import { ACADEMIC_YEAR, SCHOOL_ADDRESS, SCHOOL_PHONES } from "./biodataConfig";
import { LOGO_YAYASAN, LOGO_WORDMARK, LOGO_KB, LOGO_TK, LOGO_TPA } from "./biodataLogos";

const PAGE = [210, 330];
const LEFT = 17;
const RIGHT = 193;
const COLON = 92;
const VALUE = 95;

const FORMS = {
  KB: { foundation: true, heading: "KELOMPOK BERMAIN", title: 'KELOMPOK BERMAIN "BINTANG"', logo: LOGO_KB, previous: true },
  TK: { foundation: true, heading: "TAMAN KANAK-KANAK", title: 'TAMAN KANAK-KANAK "BINTANG"', logo: LOGO_TK, previous: true },
  TPA: { foundation: false, heading: "TAMAN PENITIPAN ANAK", title: 'TPA "BINTANG"', logo: LOGO_TPA, previous: false },
};

const safe = (v) =>
  String(v ?? "")
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/[–—]/g, "-")
    .replace(/…/g, "...")
    .replace(/\s+/g, " ")
    .trim();

const formatDate = (v) => {
  if (!v) return "";
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return safe(v);
  return d.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
};

function font(doc, size = 10, bold = false) {
  doc.setFont("helvetica", bold ? "bold" : "normal");
  doc.setFontSize(size);
}

function text(doc, str, x, y, options) {
  doc.text(str, x, y, options);
  return x + doc.getTextWidth(str);
}

// Garis titik-titik dari x1 sampai x2, isian ditulis di atasnya
function field(doc, value, x1, x2, y) {
  doc.setDrawColor(90);
  doc.setLineWidth(0.25);
  doc.setLineDashPattern([0.25, 0.8], 0);
  doc.line(x1, y + 0.8, x2, y + 0.8);
  doc.setLineDashPattern([], 0);
  const str = safe(value);
  if (!str) return;
  let size = 10;
  font(doc, size);
  while (size > 6 && doc.getTextWidth(str) > x2 - x1 - 1) doc.setFontSize((size -= 0.5));
  doc.text(str, x1 + 0.5, y);
  font(doc);
}

// Pilihan seperti "WNI / WNA": yang tidak dipilih dicoret
function choices(doc, options, selected, x, y) {
  const pick = safe(selected).toLowerCase();
  const found = options.some(([, key]) => key === pick);
  options.forEach(([label, key], i) => {
    if (i > 0) x = text(doc, " / ", x, y);
    const end = text(doc, label, x, y);
    if (found && key !== pick) {
      doc.setDrawColor(30);
      doc.setLineWidth(0.3);
      doc.line(x, y - 1.2, end, y - 1.2);
    }
    x = end;
  });
  return x;
}

// Isian panjang dibagi ke dua baris
function twoLines(doc, value, x, y, gap) {
  font(doc);
  const lines = doc.splitTextToSize(safe(value), RIGHT - x - 1);
  field(doc, lines[0], x, RIGHT, y);
  field(doc, lines.slice(1).join(" "), x, RIGHT, y + gap);
}

function drawHeader(doc, row, form) {
  doc.addImage(LOGO_YAYASAN, "JPEG", 19, 10, 27, 19);
  doc.addImage(form.logo, form.logo.includes("image/png") ? "PNG" : "JPEG", 157, 10, 19, 19);

  doc.setTextColor(0);
  if (form.foundation) {
    font(doc, 12, true);
    doc.text("YAYASAN BINTANG KARTINI", 101, 9, { align: "center" });
  }
  font(doc, 15, true);
  doc.text(form.heading, 101, 15, { align: "center" });
  doc.addImage(LOGO_WORDMARK, "PNG", 66, 16.5, 70, 13);

  doc.setTextColor(20, 40, 100);
  font(doc, 9, true);
  doc.text(safe(SCHOOL_ADDRESS), 101, 33, { align: "center" });
  doc.text(safe(SCHOOL_PHONES), 101, 37, { align: "center" });
  doc.setTextColor(0);

  font(doc, 8, true);
  doc.text(`No Registrasi: ${safe(row.registration_no)}`, RIGHT, 5, { align: "right" });
  doc.text(`No. Induk : ${safe(row.student_no)}`, RIGHT, 11, { align: "right" });

  doc.setDrawColor(0);
  doc.setLineWidth(0.8);
  doc.line(21, 40, 183, 40);

  font(doc, 11, true);
  doc.text(`BIODATA SISWA BARU ${form.title}`, 105, 47, { align: "center" });
  doc.text(`TAHUN PELAJARAN ${ACADEMIC_YEAR}`, 105, 52, { align: "center" });
}

function drawBiodata(doc, row, isFirst) {
  const key = safe(row.institution).toUpperCase();
  const form = FORMS[key] || FORMS.KB;
  if (!isFirst) doc.addPage(PAGE, "p");
  drawHeader(doc, row, form);

  const GAP = 7;
  let y = 62;

  const item = (no, label, x = 23) => {
    font(doc);
    doc.text(no, x, y);
    doc.text(label, x + 7, y);
    doc.text(":", COLON, y);
  };
  const section = (letter, title) => {
    font(doc, 11, true);
    doc.text(letter, LEFT, y);
    doc.text(title, 23, y);
    y += GAP;
  };

  section("A.", "IDENTITAS CALON SISWA/I");

  item("1.", "Nama Lengkap");
  field(doc, row.full_name, VALUE, RIGHT, y);
  y += GAP;
  item("2.", "Nama Panggilan");
  field(doc, row.nickname, VALUE, RIGHT, y);
  y += GAP;
  item("3.", "Tempat, Tgl Lahir");
  const birth = [safe(row.birth_place), formatDate(row.birth_date)].filter(Boolean).join(", ");
  const age = safe(row.birth_age) ? ` (Usia: ${safe(row.birth_age)} thn)` : "";
  field(doc, birth + age, VALUE, RIGHT, y);
  y += GAP;

  item("4.", "Alamat Lengkap");
  const rtRw =
    safe(row.rt) || safe(row.rw) ? `RT ${safe(row.rt) || "..."} / RW ${safe(row.rw) || "..."}` : "";
  const address = [safe(row.address), rtRw, safe(row.address_line2)].filter(Boolean).join(", ");
  twoLines(doc, address, VALUE, y, GAP);
  y += GAP * 2;

  item("5.", "Jenis Kelamin");
  let x = text(doc, "( ", VALUE, y);
  x = choices(doc, [["L", "l"], ["P", "p"]], row.gender, x, y);
  x = text(doc, " )  NO AKTE KELAHIRAN : ", x, y);
  field(doc, row.birth_certificate_no, x, RIGHT, y);
  y += GAP;

  font(doc);
  doc.text("6.", 23, y);
  x = text(doc, "NO KK : ", 30, y);
  field(doc, row.family_card_no, x, 85, y);
  x = text(doc, "NIK : ", 88, y);
  field(doc, row.nik, x, 146, y);
  x = text(doc, "Anak Ke : ", 149, y);
  field(doc, row.child_order, x, RIGHT, y);
  y += GAP;

  item("7.", "Jumlah Saudara");
  field(doc, row.siblings_count, VALUE, 107, y);
  x = text(doc, "Hobi / Cita-cita : ", 109, y);
  field(doc, row.hobby, x, 164, y);
  text(doc, "/", 165.5, y);
  field(doc, row.aspiration, 168, RIGHT, y);
  y += GAP;

  item("8.", "Agama");
  field(doc, row.religion, VALUE, RIGHT, y);
  y += GAP;

  item("9.", "Status dalam keluarga");
  const status = safe(row.family_status).toLowerCase();
  const known = ["kandung", "angkat", "cucu"].find((k) => status.includes(k));
  const other = known ? "" : safe(row.family_status === "Lainnya" ? row.family_status_other : row.family_status);
  x = text(doc, "( ", VALUE, y);
  x = choices(
    doc,
    [["Anak kandung", "kandung"], ["anak angkat", "angkat"], ["cucu", "cucu"]],
    known || (other ? "lain" : ""),
    x,
    y
  );
  // status lain: ketiga pilihan dicoret, lalu ditulis di titik-titik
  if (other) {
    doc.setLineWidth(0.3);
    doc.line(VALUE + doc.getTextWidth("( "), y - 1.2, x, y - 1.2);
  }
  x = text(doc, " / ", x, y);
  field(doc, other, x, RIGHT - 3, y);
  text(doc, ")", RIGHT - 2, y);
  y += GAP;

  item("10.", "Kewarganegaraan");
  choices(doc, [["WNI", "wni"], ["WNA", "wna"]], row.citizenship, VALUE, y);
  y += GAP;

  item("11.", "Jarak Rumah ke Sekolah *");
  field(doc, row.distance_km, VALUE, 108, y);
  text(doc, "KM", 109, y);
  x = text(doc, "TB / BB * : ", 134, y);
  field(doc, row.height_cm, x, 170, y);
  text(doc, "Cm /", 171, y);
  field(doc, row.weight_kg, 179, 188, y);
  text(doc, "Kg", 188.5, y);
  y += GAP;

  if (form.previous) {
    item("12.", "Sebelumnya Sekolah di");
    field(doc, row.previous_school, VALUE, RIGHT, y);
    y += GAP;
  }

  const proof = row.payment_proof_path ? `Terlampir (${safe(row.payment_proof_name) || "bukti pembayaran"})` : "Belum ada";
  item(`${form.previous ? "13." : "12."}`, "Bukti Pembayaran");
  field(doc, proof, VALUE, RIGHT, y);
  y += GAP;

  section("B.", "IDENTITAS ORANG TUA / WALI");

  const parent = (no, title, prefix) => {
    const g = (k) => row[`${prefix}_${k}`];
    font(doc, 10, true);
    doc.text(no, 23, y);
    let x = text(doc, title, 30, y) + 1.5;
    x = choices(
      doc,
      [["kandung", "kandung"], ["tiri", "tiri"], ["angkat", "angkat"], ["wali", "wali"]],
      g("relationship"),
      x,
      y
    );
    text(doc, "*)", x, y);
    y += GAP;

    const sub = (letter, label) => {
      item(letter, label, 30);
      return VALUE;
    };

    field(doc, g("name"), sub("a.", "Nama"), RIGHT, y);
    y += GAP;

    const place = [safe(g("birth_place")), formatDate(g("birth_date"))].filter(Boolean).join(", ");
    const years = safe(g("age")) ? `${safe(g("age"))} thn` : "";
    field(doc, [place, years].filter(Boolean).join(" / "), sub("b.", "Tempat, Tgl Lahir / Usia *"), RIGHT, y);
    y += GAP;

    field(doc, g("religion"), sub("c.", "Agama"), RIGHT, y);
    y += GAP;

    x = choices(doc, [["WNI", "wni"], ["WNA", "wna"]], g("citizenship"), sub("d.", "Kewarganegaraan / NIK"), y);
    x = text(doc, " / No: ", x, y);
    field(doc, g("nik"), x, RIGHT, y);
    y += GAP;

    field(doc, g("occupation"), sub("e.", "Pekerjaan *"), 130, y);
    x = text(doc, "Penghasilan/bln: Rp. ", 131, y);
    field(doc, g("income"), x, RIGHT, y);
    y += GAP;

    field(doc, g("education"), sub("f.", "Pendidikan *"), 130, y);
    x = text(doc, "No Telp / HP: ", 131, y);
    field(doc, g("phone"), x, RIGHT, y);
    y += GAP;

    sub("g.", "Alamat (Jl, RT, RW)");
    const rt = safe(g("rt"));
    const rw = safe(g("rw"));
    const home = [safe(g("address")), rt && `RT ${rt}`, rw && `RW ${rw}`].filter(Boolean).join(", ");
    twoLines(doc, home, VALUE, y, GAP - 1);
    y += GAP * 2;
  };

  parent("1.", "AYAH", "father");
  parent("2.", "IBU", "mother");

  // Tanda tangan
  font(doc);
  y -= 2;
  const date = formatDate(row.signature_date) || formatDate(row.created_at);
  x = text(doc, "Jepara, ", 135, y);
  if (date) doc.text(date, x, y);
  else field(doc, "", x, RIGHT, y);
  doc.text("Orang Tua Siswa/i", 164, y + 5, { align: "center" });
  text(doc, "(", 135, y + 27);
  const signer = safe(row.signature_name);
  field(doc, "", 137, 191, y + 27);
  if (signer) doc.text(signer, 164, y + 27, { align: "center", maxWidth: 52 });
  text(doc, ")", 192, y + 27);

  font(doc, 8, true);
  doc.text("* Coret yang tidak perlu", 23, y + 20);
}

function slug(value) {
  return safe(value)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40);
}

export function downloadBiodataPDF(row) {
  const doc = new jsPDF("p", "mm", PAGE);
  drawBiodata(doc, row, true);
  doc.save(`biodata-${(row.institution || "siswa").toLowerCase()}-${slug(row.full_name) || "pendaftar"}.pdf`);
}

export function downloadAllBiodataPDF(rows) {
  if (!rows || rows.length === 0) return;
  const doc = new jsPDF("p", "mm", PAGE);
  rows.forEach((row, idx) => drawBiodata(doc, row, idx === 0));
  doc.save(`biodata-pendaftar-siswa-${rows.length}-record.pdf`);
}
