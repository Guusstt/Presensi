import { useEffect, useRef, useState } from "react";
import { Calendar, ChevronLeft, ChevronRight } from "lucide-react";

const MONTHS = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember",
];
const DAY_LABELS = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];

const pad = (n) => String(n).padStart(2, "0");
const toIso = (y, m, d) => `${y}-${pad(m)}-${pad(d)}`;

function parseIso(iso) {
  const match = String(iso || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;
  return { y: Number(match[1]), m: Number(match[2]), d: Number(match[3]) };
}

function isValidDate(y, m, d) {
  if (y < 1900 || y > 2100 || m < 1 || m > 12 || d < 1) return false;
  const dt = new Date(y, m - 1, d);
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
}

function formatDisplay(iso) {
  const p = parseIso(iso);
  return p && isValidDate(p.y, p.m, p.d) ? `${pad(p.d)}/${pad(p.m)}/${p.y}` : "";
}

function parseDisplay(text) {
  const match = String(text || "").match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!match) return null;
  const d = Number(match[1]);
  const m = Number(match[2]);
  const y = Number(match[3]);
  return isValidDate(y, m, d) ? toIso(y, m, d) : null;
}

function formatTyped(raw) {
  const digits = raw.replace(/\D/g, "").slice(0, 8);
  if (digits.length > 4) return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
  if (digits.length > 2) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return digits;
}

export default function DatePicker({
  value = "",
  onChange,
  className = "",
  placeholder = "DD/MM/YYYY",
  disabled = false,
  id,
  name,
}) {
  const containerRef = useRef(null);
  const inputRef = useRef(null);
  const [text, setText] = useState(() => formatDisplay(value));
  const [focused, setFocused] = useState(false);
  const [invalid, setInvalid] = useState(false);
  const [open, setOpen] = useState(false);

  const initialView = parseIso(value);
  const today = new Date();
  const [view, setView] = useState(() =>
    initialView
      ? { y: initialView.y, m: initialView.m }
      : { y: today.getFullYear(), m: today.getMonth() + 1 }
  );

  useEffect(() => {
    if (!focused) {
      setText(formatDisplay(value));
      setInvalid(false);
    }
  }, [value, focused]);

  useEffect(() => {
    const p = parseIso(value);
    if (p) setView({ y: p.y, m: p.m });
  }, [value]);

  useEffect(() => {
    const handleOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const handleChange = (e) => {
    const next = formatTyped(e.target.value);
    setText(next);
    setInvalid(false);
    if (next.length === 10) {
      const iso = parseDisplay(next);
      if (iso) onChange?.(iso);
      else setInvalid(true);
    } else {
      onChange?.("");
    }
  };

  const handleBlur = (e) => {
    // Klik ke dropdown bulan/tahun atau tombol di dalam popup tidak membatalkan ketikan
    if (e.relatedTarget && containerRef.current?.contains(e.relatedTarget)) return;
    setFocused(false);
    if (!text.trim()) {
      setInvalid(false);
      onChange?.("");
      return;
    }
    const iso = parseDisplay(text);
    if (iso) {
      setText(formatDisplay(iso));
      onChange?.(iso);
      setInvalid(false);
    } else {
      setInvalid(true);
    }
  };

  const selectDate = (iso) => {
    setText(formatDisplay(iso));
    setInvalid(false);
    onChange?.(iso);
    setOpen(false);
    const active = document.activeElement;
    if (active && active !== inputRef.current && containerRef.current?.contains(active)) {
      active.blur();
      setFocused(false);
    }
  };

  const shiftMonth = (delta) => {
    setView((prev) => {
      const d = new Date(prev.y, prev.m - 1 + delta, 1);
      return { y: d.getFullYear(), m: d.getMonth() + 1 };
    });
  };

  const firstDay = new Date(view.y, view.m - 1, 1).getDay();
  const daysInMonth = new Date(view.y, view.m, 0).getDate();
  const selectedIso = parseDisplay(text);
  const todayIso = toIso(today.getFullYear(), today.getMonth() + 1, today.getDate());

  const years = [];
  for (let y = 1950; y <= 2100; y++) years.push(y);

  return (
    <div ref={containerRef} className="relative">
      <div className="relative">
        <input
          ref={inputRef}
          id={id}
          name={name}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          disabled={disabled}
          placeholder={placeholder}
          value={text}
          onChange={handleChange}
          onFocus={() => setFocused(true)}
          onBlur={handleBlur}
          onKeyDown={(e) => {
            if (e.key === "Escape") setOpen(false);
          }}
          aria-invalid={invalid}
          className={`${className} pr-10 font-mono ${
            invalid ? "!border-red-400 focus:!ring-red-100" : ""
          }`}
        />
        <button
          type="button"
          disabled={disabled}
          onClick={() => {
            setOpen((prev) => !prev);
            const p = parseIso(value);
            if (p) setView({ y: p.y, m: p.m });
            inputRef.current?.focus();
          }}
          className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-gray-400 hover:text-indigo-700 rounded-lg disabled:opacity-50"
          aria-label="Buka kalender"
        >
          <Calendar className="w-4 h-4" />
        </button>
      </div>

      {invalid && (
        <p className="text-[11px] text-red-500 mt-1">Format DD/MM/YYYY (contoh 14/05/2022)</p>
      )}

      {open && !disabled && (
        <div className="absolute left-0 z-50 mt-1.5 w-64 bg-white border border-gray-200 rounded-2xl shadow-xl p-3">
          <div className="flex items-center justify-between gap-1 mb-2">
            <button
              type="button"
              onClick={() => shiftMonth(-1)}
              className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500"
              aria-label="Bulan sebelumnya"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-1">
              <select
                value={view.m}
                onChange={(e) => setView((prev) => ({ ...prev, m: Number(e.target.value) }))}
                className="text-xs font-semibold text-gray-700 bg-gray-50 border border-gray-200 rounded-lg px-1.5 py-1 outline-none"
                aria-label="Pilih bulan"
              >
                {MONTHS.map((label, idx) => (
                  <option key={label} value={idx + 1}>
                    {label}
                  </option>
                ))}
              </select>
              <select
                value={view.y}
                onChange={(e) => setView((prev) => ({ ...prev, y: Number(e.target.value) }))}
                className="text-xs font-semibold text-gray-700 bg-gray-50 border border-gray-200 rounded-lg px-1.5 py-1 outline-none"
                aria-label="Pilih tahun"
              >
                {years.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              onClick={() => shiftMonth(1)}
              className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500"
              aria-label="Bulan berikutnya"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center mb-1">
            {DAY_LABELS.map((d) => (
              <span key={d} className="text-[10px] font-bold text-gray-400 py-1">
                {d}
              </span>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {Array.from({ length: firstDay }, (_, i) => (
              <span key={`empty-${i}`} />
            ))}
            {Array.from({ length: daysInMonth }, (_, i) => {
              const day = i + 1;
              const iso = toIso(view.y, view.m, day);
              const isSelected = selectedIso === iso;
              const isToday = todayIso === iso;
              return (
                <button
                  key={iso}
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => selectDate(iso)}
                  className={`h-8 rounded-lg text-xs font-semibold transition-colors ${
                    isSelected
                      ? "bg-indigo-700 text-white"
                      : isToday
                        ? "bg-indigo-50 text-indigo-700 border border-indigo-200"
                        : "text-gray-700 hover:bg-gray-100"
                  }`}
                >
                  {day}
                </button>
              );
            })}
          </div>

          <div className="mt-2 pt-2 border-t border-gray-100 flex justify-end">
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => selectDate(todayIso)}
              className="text-[11px] font-semibold text-indigo-700 hover:text-indigo-800"
            >
              Hari ini
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
