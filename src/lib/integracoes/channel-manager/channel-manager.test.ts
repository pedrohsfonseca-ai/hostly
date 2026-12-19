import { describe, expect, it, vi } from "vitest";
import { lerEventosICal, eventosParaReservas, canalDoICal } from "./ical-parser";
import { ICalChannelManager } from "./ical";
import { StaysChannelManager, agruparTarifasEmFaixas, mapearReservaStays } from "./stays";
import { criarChannelManager, OperacaoNaoSuportada, ProvedorNaoConfigurado } from "./index";

const ICAL_AIRBNB = [
  "BEGIN:VCALENDAR",
  "BEGIN:VEVENT",
  "DTSTART;VALUE=DATE:20261226",
  "DTEND;VALUE=DATE:20261230",
  "SUMMARY:Reserved",
  "UID:abc123@airbnb.com",
  "DESCRIPTION:Reservation URL: https://www.airbnb.com/hosting/reservations/details/HMABCD1234\\nPhone",
  "  Number (Last 4 Digits): 1234",
  "END:VEVENT",
  "BEGIN:VEVENT",
  "DTSTART;VALUE=DATE:20270105",
  "DTEND;VALUE=DATE:20270107",
  "SUMMARY:Airbnb (Not available)",
  "UID:bloq1@airbnb.com",
  "END:VEVENT",
  "BEGIN:VEVENT",
  "DTSTART;VALUE=DATE:20270110",
  "DTEND;VALUE=DATE:20270110",
  "SUMMARY:Inválido",
  "UID:zero@airbnb.com",
  "END:VEVENT",
  "END:VCALENDAR",
].join("\r\n");

describe("parser de iCal", () => {
  it("lê eventos, desdobra linhas e converte datas", () => {
    const eventos = lerEventosICal(ICAL_AIRBNB);
    expect(eventos).toHaveLength(3);
    expect(eventos[0]).toMatchObject({ uid: "abc123@airbnb.com", inicio: "2026-12-26", fim: "2026-12-30" });
    expect(eventos[0].descricao).toContain("Number (Last 4 Digits)");
  });

  it("distingue reserva de bloqueio, extrai código e descarta evento sem noite", () => {
    const reservas = eventosParaReservas(lerEventosICal(ICAL_AIRBNB), "Airbnb");
    expect(reservas).toHaveLength(2);
    expect(reservas[0]).toMatchObject({ tipo: "reserva", hospedeNome: null, codigoConfirmacao: "HMABCD1234", canal: "Airbnb" });
    expect(reservas[1]).toMatchObject({ tipo: "bloqueio", hospedeNome: null });
  });

  it("identifica o canal pela URL", () => {
    expect(canalDoICal("https://www.airbnb.com.br/calendar/ical/1.ics?s=x")).toBe("Airbnb");
    expect(canalDoICal("https://admin.booking.com/hotel/hoteladmin/ical.html?t=x")).toBe("Booking");
    expect(canalDoICal(null)).toBe("Direto");
  });
});

describe("conector iCal", () => {
  it("busca a URL do imóvel e não suporta mensagens nem tarifas", async () => {
    const buscar = vi.fn().mockResolvedValue(ICAL_AIRBNB);
    const cm = new ICalChannelManager(buscar);
    const reservas = await cm.listarReservas({ imovelId: "i1", icalUrl: "https://airbnb.com/x.ics" });
    expect(buscar).toHaveBeenCalledWith("https://airbnb.com/x.ics");
    expect(reservas).toHaveLength(2);
    expect(await cm.listarReservas({ imovelId: "i1", icalUrl: null })).toEqual([]);
    await expect(cm.enviarMensagem()).rejects.toBeInstanceOf(OperacaoNaoSuportada);
    await expect(cm.publicarTarifas()).rejects.toBeInstanceOf(OperacaoNaoSuportada);
  });
});

describe("conector Stays", () => {
  it("mapeia reserva, cancelamento e bloqueio", () => {
    const base = { _id: "r1", checkInDate: "2026-12-26", checkOutDate: "2026-12-30" };
    expect(
      mapearReservaStays(
        { ...base, type: "booked", price: { _f_total: 2400 }, partner: { name: "Airbnb" }, partnerCode: "HM1", guests: { adults: 2, children: 1 } },
        { name: "Ana Souza", email: "ana@x.com", phones: [{ iso: "+5583999990000" }] },
      ),
    ).toEqual({
      idExterno: "r1", checkin: "2026-12-26", checkout: "2026-12-30", tipo: "reserva", status: "confirmada",
      canal: "Airbnb", hospedeNome: "Ana Souza", hospedeTelefone: "+5583999990000", hospedeEmail: "ana@x.com",
      valorTotal: 2400, codigoConfirmacao: "HM1", numHospedes: 3,
    });
    expect(mapearReservaStays({ ...base, type: "canceled" }).status).toBe("cancelada");
    expect(mapearReservaStays({ ...base, type: "blocked" }, { name: "X" })).toMatchObject({ tipo: "bloqueio", hospedeNome: null });
  });

  it("agrupa tarifas consecutivas iguais em faixas", () => {
    const faixas = agruparTarifasEmFaixas([
      { data: "2027-01-03", preco: 400, minimoNoites: 2 },
      { data: "2027-01-01", preco: 400, minimoNoites: 2 },
      { data: "2027-01-02", preco: 400, minimoNoites: 2 },
      { data: "2027-01-04", preco: 450, minimoNoites: 2 },
      { data: "2027-01-06", preco: 450, minimoNoites: 2 },
    ]);
    expect(faixas).toEqual([
      { from: "2027-01-01", to: "2027-01-03", preco: 400, minimoNoites: 2 },
      { from: "2027-01-04", to: "2027-01-04", preco: 450, minimoNoites: 2 },
      { from: "2027-01-06", to: "2027-01-06", preco: 450, minimoNoites: 2 },
    ]);
  });

  it("chama a API com Basic auth, pagina e publica por faixa", async () => {
    const chamadas: { url: string; init: RequestInit }[] = [];
    const http = vi.fn(async (url: string, init: RequestInit) => {
      chamadas.push({ url, init });
      if (url.includes("/booking/reservations")) {
        const skip = Number(new URL(url).searchParams.get("skip"));
        const pagina = skip === 0
          ? Array.from({ length: 20 }, (_, i) => ({ _id: `r${i}`, type: "booked", checkInDate: "2027-01-01", checkOutDate: "2027-01-03" }))
          : [{ _id: "r20", type: "booked", checkInDate: "2027-02-01", checkOutDate: "2027-02-03", _idclient: "c1" }];
        return new Response(JSON.stringify(pagina));
      }
      if (url.includes("/booking/clients/c1")) return new Response(JSON.stringify({ name: "Bia" }));
      return new Response("{}");
    });
    const cm = new StaysChannelManager({ baseUrl: "https://conta.stays.net", clientId: "id", clientSecret: "seg" }, http, () => new Date("2026-12-19T12:00:00Z"));
    const reservas = await cm.listarReservas({ imovelId: "i1", idNoProvedor: "L1" });
    expect(reservas).toHaveLength(21);
    expect(reservas[20].hospedeNome).toBe("Bia");
    const auth = (chamadas[0].init.headers as Record<string, string>).Authorization;
    expect(auth).toBe(`Basic ${Buffer.from("id:seg").toString("base64")}`);
    expect(chamadas[0].url).toContain("listingId=L1");
    expect(chamadas[0].url).toContain("from=2026-11-19");

    chamadas.length = 0;
    await cm.publicarTarifas({ imovelId: "i1", idNoProvedor: "L1" }, [
      { data: "2027-01-01", preco: 400, minimoNoites: 2 },
      { data: "2027-01-02", preco: 400, minimoNoites: 2 },
    ]);
    expect(chamadas).toHaveLength(1);
    expect(chamadas[0].url).toBe("https://conta.stays.net/external/v1/calendar/listing/L1/prices");
    expect(JSON.parse(chamadas[0].init.body as string)).toEqual({ from: "2027-01-01", to: "2027-01-02", prices: [{ minStay: 2, _f_val: 400 }] });
  });
});

describe("fábrica de conectores", () => {
  it("usa iCal por padrão e exige credenciais da Stays", () => {
    expect(criarChannelManager({}).nome).toBe("ical");
    expect(criarChannelManager({ CHANNEL_MANAGER: "simulado" }).nome).toBe("simulado");
    expect(() => criarChannelManager({ CHANNEL_MANAGER: "stays" })).toThrow(ProvedorNaoConfigurado);
    expect(
      criarChannelManager({ CHANNEL_MANAGER: "stays", STAYS_BASE_URL: "https://x.stays.net", STAYS_CLIENT_ID: "a", STAYS_CLIENT_SECRET: "b" }).nome,
    ).toBe("stays");
  });
});
