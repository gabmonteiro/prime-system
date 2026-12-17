import { route } from "../../../libs/api.js";
import { getAgenda } from "../../../services/agendaService.js";

// Serviços e bloqueios do período: ?inicio=YYYY-MM-DD&fim=YYYY-MM-DD
export const GET = route("servicos:read", async ({ searchParams }) =>
  getAgenda({
    inicio: searchParams.get("inicio"),
    fim: searchParams.get("fim"),
  }),
);
