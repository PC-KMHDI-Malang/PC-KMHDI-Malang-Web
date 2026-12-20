"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { ArrowLeft, ArrowRight, Camera, Check, CheckCircle2, ChevronRight, Copy, ImagePlus, Loader2, Mars, Send, ShieldCheck, Trash2, Venus } from "lucide-react";
import { toast } from "sonner";

import { checkTaken, registerMpab } from "@/app/(aku)/daftar/actions";
import { Confetti, Mascot, type MascotMood } from "@/components/mpab/Mascot";
import { NikStatus, type DupState } from "@/components/mpab/NikStatus";
import { Turnstile } from "@/components/mpab/Turnstile";
import { Alert } from "@/components/ui/Alert";
import { Combobox } from "@/components/ui/Combobox";
import { DatePicker } from "@/components/ui/DatePicker";
import { Select } from "@/components/ui/Select";
import { FACULTIES, majorsFor, UNIVERSITIES } from "@/lib/mpab/campus";
import { EDUCATION_LEVELS, MARITAL_OPTIONS, MAX_AGE, MAX_PHOTO_BYTES, MIN_AGE, normalizePhone, PHOTO_TYPES } from "@/lib/mpab/format";
import { parseNik } from "@/lib/mpab/nik";
import { fieldErrors, STEP_OF, STEP_SCHEMAS } from "@/lib/mpab/schema";

type Values = Record<string, string>;
type Kind = "text" | "textarea" | "select" | "combo" | "gender" | "date" | "tel" | "email" | "numeric";
type Field = { name: string; label: string; kind: Kind; placeholder?: string; options?: { value: string; label: string }[]; maxLength?: number; hint?: string; autoComplete?: string; half?: boolean; prefix?: string };

const FIELDS: Record<string, Field> = {
  nik: { name: "nik", label: "Nomor Induk Kependudukan (NIK)", kind: "numeric", placeholder: "Nomor KTP", maxLength: 16, hint: "16 digit sesuai KTP." },
  fullName: { name: "fullName", label: "Nama Lengkap", kind: "text", placeholder: "Sesuai KTP, tanpa gelar", maxLength: 120, autoComplete: "name" },
  nickname: { name: "nickname", label: "Nama Panggilan", kind: "text", placeholder: "Nama panggilan", maxLength: 50, autoComplete: "nickname", half: true },
  gender: { name: "gender", label: "Jenis Kelamin", kind: "gender", half: true, options: [{ value: "MALE", label: "Pria" }, { value: "FEMALE", label: "Wanita" }] },
  birthPlace: { name: "birthPlace", label: "Tempat Kelahiran", kind: "text", placeholder: "Kota / kabupaten", maxLength: 100, half: true },
  birthDate: { name: "birthDate", label: "Tanggal Lahir", kind: "date", half: true },
  maritalStatus: { name: "maritalStatus", label: "Status Perkawinan", kind: "select", options: MARITAL_OPTIONS.map((v) => ({ value: v, label: v })) },
  domicileAddress: { name: "domicileAddress", label: "Alamat Domisili", kind: "textarea", placeholder: "Alamat tinggal saat ini", maxLength: 300 },
  ktpAddress: { name: "ktpAddress", label: "Alamat KTP", kind: "textarea", placeholder: "Sesuai KTP", maxLength: 300 },
  phone: { name: "phone", label: "Nomor HP", kind: "tel", placeholder: "081234567890", maxLength: 20, autoComplete: "tel", half: true },
  landline: { name: "landline", label: "Nomor Telpon", kind: "tel", placeholder: "Nomor telepon lain", maxLength: 20, half: true },
  email: { name: "email", label: "Email", kind: "email", placeholder: "nama@email.com", maxLength: 200, autoComplete: "email" },
  university: { name: "university", label: "Perguruan Tinggi", kind: "combo", placeholder: "Pilih atau ketik perguruan tinggi", maxLength: 150 },
  faculty: { name: "faculty", label: "Fakultas", kind: "combo", placeholder: "Pilih atau ketik fakultas", maxLength: 100, half: true },
  major: { name: "major", label: "Jurusan", kind: "combo", placeholder: "Pilih atau ketik jurusan", maxLength: 100, half: true },
  educationLevel: { name: "educationLevel", label: "Jenjang Pendidikan", kind: "select", options: EDUCATION_LEVELS.map((v) => ({ value: v, label: v })), half: true },
  entryYear: { name: "entryYear", label: "Tahun Masuk", kind: "numeric", placeholder: "Contoh: 2024", maxLength: 4, half: true },
  hobby: { name: "hobby", label: "Hobby", kind: "text", placeholder: "Hobby", maxLength: 200 },
  orgExperience: { name: "orgExperience", label: "Pengalaman Organisasi", kind: "textarea", placeholder: "Pengalaman organisasi singkat", maxLength: 1000 },
  motivation: { name: "motivation", label: "Tujuan bergabung KMHDI", kind: "textarea", placeholder: "Tujuan bergabung singkat", maxLength: 1000 },
  facebookId: { name: "facebookId", label: "ID Facebook", kind: "text", placeholder: "Nama akun", maxLength: 100, half: true },
  instagramId: { name: "instagramId", label: "ID Instagram", kind: "text", placeholder: "username", maxLength: 100, half: true, prefix: "@" },
  emergencyName: { name: "emergencyName", label: "Nama Kontak Darurat", kind: "text", placeholder: "Nama dan hubungan", maxLength: 150, half: true },
  emergencyPhone: { name: "emergencyPhone", label: "Telp Darurat", kind: "tel", placeholder: "Nomor kontak darurat", maxLength: 20, half: true },
};

const STEPS: { title: string; short: string; desc: string; fields: string[] }[] = [
  { title: "Identitas Diri", short: "Identitas", desc: "Isi sesuai KTP.", fields: ["nik", "fullName", "nickname", "gender", "birthPlace", "birthDate", "maritalStatus"] },
  { title: "Kontak & Alamat", short: "Kontak", desc: "Gunakan kontak yang aktif.", fields: ["domicileAddress", "ktpAddress", "phone", "landline", "email"] },
  { title: "Pendidikan", short: "Pendidikan", desc: "Data pendidikan saat ini.", fields: ["university", "faculty", "major", "educationLevel", "entryYear"] },
  { title: "Profil & Kontak Darurat", short: "Profil", desc: "Profil singkat dan kontak darurat.", fields: ["hobby", "orgExperience", "motivation", "facebookId", "instagramId", "emergencyName", "emergencyPhone"] },
  { title: "Tinjau & Kirim", short: "Kirim", desc: "Periksa kembali sebelum mengirim.", fields: [] },
];

const INITIAL: Values = Object.fromEntries(Object.keys(FIELDS).map((k) => [k, k === "educationLevel" ? "S1" : k === "maritalStatus" ? "Single" : ""]));
const DRAFT_KEY = "mpab-draft-v1";
// NIK sengaja tidak ikut disimpan di draft browser.
const NOT_DRAFTED = new Set(["nik"]);

const inputCls =
  "w-full rounded-xl border bg-white px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-red-500 focus:ring-2 focus:ring-red-500/20 dark:bg-[#161619] dark:text-slate-100 dark:placeholder:text-slate-500";
const borderCls = (bad: boolean) => (bad ? "border-rose-400 dark:border-rose-500/60" : "border-slate-200 hover:border-slate-300 dark:border-white/10 dark:hover:border-white/20");

const isoDate = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

// Foto dikecilkan di browser supaya pasti muat di batas 2 MB (foto HP biasanya 3–8 MB).
async function shrink(file: File): Promise<File> {
  if (file.size < 1.2 * 1024 * 1024) return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 1200 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    for (const quality of [0.85, 0.7, 0.55]) {
      const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, "image/jpeg", quality));
      if (blob && blob.size <= MAX_PHOTO_BYTES) return new File([blob], "foto.jpg", { type: "image/jpeg" });
    }
  } catch {
    // Gagal mengecilkan: pakai file asli, server tetap memeriksa ukurannya.
  }
  return file;
}

const formatSize = (b: number) => (b >= 1024 * 1024 ? `${(b / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`);

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} role="alert" className="animate-pop mt-1.5 text-xs font-semibold text-rose-600 dark:text-rose-400">
      {message}
    </p>
  );
}

export default function MpabStepper({ siteKey }: { siteKey: string }) {
  const [step, setStep] = useState(1);
  const [values, setValues] = useState<Values>(INITIAL);
  const [consent, setConsent] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [attempted, setAttempted] = useState(false);
  const [photo, setPhoto] = useState<{ file: File; url: string } | null>(null);
  const [dragging, setDragging] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const [tsKey, setTsKey] = useState(0);
  const [honeypot, setHoneypot] = useState("");
  const [busy, setBusy] = useState(false);
  const [pending, startTransition] = useTransition();
  const [done, setDone] = useState<{ number: number; email: string } | null>(null);
  const [nikDup, setNikDup] = useState<DupState>("idle");
  const [emailDup, setEmailDup] = useState<DupState>("idle");
  // Ekspresi maskot: mengikuti kolom yang sedang difokus & panjang ketikan (mata ikut bergerak).
  const [focusMood, setFocusMood] = useState<"idle" | "typing" | "cover">("idle");
  const [look, setLook] = useState({ x: 0, y: 0 });
  const headingRef = useRef<HTMLHeadingElement>(null);
  const dirty = useRef(false);
  const nikTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const nikLatest = useRef("");

  // Pulihkan draft (tanpa NIK & foto) kalau halaman sempat tertutup/ter-refresh.
  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(DRAFT_KEY);
      // Dibaca setelah mount (bukan di useState awal) agar HTML server dan klien tetap sama saat hidrasi.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (saved) setValues((v) => ({ ...v, ...(JSON.parse(saved) as Values) }));
    } catch {}
  }, []);

  useEffect(() => {
    if (done) return;
    try {
      const draft = Object.fromEntries(Object.entries(values).filter(([k]) => !NOT_DRAFTED.has(k)));
      sessionStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
    } catch {}
  }, [values, done]);

  // Peringatan bawaan browser saat menutup halaman — teksnya memang tidak bisa diubah oleh situs.
  useEffect(() => {
    if (done) return;
    const warn = (e: BeforeUnloadEvent) => {
      if (dirty.current) e.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [done]);

  useEffect(() => () => clearTimeout(nikTimer.current), []);

  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [step]);

  const focusField = (name: string) => setTimeout(() => document.getElementById(`f-${name}`)?.focus(), 80);

  // Cek NIK terdaftar secara reaktif: tunggu pengetikan berhenti sebentar (debounce) supaya
  // tidak memanggil server di setiap ketukan.
  const scheduleNikCheck = (nik: string) => {
    clearTimeout(nikTimer.current);
    nikLatest.current = nik;
    if (!parseNik(nik).ok) return setNikDup("idle");
    setNikDup("checking");
    nikTimer.current = setTimeout(async () => {
      const res = await checkTaken({ nik }).catch(() => ({}) as { nik?: boolean });
      if (nikLatest.current !== nik) return; // sudah berubah lagi, hasil ini basi
      setNikDup(res.nik === true ? "taken" : res.nik === false ? "free" : "idle");
      if (res.nik) setErrors((e) => ({ ...e, nik: "NIK ini sudah terdaftar" }));
    }, 450);
  };

  const set = (name: string, value: string) => {
    dirty.current = true;
    const next = name === "nik" || name === "entryYear" ? value.replace(/\D/g, "") : value;
    setValues((v) => ({ ...v, [name]: next }));
    // Mata maskot mengikuti panjang ketikan (kiri → kanan).
    setLook({ x: Math.min(1, next.length / Math.max(8, Math.min(FIELDS[name]?.maxLength ?? 40, 40))) * 2 - 1, y: 0.7 });
    if (errors[name]) setErrors((e) => ({ ...e, [name]: "" }));
    if (name === "nik") scheduleNikCheck(next);
    if (name === "email") setEmailDup("idle");
  };

  const checkEmail = async () => {
    const email = values.email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return;
    setEmailDup("checking");
    const res = await checkTaken({ email }).catch(() => ({}) as { email?: boolean });
    setEmailDup(res.email === true ? "taken" : res.email === false ? "free" : "idle");
    if (res.email) setErrors((e) => ({ ...e, email: "Email ini sudah terdaftar" }));
  };

  const validate = (n: number): Record<string, string> => {
    const errs = fieldErrors(STEP_SCHEMAS[n - 1], { ...values, consent });
    if (n === 1 && nikDup === "taken") errs.nik = "NIK ini sudah terdaftar";
    if (n === 2 && emailDup === "taken") errs.email = "Email ini sudah terdaftar";
    if (n === 4 && photo && photo.file.size > MAX_PHOTO_BYTES) errs.photo = "Ukuran foto maksimal 2 MB";
    return errs;
  };

  const goInvalid = (errs: Record<string, string>) => {
    setErrors(errs);
    setAttempted(true);
    focusField(Object.keys(errs)[0]);
  };

  const next = async () => {
    const errs = validate(step);
    if (Object.keys(errs).length) return goInvalid(errs);
    // Cek ulang di server sebelum lanjut, kalau hasil reaktifnya belum ada (mis. jaringan lambat).
    if ((step === 1 && nikDup !== "free") || (step === 2 && emailDup !== "free")) {
      setBusy(true);
      const taken = await checkTaken(step === 1 ? { nik: values.nik } : { email: values.email });
      setBusy(false);
      if (step === 1 && taken.nik) {
        setNikDup("taken");
        return goInvalid({ nik: "NIK ini sudah terdaftar" });
      }
      if (step === 2 && taken.email) {
        setEmailDup("taken");
        return goInvalid({ email: "Email ini sudah terdaftar" });
      }
    }
    setErrors({});
    setAttempted(false);
    setStep((s) => Math.min(5, s + 1));
  };

  const choosePhoto = async (file: File | undefined) => {
    if (!file) return;
    if (!(PHOTO_TYPES as readonly string[]).includes(file.type)) return setErrors((e) => ({ ...e, photo: "Foto harus berformat JPG, PNG, atau WebP" }));
    const small = await shrink(file);
    if (small.size > MAX_PHOTO_BYTES) return setErrors((e) => ({ ...e, photo: "Ukuran foto maksimal 2 MB, coba foto lain" }));
    if (photo) URL.revokeObjectURL(photo.url);
    dirty.current = true;
    setPhoto({ file: small, url: URL.createObjectURL(small) });
    setErrors((e) => ({ ...e, photo: "" }));
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (step !== 5) return void next();

    for (let n = 1; n <= 5; n++) {
      const errs = validate(n);
      if (Object.keys(errs).length) {
        setStep(n);
        return goInvalid(errs);
      }
    }
    if (siteKey && !token) return setErrors({ form: "Selesaikan verifikasi keamanan terlebih dahulu." });

    const fd = new FormData();
    for (const [k, v] of Object.entries(values)) fd.set(k, v);
    fd.set("consent", "on");
    fd.set("website", honeypot);
    if (token) fd.set("cf-turnstile-response", token);
    if (photo) fd.set("photo", photo.file);

    setErrors({});
    startTransition(async () => {
      try {
        const res = await registerMpab(fd);
        if (res.ok) {
          dirty.current = false;
          try {
            sessionStorage.removeItem(DRAFT_KEY);
          } catch {}
          setDone({ number: res.number, email: res.email });
          return;
        }
        setErrors(res.errors);
        setAttempted(true);
        setStep(res.step);
        const first = Object.keys(res.errors).find((k) => k !== "form");
        if (first) focusField(first);
      } catch {
        setErrors({ form: "Gagal terhubung ke server. Periksa koneksi internet lalu coba lagi." });
      }
      // Token Turnstile hanya berlaku sekali: minta yang baru setelah percobaan gagal.
      setToken(null);
      setTsKey((k) => k + 1);
    });
  };

  const jumpToError = (key: string) => {
    const target = STEP_OF[key];
    if (target && target !== step) setStep(target);
    focusField(key);
  };

  // ---------------------------------------------------------------- layar sukses
  if (done) {
    const code = `MPAB-2026-${String(done.number).padStart(4, "0")}`;
    return (
      <div className="animate-pop relative overflow-hidden rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-xl shadow-slate-900/5 sm:p-10 dark:border-white/10 dark:bg-[#111114]" role="status">
        <Confetti />
        <Mascot mood="success" look={{ x: 0, y: -0.3 }} className="relative mx-auto -mt-2 mb-3 w-40 text-slate-900 dark:text-white" />
        <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">Pendataan Berhasil!</h2>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">Terima kasih telah mengisi form pendataan MPAB 2026 PC KMHDI Malang.</p>
        {done.number > 0 && (
          <div className="mx-auto mt-6 max-w-xs rounded-2xl border border-red-100 bg-gradient-to-br from-red-50 to-rose-50 px-5 py-4 dark:border-rose-900/30 dark:from-[#1a1214] dark:to-[#1a1214]">
            <div className="text-[11px] font-bold uppercase tracking-widest text-red-700 dark:text-rose-400">Nomor pendataan</div>
            <div className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">{code}</div>
            <button
              type="button"
              onClick={() => navigator.clipboard?.writeText(code).then(() => toast.success("Nomor pendataan disalin"), () => toast.error("Gagal menyalin"))}
              className="mt-2 inline-flex items-center gap-1.5 text-xs font-bold text-red-600 hover:underline dark:text-rose-400"
            >
              <Copy size={13} /> Salin nomor
            </button>
          </div>
        )}
        <p className="mx-auto mt-6 max-w-md text-sm leading-relaxed text-slate-600 dark:text-slate-400">
          Konfirmasi dikirim ke <strong className="text-slate-800 dark:text-slate-200">{done.email}</strong>. Panitia akan menghubungi Anda untuk tahap berikutnya.
        </p>
      </div>
    );
  }

  const current = STEPS[step - 1];
  const sending = pending;
  const today = new Date();
  const maxBirth = isoDate(new Date(today.getFullYear() - MIN_AGE, today.getMonth(), today.getDate()));
  const minBirth = isoDate(new Date(today.getFullYear() - MAX_AGE - 1, today.getMonth(), today.getDate() + 1));
  const errorList = Object.entries(errors).filter(([k, v]) => k !== "form" && v);
  const mood: MascotMood = sending ? "typing" : focusMood !== "idle" ? focusMood : (attempted && errorList.length > 0) || errors.form ? "error" : "idle";
  const bubble = sending
    ? "Mengirim data…"
    : mood === "cover"
      ? "NIK Anda aman dan terenkripsi."
      : mood === "typing"
        ? "Silakan lanjutkan."
        : mood === "error"
          ? "Mohon periksa isian yang ditandai."
          : step === 5
            ? "Periksa kembali sebelum mengirim."
            : "Lengkapi data diri Anda.";

  // Pendengar fokus tingkat formulir untuk ekspresi maskot. Jangan pakai onInputCapture di <form>:
  // itu membuat onChange kolom di dalamnya tidak menyala (ketikan tidak masuk).
  const onFocusCapture = (e: React.FocusEvent<HTMLFormElement>) => {
    const t = e.target;
    if (!(t instanceof HTMLInputElement || t instanceof HTMLTextAreaElement || t instanceof HTMLButtonElement)) return;
    if (t.type === "checkbox" || t.type === "submit" || (t instanceof HTMLButtonElement && t.getAttribute("role") !== "combobox" && t.getAttribute("aria-haspopup") !== "dialog")) return;
    setFocusMood(t.id === "f-nik" ? "cover" : "typing");
  };

  const renderControl = (f: Field, id: string, err?: string) => {
    const common = { id, name: f.name, value: values[f.name] ?? "", "aria-invalid": !!err, "aria-describedby": err ? `${id}-err` : undefined, maxLength: f.maxLength, autoComplete: f.autoComplete } as const;

    if (f.kind === "textarea") {
      return (
        <>
          <textarea {...common} rows={3} placeholder={f.placeholder} onChange={(e) => set(f.name, e.target.value)} className={`${inputCls} ${borderCls(!!err)} resize-y`} />
          <p className="mt-1 text-right text-[11px] tabular-nums text-slate-400">
            {values[f.name].length}/{f.maxLength}
          </p>
        </>
      );
    }
    if (f.kind === "combo") {
      const options = f.name === "university" ? UNIVERSITIES : f.name === "faculty" ? FACULTIES : majorsFor(values.faculty);
      return <Combobox id={id} value={values[f.name]} onChange={(v) => set(f.name, v)} options={options} placeholder={f.placeholder} maxLength={f.maxLength} invalid={!!err} describedBy={err ? `${id}-err` : undefined} labelledBy={`${id}-label`} />;
    }
    if (f.kind === "select") return <Select id={id} value={values[f.name]} onChange={(v) => set(f.name, v)} options={f.options!} invalid={!!err} describedBy={err ? `${id}-err` : undefined} labelledBy={`${id}-label`} />;
    if (f.kind === "date") return <DatePicker id={id} value={values[f.name]} onChange={(v) => set(f.name, v)} min={minBirth} max={maxBirth} initialYear={today.getFullYear() - 20} placeholder="Pilih tanggal lahir" invalid={!!err} describedBy={err ? `${id}-err` : undefined} />;

    if (f.kind === "gender") {
      return (
        <div role="radiogroup" aria-labelledby={`${id}-label`} aria-describedby={err ? `${id}-err` : undefined} className="grid grid-cols-2 gap-2.5">
          {f.options!.map((o, i) => {
            const checked = values[f.name] === o.value;
            const Icon = o.value === "MALE" ? Mars : Venus;
            return (
              <label key={o.value} className="relative cursor-pointer">
                <input id={i === 0 ? id : undefined} type="radio" name={f.name} value={o.value} checked={checked} onChange={() => set(f.name, o.value)} className="peer sr-only" />
                <span
                  className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-3 text-sm font-semibold transition peer-focus-visible:ring-2 peer-focus-visible:ring-red-500/50 ${
                    checked
                      ? "border-transparent bg-gradient-to-br from-red-600 to-rose-600 text-white shadow-md shadow-red-600/25"
                      : `${borderCls(!!err)} bg-white text-slate-600 hover:border-red-300 hover:bg-red-50/50 dark:bg-[#161619] dark:text-slate-300 dark:hover:bg-white/5`
                  }`}
                >
                  <Icon size={17} aria-hidden />
                  {o.label}
                  {checked && <Check size={15} strokeWidth={3} className="animate-check-pop" aria-hidden />}
                </span>
              </label>
            );
          })}
        </div>
      );
    }

    const type = f.kind === "tel" ? "tel" : f.kind === "email" ? "email" : "text";
    const inputMode = f.kind === "numeric" ? "numeric" : f.kind === "tel" ? "tel" : undefined;
    const onBlur = f.name === "email" ? () => void checkEmail() : undefined;
    return (
      <div className="relative">
        {f.prefix && <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-sm font-semibold text-slate-400">{f.prefix}</span>}
        <input {...common} type={type} inputMode={inputMode} placeholder={f.placeholder} onBlur={onBlur} onChange={(e) => set(f.name, e.target.value)} className={`${inputCls} ${borderCls(!!err)} ${f.prefix ? "pl-9" : ""}`} />
      </div>
    );
  };

  const renderField = (f: Field) => {
    const id = `f-${f.name}`;
    const err = errors[f.name];
    const phoneNorm = f.kind === "tel" && values[f.name] ? normalizePhone(values[f.name]) : null;

    return (
      <div key={f.name} className={f.half ? "" : "sm:col-span-2"}>
        <label id={`${id}-label`} htmlFor={id} className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">
          {f.label} <span className="text-red-600">*</span>
        </label>
        {renderControl(f, id, err)}

        {f.name === "nik" && <NikStatus nik={values.nik} gender={values.gender} birthDate={values.birthDate} dup={nikDup} />}
        {f.name === "nik" && !values.nik && !err && f.hint && <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">{f.hint}</p>}
        {f.name === "email" && emailDup === "checking" && !err && (
          <p className="mt-1.5 flex items-center gap-1.5 text-xs text-slate-500">
            <Loader2 size={12} className="animate-spin" /> Memeriksa…
          </p>
        )}
        {f.name === "email" && emailDup === "free" && !err && (
          <p className="mt-1.5 flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 size={13} /> Email tersedia
          </p>
        )}
        {phoneNorm && !err && <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">Tersimpan sebagai +{phoneNorm}</p>}
        <FieldError id={`${id}-err`} message={err} />
      </div>
    );
  };

  const display = (name: string): string => {
    const f = FIELDS[name];
    const v = values[name];
    if (f.kind === "gender" || f.kind === "select") return f.options!.find((o) => o.value === v)?.label ?? v;
    if (name === "nik") return v ? `•••• •••• •••• ${v.slice(-4)}` : "";
    if (name === "birthDate" && v) return new Intl.DateTimeFormat("id-ID", { dateStyle: "long", timeZone: "UTC" }).format(new Date(`${v}T00:00:00Z`));
    if (f.prefix && v) return `${f.prefix}${v.replace(/^@+/, "")}`;
    return v;
  };

  return (
    <form onSubmit={submit} onFocusCapture={onFocusCapture} onBlurCapture={() => setFocusMood("idle")} noValidate className="rounded-3xl border border-slate-200 bg-white shadow-xl shadow-slate-900/5 dark:border-white/10 dark:bg-[#111114] dark:shadow-black/30">
      {/* Bilah kemajuan */}
      <div className="px-5 pt-5 sm:px-8 sm:pt-7" aria-hidden>
        <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-white/5">
          <div className="h-full rounded-full bg-gradient-to-r from-red-600 to-rose-500 transition-[width] duration-500 ease-out" style={{ width: `${(step / STEPS.length) * 100}%` }} />
        </div>
      </div>

      <div className="p-5 sm:p-8">
        {/* Maskot + gelembung ucapan (dekoratif; galat sebenarnya diumumkan lewat kotak peringatan) */}
        <div className="mb-6 flex items-end gap-3" aria-hidden="true">
          <Mascot mood={mood} look={look} className="w-20 shrink-0 text-slate-900 sm:w-24 dark:text-white" />
          <p key={bubble} className="animate-pop relative mb-3 rounded-2xl rounded-bl-md bg-red-50 px-4 py-2.5 text-sm font-medium text-red-900 dark:bg-white/5 dark:text-slate-100">
            {bubble}
          </p>
        </div>

        {/* Penanda langkah */}
        <ol className="mb-8 flex items-start" aria-label="Langkah pendataan">
          {STEPS.map((s, i) => {
            const n = i + 1;
            const state = n < step ? "done" : n === step ? "active" : "todo";
            return (
              <li key={s.short} className={`flex items-start ${n < STEPS.length ? "flex-1" : ""}`} aria-current={state === "active" ? "step" : undefined}>
                <button type="button" disabled={n >= step} onClick={() => setStep(n)} className="group flex w-14 flex-col items-center gap-1.5 disabled:cursor-default sm:w-16" aria-label={`Langkah ${n}: ${s.short}${state === "done" ? " (selesai, klik untuk kembali)" : ""}`}>
                  <span
                    className={`flex h-10 w-10 items-center justify-center rounded-full text-sm font-bold transition-all duration-300 ${
                      state === "done"
                        ? "bg-red-600 text-white group-hover:bg-red-700"
                        : state === "active"
                          ? "bg-gradient-to-br from-red-600 to-rose-600 text-white shadow-lg shadow-red-600/30 ring-4 ring-red-600/15"
                          : "bg-slate-100 text-slate-400 dark:bg-white/5 dark:text-slate-500"
                    }`}
                  >
                    {state === "done" ? <Check size={17} strokeWidth={3} /> : n}
                  </span>
                  <span className={`text-[11px] font-semibold ${state === "todo" ? "text-slate-400 dark:text-slate-500" : "text-slate-700 dark:text-slate-200"} ${state !== "active" ? "hidden sm:block" : ""}`}>{s.short}</span>
                </button>
                {n < STEPS.length && <span className={`mt-5 h-0.5 flex-1 rounded transition-colors duration-300 ${n < step ? "bg-red-600" : "bg-slate-200 dark:bg-white/10"}`} />}
              </li>
            );
          })}
        </ol>

        <h2 ref={headingRef} tabIndex={-1} className="text-xl font-extrabold text-slate-900 outline-none dark:text-white">
          {current.title}
        </h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{current.desc}</p>
        <p className={`mt-1 text-xs text-slate-400 dark:text-slate-500 ${step < 5 ? "" : "invisible"}`} aria-hidden={step === 5}>
          <span className="font-bold text-red-600">*</span> wajib diisi
        </p>
        <div className="mb-6" />

        {errors.form && (
          <Alert variant="error" title="Data belum terkirim" className="mb-5">
            {errors.form}
          </Alert>
        )}

        {attempted && errorList.length > 0 && (
          <Alert variant="error" title={`${errorList.length} isian perlu diperbaiki`} className="mb-5">
            <ul className="mt-1 space-y-1">
              {errorList.map(([k, msg]) => (
                <li key={k}>
                  <button type="button" onClick={() => jumpToError(k)} className="group inline-flex items-center gap-1 text-left font-semibold underline-offset-2 hover:underline">
                    <ChevronRight size={13} className="shrink-0 transition group-hover:translate-x-0.5" />
                    {FIELDS[k]?.label ?? (k === "photo" ? "Foto" : k === "consent" ? "Pernyataan" : k)}: <span className="font-normal">{msg}</span>
                  </button>
                </li>
              ))}
            </ul>
          </Alert>
        )}

        {step < 5 && (
          <div className="grid gap-x-5 gap-y-5 sm:grid-cols-2">
            {current.fields.map((name) => renderField(FIELDS[name]))}

            {step === 4 && (
              <div className="sm:col-span-2">
                <span className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">
                  Foto <span className="font-medium text-slate-400">(opsional)</span>
                </span>
                {photo ? (
                  <div className="animate-pop flex items-center gap-4 rounded-2xl border border-slate-200 p-3 dark:border-white/10">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={photo.url} alt="Pratinjau foto" className="h-24 w-20 shrink-0 rounded-xl object-cover" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-slate-800 dark:text-slate-100">{photo.file.name}</p>
                      <p className="text-xs text-slate-500">{formatSize(photo.file.size)}</p>
                      <div className="mt-2 flex gap-2">
                        <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 transition hover:border-red-400 dark:border-white/10 dark:text-slate-200">
                          <Camera size={13} /> Ganti
                          <input id="f-photo" type="file" accept={PHOTO_TYPES.join(",")} className="sr-only" onChange={(e) => void choosePhoto(e.target.files?.[0])} />
                        </label>
                        <button
                          type="button"
                          onClick={() => {
                            URL.revokeObjectURL(photo.url);
                            setPhoto(null);
                          }}
                          className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold text-rose-600 transition hover:bg-rose-50 dark:hover:bg-rose-500/10"
                        >
                          <Trash2 size={13} /> Hapus
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <label
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragging(true);
                    }}
                    onDragLeave={() => setDragging(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setDragging(false);
                      void choosePhoto(e.dataTransfer.files?.[0]);
                    }}
                    className={`flex cursor-pointer flex-col items-center gap-2 rounded-2xl border-2 border-dashed px-4 py-7 text-center transition focus-within:ring-2 focus-within:ring-red-500/40 ${dragging ? "border-red-500 bg-red-50 dark:bg-red-500/10" : "border-slate-300 hover:border-red-400 hover:bg-red-50/40 dark:border-white/15 dark:hover:bg-white/[0.03]"}`}
                  >
                    <span className="flex h-11 w-11 items-center justify-center rounded-full bg-red-50 text-red-600 dark:bg-red-500/10 dark:text-rose-400">
                      <ImagePlus size={22} />
                    </span>
                    <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">Pilih atau tarik foto ke sini</span>
                    <span className="text-xs text-slate-500 dark:text-slate-400">JPG, PNG, atau WebP · maks. 2 MB</span>
                    <input id="f-photo" type="file" accept={PHOTO_TYPES.join(",")} className="sr-only" onChange={(e) => void choosePhoto(e.target.files?.[0])} />
                  </label>
                )}
                <FieldError id="f-photo-err" message={errors.photo} />
              </div>
            )}
          </div>
        )}

        {step === 5 && (
          <div className="space-y-5">
            {STEPS.slice(0, 4).map((s, i) => (
              <section key={s.short} className="overflow-hidden rounded-2xl border border-slate-200 dark:border-white/10">
                <div className="flex items-center justify-between bg-slate-50 px-4 py-2.5 dark:bg-white/[0.04]">
                  <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">
                    <span className="mr-2 inline-flex h-5 w-5 items-center justify-center rounded-full bg-red-600 text-[11px] font-bold text-white">{i + 1}</span>
                    {s.title}
                  </h3>
                  <button type="button" onClick={() => setStep(i + 1)} className="rounded-lg px-2.5 py-1 text-xs font-bold text-red-600 transition hover:bg-red-50 dark:text-rose-400 dark:hover:bg-white/10">
                    Ubah
                  </button>
                </div>
                <dl className="divide-y divide-slate-100 dark:divide-white/5">
                  {s.fields.map((name) => (
                    <div key={name} className="grid gap-0.5 px-4 py-2.5 sm:grid-cols-[170px_1fr] sm:gap-3">
                      <dt className="text-xs font-semibold text-slate-500 dark:text-slate-400">{FIELDS[name].label}</dt>
                      <dd className="whitespace-pre-wrap break-words text-sm text-slate-900 dark:text-slate-100">{display(name) || "-"}</dd>
                    </div>
                  ))}
                  {i === 3 && (
                    <div className="grid gap-0.5 px-4 py-2.5 sm:grid-cols-[170px_1fr] sm:gap-3">
                      <dt className="text-xs font-semibold text-slate-500 dark:text-slate-400">Foto</dt>
                      <dd className="text-sm text-slate-900 dark:text-slate-100">{photo ? `${photo.file.name} (${formatSize(photo.file.size)})` : "Tidak ada"}</dd>
                    </div>
                  )}
                </dl>
              </section>
            ))}

            <div>
              <label className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-4 text-sm transition ${consent ? "border-red-300 bg-red-50/60 dark:border-rose-500/30 dark:bg-rose-500/5" : errors.consent ? "border-rose-300 dark:border-rose-500/40" : "border-slate-200 dark:border-white/10"}`}>
                <input
                  id="f-consent"
                  type="checkbox"
                  checked={consent}
                  onChange={(e) => {
                    dirty.current = true;
                    setConsent(e.target.checked);
                    setErrors((er) => ({ ...er, consent: "" }));
                  }}
                  aria-invalid={!!errors.consent}
                  aria-describedby={errors.consent ? "f-consent-err" : undefined}
                  className="mt-0.5 h-5 w-5 shrink-0 cursor-pointer accent-red-600"
                />
                <span className="leading-relaxed text-slate-700 dark:text-slate-300">Saya menyatakan data yang diisi benar dan bersedia diproses oleh PC KMHDI Malang untuk keperluan MPAB 2026.</span>
              </label>
              <FieldError id="f-consent-err" message={errors.consent} />
            </div>

            <p className="flex items-start gap-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              <ShieldCheck size={15} className="mt-0.5 shrink-0 text-emerald-600" aria-hidden />
              NIK disimpan terenkripsi dan foto disimpan privat.
            </p>

            {/* Honeypot: disembunyikan dari manusia; bot yang mengisinya dianggap spam. */}
            <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
              <label>
                Website
                <input type="text" name="website" tabIndex={-1} autoComplete="off" value={honeypot} onChange={(e) => setHoneypot(e.target.value)} />
              </label>
            </div>

            {siteKey && <Turnstile key={tsKey} siteKey={siteKey} onToken={setToken} />}
          </div>
        )}

        <div className="mt-8 flex items-center justify-between gap-3 border-t border-slate-100 pt-6 dark:border-white/5">
          <button
            type="button"
            onClick={() => setStep((s) => Math.max(1, s - 1))}
            disabled={step === 1 || sending}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:invisible dark:border-white/10 dark:text-slate-200 dark:hover:bg-white/5"
          >
            <ArrowLeft size={16} /> Kembali
          </button>

          {step < 5 ? (
            <button type="submit" disabled={busy} className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 px-7 py-3 text-sm font-bold text-white shadow-lg shadow-red-600/25 transition hover:brightness-110 active:scale-[0.98] disabled:opacity-60">
              {busy ? <Loader2 size={16} className="animate-spin" /> : null}
              Lanjut <ArrowRight size={16} />
            </button>
          ) : (
            <button type="submit" disabled={sending} className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 px-7 py-3 text-sm font-bold text-white shadow-lg shadow-red-600/25 transition hover:brightness-110 active:scale-[0.98] disabled:opacity-60">
              {sending ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
              {sending ? "Mengirim…" : "Kirim Data"}
            </button>
          )}
        </div>
      </div>
    </form>
  );
}
