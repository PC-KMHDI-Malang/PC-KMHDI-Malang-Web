import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, GraduationCap, HeartHandshake, MapPin, UserRound } from "lucide-react";

import { RegistrantActions, RevealNik } from "@/components/admin/mpab/RegistrantActions";
import { Alert } from "@/components/ui/Alert";
import { auth } from "@/lib/auth";
import { mpabCode } from "@/lib/mpab/admin";
import { getSignedFileUrl } from "@/lib/storage";
import { supabaseAdmin } from "@/lib/supabase";
import { MPAB_PHOTO_BUCKET } from "@/lib/uploadLimits";

export const dynamic = "force-dynamic";

const fmtDate = (v: string, withTime = false) =>
  new Intl.DateTimeFormat("id-ID", withTime ? { dateStyle: "long", timeStyle: "short", timeZone: "Asia/Jakarta" } : { dateStyle: "long", timeZone: "UTC" }).format(new Date(withTime ? v : `${v}T00:00:00Z`));

const EMAIL_BADGE = {
  SENT: ["Email terkirim", "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300"],
  PENDING: ["Email menunggu", "bg-amber-100 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300"],
  FAILED: ["Email gagal", "bg-rose-100 text-rose-700 dark:bg-rose-500/10 dark:text-rose-300"],
} as const;

export default async function RegistrantDetail({ params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") return <div className="p-8 font-bold text-red-600">Akses Ditolak</div>;

  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { data: r } = await supabaseAdmin.from("MpabRegistrant").select("*").eq("id", id).maybeSingle();
  if (!r) notFound();

  // Foto privat: dibuka lewat URL bertanda tangan yang kedaluwarsa dalam 10 menit.
  const photo = await getSignedFileUrl(MPAB_PHOTO_BUCKET, r.photoUrl, 600);
  const [badgeLabel, badgeCls] = EMAIL_BADGE[r.emailStatus as keyof typeof EMAIL_BADGE] ?? EMAIL_BADGE.PENDING;

  const groups: { title: string; Icon: typeof UserRound; rows: [string, React.ReactNode][] }[] = [
    {
      title: "Identitas",
      Icon: UserRound,
      rows: [
        ["NIK", <RevealNik key="nik" id={r.id} last4={r.nikLast4} />],
        ["Nama lengkap", r.fullName],
        ["Nama panggilan", r.nickname],
        ["Jenis kelamin", r.gender === "MALE" ? "Pria" : "Wanita"],
        ["Tempat, tanggal lahir", `${r.birthPlace}, ${fmtDate(r.birthDate)}`],
        ["Status perkawinan", r.maritalStatus],
      ],
    },
    {
      title: "Kontak & alamat",
      Icon: MapPin,
      rows: [
        ["Alamat domisili", r.domicileAddress],
        ["Alamat KTP", r.ktpAddress],
        ["Nomor HP", r.phone],
        ["Email", r.email],
        ["Nomor telpon", r.landline],
      ],
    },
    {
      title: "Pendidikan",
      Icon: GraduationCap,
      rows: [
        ["Perguruan tinggi", r.university],
        ["Fakultas", r.faculty],
        ["Jurusan", r.major],
        ["Jenjang", r.educationLevel],
        ["Tahun masuk", String(r.entryYear)],
      ],
    },
    {
      title: "Profil & kontak darurat",
      Icon: HeartHandshake,
      rows: [
        ["Hobby", r.hobby],
        ["Pengalaman organisasi", r.orgExperience],
        ["Tujuan bergabung", r.motivation],
        ["Facebook", r.facebookId],
        ["Instagram", `@${r.instagramId}`],
        ["Kontak darurat", `${r.emergencyName} · ${r.emergencyPhone}`],
      ],
    },
  ];

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Link href="/admin/mpab" className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500 transition hover:text-red-600">
        <ArrowLeft size={16} /> Semua pendaftar
      </Link>

      <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white dark:border-white/10 dark:bg-[#161619]">
        <div className="relative h-28 overflow-hidden bg-gradient-to-r from-red-700 via-red-600 to-rose-600">
          <div aria-hidden className="absolute -right-8 -top-12 h-44 w-44 rounded-full bg-white/10 blur-2xl" />
        </div>
        <div className="px-5 pb-6 sm:px-8">
          {/* Foto menumpang di tepi banner (-mt-16); teks mulai tepat di bawah banner supaya tidak tertimpa. */}
          <div className="flex flex-col gap-4 sm:flex-row sm:gap-6">
            <div className="relative z-10 -mt-16 h-36 w-28 shrink-0 overflow-hidden rounded-2xl border-4 border-white bg-slate-100 shadow-lg dark:border-[#161619] dark:bg-white/5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {photo ? <img src={photo} alt={`Foto ${r.fullName}`} className="h-full w-full object-cover" /> : <div className="flex h-full flex-col items-center justify-center gap-1.5 px-2 text-center text-xs text-slate-400"><UserRound size={28} aria-hidden />Tanpa foto</div>}
            </div>
            <div className="min-w-0 flex-1 sm:pt-4">
              <span className="inline-block rounded-lg bg-red-50 px-2.5 py-1 font-mono text-xs font-bold text-red-700 dark:bg-rose-500/10 dark:text-rose-300">{mpabCode(r.number)}</span>
              <h1 className="mt-2 break-words text-2xl font-extrabold leading-tight text-slate-900 dark:text-white">{r.fullName}</h1>
              <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
                {r.university} · {r.educationLevel}
              </p>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-2 text-xs">
            <span className={`rounded-full px-3 py-1 font-bold ${badgeCls}`}>{badgeLabel}</span>
            {r.nikMismatch && <span className="rounded-full bg-amber-100 px-3 py-1 font-bold text-amber-700 dark:bg-amber-500/10 dark:text-amber-300">NIK tidak cocok dengan jenis kelamin / tanggal lahir</span>}
            <span className="text-slate-500 dark:text-slate-400">Mendaftar {fmtDate(r.createdAt, true)} WIB</span>
          </div>

          {r.emailStatus === "FAILED" && (
            <Alert variant="warning" title="Email konfirmasi gagal dikirim" className="mt-4">
              {r.emailError ? <span className="block break-words font-mono text-xs">{r.emailError}</span> : null}
              <span className="mt-1.5 block">Pastikan domain pada RESEND_FROM sudah diverifikasi di Resend dan API key memiliki izin untuk domain itu, lalu klik &ldquo;Kirim ulang email&rdquo;.</span>
            </Alert>
          )}

          <div className="mt-5 border-t border-slate-100 pt-5 dark:border-white/5">
            <RegistrantActions id={r.id} name={r.fullName} phone={String(r.phone)} />
          </div>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {groups.map(({ title, Icon, rows }, i) => (
          <section key={title} className={`rounded-2xl border border-slate-200 bg-white dark:border-white/10 dark:bg-[#161619] ${i === 3 ? "md:col-span-2" : ""}`}>
            <h2 className="flex items-center gap-2.5 border-b border-slate-100 px-5 py-3.5 text-sm font-bold text-slate-900 dark:border-white/5 dark:text-white">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-red-50 text-red-600 dark:bg-rose-500/10 dark:text-rose-400">
                <Icon size={16} />
              </span>
              {title}
            </h2>
            <dl className="divide-y divide-slate-100 dark:divide-white/5">
              {rows.map(([label, value]) => (
                <div key={label} className="grid gap-1 px-5 py-3 sm:grid-cols-[140px_1fr] sm:gap-4">
                  <dt className="text-xs font-semibold text-slate-500 dark:text-slate-400">{label}</dt>
                  <dd className="whitespace-pre-wrap break-words text-sm text-slate-900 dark:text-slate-100">{value}</dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </div>
    </div>
  );
}
