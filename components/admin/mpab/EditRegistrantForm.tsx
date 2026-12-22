"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Save } from "lucide-react";
import { toast } from "sonner";

import { updateRegistrantAction } from "@/app/admin/mpab/actions";
import { EDUCATION_LEVELS, MARITAL_OPTIONS } from "@/lib/mpab/format";

export type EditValues = {
  nik: string;
  fullName: string;
  nickname: string;
  gender: string;
  birthPlace: string;
  birthDate: string;
  maritalStatus: string;
  domicileAddress: string;
  ktpAddress: string;
  phone: string;
  email: string;
  landline: string;
  university: string;
  faculty: string;
  major: string;
  educationLevel: string;
  entryYear: string;
  hobby: string;
  orgExperience: string;
  motivation: string;
  facebookId: string;
  instagramId: string;
  emergencyName: string;
  emergencyPhone: string;
};

type Field = { name: keyof EditValues; label: string; type?: "text" | "date" | "email" | "textarea" | "gender" | "marital" | "level"; hint?: string };

const SECTIONS: { title: string; fields: Field[] }[] = [
  {
    title: "Identitas",
    fields: [
      { name: "nik", label: "NIK baru", hint: "Kosongkan jika NIK tidak diubah." },
      { name: "fullName", label: "Nama lengkap" },
      { name: "nickname", label: "Nama panggilan" },
      { name: "gender", label: "Jenis kelamin", type: "gender" },
      { name: "birthPlace", label: "Tempat lahir" },
      { name: "birthDate", label: "Tanggal lahir", type: "date" },
      { name: "maritalStatus", label: "Status perkawinan", type: "marital" },
    ],
  },
  {
    title: "Kontak & alamat",
    fields: [
      { name: "domicileAddress", label: "Alamat domisili", type: "textarea" },
      { name: "ktpAddress", label: "Alamat KTP", type: "textarea" },
      { name: "phone", label: "Nomor HP" },
      { name: "email", label: "Email", type: "email", hint: "Email konfirmasi tidak dikirim ulang otomatis." },
      { name: "landline", label: "Nomor telepon" },
    ],
  },
  {
    title: "Pendidikan",
    fields: [
      { name: "university", label: "Perguruan tinggi" },
      { name: "faculty", label: "Fakultas" },
      { name: "major", label: "Jurusan" },
      { name: "educationLevel", label: "Jenjang", type: "level" },
      { name: "entryYear", label: "Tahun masuk" },
    ],
  },
  {
    title: "Profil & kontak darurat",
    fields: [
      { name: "hobby", label: "Hobby" },
      { name: "orgExperience", label: "Pengalaman organisasi", type: "textarea" },
      { name: "motivation", label: "Tujuan bergabung", type: "textarea" },
      { name: "facebookId", label: "ID Facebook" },
      { name: "instagramId", label: "ID Instagram" },
      { name: "emergencyName", label: "Nama kontak darurat" },
      { name: "emergencyPhone", label: "Telepon darurat" },
    ],
  },
];

const inputCls = "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-red-500 focus:ring-2 focus:ring-red-500/20 dark:border-white/10 dark:bg-[#0f0f12] dark:text-white";

export function EditRegistrantForm({ id, initial, nikLast4 }: { id: string; initial: EditValues; nikLast4: string }) {
  const router = useRouter();
  const [values, setValues] = useState<EditValues>(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, start] = useTransition();

  const set = (name: keyof EditValues, v: string) => {
    setValues((s) => ({ ...s, [name]: v }));
    if (errors[name]) setErrors((e) => ({ ...e, [name]: "" }));
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    start(async () => {
      const res = await updateRegistrantAction(id, values);
      if (res.ok) {
        toast.success(res.message);
        router.push(`/admin/mpab/${id}`);
        router.refresh();
      } else {
        setErrors(res.fieldErrors ?? {});
        toast.error(res.error);
      }
    });
  };

  const renderInput = (f: Field) => {
    const common = { id: f.name, name: f.name, value: values[f.name], className: inputCls, "aria-invalid": !!errors[f.name] || undefined } as const;
    switch (f.type) {
      case "textarea":
        return <textarea {...common} rows={3} onChange={(e) => set(f.name, e.target.value)} />;
      case "gender":
        return (
          <select {...common} onChange={(e) => set(f.name, e.target.value)}>
            <option value="MALE">Pria</option>
            <option value="FEMALE">Wanita</option>
          </select>
        );
      case "marital":
        return (
          <select {...common} onChange={(e) => set(f.name, e.target.value)}>
            {MARITAL_OPTIONS.map((o) => <option key={o} value={o}>{o}</option>)}
          </select>
        );
      case "level":
        return (
          <select {...common} onChange={(e) => set(f.name, e.target.value)}>
            {EDUCATION_LEVELS.map((o) => <option key={o} value={o}>{o}</option>)}
          </select>
        );
      default:
        return <input {...common} type={f.type ?? "text"} inputMode={f.name === "nik" ? "numeric" : undefined} placeholder={f.name === "nik" ? `•••• •••• •••• ${nikLast4}` : undefined} autoComplete="off" onChange={(e) => set(f.name, e.target.value)} />;
    }
  };

  return (
    <form onSubmit={submit} className="space-y-6">
      {SECTIONS.map((s) => (
        <section key={s.title} className="rounded-2xl border border-slate-200 bg-white dark:border-white/10 dark:bg-[#161619]">
          <h2 className="border-b border-slate-100 px-5 py-3.5 text-sm font-bold text-slate-900 dark:border-white/5 dark:text-white">{s.title}</h2>
          <div className="grid gap-4 p-5 sm:grid-cols-2">
            {s.fields.map((f) => (
              <div key={f.name} className={f.type === "textarea" ? "sm:col-span-2" : ""}>
                <label htmlFor={f.name} className="mb-1.5 block text-xs font-semibold text-slate-500 dark:text-slate-400">{f.label}</label>
                {renderInput(f)}
                {f.hint && !errors[f.name] && <p className="mt-1 text-xs text-slate-400">{f.hint}</p>}
                {errors[f.name] && <p role="alert" className="mt-1 text-xs font-medium text-rose-600 dark:text-rose-400">{errors[f.name]}</p>}
              </div>
            ))}
          </div>
        </section>
      ))}

      <div className="flex flex-wrap justify-end gap-2">
        <button type="button" onClick={() => router.push(`/admin/mpab/${id}`)} disabled={pending} className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60 dark:border-white/10 dark:text-slate-200 dark:hover:bg-white/5">
          Batal
        </button>
        <button type="submit" disabled={pending} className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-red-600/20 transition hover:bg-red-700 disabled:opacity-60">
          {pending ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />} Simpan perubahan
        </button>
      </div>
    </form>
  );
}
