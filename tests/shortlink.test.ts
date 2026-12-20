import assert from "node:assert/strict";
import { test } from "node:test";

import { codeProblem, normalizeCode, randomCode, targetProblem } from "@/lib/shortlink";

const OWN = ["kmhdimalang.org"];

test("normalizeCode: trim + huruf kecil", () => {
  assert.equal(normalizeCode("  MPAB "), "mpab");
});

test("codeProblem: kode valid", () => {
  for (const c of ["mpab", "proposal-2026", "a1"]) assert.equal(codeProblem(c), null, c);
});

test("codeProblem: kode tidak valid", () => {
  for (const c of ["a", "-ab", "ab-", "a b", "a_b", "x".repeat(41), ""]) assert.equal(typeof codeProblem(c), "string", JSON.stringify(c));
});

test("codeProblem: nama rute sistem dicadangkan", () => {
  for (const c of ["admin", "shortner", "berita", "api", "login"]) assert.equal(typeof codeProblem(c), "string", c);
});

test("targetProblem: URL valid", () => {
  assert.equal(targetProblem("https://docs.google.com/forms/x", OWN), null);
  assert.equal(targetProblem("http://a.co", OWN), null);
  assert.equal(targetProblem("https://notkmhdimalang.org/a", OWN), null);
});

test("targetProblem: URL tidak valid", () => {
  const bad = ["google.com", "javascript:alert(1)", "ftp://a.co/x", "data:text/html,x", "https://kmhdimalang.org/a", "https://www.kmhdimalang.org/a", "https://x.kmhdimalang.org/a", "https://a.co/" + "x".repeat(2000)];
  for (const u of bad) assert.equal(typeof targetProblem(u, OWN), "string", u.slice(0, 40));
});

test("randomCode: 5 karakter dari alfabet tanpa karakter membingungkan", () => {
  assert.equal(randomCode(() => 0).length, 5);
  for (let i = 0; i < 200; i++) assert.match(randomCode(), /^[abcdefghjkmnpqrstuvwxyz23456789]{5}$/);
});
