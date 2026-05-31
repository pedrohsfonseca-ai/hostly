export function normaliseAirbnbStatus(
  status: string
): "confirmada" | "em_andamento" | "pendente" | "cancelada" | "concluida" {
  switch (status) {
    case "accept":
      return "confirmada";
    case "pending":
      return "pendente";
    case "cancelled":
    case "timedout":
      return "cancelada";
    default:
      return "confirmada";
  }
}
