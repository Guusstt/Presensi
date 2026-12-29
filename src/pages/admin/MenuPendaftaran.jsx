import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import {
  RefreshCw,
  Search,
  UserPlus,
  AlertCircle,
  Calendar,
  Phone,
  MapPin,
  Eye,
  Download,
  X,
  FileText,
  Users,
  Receipt,
  ExternalLink,
} from "lucide-react";
import { supabase } from "../../supabase/client";
import { INSTITUTIONS, PARENT_FIELDS } from "../../utils/biodataConfig";
import { downloadAllBiodataPDF, downloadBiodataPDF } from "../../utils/biodataPdf";

const PAYMENT_PROOF_BUCKET = "registration-proofs";

const formatDate = (v) =>
  v
    ? new Date(v).toLocaleDateString("id-ID", {
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : "-";

const display = (v) => (v === null || v === undefined || String(v).trim() === "" ? "-" : String(v));

function ModalPortal({ children, onClose }) {
  return createPortal(
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-6">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative z-10 w-full max-w-3xl max-h-[90vh] flex flex-col">{children}</div>
    </div>,
    document.body
  );
}

function DetailRow({ label, value, className = "" }) {
  return (
    <div className={`flex flex-col sm:flex-row sm:gap-3 py-1.5 border-b border-gray-50 last:border-0 ${className}`}>
      <span className="text-xs font-semibold text-gray-500 sm:w-48 sm:flex-shrink-0">{label}</span>
      <span className="text-sm text-gray-800 break-words flex-1">{display(value)}</span>
    </div>
  );
}

function ParentDetail({ title, row, prefix }) {
  return (
    <div className="bg-gray-50/80 border border-gray-100 rounded-xl p-4">
      <h4 className="text-sm font-bold text-gray-800 mb-2">{title}</h4>
      {PARENT_FIELDS.map(([key, label]) => (
        <DetailRow
          key={key}
          label={label}
          value={
            key === "birth_date"
              ? formatDate(row[`${prefix}_${key}`])
              : key === "income"
                ? row[`${prefix}_${key}`]
                  ? `Rp. ${row[`${prefix}_${key}`]}`
                  : "-"
                : row[`${prefix}_${key}`]
          }
        />
      ))}
    </div>
  );
}

function DetailModal({ row, onClose }) {
  const [proofUrl, setProofUrl] = useState("");
  const [proofLoading, setProofLoading] = useState(false);
  const [proofError, setProofError] = useState("");

  useEffect(() => {
    let active = true;
    const loadProof = async () => {
      if (!row?.payment_proof_path) {
        setProofUrl("");
        setProofError("");
        return;
      }
      setProofLoading(true);
      setProofError("");
      const { data, error } = await supabase.storage
        .from(PAYMENT_PROOF_BUCKET)
        .createSignedUrl(row.payment_proof_path, 60 * 60);
      if (!active) return;
      if (error) {
        console.error(error);
        setProofUrl("");
        setProofError("Gagal memuat bukti pembayaran.");
      } else {
        setProofUrl(data?.signedUrl || "");
      }
      setProofLoading(false);
    };
    loadProof();
    return () => {
      active = false;
    };
  }, [row?.payment_proof_path]);

  if (!row) return null;
  const inst = INSTITUTIONS[row.institution] || INSTITUTIONS.KB;
  const birth = [row.birth_place, formatDate(row.birth_date)].filter((v) => v && v !== "-").join(", ");
  const familyStatus =
    row.family_status === "Lainnya" ? row.family_status_other || "Lainnya" : row.family_status;
  const isImageProof = /\.(jpg|jpeg|png|webp)$/i.test(row.payment_proof_name || row.payment_proof_path || "");

  return (
    <ModalPortal onClose={onClose}>
      <div className="bg-white rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="px-5 py-4 border-b flex items-start justify-between gap-3 bg-violet-50/70">
          <div className="min-w-0">
            <p className="text-[11px] font-bold text-violet-500 uppercase tracking-wider">
              Biodata Pendaftar · {inst.code}
            </p>
            <h3 className="text-lg font-bold text-gray-900 truncate">{display(row.full_name)}</h3>
            <p className="text-xs text-gray-500 mt-0.5">
              Dikirim {row.created_at ? formatDate(row.created_at) : "-"} · TA 2027/2028
            </p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 p-1">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-5">
          <div>
            <h4 className="text-xs font-extrabold text-violet-600 uppercase tracking-widest mb-2">
              A. Identitas Calon Siswa/I
            </h4>
            <div className="border border-gray-100 rounded-xl px-4 py-2">
              <DetailRow label="1. Nama Lengkap" value={row.full_name} />
              <DetailRow label="2. Nama Panggilan" value={row.nickname} />
              <DetailRow label="3. Tempat, Tgl Lahir" value={birth || display(row.birth_age)} />
              {row.birth_age && birth && <DetailRow label="   Usia (alternatif)" value={`${row.birth_age} thn`} />}
              <DetailRow
                label="4. Alamat Lengkap"
                value={[row.address, inst.hasChildRtRw && (row.rt || row.rw) ? `RT ${display(row.rt)} / RW ${display(row.rw)}` : "", row.address_line2]
                  .filter(Boolean)
                  .join(", ")}
              />
              <DetailRow label="5. Jenis Kelamin" value={row.gender === "L" ? "Laki-laki (L)" : row.gender === "P" ? "Perempuan (P)" : "-"} />
              <DetailRow label="   No. Akte Kelahiran" value={row.birth_certificate_no} />
              <DetailRow label="6. No. KK" value={row.family_card_no} />
              <DetailRow label="   NIK" value={row.nik} />
              <DetailRow label="   Anak Ke" value={row.child_order} />
              <DetailRow label="7. Jumlah Saudara" value={row.siblings_count} />
              <DetailRow label="   Hobi / Cita-cita" value={[row.hobby, row.aspiration].filter(Boolean).join(" / ") || "-"} />
              <DetailRow label="8. Agama" value={row.religion} />
              <DetailRow label="9. Status dalam keluarga" value={familyStatus} />
              <DetailRow label="10. Kewarganegaraan" value={row.citizenship} />
              <DetailRow
                label="11. Jarak / TB / BB"
                value={`${display(row.distance_km)} KM / ${display(row.height_cm)} Cm / ${display(row.weight_kg)} Kg`}
              />
              {inst.hasPreviousSchool && <DetailRow label="12. Sebelumnya Sekolah di" value={row.previous_school} />}
            </div>
          </div>

          <div>
            <h4 className="text-xs font-extrabold text-violet-600 uppercase tracking-widest mb-2">
              B. Identitas Orang Tua / Wali
            </h4>
            <div className="space-y-3">
              <ParentDetail title={`1. AYAH (${display(row.father_relationship)})`} row={row} prefix="father" />
              <ParentDetail title={`2. IBU (${display(row.mother_relationship)})`} row={row} prefix="mother" />
            </div>
          </div>

          <div className="border border-gray-100 rounded-xl px-4 py-2">
            <DetailRow label="Nama penandatangan" value={row.signature_name} />
            <DetailRow label="Tanggal tanda tangan" value={formatDate(row.signature_date) || formatDate(row.created_at)} />
          </div>

          <div>
            <h4 className="text-xs font-extrabold text-violet-600 uppercase tracking-widest mb-2">
              Bukti Pembayaran
            </h4>
            <div className="border border-gray-100 rounded-xl px-4 py-3">
              <DetailRow label="Nama file" value={row.payment_proof_name} />
              {!row.payment_proof_path ? (
                <p className="text-sm text-gray-500 py-2">Belum ada bukti pembayaran.</p>
              ) : proofLoading ? (
                <p className="text-sm text-gray-500 py-2">Memuat bukti pembayaran...</p>
              ) : proofError ? (
                <p className="text-sm text-red-600 py-2">{proofError}</p>
              ) : (
                <div className="mt-3 space-y-3">
                  {isImageProof && proofUrl && (
                    <a href={proofUrl} target="_blank" rel="noreferrer" className="block">
                      <img
                        src={proofUrl}
                        alt="Bukti pembayaran"
                        className="max-h-72 rounded-lg border border-gray-200 object-contain bg-gray-50"
                      />
                    </a>
                  )}
                  {proofUrl && (
                    <a
                      href={proofUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-50 text-amber-800 text-sm font-semibold hover:bg-amber-100"
                    >
                      <ExternalLink className="w-4 h-4" /> Lihat / Unduh Bukti
                    </a>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="px-5 py-4 border-t bg-gray-50 flex flex-col sm:flex-row justify-end gap-2">
          <button onClick={onClose} className="px-4 py-2 rounded-xl border border-gray-300 text-gray-700 text-sm font-semibold hover:bg-white">
            Tutup
          </button>
          <button
            onClick={() => downloadBiodataPDF(row)}
            className="flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700"
          >
            <Download className="w-4 h-4" /> Unduh PDF
          </button>
        </div>
      </div>
    </ModalPortal>
  );
}

export default function MenuPendaftaran() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterInst, setFilterInst] = useState("all");
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [detailRow, setDetailRow] = useState(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    setError("");
    const { data, error: err } = await supabase
      .from("student_registrations")
      .select("*")
      .order("created_at", { ascending: false });

    if (err) {
      console.error(err);
      setError(
        err.code === "42P01" || (err.message || "").toLowerCase().includes("does not exist")
          ? "Tabel student_registrations belum dibuat di Supabase."
          : "Gagal memuat data pendaftaran: " + err.message
      );
      setItems([]);
    } else {
      setItems(data || []);
    }
    setLoading(false);
  };

  const filtered = items.filter((r) => {
    const matchInst = filterInst === "all" || r.institution === filterInst;
    const q = search.toLowerCase().trim();
    const haystack = [
      r.full_name,
      r.nickname,
      r.nik,
      r.family_card_no,
      r.parent_name,
      r.parent_phone,
      r.father_name,
      r.mother_name,
      r.father_phone,
      r.mother_phone,
      r.institution,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
    return matchInst && (!q || haystack.includes(q));
  });

  const countBy = (code) => items.filter((r) => r.institution === code).length;

  return (
    <div className="space-y-6">
      {/* Header & Filter */}
      <div className="bg-white rounded-2xl shadow-lg p-4 md:p-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-indigo-100 text-indigo-600 rounded-lg">
              <UserPlus className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-gray-800">Pendaftaran Siswa Baru</h2>
              <p className="text-sm text-gray-500">
                {items.length} biodata diterima dari form publik (<span className="font-mono">/daftar</span>) · TA 2027/2028
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              onClick={fetchData}
              disabled={loading}
              className="flex items-center gap-2 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:opacity-50 text-sm"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
              Refresh
            </button>
            <button
              onClick={() => downloadAllBiodataPDF(filtered)}
              disabled={filtered.length === 0}
              className="flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 disabled:opacity-50 text-sm"
              title="Unduh semua biodata yang tampil dalam 1 file PDF"
            >
              <Download className="w-4 h-4" />
              Unduh Semua PDF
            </button>
          </div>
        </div>

        <div className="mt-5 flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              placeholder="Cari nama siswa / NIK / No. KK / nama atau HP orang tua..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm"
            />
          </div>
        </div>

        <div className="flex gap-2 mt-4 flex-wrap">
          {[
            { val: "all", label: "Semua", count: items.length },
            ...Object.values(INSTITUTIONS).map((o) => ({ val: o.code, label: o.code, count: countBy(o.code) })),
          ].map((tab) => (
            <button
              key={tab.val}
              onClick={() => setFilterInst(tab.val)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                filterInst === tab.val ? "bg-blue-600 text-white shadow-md" : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
            >
              {tab.label}
              <span
                className={`text-xs font-bold px-1.5 py-0.5 rounded-full ${
                  filterInst === tab.val ? "bg-white/20 text-white" : "bg-white text-gray-600"
                }`}
              >
                {tab.count}
              </span>
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5 text-sm text-amber-800 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-bold">{error}</p>
            <p className="mt-1">
              Jalankan file <code className="bg-amber-100 px-1 rounded">supabase/student_registrations.sql</code> di SQL
              Editor Supabase, lalu klik Refresh.
            </p>
          </div>
        </div>
      )}

      {loading ? (
        <div className="bg-white rounded-2xl shadow-lg py-16 flex justify-center items-center gap-2">
          <RefreshCw className="animate-spin text-blue-500 w-8 h-8" />
          <span className="text-gray-600">Memuat data...</span>
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-2xl shadow-lg py-16 text-center">
          <AlertCircle className="w-12 h-12 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-500 font-medium">Belum ada data pendaftaran.</p>
          <p className="text-gray-400 text-sm mt-1">
            Bagikan link <span className="font-mono">/daftar</span> ke calon wali murid.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((r) => {
            const inst = INSTITUTIONS[r.institution] || INSTITUTIONS.KB;
            const initial = (r.full_name || "?")[0].toUpperCase();
            const birth = [r.birth_place, formatDate(r.birth_date)].filter((v) => v && v !== "-").join(", ");
            const parents = [r.father_name, r.mother_name].filter(Boolean).join(" & ");
            const phones = [r.father_phone, r.mother_phone].filter(Boolean).join(" / ");

            return (
              <div
                key={r.id}
                className="bg-white rounded-2xl shadow-lg p-4 md:p-6 border border-gray-100 hover:border-blue-100 transition-colors"
              >
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                  <div className="flex items-start gap-4 flex-1 min-w-0">
                    <div className="w-11 h-11 rounded-full bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center text-white font-bold text-lg flex-shrink-0">
                      {initial}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <span className="font-semibold text-gray-900">{display(r.full_name)}</span>
                        <span className="px-2 py-0.5 bg-blue-50 text-blue-700 rounded text-xs font-bold border border-blue-100">
                          {inst.code}
                        </span>
                        {r.nickname && <span className="text-xs text-gray-500">“{r.nickname}”</span>}
                        {r.gender && <span className="text-xs text-gray-400">{r.gender === "L" ? "L" : "P"}</span>}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5 text-sm text-gray-600 mt-2">
                        {(birth || r.birth_age) && (
                          <div className="flex items-center gap-2 sm:col-span-2">
                            <Calendar className="w-3.5 h-3.5 text-gray-400 flex-shrink-0" />
                            <span className="truncate">{birth || `Usia ${r.birth_age} thn`}</span>
                          </div>
                        )}
                        {r.address && (
                          <div className="flex items-start gap-2 sm:col-span-2">
                            <MapPin className="w-3.5 h-3.5 text-gray-400 flex-shrink-0 mt-0.5" />
                            <span className="truncate">
                              {r.address}
                              {inst.hasChildRtRw && (r.rt || r.rw) ? `, RT ${display(r.rt)} / RW ${display(r.rw)}` : ""}
                            </span>
                          </div>
                        )}
                        {parents && (
                          <div className="flex items-center gap-2 sm:col-span-2">
                            <Users className="w-3.5 h-3.5 text-gray-400 flex-shrink-0" />
                            <span className="truncate">Orang tua: {parents}</span>
                          </div>
                        )}
                        {phones && (
                          <div className="flex items-center gap-2">
                            <Phone className="w-3.5 h-3.5 text-gray-400 flex-shrink-0" />
                            <span className="truncate">{phones}</span>
                          </div>
                        )}
                      </div>

                      <p className="text-xs text-gray-400 mt-3">
                        Dikirim:{" "}
                        {r.created_at
                          ? new Date(r.created_at).toLocaleDateString("id-ID", {
                              day: "numeric",
                              month: "long",
                              year: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                            })
                          : "-"}
                      </p>
                      <div className="mt-2">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${
                            r.payment_proof_path
                              ? "bg-amber-50 text-amber-800 border border-amber-100"
                              : "bg-gray-100 text-gray-500 border border-gray-200"
                          }`}
                        >
                          <Receipt className="w-3.5 h-3.5" />
                          {r.payment_proof_path ? "Bukti pembayaran ada" : "Bukti pembayaran belum ada"}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex gap-2 lg:flex-col lg:min-w-[140px]">
                    <button
                      onClick={() => setDetailRow(r)}
                      className="flex-1 lg:flex-none flex items-center justify-center gap-1.5 px-4 py-2 bg-blue-50 text-blue-700 rounded-xl text-sm font-semibold hover:bg-blue-100 transition-colors"
                    >
                      <Eye className="w-4 h-4" /> Lihat Detail
                    </button>
                    <button
                      onClick={() => downloadBiodataPDF(r)}
                      className="flex-1 lg:flex-none flex items-center justify-center gap-1.5 px-4 py-2 bg-emerald-50 text-emerald-700 rounded-xl text-sm font-semibold hover:bg-emerald-100 transition-colors"
                    >
                      <FileText className="w-4 h-4" /> Unduh PDF
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {detailRow && <DetailModal row={detailRow} onClose={() => setDetailRow(null)} />}
    </div>
  );
}
