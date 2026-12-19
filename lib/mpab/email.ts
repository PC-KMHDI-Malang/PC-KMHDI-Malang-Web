import { escapeHtml } from "@/lib/notify/emailTemplate";
import { siteConfig } from "@/lib/site";
import { supabaseAdmin } from "@/lib/supabase";

// Email konfirmasi pendaftaran MPAB lewat Resend. Aktif hanya kalau RESEND_API_KEY dan
// RESEND_FROM terisi; tanpa itu statusnya tetap PENDING (admin bisa mengirim ulang nanti).

export type ConfirmationInput = { to: string; name: string; number: number };

export function buildConfirmationEmail({ name, number }: Pick<ConfirmationInput, "name" | "number">) {
  const first = escapeHtml(name.trim().split(/\s+/)[0] || "Sahabat");
  const code = `MPAB-2026-${String(number).padStart(4, "0")}`;
  const logo = `${siteConfig.url}/image/logo-192.png`;
  const subject = `Pendaftaran MPAB 2026 diterima (${code})`;

  const html = `<!doctype html><html lang="id"><body style="margin:0;background:#f1f5f9;font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0f172a;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f1f5f9;padding:24px 12px;"><tr><td align="center">
<table role="presentation" width="560" cellpadding="0" cellspacing="0" style="max-width:560px;width:100%;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e2e8f0;">
<tr><td style="background:linear-gradient(90deg,#dc2626,#e11d48);background-color:#dc2626;padding:22px 28px;">
<table role="presentation" cellpadding="0" cellspacing="0"><tr>
<td style="padding-right:14px;"><img src="${escapeHtml(logo)}" width="44" height="44" alt="PC KMHDI Malang" style="display:block;border:0;border-radius:10px;background:#fff;padding:4px;"></td>
<td style="color:#ffffff;font-size:18px;font-weight:700;">PC KMHDI Malang<br><span style="font-size:13px;font-weight:500;opacity:.9;">MPAB 2026</span></td>
</tr></table></td></tr>
<tr><td style="padding:28px;">
<p style="margin:0 0 14px;font-size:17px;font-weight:700;">Halo ${first},</p>
<p style="margin:0 0 18px;font-size:15px;line-height:1.6;color:#1e293b;">Terima kasih, pendaftaran MPAB 2026 PC KMHDI Malang kamu sudah kami terima.</p>
<table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="background:#fef2f2;border:1px solid #fecaca;border-radius:12px;"><tr><td style="padding:16px 18px;">
<div style="font-size:12px;letter-spacing:.5px;text-transform:uppercase;font-weight:700;color:#991b1b;">Nomor pendaftaran</div>
<div style="font-size:24px;font-weight:800;color:#0f172a;margin-top:4px;">${escapeHtml(code)}</div></td></tr></table>
<p style="margin:18px 0 0;font-size:15px;line-height:1.6;color:#1e293b;">Simpan nomor ini. Panitia akan menghubungi kamu lewat nomor HP atau email yang kamu daftarkan untuk informasi tahap berikutnya.</p>
<p style="margin:18px 0 0;font-size:13px;line-height:1.6;color:#475569;">Kalau kamu tidak merasa mendaftar, abaikan email ini.</p>
</td></tr>
<tr><td style="padding:16px 28px;border-top:1px solid #e2e8f0;font-size:12px;color:#64748b;">Email otomatis dari ${escapeHtml(siteConfig.name)}. Mohon tidak membalas email ini.</td></tr>
</table></td></tr></table></body></html>`;

  const text = `Halo ${name.trim().split(/\s+/)[0] || "Sahabat"},\n\nPendaftaran MPAB 2026 PC KMHDI Malang kamu sudah kami terima.\nNomor pendaftaran: ${code}\n\nPanitia akan menghubungi kamu lewat nomor HP atau email yang didaftarkan untuk informasi tahap berikutnya.\n\n${siteConfig.name}`;
  return { subject, html, text, code };
}

/** Mengirim email konfirmasi untuk satu pendaftar dan mencatat hasilnya. Tidak pernah melempar error. */
export async function sendRegistrationEmail(registrantId: string): Promise<{ ok: boolean; error?: string }> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM;
  if (!apiKey || !from) return { ok: false, error: "Email belum dikonfigurasi" };

  const { data: row } = await supabaseAdmin.from("MpabRegistrant").select("id, number, fullName, email").eq("id", registrantId).maybeSingle();
  if (!row) return { ok: false, error: "Pendaftar tidak ditemukan" };

  try {
    const content = buildConfirmationEmail({ name: row.fullName, number: row.number });
    const { Resend } = await import("resend");
    const { error } = await new Resend(apiKey).emails.send({ from, to: row.email, subject: content.subject, html: content.html, text: content.text });
    if (error) throw new Error(error.message);
    await supabaseAdmin.from("MpabRegistrant").update({ emailStatus: "SENT", emailSentAt: new Date().toISOString(), emailError: null }).eq("id", row.id);
    return { ok: true };
  } catch (err) {
    const message = (err instanceof Error ? err.message : "Gagal mengirim email").slice(0, 300);
    await supabaseAdmin.from("MpabRegistrant").update({ emailStatus: "FAILED", emailError: message }).eq("id", row.id);
    return { ok: false, error: message };
  }
}
