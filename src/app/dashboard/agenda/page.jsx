"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CalendarDaysIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ExclamationTriangleIcon,
  NoSymbolIcon,
  PlusIcon,
} from "@heroicons/react/24/outline";
import DashboardLayout from "../DashboardLayout";
import { useAuth } from "../../../context/authContext";
import PageHeader from "../../../components/ui/PageHeader";
import { LoadingState } from "../../../components/ui/States";
import { useToast } from "../../../components/ui/Toast";
import AgendaGrid from "../../../components/agenda/AgendaGrid";
import AgendamentoModal from "../../../components/agenda/AgendamentoModal";
import BloqueioModal from "../../../components/agenda/BloqueioModal";
import ServicoFormModal from "../../../components/servicos/ServicoFormModal";
import PagamentoModal from "../../../components/servicos/PagamentoModal";
import useLookups from "../../../hooks/useLookups";
import { api, qs } from "../../../libs/fetcher";
import { formatDate, toDateOnly, todayYmd, toYmd } from "../../../libs/dates";
import { addDias, inicioDaSemana } from "../../../libs/agenda";

export default function AgendaPage() {
  const { hasPermission } = useAuth();
  const toast = useToast();
  const { tipos, usuarios, contas } = useLookups([
    "tipos",
    "usuarios",
    "contas",
  ]);
  const hoje = todayYmd();
  const [dia, setDia] = useState(hoje);
  const [visao, setVisao] = useState("dia");
  const [agenda, setAgenda] = useState(null);

  const [form, setForm] = useState({ open: false, servico: null });
  const [detalhe, setDetalhe] = useState(null);
  const [pagamento, setPagamento] = useState(null);
  const [bloqueio, setBloqueio] = useState({ open: false, item: null });

  const canCreate = hasPermission("servicos", "create");
  const canEdit = hasPermission("servicos", "update");

  // Semana inteira no computador, um dia por vez no celular
  useEffect(() => {
    if (window.matchMedia("(min-width: 1024px)").matches) setVisao("semana");
  }, []);

  const inicio = inicioDaSemana(dia);
  const semana = useMemo(
    () => Array.from({ length: 7 }, (_, i) => addDias(inicio, i)),
    [inicio],
  );

  const load = useCallback(async () => {
    try {
      setAgenda(
        await api(`/api/agenda${qs({ inicio, fim: addDias(inicio, 6) })}`),
      );
    } catch (err) {
      toast(err.message, "error");
      setAgenda((a) => a || { servicos: [], bloqueios: [], semFinalizar: [] });
    }
  }, [inicio, toast]);

  useEffect(() => {
    load();
  }, [load]);

  const agendar = (data, horaInicio = "") =>
    setForm({
      open: true,
      servico: null,
      defaults: { agendar: true, data, horaInicio },
    });

  const passo = visao === "semana" ? 7 : 1;
  const titulo =
    visao === "semana"
      ? `${formatDate(inicio).slice(0, 5)} a ${formatDate(semana[6])}`
      : toDateOnly(dia).toLocaleDateString("pt-BR", {
          weekday: "long",
          day: "2-digit",
          month: "long",
          timeZone: "UTC",
        });
  const temServico = (d) =>
    agenda?.servicos.some(
      (s) => toYmd(s.data) <= d && d <= toYmd(s.dataFim || s.data),
    );

  return (
    <DashboardLayout permission="servicos:read">
      <PageHeader
        icon={CalendarDaysIcon}
        title="Agenda"
        subtitle="Toque em um horário livre para agendar"
      >
        {canEdit && (
          <button
            onClick={() => setBloqueio({ open: true, item: null })}
            className="inline-flex items-center px-3 py-2 bg-gray-100 text-gray-700 font-medium rounded-lg hover:bg-gray-200"
          >
            <NoSymbolIcon className="h-5 w-5 mr-1.5" /> Bloquear
          </button>
        )}
        {canCreate && (
          <button
            onClick={() => agendar(dia)}
            className="inline-flex items-center px-4 py-2 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700"
          >
            <PlusIcon className="h-5 w-5 mr-1.5" /> Agendar
          </button>
        )}
      </PageHeader>

      {agenda?.semFinalizar.length > 0 && (
        <div className="mb-4 rounded-lg border border-amber-300 bg-amber-50 p-4">
          <p className="flex items-center gap-2 text-sm font-medium text-gray-900">
            <ExclamationTriangleIcon className="h-5 w-5 text-amber-600 shrink-0" />
            Já passaram do dia e não foram finalizados:
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {agenda.semFinalizar.map((s) => (
              <button
                key={s._id}
                onClick={() => setDetalhe(s)}
                className="px-3 py-1.5 text-sm text-gray-800 bg-white border border-amber-300 rounded-lg hover:bg-amber-100"
              >
                {s.cliente} · {formatDate(s.data).slice(0, 5)}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
        <div className="flex items-center gap-1">
          <button
            onClick={() => setDia(addDias(dia, -passo))}
            className="p-2 rounded-lg text-gray-600 hover:bg-gray-200"
            aria-label="Anterior"
          >
            <ChevronLeftIcon className="h-5 w-5" />
          </button>
          <button
            onClick={() => setDia(hoje)}
            className="px-3 py-1.5 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
          >
            Hoje
          </button>
          <button
            onClick={() => setDia(addDias(dia, passo))}
            className="p-2 rounded-lg text-gray-600 hover:bg-gray-200"
            aria-label="Próximo"
          >
            <ChevronRightIcon className="h-5 w-5" />
          </button>
          <span className="ml-2 font-semibold text-gray-900 first-letter:uppercase">
            {titulo}
          </span>
        </div>
        <div className="hidden lg:flex rounded-lg border border-gray-300 overflow-hidden">
          {[
            ["dia", "Dia"],
            ["semana", "Semana"],
          ].map(([v, label]) => (
            <button
              key={v}
              onClick={() => setVisao(v)}
              aria-pressed={visao === v}
              className={`px-4 py-1.5 text-sm ${visao === v ? "bg-blue-600 text-white" : "bg-white text-gray-700 hover:bg-gray-50"}`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {visao === "dia" && (
        <div className="grid grid-cols-7 gap-1 mb-3">
          {semana.map((d) => (
            <button
              key={d}
              onClick={() => setDia(d)}
              aria-pressed={d === dia}
              aria-label={formatDate(d)}
              className={`py-1.5 rounded-lg text-center border ${
                d === dia
                  ? "bg-blue-600 border-blue-600 text-white"
                  : d === hoje
                    ? "bg-blue-50 border-blue-200 text-blue-700"
                    : "bg-white border-gray-200 text-gray-700"
              }`}
            >
              <span className="block text-[11px] capitalize">
                {toDateOnly(d)
                  .toLocaleDateString("pt-BR", {
                    weekday: "short",
                    timeZone: "UTC",
                  })
                  .replace(".", "")}
              </span>
              <span className="block font-semibold">{d.slice(8, 10)}</span>
              <span
                className={`mx-auto mt-0.5 block h-1.5 w-1.5 rounded-full ${
                  temServico(d)
                    ? d === dia
                      ? "bg-white"
                      : "bg-blue-600"
                    : "bg-transparent"
                }`}
              />
            </button>
          ))}
        </div>
      )}

      {agenda ? (
        <AgendaGrid
          dias={visao === "semana" ? semana : [dia]}
          hoje={hoje}
          servicos={agenda.servicos}
          bloqueios={agenda.bloqueios}
          canCreate={canCreate}
          onSlot={agendar}
          onServico={setDetalhe}
          onBloqueio={(item) => setBloqueio({ open: true, item })}
        />
      ) : (
        <LoadingState text="Carregando agenda..." />
      )}

      <AgendamentoModal
        servico={detalhe}
        onClose={() => setDetalhe(null)}
        usuarios={usuarios}
        canEdit={canEdit}
        onSaved={load}
        onEdit={(servico) => setForm({ open: true, servico })}
        onPagamento={setPagamento}
      />
      <ServicoFormModal
        isOpen={form.open}
        onClose={() => setForm((f) => ({ ...f, open: false }))}
        servico={form.servico}
        defaults={form.defaults}
        tipos={tipos}
        usuarios={usuarios}
        contas={contas}
        onSaved={load}
      />
      <PagamentoModal
        isOpen={!!pagamento}
        onClose={() => setPagamento(null)}
        servico={pagamento}
        contas={contas}
        canEdit={canEdit}
        onSaved={load}
      />
      <BloqueioModal
        isOpen={bloqueio.open}
        onClose={() => setBloqueio((b) => ({ ...b, open: false }))}
        bloqueio={bloqueio.item}
        dia={dia}
        canEdit={canEdit}
        onSaved={load}
      />
    </DashboardLayout>
  );
}
