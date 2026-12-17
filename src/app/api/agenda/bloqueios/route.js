import { route, audit, badRequest } from "../../../../libs/api.js";
import {
  createBloqueio,
  deleteBloqueio,
} from "../../../../services/agendaService.js";

export const POST = route(
  "servicos:update",
  async ({ request, user, body }) => {
    const bloqueio = await createBloqueio(await body());
    await audit(request, user, {
      action: "CREATE",
      model: "Bloqueio",
      documentId: bloqueio._id,
      newData: bloqueio,
    });
    return Response.json(bloqueio, { status: 201 });
  },
);

export const DELETE = route(
  "servicos:update",
  async ({ request, user, body }) => {
    const { id } = await body();
    if (!id) throw badRequest("ID do bloqueio é obrigatório");
    const bloqueio = await deleteBloqueio(id);
    await audit(request, user, {
      action: "DELETE",
      model: "Bloqueio",
      documentId: id,
      previousData: bloqueio,
    });
    return { success: true };
  },
);
