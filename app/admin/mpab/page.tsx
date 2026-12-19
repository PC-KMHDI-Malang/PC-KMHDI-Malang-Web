import Link from "next/link";
import { AlertTriangle, ChevronLeft, ChevronRight, Download, MailWarning, MailX, Users } from "lucide-react";

import { AdminFilters } from "@/components/admin/mpab/AdminFilters";
import { RegistrantTable, type Row } from "@/components/admin/mpab/RegistrantTable";
import { RegistrationControls } from "@/components/admin/mpab/RegistrationControls";
import { Alert } from "@/components/ui/Alert";
import { auth } from "@/lib/auth";
import { applyFilters, LIST_COLUMNS, loadStats, mpabCode, PAGE_SIZE } from "@/lib/mpab/admin";
import { isCryptoConfigured } from "@/lib/mpab/crypto";
import { getMpabState } from "@/lib/mpab/settings";
import { supabaseAdmin } from "@/lib/supabase";

export const dynamic = "force-dynamic";

type SearchParams = { q?: string; level?: string; email?: string; page?: string };

export default async function MpabAdminPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") {
    return (
      <div className="p-8">
        <h1 className="text-2xl font-bold text-red-600 dark:text-rose-500">Akses Ditolak</h1>
        <p className="mt-2 text-slate-700 dark:text-slate-300">Halaman ini hanya dapat diakses oleh Administrator.</p>
      </div>
    );
  }

  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const filters = { q: sp.q, level: sp.level, email: sp.email };
  const from = (page - 1) * PAGE_SIZE;

  const [state, stats, list] = await Promise.all([
    getMpabState(),
    loadStats(),
    applyFilters(supabaseAdmin.from("MpabRegistrant").select(LIST_COLUMNS, { count: "exact" }), filters)
      .order("createdAt", { ascending: false })
      .range(from, from + PAGE_SIZE - 1),
  ]);

  const rows: Row[] = ((list.data ?? []) as unknown as Record<string, string | number | boolean>[]).map((r) => ({
    id: String(r.id),
    code: mpabCode(Number(r.number)),
    fullName: String(r.fullName),
    nickname: String(r.nickname),
    email: String(r.email),
    phone: String(r.phone),
    university: String(r.university),
    educationLevel: String(r.educationLevel),
    major: String(r.major),
    emailStatus: r.emailStatus as Row["emailStatus"],
    nikMismatch: !!r.nikMismatch,
    createdAt: String(r.createdAt),
  }));
  const total = list.count ?? 0;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const qs = (extra: Record<string, string | number>) => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries({ ...filters, ...extra })) if (v) p.set(k, String(v));
    return `?${p.toString()}`;
  };
  const exportHref = `/admin/mpab/export${qs({ page: "" })}`;
  const emailReady = !!process.env.RESEND_API_KEY && !!process.env.RESEND_FROM;

  const cards = [
    { label: "Total pendaftar", value: stats.total, Icon: Users, tone: "from-red-500 to-rose-600" },
    { label: "Email menunggu", value: stats.emailPending, Icon: MailWarning, tone: "from-amber-500 to-orange-600" },
    { label: "Email gagal", value: stats.emailFailed, Icon: MailX, tone: "from-rose-500 to-pink-600" },
    { label: "NIK tidak cocok", value: stats.mismatch, Icon: AlertTriangle, tone: "from-orange-500 to-red-600" },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-red-700 via-red-600 to-rose-600 p-6 text-white shadow-xl shadow-red-600/20 sm:p-8">
        <div aria-hidden className="absolute -right-10 -top-10 h-48 w-48 rounded-full bg-white/10 blur-2xl" />
        <div className="relative flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-red-100">Penerimaan Anggota Baru</p>
            <h1 className="mt-1 text-2xl font-extrabold sm:text-3xl">Pendaftar MPAB 2026</h1>
            <p className="mt-1 text-sm text-red-100">Data dari formulir aku.kmhdimalang.org</p>
          </div>
          <a href={exportHref} className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-red-700 shadow-lg transition hover:bg-red-50 active:scale-[0.98]">
            <Download size={16} /> Ekspor Excel
          </a>
        </div>
      </div>

      {list.error && (
        <Alert variant="warning" title="Tabel pendaftar belum bisa dibaca">
          {list.error.message}. Pastikan migrasi 040 sudah dijalankan di Supabase.
        </Alert>
      )}
      {!isCryptoConfigured() && (
        <Alert variant="error" title="NIK_ENC_KEY belum diisi">
          Pendaftaran publik ditolak sampai kunci enkripsi NIK diatur di environment (buat dengan <code className="rounded bg-black/5 px-1 dark:bg-white/10">openssl rand -base64 32</code>).
        </Alert>
      )}
      {!emailReady && <Alert variant="info">Email konfirmasi belum aktif (RESEND_API_KEY / RESEND_FROM kosong). Pendaftar tetap tersimpan; status email akan &ldquo;Menunggu&rdquo;.</Alert>}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {cards.map(({ label, value, Icon, tone }) => (
          <div key={label} className="flex items-center gap-3.5 rounded-2xl border border-slate-200 bg-white p-4 dark:border-white/10 dark:bg-[#161619]">
            <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br text-white shadow-md ${tone}`}>
              <Icon size={20} />
            </span>
            <div className="min-w-0">
              <div className="text-2xl font-extrabold leading-none text-slate-900 dark:text-white">{value}</div>
              <div className="mt-1 truncate text-xs font-semibold text-slate-500 dark:text-slate-400">{label}</div>
            </div>
          </div>
        ))}
      </div>

      <RegistrationControls open={state.open} message={state.closedMessage} />

      <AdminFilters q={sp.q ?? ""} level={sp.level ?? ""} email={sp.email ?? ""} />

      <RegistrantTable key={`${page}-${sp.q}-${sp.level}-${sp.email}`} rows={rows} />

      {pages > 1 && (
        <nav className="flex flex-wrap items-center justify-between gap-3 text-sm" aria-label="Halaman">
          <span className="text-slate-500">
            Halaman {page} dari {pages} · {total} pendaftar
          </span>
          <div className="flex gap-2">
            {page > 1 && (
              <Link href={qs({ page: page - 1 })} className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-4 py-2 font-semibold transition hover:bg-slate-50 dark:border-white/10 dark:hover:bg-white/5">
                <ChevronLeft size={16} /> Sebelumnya
              </Link>
            )}
            {page < pages && (
              <Link href={qs({ page: page + 1 })} className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-4 py-2 font-semibold transition hover:bg-slate-50 dark:border-white/10 dark:hover:bg-white/5">
                Berikutnya <ChevronRight size={16} />
              </Link>
            )}
          </div>
        </nav>
      )}
    </div>
  );
}
