import { route, audit, badRequest } from "../../../../libs/api.js";
import {
  alterarSituacao,
  getServicoById,
} from "../../../../services/servicoService.js";

// { id, situacao, data?, valorPersonalizado?, participantes? }
// Ao finalizar, os campos extras confirmam o que foi feito de fato.
export const PUT = route("servicos:update", async ({ request, user, body }) => {
  const { id, situacao, ...data } = await body();
  if (!id) throw badRequest("ID do serviço é obrigatório");
  const previousData = await getServicoById(id);
  const servico = await alterarSituacao(id, situacao, data);
  await audit(request, user, {
    action: "UPDATE",
    model: "Servico",
    documentId: id,
    previousData,
    newData: servico,
    metadata: { operation: "alterar_situacao", situacao },
  });
  return servico;
});
