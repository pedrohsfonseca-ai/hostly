import { describe, expect, it, vi } from "vitest";
import { criarWhatsApp } from "./index";
import { ProvedorNaoConfiguradoWhatsApp } from "./erros";
import { ZApi, lerWebhookZApi } from "./zapi";

const recebida = {
  type: "ReceivedCallback", phone: "5583999990000", fromMe: false, isGroup: false,
  messageId: "3EB0ABC", momment: 1766700000000, senderName: "Ana", text: { message: " Qual o wifi? " },
};

describe("webhook Z-API", () => {
  it("lê texto recebido", () => {
    expect(lerWebhookZApi(recebida)).toEqual({
      idExterno: "3EB0ABC", telefone: "5583999990000", nome: "Ana", texto: "Qual o wifi?", recebidaEm: new Date(1766700000000).toISOString(),
    });
  });
  it("ignora mensagem própria, grupo, status e mídia sem texto", () => {
    expect(lerWebhookZApi({ ...recebida, fromMe: true })).toBeNull();
    expect(lerWebhookZApi({ ...recebida, isGroup: true })).toBeNull();
    expect(lerWebhookZApi({ ...recebida, type: "MessageStatusCallback" })).toBeNull();
    expect(lerWebhookZApi({ ...recebida, text: undefined })).toBeNull();
    expect(lerWebhookZApi(null)).toBeNull();
  });
});

describe("envio", () => {
  it("por padrão é simulado: nada sai", () => {
    expect(criarWhatsApp({}).real).toBe(false);
    expect(criarWhatsApp({ WHATSAPP_ENVIO_REAL: "false", ZAPI_INSTANCIA: "a", ZAPI_TOKEN: "b", ZAPI_CLIENT_TOKEN: "c" }).real).toBe(false);
  });
  it("envio real exige credenciais", () => {
    expect(() => criarWhatsApp({ WHATSAPP_ENVIO_REAL: "true" })).toThrow(ProvedorNaoConfiguradoWhatsApp);
    expect(criarWhatsApp({ WHATSAPP_ENVIO_REAL: "true", ZAPI_INSTANCIA: "a", ZAPI_TOKEN: "b", ZAPI_CLIENT_TOKEN: "c" }).real).toBe(true);
  });
  it("Z-API monta URL, header e corpo", async () => {
    const http = vi.fn(async () => new Response(JSON.stringify({ zaapId: "z", messageId: "m1", id: "m1" })));
    const z = new ZApi({ instancia: "INST", token: "TOK", clientToken: "CT" }, http as unknown as typeof fetch);
    expect(await z.enviarTexto("+55 (83) 99999-0000", "Olá")).toEqual({ idExterno: "m1" });
    const [url, init] = http.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://api.z-api.io/instances/INST/token/TOK/send-text");
    expect((init.headers as Record<string, string>)["Client-Token"]).toBe("CT");
    expect(JSON.parse(init.body as string)).toEqual({ phone: "5583999990000", message: "Olá" });
  });
});
