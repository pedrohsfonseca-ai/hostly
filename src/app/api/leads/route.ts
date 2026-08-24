import { NextResponse } from "next/server";

import { sendCapiEvent } from "@/lib/meta-capi";
import { createSupabaseAdminClient } from "@/lib/supabase-admin";
import { boundedString, isEmail } from "@/lib/validation";

export const runtime = "nodejs";

/**
 * Recebe o formulário da landing.
 *
 * Rota pública por natureza — é o formulário de um site de anúncios. As
 * defesas são: validação estrita, honeypot, e a escrita passar só pela
 * service_role (a tabela tem RLS ligada e sem policy, então a anon key
 * pública não alcança nada).
 *
 * O lead é gravado ANTES de qualquer coisa relacionada a rastreamento: se a
 * CAPI falhar, o lead não pode se perder junto.
 */

const PERFIS = ["ja_tenho_no_airbnb", "imovel_parado", "quero_investir"] as const;
type Perfil = (typeof PERFIS)[number];

function isPerfil(v: unknown): v is Perfil {
  return typeof v === "string" && (PERFIS as readonly string[]).includes(v);
}

/** Aceita o que o brasileiro digita: (83) 99999-9999, 83999999999, +55... */
function telefoneValido(v: string): boolean {
  const d = v.replace(/\D/g, "");
  return d.length >= 10 && d.length <= 13;
}

export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Requisição inválida" }, { status: 400 });
  }

  // Honeypot: campo escondido no formulário. Humano nunca preenche; bot que
  // preenche tudo, sim. Responde 200 para o bot não descobrir que falhou.
  if (typeof body.website === "string" && body.website.length > 0) {
    return NextResponse.json({ ok: true });
  }

  const nome = boundedString(body.nome, { min: 2, max: 120 });
  const emailBruto = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const telefone = boundedString(body.telefone, { min: 8, max: 30 });
  const perfil = body.perfil;

  if (!nome) {
    return NextResponse.json({ error: "Informe seu nome." }, { status: 400 });
  }
  if (!emailBruto || !isEmail(emailBruto)) {
    return NextResponse.json({ error: "Informe um e-mail válido." }, { status: 400 });
  }
  if (!telefone || !telefoneValido(telefone)) {
    return NextResponse.json({ error: "Informe um telefone válido com DDD." }, { status: 400 });
  }
  if (!isPerfil(perfil)) {
    return NextResponse.json({ error: "Selecione o seu perfil." }, { status: 400 });
  }

  const opcional = (v: unknown, max = 200) =>
    typeof v === "string" && v.trim() ? v.trim().slice(0, max) : null;

  let admin;
  try {
    admin = createSupabaseAdminClient();
  } catch (err) {
    console.error("[leads] service role ausente:", err);
    return NextResponse.json(
      { error: "Não foi possível registrar agora. Tente novamente em instantes." },
      { status: 500 }
    );
  }

  const { error } = await admin.from("leads").insert({
    nome,
    email: emailBruto,
    telefone,
    perfil,
    origem: opcional(body.origem, 60),
    utm_source: opcional(body.utm_source),
    utm_medium: opcional(body.utm_medium),
    utm_campaign: opcional(body.utm_campaign),
    utm_content: opcional(body.utm_content),
    utm_term: opcional(body.utm_term),
    fbclid: opcional(body.fbclid, 400),
  });

  if (error) {
    console.error("[leads] falha ao inserir:", error.message);
    return NextResponse.json(
      { error: "Não foi possível registrar agora. Tente novamente em instantes." },
      { status: 500 }
    );
  }

  // Lead salvo. Daqui para baixo nada pode falhar de forma que afete o usuário.
  const eventId = opcional(body.eventId, 100);
  if (eventId) {
    const fwd = req.headers.get("x-forwarded-for");
    const capi = await sendCapiEvent({
      eventName: "Lead",
      eventId,
      eventSourceUrl: opcional(body.sourceUrl, 500) ?? undefined,
      user: {
        email: emailBruto,
        telefone,
        nome,
        clientIp: fwd ? fwd.split(",")[0].trim() : undefined,
        userAgent: req.headers.get("user-agent") ?? undefined,
        fbp: opcional(body.fbp, 200) ?? undefined,
        fbc: opcional(body.fbc, 400) ?? undefined,
      },
      customData: { perfil, origem: opcional(body.origem, 60) },
    });

    if (!capi.ok) {
      // só observabilidade: o lead já está seguro no banco
      console.warn("[leads] CAPI não confirmou o evento:", capi.error);
    }
  }

  return NextResponse.json({ ok: true });
}
