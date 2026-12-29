export const ACADEMIC_YEAR = "2027/2028";
export const SCHOOL_ADDRESS = "Jl. Raya Jepara - Bangsri Km. 4 Kedungcino Jepara";
export const SCHOOL_PHONES = "Telp. 082 311 361 011 - 085 385 083 378";

const rawFormDomain = import.meta.env.VITE_FORM_DOMAIN || "pendaftaran-bintang.vercel.app";
export const FORM_DOMAIN = rawFormDomain
  .replace(/^https?:\/\//, "")
  .replace(/\/.*$/, "")
  .trim()
  .toLowerCase();
export const FORM_URL = `https://${FORM_DOMAIN}`;

export const INSTITUTIONS = {
  KB: {
    code: "KB",
    short: "Kelompok Bermain",
    title: 'BIODATA SISWA BARU KELOMPOK BERMAIN "BINTANG"',
    footerOrg: ["YAYASAN BINTANG KARTINI", "TAMAN KANAK-KANAK"],
    hasPreviousSchool: true,
    hasChildRtRw: true,
  },
  TK: {
    code: "TK",
    short: "Taman Kanak-Kanak",
    title: 'BIODATA SISWA BARU TAMAN KANAK-KANAK "BINTANG"',
    footerOrg: [],
    hasPreviousSchool: true,
    hasChildRtRw: true,
  },
  TPA: {
    code: "TPA",
    short: "Taman Penitipan Anak",
    title: 'BIODATA SISWA BARU TPA "BINTANG"',
    footerOrg: ["TAMAN PENITIPAN ANAK"],
    hasPreviousSchool: false,
    hasChildRtRw: false,
  },
};

export const PARENT_FIELDS = [
  ["relationship", "Status"],
  ["name", "Nama"],
  ["birth_place", "Tempat Lahir"],
  ["birth_date", "Tanggal Lahir"],
  ["age", "Usia"],
  ["religion", "Agama"],
  ["citizenship", "Kewarganegaraan"],
  ["nik", "NIK"],
  ["occupation", "Pekerjaan"],
  ["income", "Penghasilan/bln"],
  ["education", "Pendidikan"],
  ["phone", "No. Telp / HP"],
  ["address", "Alamat"],
  ["rt", "RT"],
  ["rw", "RW"],
];
