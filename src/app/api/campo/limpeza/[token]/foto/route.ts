import { NextRequest, NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase-admin";
import { BUCKET, limpezaPorToken } from "@/lib/servidor/limpeza";

const TIPOS = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAXIMO = 8 * 1024 * 1024;

/** POST multipart { comodo, foto } : foto padronizada de um cômodo. */
export async function POST(req: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const db = createSupabaseAdminClient();
  const l = await limpezaPorToken(db, token);
  if (!l) return NextResponse.json({ error: "Link inválido" }, { status: 404 });
  if (!["em_andamento", "correcao"].includes(l.status)) return NextResponse.json({ error: "Inicie a limpeza antes de enviar fotos." }, { status: 409 });

  const form = await req.formData();
  const comodo = String(form.get("comodo") ?? "").trim();
  const foto = form.get("foto");
  if (!comodo || !(foto instanceof File)) return NextResponse.json({ error: "Envie comodo e foto" }, { status: 400 });
  if (!TIPOS.has(foto.type)) return NextResponse.json({ error: "Foto deve ser JPG, PNG ou WEBP" }, { status: 415 });
  if (foto.size > MAXIMO) return NextResponse.json({ error: "Foto acima de 8 MB" }, { status: 413 });

  const { data: ref } = await db.from("fotos_referencia").select("comodo").eq("imovel_id", l.imovel_id).eq("comodo", comodo).maybeSingle();
  if (!ref) return NextResponse.json({ error: "Cômodo não está no checklist deste imóvel" }, { status: 400 });

  const extensao = foto.type === "image/png" ? "png" : foto.type === "image/webp" ? "webp" : "jpg";
  const caminho = `limpezas/${l.id}/${comodo.replace(/[^\w-]+/g, "_")}-${Date.now()}.${extensao}`;
  const { error } = await db.storage.from(BUCKET).upload(caminho, foto, { contentType: foto.type });
  if (error) return NextResponse.json({ error: `Falha no upload: ${error.message}` }, { status: 500 });
  await db.from("limpeza_fotos").insert({ limpeza_id: l.id, comodo, caminho });
  return NextResponse.json({ ok: true });
}
