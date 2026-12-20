"use server";

import { revalidatePath } from "next/cache";

import { errorMessage } from "@/lib/errors";
import { requireAdmin } from "@/lib/guard";
import { deleteShortLink, getShortLinkCode, setShortLinkActive } from "@/lib/shortlinkStore";

// Tiap action memeriksa sesi ADMIN sendiri (Server Action adalah endpoint HTTP publik — lihat lib/guard.ts).

type Result = { ok: true } | { ok: false; error: string };

const isUuid = (v: unknown): v is string => typeof v === "string" && /^[0-9a-f-]{36}$/i.test(v);

async function refresh(id: string) {
  const code = await getShortLinkCode(id);
  revalidatePath("/admin/link");
  // Halaman artikel di root di-cache: bersihkan alamat tautan ini juga.
  if (code) revalidatePath(`/${code}`);
}

export async function setLinkActiveAction(id: string, active: boolean): Promise<Result> {
  try {
    await requireAdmin();
    if (!isUuid(id)) return { ok: false, error: "ID tidak valid" };
    await setShortLinkActive(id, !!active);
    await refresh(id);
    return { ok: true };
  } catch (err) {
    return { ok: false, error: errorMessage(err, "Gagal mengubah status tautan") };
  }
}

export async function deleteLinkAction(id: string): Promise<Result> {
  try {
    await requireAdmin();
    if (!isUuid(id)) return { ok: false, error: "ID tidak valid" };
    const code = await getShortLinkCode(id);
    await deleteShortLink(id);
    revalidatePath("/admin/link");
    if (code) revalidatePath(`/${code}`);
    return { ok: true };
  } catch (err) {
    return { ok: false, error: errorMessage(err, "Gagal menghapus tautan") };
  }
}
