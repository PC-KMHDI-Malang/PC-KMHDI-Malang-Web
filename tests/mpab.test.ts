import assert from "node:assert/strict";
import { test } from "node:test";

import { decryptText, encryptText, nikIndex } from "@/lib/mpab/crypto";
import { birthDateProblem, cleanSocialId, entryYearProblem, normalizePhone } from "@/lib/mpab/format";
import { nikMatches, parseNik } from "@/lib/mpab/nik";
import { fieldErrors, firstStepWithError, registerSchema, step1Schema, step3Schema } from "@/lib/mpab/schema";

const NOW = new Date("2026-06-15T00:00:00Z");

test("normalizePhone: berbagai bentuk → 62…", () => {
  assert.equal(normalizePhone("0812-3456-7890"), "6281234567890");
  assert.equal(normalizePhone("+62 812 3456 7890"), "6281234567890");
  assert.equal(normalizePhone("81234567890"), "6281234567890");
  assert.equal(normalizePhone("0341 123456"), "62341123456");
  assert.equal(normalizePhone("abc"), null);
  assert.equal(normalizePhone("123"), null);
});

test("birthDateProblem: format, tanggal fiktif, umur", () => {
  assert.equal(birthDateProblem("2004-05-10", NOW), null);
  assert.equal(birthDateProblem("2004-02-31", NOW), "Tanggal lahir tidak valid");
  assert.equal(birthDateProblem("10-05-2004", NOW), "Tanggal lahir tidak valid");
  assert.equal(birthDateProblem("2030-01-01", NOW), "Tanggal lahir tidak valid");
  assert.equal(birthDateProblem("2015-01-01", NOW), "Umur harus 16–60 tahun");
  // Belum ulang tahun ke-16 per 15 Juni 2026.
  assert.equal(birthDateProblem("2010-06-16", NOW), "Umur harus 16–60 tahun");
  assert.equal(birthDateProblem("2010-06-15", NOW), null);
});

test("entryYearProblem", () => {
  assert.equal(entryYearProblem("2024", NOW), false);
  assert.equal(entryYearProblem("2027", NOW), true);
  assert.equal(entryYearProblem("1999", NOW), true);
  assert.equal(entryYearProblem("24", NOW), true);
});

test("cleanSocialId", () => {
  assert.equal(cleanSocialId(" @kmhdi.malang "), "kmhdi.malang");
  assert.equal(cleanSocialId("https://www.instagram.com/kmhdi.malang/"), "kmhdi.malang");
});

test("parseNik & nikMatches", () => {
  // 35 = Jawa Timur, tgl 10 Mei 2004, laki-laki.
  const male = "3573011005040001";
  const female = "3573015005040001"; // 10 + 40
  assert.deepEqual(parseNik(male), { ok: true, gender: "MALE", day: 10, month: 5, year2: 4 });
  const f = parseNik(female);
  assert.ok(f.ok && f.gender === "FEMALE");
  assert.equal(parseNik("0073011005040001").ok, false); // kode provinsi tidak ada
  assert.equal(parseNik("3573011013040001").ok, false); // bulan 13
  assert.equal(parseNik("12345").ok, false);
  assert.equal(nikMatches(male, "MALE", "2004-05-10"), true);
  assert.equal(nikMatches(male, "FEMALE", "2004-05-10"), false);
  assert.equal(nikMatches(male, "MALE", "2004-05-11"), false);
});

test("crypto: enkripsi bolak-balik, hash deterministik, tamper terdeteksi", () => {
  process.env.NIK_ENC_KEY = Buffer.alloc(32, 7).toString("base64");
  const enc = encryptText("3573011005040001");
  assert.notEqual(enc, encryptText("3573011005040001")); // nonce acak
  assert.equal(decryptText(enc), "3573011005040001");
  assert.equal(nikIndex("3573011005040001"), nikIndex("3573011005040001"));
  assert.notEqual(nikIndex("3573011005040001"), nikIndex("3573011005040002"));
  const bytes = Buffer.from(enc, "base64");
  bytes[bytes.length - 20] ^= 1;
  assert.throws(() => decryptText(bytes.toString("base64")));
});

test("schema: galat per step dan lompat ke step pertama yang bermasalah", () => {
  const e1 = fieldErrors(step1Schema, { nik: "123", fullName: "A", nickname: "", gender: "", birthPlace: "", birthDate: "", maritalStatus: "" });
  for (const k of ["nik", "fullName", "nickname", "gender", "birthPlace", "birthDate", "maritalStatus"]) assert.ok(e1[k], `harus ada galat untuk ${k}`);

  assert.deepEqual(fieldErrors(step3Schema, { university: "UB", faculty: "FH", major: "Hukum", educationLevel: "S1", entryYear: "2024" }), {});
  assert.ok(fieldErrors(step3Schema, { university: "UB", faculty: "FH", major: "Hukum", educationLevel: "S3", entryYear: "2024" }).educationLevel);

  assert.equal(firstStepWithError({ email: "x", hobby: "y" }), 2);
  assert.equal(firstStepWithError({ consent: "x" }), 5);
  assert.equal(firstStepWithError({ photo: "x", nik: "y" }), 1);
});

test("schema: karakter kontrol ditolak, baris baru boleh", () => {
  assert.ok(fieldErrors(step3Schema, { university: "UB\u0000", faculty: "FH", major: "Hukum", educationLevel: "S1", entryYear: "2024" }).university);
  assert.deepEqual(fieldErrors(step3Schema, { university: "UB", faculty: "FH", major: "Hukum", educationLevel: "S1", entryYear: "2024" }), {});
});

test("schema: data lengkap valid, email dinormalkan huruf kecil", () => {
  const input = {
    nik: "3573011005040001", fullName: "Made Ayu", nickname: "Ayu", gender: "FEMALE", birthPlace: "Malang", birthDate: "2004-05-10", maritalStatus: "Single",
    domicileAddress: "Jl. Veteran 1 Malang", ktpAddress: "Jl. Veteran 1 Malang", phone: "081234567890", email: "Ayu@Example.ID", landline: "0341123456",
    university: "Universitas Brawijaya", faculty: "Hukum", major: "Ilmu Hukum", educationLevel: "S1", entryYear: "2024",
    hobby: "Membaca", orgExperience: "OSIS SMA", motivation: "Belajar berorganisasi", facebookId: "ayu", instagramId: "@ayu", emergencyName: "Bapak (ayah)", emergencyPhone: "081298765432",
    consent: true,
  };
  const res = registerSchema.safeParse(input);
  assert.ok(res.success);
  assert.equal(res.data.email, "ayu@example.id");
  assert.ok(fieldErrors(registerSchema, { ...input, consent: false }).consent);
});

test("campus: pencarian saran (urutan, token, fakultas → jurusan)", async () => {
  const { FACULTIES, majorsFor, searchOptions, UNIVERSITIES } = await import("@/lib/mpab/campus");
  // Tanpa kata kunci: kampus Malang tampil paling atas.
  assert.equal(searchOptions("", UNIVERSITIES).items[0], "Universitas Brawijaya");
  // Tidak peduli huruf besar/kecil & tanda baca; semua kata harus cocok.
  assert.ok(searchOptions("brawijaya", UNIVERSITIES).items.includes("Universitas Brawijaya"));
  assert.deepEqual(searchOptions("uin malang", UNIVERSITIES).items.slice(0, 1), ["UIN Maulana Malik Ibrahim Malang"]);
  // Yang diawali kata kunci didahulukan.
  const r = searchOptions("univ", ["Institut Univ X", "Universitas A"]).items;
  assert.equal(r[0], "Universitas A");
  assert.equal(searchOptions("zzzz", UNIVERSITIES).total, 0);
  // Jurusan mengikuti fakultas (awalan "Fakultas" diabaikan); fakultas tak dikenal → semua jurusan.
  assert.ok(majorsFor("Fakultas Hukum").includes("Ilmu Hukum"));
  assert.ok(!majorsFor("fakultas hukum").includes("Akuntansi"));
  assert.ok(majorsFor("Fakultas Antah Berantah").includes("Akuntansi"));
  assert.ok(FACULTIES.every((f) => f.startsWith("Fakultas ")));
  assert.equal(new Set(UNIVERSITIES).size, UNIVERSITIES.length, "tidak ada kampus ganda");
});
