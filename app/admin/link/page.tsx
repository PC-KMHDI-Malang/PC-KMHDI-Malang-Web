import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

import { LinkTable } from "@/components/admin/link/LinkTable";
import { auth } from "@/lib/auth";
import { listShortLinks } from "@/lib/shortlinkStore";
import { siteConfig } from "@/lib/site";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 50;

export default async function AdminLinkPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") {
    return (
      <div className="p-8">
        <h1 className="text-2xl font-bold text-red-600 dark:text-rose-500">Akses Ditolak</h1>
        <p className="mt-2 text-slate-700 dark:text-slate-300">Halaman ini hanya dapat diakses oleh Administrator.</p>
      </div>
    );
  }

  const page = Math.max(1, Number((await searchParams).page) || 1);
  const { rows, total } = await listShortLinks(PAGE_SIZE, (page - 1) * PAGE_SIZE);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="space-y-6 p-4 sm:p-8">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">Tautan Pendek</h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          {total} tautan. Siapa saja bisa membuat tautan di <Link href="/shortner" className="font-semibold text-red-600 dark:text-rose-400">/shortner</Link>; nonaktifkan atau hapus yang menyalahgunakan.
        </p>
      </div>
      <LinkTable rows={rows} origin={siteConfig.url} />
      {pages > 1 && (
        <div className="flex items-center justify-between text-sm">
          {page > 1 ? <Link href={`/admin/link?page=${page - 1}`} className="inline-flex items-center gap-1 font-semibold text-red-600"><ChevronLeft size={16} /> Sebelumnya</Link> : <span />}
          <span className="text-slate-500">Halaman {page} dari {pages}</span>
          {page < pages ? <Link href={`/admin/link?page=${page + 1}`} className="inline-flex items-center gap-1 font-semibold text-red-600">Berikutnya <ChevronRight size={16} /></Link> : <span />}
        </div>
      )}
    </div>
  );
}
