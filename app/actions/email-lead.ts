"use server";

import { supabaseAdmin } from "@/lib/supabase";
import { sendMail } from "@/lib/mailer";
import {
  CHECKLIST_STEPS,
  GROUP_LABELS,
  VARIANT_LABELS,
  type ChecklistGroupKey,
  type ChecklistVariant,
} from "@/lib/checklist-data";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function submitEmailLead(formData: FormData) {
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase()
    .slice(0, 254);
  const source = String(formData.get("source") ?? "blog")
    .trim()
    .slice(0, 80);
  const variantRaw = String(formData.get("variant") ?? "foreign").trim();
  const variant: ChecklistVariant = variantRaw === "russia" ? "russia" : "foreign";

  if (!email || !EMAIL_RE.test(email)) {
    return { ok: false, error: "Укажите корректный email" };
  }

  const sb = supabaseAdmin();
  const { error } = await sb.from("email_leads").insert({ email, source });

  if (error) {
    // 23505 — unique violation: такой email уже есть, считаем успехом
    if (error.code === "23505") return { ok: true };
    if (error.code === "PGRST205" || error.code === "42P01") {
      return { ok: false, error: "Сервис временно недоступен" };
    }
    return { ok: false, error: "Ошибка сервера" };
  }

  // Письмо с чек-листом на новую строку (2026-10-29: короткое "спасибо";
  // 2026-11-09: почта переехала на hello@relocost.ru с SPF/DKIM/DMARC —
  // обещание "пришлём чек-лист на email" снова честное, письмо теперь
  // реально содержит шаги чек-листа, см. sendWelcomeMail ниже).
  // Не промо-рассылка, не на 23505-дубликат выше — только на реальный новый
  // insert. Сбой отправки НЕ должен ломать уже сохранённую запись в БД,
  // поэтому отдельный try/catch и ошибки только логируются.
  try {
    await sendWelcomeMail(email, variant);
  } catch (e) {
    console.error("[email-lead] не удалось отправить приветственное письмо", {
      error: e instanceof Error ? e.message : String(e),
    });
  }

  return { ok: true };
}

function esc(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

async function sendWelcomeMail(to: string, variant: ChecklistVariant): Promise<void> {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://relocost.ru";
  const checklistUrl = `${siteUrl}/checklist?variant=${variant}`;
  const steps = CHECKLIST_STEPS[variant];
  const variantLabel = VARIANT_LABELS[variant];

  const groups: ChecklistGroupKey[] = ["before", "arrival", "month"];
  const byGroup = (g: ChecklistGroupKey) => steps.filter((s) => s.group === g);

  const textGroups = groups
    .map((g) => {
      const items = byGroup(g)
        .map((s) => `  — ${s.title}\n    ${s.description}`)
        .join("\n");
      return `${GROUP_LABELS[g]}:\n${items}`;
    })
    .join("\n\n");

  const text = [
    `Чек-лист переезда (${variantLabel}) — Relocost`,
    "",
    textGroups,
    "",
    `Открыть на сайте (с отметками выполненного): ${checklistUrl}`,
    "",
    "Будем присылать только важные обновления по теме переезда — без рекламы и регулярных рассылок.",
    "",
    "Relocost — калькулятор стоимости жизни для переезда",
    siteUrl,
  ].join("\n");

  const htmlGroups = groups
    .map((g) => {
      const items = byGroup(g)
        .map(
          (s) => `
      <tr>
        <td style="padding:10px 0;border-top:1px solid #eee;">
          <p style="margin:0 0 4px;font-size:15px;font-weight:600;color:#1a2105;">${esc(s.title)}</p>
          <p style="margin:0;font-size:13px;line-height:1.5;color:#5a6140;">${esc(s.description)}</p>
        </td>
      </tr>`,
        )
        .join("");
      return `
    <tr><td style="padding:18px 0 4px;font-size:12px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;color:#b8773f;">${esc(GROUP_LABELS[g])}</td></tr>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">${items}</table>`;
    })
    .join("");

  const html = `<!doctype html>
<html lang="ru"><body style="margin:0;padding:0;background:#f4f1ea;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f1ea;padding:24px 12px;">
<tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:16px;padding:28px;font-family:Arial,Helvetica,sans-serif;color:#1a2105;">
  <tr><td style="font-size:20px;font-weight:bold;padding-bottom:4px;">Чек-лист переезда — ${esc(variantLabel)}</td></tr>
  <tr><td style="font-size:14px;line-height:1.5;color:#5a6140;padding-bottom:4px;">
    Пошаговый план ниже, или откройте его на сайте с отметками выполненного:
  </td></tr>
  <tr><td style="padding:10px 0 4px;">
    <a href="${esc(checklistUrl)}" style="display:inline-block;background:#c9823f;color:#1a2105;font-weight:700;font-size:14px;padding:12px 22px;border-radius:999px;text-decoration:none;">Открыть чек-лист на сайте →</a>
  </td></tr>
  ${htmlGroups}
  <tr><td style="font-size:12px;color:#8a8f78;padding-top:20px;">
    Будем присылать только важные обновления по теме переезда — без рекламы и регулярных рассылок.<br>
    Relocost — калькулятор стоимости жизни для переезда · <a href="${esc(siteUrl)}" style="color:#8a8f78;">${esc(siteUrl.replace(/^https?:\/\//, ""))}</a>
  </td></tr>
</table>
</td></tr>
</table>
</body></html>`;

  await sendMail({ to, subject: `Чек-лист переезда (${variantLabel}) — Relocost`, html, text });
}
