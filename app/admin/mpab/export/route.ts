import ExcelJS from "exceljs";
import { NextRequest, NextResponse } from "next/server";

import { auth } from "@/lib/auth";
import { applyFilters, LIST_COLUMNS, mpabCode } from "@/lib/mpab/admin";
import { supabaseAdmin } from "@/lib/supabase";

// Ekspor pendaftar ke Excel: /admin/mpab/export?q=&level=&email=. Sengaja TIDAK memuat NIK
// (hanya status kecocokan) dan foto. Middleware menjaga /admin; route ini memeriksa sendiri
// karena isinya data pribadi seluruh pendaftar.
export async function GET(request: NextRequest) {
  const session = await auth();
  if (!session?.user || session.user.role !== "ADMIN") return new NextResponse("Hanya administrator yang dapat mengunduh data pendaftar.", { status: 403 });

  const p = request.nextUrl.searchParams;
  const filters = { q: p.get("q") ?? undefined, level: p.get("level") ?? undefined, email: p.get("email") ?? undefined };
  const FULL = `${LIST_COLUMNS}, nickname, birthPlace, birthDate, maritalStatus, domicileAddress, ktpAddress, landline, hobby, orgExperience, motivation, facebookId, instagramId, emergencyName, emergencyPhone`;

  // Dibaca bertahap: Supabase membatasi 1.000 baris per permintaan.
  const rows: Record<string, unknown>[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await applyFilters(supabaseAdmin.from("MpabRegistrant").select(FULL), filters)
      .order("number", { ascending: true })
      .range(from, from + 999);
    if (error) return new NextResponse("Gagal membaca data pendaftar.", { status: 500 });
    rows.push(...((data ?? []) as unknown as Record<string, unknown>[]));
    if (!data || data.length < 1000) break;
  }

  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet("Pendaftar MPAB 2026");
  const cols: [string, string, number][] = [
    ["code", "No. Pendaftaran", 18], ["fullName", "Nama Lengkap", 28], ["nickname", "Panggilan", 14], ["gender", "Jenis Kelamin", 12],
    ["birthPlace", "Tempat Lahir", 16], ["birthDate", "Tanggal Lahir", 14], ["maritalStatus", "Status Perkawinan", 16],
    ["domicileAddress", "Alamat Domisili", 36], ["ktpAddress", "Alamat KTP", 36], ["phone", "No. HP", 16], ["email", "Email", 28], ["landline", "No. Telpon", 16],
    ["university", "Perguruan Tinggi", 28], ["faculty", "Fakultas", 20], ["major", "Jurusan", 20], ["educationLevel", "Jenjang", 9], ["entryYear", "Tahun Masuk", 11],
    ["hobby", "Hobby", 22], ["orgExperience", "Pengalaman Organisasi", 40], ["motivation", "Tujuan Bergabung", 40],
    ["facebookId", "ID Facebook", 20], ["instagramId", "ID Instagram", 20], ["emergencyName", "Kontak Darurat", 26], ["emergencyPhone", "Telp Darurat", 16],
    ["nikMismatch", "NIK Tidak Cocok", 14], ["emailStatus", "Status Email", 12], ["createdAt", "Waktu Daftar", 20],
  ];
  ws.columns = cols.map(([key, header, width]) => ({ key, header, width }));
  ws.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } };
  ws.getRow(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFB91C1C" } };
  ws.views = [{ state: "frozen", ySplit: 1, xSplit: 2 }];

  // Sel yang diawali = + - @ dianggap rumus oleh Excel — diberi apostrof agar isian pendaftar tidak dieksekusi.
  const safe = (v: unknown) => (typeof v === "string" && /^[=+\-@\t\r]/.test(v) ? `'${v}` : v);
  for (const r of rows) {
    ws.addRow({
      ...Object.fromEntries(Object.entries(r).map(([k, v]) => [k, safe(v)])),
      code: mpabCode(Number(r.number)),
      gender: r.gender === "MALE" ? "Pria" : "Wanita",
      nikMismatch: r.nikMismatch ? "Ya" : "Tidak",
      createdAt: new Date(String(r.createdAt)).toLocaleString("id-ID", { timeZone: "Asia/Jakarta" }),
    });
  }
  ws.getColumn("phone").numFmt = "@";

  const buffer = await wb.xlsx.writeBuffer();
  return new NextResponse(new Uint8Array(buffer as ArrayBuffer), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": 'attachment; filename="pendaftar-mpab-2026.xlsx"',
      "Cache-Control": "private, no-store",
    },
  });
}
