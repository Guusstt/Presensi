import { useState } from "react";
import { supabase } from "../supabase/client";
import DatePicker from "../components/DatePicker";
import { ACADEMIC_YEAR, SCHOOL_ADDRESS, SCHOOL_PHONES, INSTITUTIONS } from "../utils/biodataConfig";

const PAYMENT_PROOF_BUCKET = "registration-proofs";
const MAX_PAYMENT_PROOF_SIZE = 5 * 1024 * 1024;
const ALLOWED_PAYMENT_PROOF_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
]);
const ALLOWED_PAYMENT_PROOF_EXTS = new Set(["jpg", "jpeg", "png", "webp", "pdf"]);

const RELIGIONS = ["Islam", "Kristen", "Katolik", "Hindu", "Buddha", "Konghucu"];
const RELATIONSHIPS = ["Kandung", "Tiri", "Angkat", "Wali"];
const FAMILY_STATUSES = ["Anak kandung", "Anak angkat", "Cucu", "Lainnya"];
const CITIZENSHIPS = ["WNI", "WNA"];

const inputCls =
  "w-full min-w-0 h-11 px-3 rounded-lg border border-slate-300 bg-white text-base sm:text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-200";

const PARENT_KEYS = [
  "name", "birth_place", "birth_date", "age", "religion", "nik",
  "occupation", "income", "education", "phone", "address", "rt", "rw",
];

const emptyKeys = (keys, prefix = "") => Object.fromEntries(keys.map((k) => [prefix + k, ""]));

const initialForm = {
  institution: "KB",
  ...emptyKeys([
    "full_name", "nickname", "birth_place", "birth_date", "birth_age", "address", "address_line2",
    "rt", "rw", "gender", "birth_certificate_no", "family_card_no", "nik", "child_order",
    "siblings_count", "hobby", "aspiration", "religion", "family_status", "family_status_other",
    "distance_km", "height_cm", "weight_kg", "previous_school", "signature_name", "signature_date",
  ]),
  citizenship: "WNI",
  ...emptyKeys(PARENT_KEYS, "father_"),
  father_relationship: "Kandung",
  father_citizenship: "WNI",
  ...emptyKeys(PARENT_KEYS, "mother_"),
  mother_relationship: "Kandung",
  mother_citizenship: "WNI",
};

function Field({ label, required, hint, wide, group, htmlFor, children }) {
  const Tag = group ? "div" : "label";
  return (
    <Tag htmlFor={group ? undefined : htmlFor} className={`block min-w-0 ${wide ? "sm:col-span-2" : ""}`}>
      <span className="block text-sm font-medium text-slate-700 mb-1.5">
        {label}
        {required && <span className="text-red-600"> *</span>}
      </span>
      {children}
      {hint && <span className="block text-xs text-slate-500 mt-1">{hint}</span>}
    </Tag>
  );
}

function Section({ title, note, children }) {
  return (
    <section className="bg-white rounded-xl border border-slate-200 p-4 sm:p-6">
      <h2 className="text-base font-bold text-slate-900">{title}</h2>
      {note && <p className="text-sm text-slate-500 mt-0.5">{note}</p>}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">{children}</div>
    </section>
  );
}

export default function PendaftaranSiswa() {
  const [form, setForm] = useState(initialForm);
  const [paymentProof, setPaymentProof] = useState(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });

  const inst = INSTITUTIONS[form.institution] || INSTITUTIONS.KB;
  const setField = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));
  const fail = (text) => setMessage({ type: "error", text });

  const getPaymentProofError = (file) => {
    if (!file) return "Bukti pembayaran wajib diunggah.";
    const ext = (file.name.split(".").pop() || "").toLowerCase();
    const typeOk = ALLOWED_PAYMENT_PROOF_TYPES.has(file.type) || ALLOWED_PAYMENT_PROOF_EXTS.has(ext);
    if (!typeOk) return "Format bukti pembayaran harus JPG, PNG, WebP, atau PDF.";
    if (file.size > MAX_PAYMENT_PROOF_SIZE) return "Ukuran bukti pembayaran maksimal 5 MB.";
    return "";
  };

  const handlePaymentProofChange = (e) => {
    const file = e.target.files?.[0] || null;
    e.target.value = "";
    if (!file) return;
    const err = getPaymentProofError(file);
    if (err) {
      setPaymentProof(null);
      return fail(err);
    }
    setMessage((prev) => (prev.type === "error" ? { type: "", text: "" } : prev));
    setPaymentProof(file);
  };

  // Fungsi biasa (bukan komponen) agar fokus input tidak hilang saat mengetik
  const input = (key, label, { required, hint, wide, digits, ...props } = {}) => (
    <Field label={label} required={required} hint={hint} wide={wide} group={props.type === "date"} htmlFor={key}>
      {props.type === "date" ? (
        <DatePicker
          id={key}
          name={key}
          value={form[key]}
          onChange={(iso) => setField(key, iso)}
          className={inputCls}
        />
      ) : (
        <input
          type="text"
          {...props}
          id={key}
          name={key}
          required={required}
          value={form[key]}
          maxLength={digits ? 16 : undefined}
          inputMode={digits ? "numeric" : props.inputMode}
          onChange={(e) => setField(key, digits ? e.target.value.replace(/\D/g, "") : e.target.value)}
          className={inputCls}
        />
      )}
    </Field>
  );

  const select = (key, label, options, { required } = {}) => (
    <Field label={label} required={required}>
      <select required={required} value={form[key]} onChange={(e) => setField(key, e.target.value)} className={inputCls}>
        <option value="">Pilih</option>
        {options.map((o) => (
          <option key={o} value={o}>{o}</option>
        ))}
      </select>
    </Field>
  );

  const choice = (key, label, options, required) => (
    <Field label={label} required={required} group>
      <div className="flex gap-2">
        {options.map(([value, text]) => (
          <button
            type="button"
            key={value}
            aria-pressed={form[key] === value}
            onClick={() => setField(key, value)}
            className={`flex-1 h-11 rounded-lg border text-sm font-semibold focus-visible:ring-2 focus-visible:ring-indigo-400 ${
              form[key] === value ? "border-indigo-600 bg-indigo-600 text-white" : "border-slate-300 bg-white text-slate-700"
            }`}
          >
            {text}
          </button>
        ))}
      </div>
    </Field>
  );

  const copyAddress = () =>
    setForm((p) => ({ ...p, mother_address: p.father_address, mother_rt: p.father_rt, mother_rw: p.father_rw }));

  const parent = (prefix, title) => (
    <Section title={title}>
      {select(`${prefix}_relationship`, "Hubungan", RELATIONSHIPS)}
      {input(`${prefix}_name`, "Nama lengkap", { required: true })}
      {input(`${prefix}_phone`, "No. HP", { type: "tel", placeholder: "08xxxxxxxxxx", hint: "Isi minimal salah satu: HP ayah atau ibu" })}
      {input(`${prefix}_nik`, "NIK", { digits: true, placeholder: "16 digit" })}
      {input(`${prefix}_birth_place`, "Tempat lahir")}
      {input(`${prefix}_birth_date`, "Tanggal lahir", { type: "date" })}
      {input(`${prefix}_age`, "Usia (tahun)", { inputMode: "numeric" })}
      {select(`${prefix}_religion`, "Agama", RELIGIONS)}
      {choice(`${prefix}_citizenship`, "Kewarganegaraan", CITIZENSHIPS.map((c) => [c, c]))}
      {input(`${prefix}_education`, "Pendidikan terakhir", { placeholder: "mis. SMA / S1" })}
      {input(`${prefix}_occupation`, "Pekerjaan")}
      {input(`${prefix}_income`, "Penghasilan per bulan (Rp)", { placeholder: "mis. 3.000.000" })}
      {prefix === "mother" && (
        <button type="button" onClick={copyAddress} className="sm:col-span-2 justify-self-start text-sm font-semibold text-indigo-700 underline">
          Samakan alamat dengan ayah
        </button>
      )}
      {input(`${prefix}_address`, "Alamat", { wide: true, placeholder: "Jalan / dusun / desa" })}
      {input(`${prefix}_rt`, "RT")}
      {input(`${prefix}_rw`, "RW")}
    </Section>
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage({ type: "", text: "" });

    const requiredFields = [
      ["full_name", "Nama lengkap calon siswa"],
      ["nickname", "Nama panggilan"],
      ["gender", "Jenis kelamin"],
      ["address", "Alamat lengkap"],
      ["religion", "Agama"],
      ["father_name", "Nama ayah/wali"],
      ["mother_name", "Nama ibu/wali"],
    ];
    for (const [key, label] of requiredFields) {
      if (!String(form[key] || "").trim()) return fail(`${label} wajib diisi.`);
    }
    if (!form.birth_date && !form.birth_age.trim()) return fail("Isi tanggal lahir atau usia calon siswa.");
    if (form.family_status === "Lainnya" && !form.family_status_other.trim()) return fail("Tuliskan status keluarga lainnya.");
    if (!form.father_phone.trim() && !form.mother_phone.trim()) return fail("Minimal satu nomor HP orang tua/wali wajib diisi.");
    for (const phone of [form.father_phone, form.mother_phone]) {
      if (phone.trim() && !/^[0-9+()\-\s]{8,20}$/.test(phone.trim())) return fail("Format nomor HP tidak valid.");
    }
    const paymentProofError = getPaymentProofError(paymentProof);
    if (paymentProofError) return fail(paymentProofError);

    const ext = (paymentProof.name.split(".").pop() || "bin").toLowerCase();
    const safeExt = ALLOWED_PAYMENT_PROOF_EXTS.has(ext) ? ext : "bin";
    const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, "");
    const rand = (globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(16).slice(2)}`).replace(/[^a-zA-Z0-9-]/g, "");
    const proofPath = `${stamp}/${rand}.${safeExt}`;

    const payload = Object.fromEntries(
      Object.entries({
        ...form,
        academic_year: ACADEMIC_YEAR,
        parent_name: form.father_name.trim() || form.mother_name.trim(),
        parent_phone: (form.father_phone || form.mother_phone || "").trim(),
        previous_school: inst.hasPreviousSchool ? form.previous_school : null,
        rt: inst.hasChildRtRw ? form.rt : null,
        rw: inst.hasChildRtRw ? form.rw : null,
        address_line2: inst.hasChildRtRw ? form.address_line2 : null,
        payment_proof_path: proofPath,
        payment_proof_name: paymentProof.name,
      }).map(([k, v]) => [k, typeof v === "string" && !v.trim() ? null : v])
    );

    setLoading(true);
    const { error: uploadError } = await supabase.storage
      .from(PAYMENT_PROOF_BUCKET)
      .upload(proofPath, paymentProof, { upsert: false, contentType: paymentProof.type || undefined });

    if (uploadError) {
      setLoading(false);
      console.error(uploadError);
      return fail("Gagal mengunggah bukti pembayaran. Coba lagi. Detail: " + uploadError.message);
    }

    const { error } = await supabase.from("student_registrations").insert([payload]);
    setLoading(false);

    if (error) {
      console.error(error);
      // bersihkan file yang sudah terupload agar tidak jadi yatim
      await supabase.storage.from(PAYMENT_PROOF_BUCKET).remove([proofPath]).catch(() => {});
      return fail("Pendaftaran gagal dikirim. Coba lagi atau hubungi sekolah. Detail: " + error.message);
    }
    setMessage({ type: "success", text: "Biodata berhasil dikirim. Terima kasih, data akan ditinjau oleh admin sekolah." });
    setForm({ ...initialForm, institution: form.institution });
    setPaymentProof(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const alert = message.text && (
    <p
      role="alert"
      className={`rounded-lg border p-3 text-sm font-medium ${
        message.type === "success" ? "bg-emerald-50 border-emerald-300 text-emerald-800" : "bg-red-50 border-red-300 text-red-700"
      }`}
    >
      {message.text}
    </p>
  );

  return (
    <div className="min-h-screen bg-slate-100 px-3 sm:px-4 py-4 sm:py-8">
      <div className="max-w-2xl mx-auto space-y-4">
        <header className="rounded-xl bg-indigo-800 text-white p-5 sm:p-7 border-b-4 border-amber-400">
          {inst.footerOrg.length > 0 && <p className="text-sm text-indigo-200">{inst.footerOrg[0]}</p>}
          <h1 className="text-xl sm:text-2xl font-bold leading-snug mt-1">{inst.title}</h1>
          <p className="text-sm mt-1">Tahun pelajaran {ACADEMIC_YEAR}</p>
          <p className="text-xs text-indigo-200 mt-3">{SCHOOL_ADDRESS}<br />{SCHOOL_PHONES}</p>
        </header>

        {message.type === "success" && alert}

        <form onSubmit={handleSubmit} className="space-y-4">
          <Section title="Lembaga tujuan">
            <div className="sm:col-span-2 grid grid-cols-3 gap-2">
              {Object.values(INSTITUTIONS).map((o) => (
                <button
                  type="button"
                  key={o.code}
                  aria-pressed={form.institution === o.code}
                  onClick={() => setField("institution", o.code)}
                  className={`rounded-lg border-2 p-3 text-center focus-visible:ring-2 focus-visible:ring-indigo-400 ${
                    form.institution === o.code ? "border-indigo-700 bg-indigo-50" : "border-slate-200"
                  }`}
                >
                  <span className="block text-lg font-bold text-slate-900">{o.code}</span>
                  <span className="block text-xs text-slate-600 leading-tight">{o.short}</span>
                </button>
              ))}
            </div>
          </Section>

          <Section title="Data calon siswa" note="Kolom bertanda * wajib diisi.">
            {input("full_name", "Nama lengkap", { required: true, wide: true, placeholder: "Sesuai akte kelahiran" })}
            {input("nickname", "Nama panggilan", { required: true })}
            {choice("gender", "Jenis kelamin", [["L", "Laki-laki"], ["P", "Perempuan"]], true)}
            {input("birth_place", "Tempat lahir")}
            {input("birth_date", "Tanggal lahir", { type: "date" })}
            {input("birth_age", "Usia (tahun)", { inputMode: "numeric", hint: "Wajib jika tanggal lahir kosong" })}
            {select("religion", "Agama", RELIGIONS, { required: true })}
            {input("nik", "NIK anak", { digits: true, placeholder: "16 digit" })}
            {input("family_card_no", "No. KK", { digits: true, placeholder: "16 digit" })}
            {input("birth_certificate_no", "No. akte kelahiran")}
            {choice("citizenship", "Kewarganegaraan", CITIZENSHIPS.map((c) => [c, c]), true)}
            {input("child_order", "Anak ke", { inputMode: "numeric" })}
            {input("siblings_count", "Jumlah saudara", { inputMode: "numeric" })}
            {select("family_status", "Status dalam keluarga", FAMILY_STATUSES)}
            {form.family_status === "Lainnya" && input("family_status_other", "Status lainnya", { required: true })}
            {input("hobby", "Hobi")}
            {input("aspiration", "Cita-cita")}
          </Section>

          <Section title="Alamat dan info tambahan">
            {input("address", "Alamat lengkap", { required: true, wide: true, placeholder: "Jalan / dusun / desa / kelurahan" })}
            {inst.hasChildRtRw && (
              <>
                {input("rt", "RT")}
                {input("rw", "RW")}
                {input("address_line2", "Kecamatan / kota", { wide: true })}
              </>
            )}
            {input("distance_km", "Jarak rumah ke sekolah (km)", { inputMode: "decimal" })}
            {input("height_cm", "Tinggi badan (cm)", { inputMode: "decimal" })}
            {input("weight_kg", "Berat badan (kg)", { inputMode: "decimal" })}
            {inst.hasPreviousSchool && input("previous_school", "Sekolah sebelumnya")}
          </Section>

          {parent("father", "Data ayah / wali")}
          {parent("mother", "Data ibu / wali")}

          <Section title="Tanda tangan">
            {input("signature_name", "Nama orang tua penanda tangan")}
            {input("signature_date", "Tanggal pengisian", { type: "date" })}
          </Section>

          <Section title="Bukti pembayaran" note="Wajib. Unggah bukti transfer/pembayaran pendaftaran.">
            <Field label="File bukti pembayaran" required wide group hint="Format JPG, PNG, WebP, atau PDF. Maksimal 5 MB.">
              <div className="space-y-3">
                <input
                  id="payment_proof"
                  name="payment_proof"
                  type="file"
                  required={!paymentProof}
                  accept=".jpg,.jpeg,.png,.webp,.pdf,image/jpeg,image/png,image/webp,application/pdf"
                  onChange={handlePaymentProofChange}
                  className="block w-full text-sm text-slate-700 file:mr-3 file:rounded-lg file:border-0 file:bg-indigo-50 file:px-4 file:py-2.5 file:font-semibold file:text-indigo-700 hover:file:bg-indigo-100"
                />
                {paymentProof && (
                  <div className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-800">{paymentProof.name}</p>
                      <p className="text-xs text-slate-500">{(paymentProof.size / 1024 / 1024).toFixed(2)} MB</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setPaymentProof(null)}
                      className="shrink-0 text-sm font-semibold text-red-600 hover:text-red-700"
                    >
                      Hapus
                    </button>
                  </div>
                )}
              </div>
            </Field>
          </Section>

          {message.type === "error" && alert}

          <button
            type="submit"
            disabled={loading}
            className="w-full h-12 rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white font-bold disabled:opacity-60"
          >
            {loading ? "Mengirim..." : "Kirim pendaftaran"}
          </button>
        </form>

      </div>
    </div>
  );
}