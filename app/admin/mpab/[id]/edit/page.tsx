import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { EditRegistrantForm, type EditValues } from "@/components/admin/mpab/EditRegistrantForm";
import { ReplacePhoto } from "@/components/admin/mpab/ReplacePhoto";
import { auth } from "@/lib/auth";
import { mpabCode } from "@/lib/mpab/admin";
import { getSignedFileUrl } from "@/lib/storage";
import { supabaseAdmin } from "@/lib/supabase";
import { MPAB_PHOTO_BUCKET } from "@/lib/uploadLimits";

export const dynamic = "force-dynamic";

export default async function EditRegistrantPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") return <div className="p-8 font-bold text-red-600">Akses Ditolak</div>;

  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { data: r } = await supabaseAdmin.from("MpabRegistrant").select("*").eq("id", id).maybeSingle();
  if (!r) notFound();

  const photo = await getSignedFileUrl(MPAB_PHOTO_BUCKET, r.photoUrl, 600);
  const s = (v: unknown) => String(v ?? "");
  const initial: EditValues = {
    nik: "",
    fullName: s(r.fullName),
    nickname: s(r.nickname),
    gender: s(r.gender),
    birthPlace: s(r.birthPlace),
    birthDate: s(r.birthDate),
    maritalStatus: s(r.maritalStatus),
    domicileAddress: s(r.domicileAddress),
    ktpAddress: s(r.ktpAddress),
    phone: s(r.phone),
    email: s(r.email),
    landline: s(r.landline),
    university: s(r.university),
    faculty: s(r.faculty),
    major: s(r.major),
    educationLevel: s(r.educationLevel),
    entryYear: s(r.entryYear),
    hobby: s(r.hobby),
    orgExperience: s(r.orgExperience),
    motivation: s(r.motivation),
    facebookId: s(r.facebookId),
    instagramId: s(r.instagramId),
    emergencyName: s(r.emergencyName),
    emergencyPhone: s(r.emergencyPhone),
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Link href={`/admin/mpab/${id}`} className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500 transition hover:text-red-600">
        <ArrowLeft size={16} /> Kembali ke detail
      </Link>
      <div>
        <span className="inline-block rounded-lg bg-red-50 px-2.5 py-1 font-mono text-xs font-bold text-red-700 dark:bg-rose-500/10 dark:text-rose-300">{mpabCode(r.number)}</span>
        <h1 className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">Edit data {r.fullName}</h1>
      </div>
      <ReplacePhoto id={r.id} currentUrl={photo} />
      <EditRegistrantForm id={r.id} initial={initial} nikLast4={s(r.nikLast4)} />
    </div>
  );
}
