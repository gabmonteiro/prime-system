"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import {
  BanknotesIcon,
  CalendarDaysIcon,
  ChatBubbleLeftRightIcon,
  CheckCircleIcon,
  PencilIcon,
  TruckIcon,
} from "@heroicons/react/24/outline";
import Modal from "../ui/Modal";
import Field, { inputClass } from "../ui/Field";
import DatePicker from "../ui/DatePicker";
import StatusPagamento from "../servicos/StatusPagamento";
import SituacaoBadge from "./SituacaoBadge";
import EnderecoMapa from "./EnderecoMapa";
import { useToast } from "../ui/Toast";
import { api } from "../../libs/fetcher";
import { formatMoney } from "../../libs/money";
import { formatDate, todayYmd, toYmd } from "../../libs/dates";
import {
  addDias,
  formatDuracao,
  formatHorario,
  isAgendado,
  isCancelado,
  whatsappUrl,
} from "../../libs/agenda";

const btn =
  "inline-flex items-center justify-center gap-1.5 px-3 py-2 text-sm font-medium rounded-lg disabled:opacity-50";

/** Detalhes do agendamento: confirmar, finalizar, editar ou cancelar. */
export default function AgendamentoModal({
  servico,
  onClose,
  usuarios,
  canEdit,
  onSaved,
  onEdit,
  onPagamento,
}) {
  const toast = useToast();
  // null | "finalizar" | "cancelar"
  const [etapa, setEtapa] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => setEtapa(null), [servico]);

  if (!servico) return null;
  const s = servico;

  async function mudar(situacao, extra = {}, mensagem) {
    setBusy(true);
    try {
      const salvo = await api("/api/servico/situacao", {
        method: "PUT",
        body: { id: s._id, situacao, ...extra },
      });
      toast(mensagem);
      onSaved?.(salvo);
      onClose();
      return salvo;
    } catch (err) {
      toast(err.message, "error");
      return null;
    } finally {
      setBusy(false);
    }
  }

  const recebido = (s.parcelas || [])
    .filter((p) => p.pago)
    .reduce((a, p) => a + p.valor, 0);
  const wa = whatsappUrl(s);
  const dias = s.duracaoDias > 1 ? s.duracaoDias : 1;

  return (
    <Modal
      isOpen
      onClose={onClose}
      title={
        etapa === "finalizar"
          ? "Finalizar serviço"
          : etapa === "cancelar"
            ? "Cancelar agendamento"
            : isAgendado(s)
              ? "Agendamento"
              : "Serviço"
      }
    >
      {etapa === "finalizar" ? (
        <Finalizar
          servico={s}
          usuarios={usuarios}
          busy={busy}
          onVoltar={() => setEtapa(null)}
          onConfirmar={async (dados, receber) => {
            const salvo = await mudar(
              "finalizado",
              dados,
              "Serviço finalizado!",
            );
            if (salvo && receber) onPagamento(salvo);
          }}
        />
      ) : etapa === "cancelar" ? (
        <div className="space-y-4">
          <p className="text-gray-700">
            O que aconteceu com o horário de {s.cliente} em {formatDate(s.data)}
            ?
          </p>
          {recebido > 0 && (
            <p className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-gray-900">
              {formatMoney(recebido)} já foi recebido e continua contando na
              receita. Se devolver o dinheiro, desfaça o recebimento em
              Pagamento.
            </p>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => mudar("cancelado", {}, "Agendamento cancelado")}
              className={`${btn} text-red-700 bg-red-50 hover:bg-red-100`}
            >
              Foi cancelado
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => mudar("nao_veio", {}, "Marcado como não veio")}
              className={`${btn} text-red-700 bg-red-50 hover:bg-red-100`}
            >
              Cliente não veio
            </button>
          </div>
          <button
            type="button"
            onClick={() => setEtapa(null)}
            className={`${btn} w-full text-gray-700 bg-gray-100 hover:bg-gray-200`}
          >
            Voltar
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          <div>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                {s.clienteRef?._id ? (
                  <Link
                    href={`/dashboard/clientes/${s.clienteRef._id}`}
                    className="text-lg font-semibold text-gray-900 hover:text-blue-600"
                  >
                    {s.cliente}
                  </Link>
                ) : (
                  <p className="text-lg font-semibold text-gray-900">
                    {s.cliente}
                  </p>
                )}
                <p className="text-sm text-gray-600">
                  {s.nomeCarro}
                  {s.carroRef?.placa ? ` · ${s.carroRef.placa}` : ""}
                </p>
              </div>
              <div className="flex flex-col items-end gap-1 shrink-0">
                <SituacaoBadge servico={s} sempre />
                <StatusPagamento servico={s} />
              </div>
            </div>
          </div>

          <dl className="text-sm space-y-2">
            <Linha icone={CalendarDaysIcon}>
              {formatDate(s.data)}
              {dias > 1 && ` a ${formatDate(addDias(toYmd(s.data), dias - 1))}`}
              {formatHorario(s) && ` · ${formatHorario(s)}`}
              {formatDuracao(s) && (
                <span className="text-gray-500"> ({formatDuracao(s)})</span>
              )}
            </Linha>
            <Linha icone={BanknotesIcon}>
              {s.semTipo
                ? "Serviço personalizado"
                : s.tipoServico?.nome || "Tipo removido"}{" "}
              · {formatMoney(s.valorTotal)}
            </Linha>
            {s.transporte && (
              <Linha icone={TruckIcon}>
                {s.transporte === "traz"
                  ? "Cliente traz o carro"
                  : s.entrega === "retira"
                    ? "Vamos buscar; cliente retira aqui"
                    : "Vamos buscar e levar de volta"}
              </Linha>
            )}
          </dl>
          {s.transporte === "busca" && <EnderecoMapa endereco={s.endereco} />}
          {s.participantes?.length > 0 && (
            <p className="text-sm text-gray-600">
              Participantes: {s.participantes.map((p) => p.name).join(", ")}
            </p>
          )}
          {s.obs && (
            <p className="text-sm text-gray-600 whitespace-pre-line">{s.obs}</p>
          )}

          <div className="space-y-2 pt-4 border-t border-gray-200">
            {canEdit && isAgendado(s) && (
              <button
                type="button"
                onClick={() => setEtapa("finalizar")}
                className={`${btn} w-full text-white bg-green-600 hover:bg-green-700`}
              >
                <CheckCircleIcon className="h-5 w-5" /> Finalizar serviço
              </button>
            )}
            <div className="grid grid-cols-2 gap-2">
              {wa && isAgendado(s) && (
                <a
                  href={wa}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`${btn} text-green-700 bg-green-50 hover:bg-green-100`}
                >
                  <ChatBubbleLeftRightIcon className="h-4 w-4" /> WhatsApp
                </a>
              )}
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onPagamento(s);
                }}
                className={`${btn} text-gray-700 bg-gray-100 hover:bg-gray-200`}
              >
                <BanknotesIcon className="h-4 w-4" /> Pagamento
              </button>
              {canEdit && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onEdit(s);
                  }}
                  className={`${btn} text-blue-700 bg-blue-50 hover:bg-blue-100`}
                >
                  <PencilIcon className="h-4 w-4" /> Editar
                </button>
              )}
              {canEdit && isAgendado(s) && (
                <button
                  type="button"
                  onClick={() => setEtapa("cancelar")}
                  className={`${btn} text-red-700 bg-red-50 hover:bg-red-100`}
                >
                  Cancelar horário
                </button>
              )}
              {canEdit && isCancelado(s) && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => mudar("agendado", {}, "Voltou para a agenda")}
                  className={`${btn} text-gray-700 bg-gray-100 hover:bg-gray-200`}
                >
                  Voltar para a agenda
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}

function Linha({ icone: Icone, children }) {
  return (
    <div className="flex items-start gap-2 text-gray-900">
      <Icone className="h-4 w-4 mt-0.5 text-gray-400 shrink-0" />
      <span>{children}</span>
    </div>
  );
}

function Finalizar({ servico, usuarios, busy, onVoltar, onConfirmar }) {
  const hoje = todayYmd();
  const [form, setForm] = useState(() => ({
    data: toYmd(servico.data) > hoje ? hoje : toYmd(servico.data),
    valor: servico.valorTotal ?? "",
    participantes: (servico.participantes || []).map((p) => p._id || p),
  }));
  const set = (patch) => setForm((f) => ({ ...f, ...patch }));

  const valorTipo = servico.tipoServico?.valor;
  const dados = {
    data: form.data,
    valorPersonalizado:
      !servico.semTipo && Number(form.valor) === valorTipo
        ? null
        : Number(form.valor),
    participantes: form.participantes,
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onConfirmar(dados, e.nativeEvent.submitter?.value === "receber");
      }}
      className="space-y-4"
    >
      <p className="text-sm text-gray-600">
        {servico.cliente} · {servico.nomeCarro}. Confira o que foi feito:
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Field label="Data do serviço" htmlFor="dataFinal">
          <DatePicker
            id="dataFinal"
            value={form.data}
            max={hoje}
            onChange={(data) => set({ data })}
          />
        </Field>
        <Field label="Valor" htmlFor="valorFinal">
          <input
            id="valorFinal"
            type="number"
            step="0.01"
            min="0"
            inputMode="decimal"
            required
            value={form.valor}
            onChange={(e) => set({ valor: e.target.value })}
            className={inputClass}
          />
        </Field>
      </div>
      <fieldset>
        <legend className="text-sm font-medium text-gray-700 mb-1">
          Quem participou
        </legend>
        <div className="grid grid-cols-1 sm:grid-cols-2">
          {usuarios
            .filter(
              (u) => u.isActive !== false || form.participantes.includes(u._id),
            )
            .map((u) => (
              <label
                key={u._id}
                className="flex items-center p-2 rounded-lg hover:bg-gray-50"
              >
                <input
                  type="checkbox"
                  checked={form.participantes.includes(u._id)}
                  onChange={(e) =>
                    set({
                      participantes: e.target.checked
                        ? [...form.participantes, u._id]
                        : form.participantes.filter((p) => p !== u._id),
                    })
                  }
                  className="h-4 w-4 text-blue-600 border-gray-300 rounded"
                />
                <span className="ml-2 text-sm text-gray-700">{u.name}</span>
              </label>
            ))}
        </div>
        {form.participantes.length === 0 && (
          <p className="text-xs text-amber-700 mt-1">
            Sem participantes, o valor não entra na divisão entre sócios.
          </p>
        )}
      </fieldset>
      {!servico.pago && servico.formaPagamento !== "parcelado" && (
        <p className="text-xs text-gray-500">
          Vai ser parcelado? Volte e escolha Parcelado em Editar.
        </p>
      )}
      <div className="space-y-2 pt-4 border-t border-gray-200">
        {!servico.pago && (
          <button
            type="submit"
            value="receber"
            disabled={busy}
            className={`${btn} w-full text-white bg-green-600 hover:bg-green-700`}
          >
            <BanknotesIcon className="h-5 w-5" /> Finalizar e receber
          </button>
        )}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onVoltar}
            disabled={busy}
            className={`${btn} text-gray-700 bg-gray-100 hover:bg-gray-200`}
          >
            Voltar
          </button>
          <button
            type="submit"
            value="finalizar"
            disabled={busy}
            className={`${btn} text-green-700 bg-green-50 hover:bg-green-100`}
          >
            {servico.pago ? "Finalizar" : "Só finalizar"}
          </button>
        </div>
      </div>
    </form>
  );
}
