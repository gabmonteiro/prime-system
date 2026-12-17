import Servico from "../models/servico.js";
import Bloqueio from "../models/bloqueio.js";
import { badRequest, notFound, toObjectId } from "../libs/api.js";
import { POPULATE } from "./servicoService.js";
import { toDateOnly } from "../libs/dates.js";
import { horaParaMin } from "../libs/agenda.js";

const MEIO_DIA = 12 * 3600e3;
const MAX_DIAS = 45;

/** Dia de hoje no Brasil (o servidor roda em UTC), ao meio-dia UTC. */
export function hojeBrasil() {
  return toDateOnly(
    new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(
      new Date(),
    ),
  );
}

/** Agendados de dias anteriores que ninguém finalizou nem cancelou. */
export function filtroSemFinalizar(hoje = hojeBrasil()) {
  return {
    situacao: "agendado",
    dataFim: { $lt: new Date(hoje.getTime() - MEIO_DIA) },
  };
}

function filtroDias(inicio, fim) {
  // Serviços antigos não têm dataFim: vale a própria data
  return {
    data: { $lt: new Date(fim.getTime() + MEIO_DIA) },
    $or: [
      { data: { $gte: new Date(inicio.getTime() - MEIO_DIA) } },
      { dataFim: { $gte: new Date(inicio.getTime() - MEIO_DIA) } },
    ],
  };
}

export async function getAgenda({ inicio, fim }) {
  const de = toDateOnly(inicio);
  const ate = toDateOnly(fim);
  if (!de || !ate || ate < de) throw badRequest("Período inválido");
  if ((ate - de) / 864e5 > MAX_DIAS) throw badRequest("Período muito longo");

  const [servicos, bloqueios, semFinalizar] = await Promise.all([
    Servico.find({
      ...filtroDias(de, ate),
      situacao: { $nin: ["cancelado", "nao_veio"] },
    })
      .sort({ data: 1, horaInicio: 1, createdAt: 1 })
      .populate(POPULATE)
      .lean(),
    Bloqueio.find({
      dataInicio: { $lt: new Date(ate.getTime() + MEIO_DIA) },
      dataFim: { $gte: new Date(de.getTime() - MEIO_DIA) },
    })
      .sort({ dataInicio: 1 })
      .lean(),
    Servico.find(filtroSemFinalizar())
      .sort({ data: 1 })
      .limit(20)
      .populate(POPULATE)
      .lean(),
  ]);
  return { servicos, bloqueios, semFinalizar };
}

/** Resumo para o dashboard. */
export async function getAgendaHoje() {
  const hoje = hojeBrasil();
  const [servicos, semFinalizar] = await Promise.all([
    Servico.find({ ...filtroDias(hoje, hoje), situacao: "agendado" })
      .sort({ horaInicio: 1 })
      .populate(POPULATE)
      .lean(),
    Servico.countDocuments(filtroSemFinalizar(hoje)),
  ]);
  return { servicos, semFinalizar };
}

export async function createBloqueio(data) {
  const dataInicio = toDateOnly(data.dataInicio);
  const dataFim = toDateOnly(data.dataFim || data.dataInicio);
  if (!dataInicio || !dataFim) throw badRequest("Informe a data");
  if (dataFim < dataInicio) {
    throw badRequest("A data final precisa ser depois da inicial");
  }
  const horaInicio = data.horaInicio || undefined;
  const horaFim = data.horaFim || undefined;
  if (horaInicio || horaFim) {
    const ini = horaParaMin(horaInicio);
    const fim = horaParaMin(horaFim);
    if (ini == null || fim == null || fim <= ini) {
      throw badRequest("Informe um horário de início e fim válidos");
    }
  }
  return Bloqueio.create({
    dataInicio,
    dataFim,
    horaInicio,
    horaFim,
    motivo: String(data.motivo || "").trim() || undefined,
  });
}

export async function deleteBloqueio(id) {
  const bloqueio = await Bloqueio.findByIdAndDelete(toObjectId(id, "Bloqueio"));
  if (!bloqueio) throw notFound("Bloqueio não encontrado");
  return bloqueio;
}
