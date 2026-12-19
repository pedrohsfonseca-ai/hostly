import { NextRequest, NextResponse } from "next/server";
import { exigirUtilizador } from "@/lib/supabase-server";
import { BUCKET } from "@/lib/servidor/limpeza";

/** GET: fotos de referência do imóvel (URLs assinadas). */
export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await exigirUtilizador(["admin"]);
  if (auth.erro) return auth.erro;
  const { id } = await params;
  const { data } = await auth.supabase.from("fotos_referencia").select("id, comodo, descricao, caminho, ordem").eq("imovel_id", id).order("ordem");
  const referencias = await Promise.all(
    (data ?? []).map(async (r) => ({ ...r, url: (await auth.supabase.storage.from(BUCKET).createSignedUrl(r.caminho, 3600)).data?.signedUrl ?? null })),
  );
  return NextResponse.json({ referencias });
}

/** POST multipart { comodo, descricao, ordem, foto } : cria ou troca a referência do cômodo. */
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await exigirUtilizador(["admin"]);
  if (auth.erro) return auth.erro;
  const { id } = await params;
  const form = await req.formData();
  const comodo = String(form.get("comodo") ?? "").trim();
  const foto = form.get("foto");
  if (!comodo || !(foto instanceof File)) return NextResponse.json({ error: "Envie comodo e foto" }, { status: 400 });
  if (!["image/jpeg", "image/png", "image/webp"].includes(foto.type)) return NextResponse.json({ error: "Foto deve ser JPG, PNG ou WEBP" }, { status: 415 });
  const caminho = `referencias/${id}/${comodo.replace(/[^\w-]+/g, "_")}-${Date.now()}.${foto.type.split("/")[1].replace("jpeg", "jpg")}`;
  const { error: erroUpload } = await auth.supabase.storage.from(BUCKET).upload(caminho, foto, { contentType: foto.type });
  if (erroUpload) return NextResponse.json({ error: `Falha no upload: ${erroUpload.message}` }, { status: 500 });
  const { data, error } = await auth.supabase
    .from("fotos_referencia")
    .upsert({ imovel_id: id, comodo, descricao: String(form.get("descricao") ?? "").trim() || null, ordem: Number(form.get("ordem") ?? 0) || 0, caminho }, { onConflict: "imovel_id,comodo" })
    .select("*")
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ referencia: data });
}

/** DELETE ?comodo=... */
export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await exigirUtilizador(["admin"]);
  if (auth.erro) return auth.erro;
  const { id } = await params;
  const comodo = req.nextUrl.searchParams.get("comodo");
  if (!comodo) return NextResponse.json({ error: "Informe comodo" }, { status: 400 });
  await auth.supabase.from("fotos_referencia").delete().eq("imovel_id", id).eq("comodo", comodo);
  return NextResponse.json({ ok: true });
}
