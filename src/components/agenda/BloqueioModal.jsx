"use client";
import { useEffect, useState } from "react";
import Modal from "../ui/Modal";
import Field, { inputClass } from "../ui/Field";
import DatePicker from "../ui/DatePicker";
import { FormButtons } from "../clientes/ClienteFormModal";
import { useToast } from "../ui/Toast";
import { api } from "../../libs/fetcher";
import { formatDate, toYmd } from "../../libs/dates";

/** Novo bloqueio (`dia`) ou detalhes de um existente (`bloqueio`). */
export default function BloqueioModal({
  isOpen,
  onClose,
  bloqueio,
  dia,
  canEdit,
  onSaved,
}) {
  const toast = useToast();
  const [form, setForm] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isOpen)
      setForm({
        motivo: "",
        dataInicio: dia,
        dataFim: dia,
        diaInteiro: true,
        horaInicio: "",
        horaFim: "",
      });
  }, [isOpen, dia]);

  const set = (patch) => setForm((f) => ({ ...f, ...patch }));

  async function enviar(method, body, mensagem) {
    setSaving(true);
    try {
      await api("/api/agenda/bloqueios", { method, body });
      toast(mensagem);
      onSaved();
      onClose();
    } catch (err) {
      toast(err.message, "error");
    } finally {
      setSaving(false);
    }
  }

  if (bloqueio) {
    const umDia = toYmd(bloqueio.dataInicio) === toYmd(bloqueio.dataFim);
    return (
      <Modal isOpen={isOpen} onClose={onClose} title="Horário bloqueado">
        <p className="font-medium text-gray-900">
          {bloqueio.motivo || "Sem atendimento"}
        </p>
        <p className="text-sm text-gray-600 mt-1">
          {formatDate(bloqueio.dataInicio)}
          {!umDia && ` a ${formatDate(bloqueio.dataFim)}`} ·{" "}
          {bloqueio.horaInicio
            ? `${bloqueio.horaInicio} às ${bloqueio.horaFim}`
            : "dia inteiro"}
        </p>
        {canEdit && (
          <button
            type="button"
            disabled={saving}
            onClick={() =>
              enviar("DELETE", { id: bloqueio._id }, "Horário liberado!")
            }
            className="mt-5 w-full px-4 py-2 text-sm font-medium text-red-700 bg-red-50 rounded-lg hover:bg-red-100 disabled:opacity-50"
          >
            Remover bloqueio
          </button>
        )}
      </Modal>
    );
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Bloquear horário">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const { diaInteiro, horaInicio, horaFim, ...resto } = form;
          enviar(
            "POST",
            diaInteiro ? resto : { ...resto, horaInicio, horaFim },
            "Horário bloqueado!",
          );
        }}
        className="space-y-4"
      >
        <Field label="Motivo" htmlFor="motivo">
          <input
            id="motivo"
            className={inputClass}
            value={form.motivo || ""}
            onChange={(e) => set({ motivo: e.target.value })}
            placeholder="Folga, feriado..."
          />
        </Field>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="De" htmlFor="bloqDe">
            <DatePicker
              id="bloqDe"
              value={form.dataInicio}
              onChange={(v) =>
                set({
                  dataInicio: v,
                  dataFim: form.dataFim < v ? v : form.dataFim,
                })
              }
            />
          </Field>
          <Field label="Até" htmlFor="bloqAte">
            <DatePicker
              id="bloqAte"
              value={form.dataFim}
              min={form.dataInicio}
              onChange={(v) => set({ dataFim: v })}
            />
          </Field>
        </div>
        <label className="flex items-center text-sm text-gray-700">
          <input
            type="checkbox"
            checked={form.diaInteiro ?? true}
            onChange={(e) => set({ diaInteiro: e.target.checked })}
            className="h-4 w-4 text-blue-600 border-gray-300 rounded"
          />
          <span className="ml-2">Dia inteiro</span>
        </label>
        {!form.diaInteiro && (
          <div className="grid grid-cols-2 gap-4">
            <Field label="Das" htmlFor="bloqHoraIni">
              <input
                id="bloqHoraIni"
                type="time"
                required
                className={inputClass}
                value={form.horaInicio || ""}
                onChange={(e) => set({ horaInicio: e.target.value })}
              />
            </Field>
            <Field label="Às" htmlFor="bloqHoraFim">
              <input
                id="bloqHoraFim"
                type="time"
                required
                className={inputClass}
                value={form.horaFim || ""}
                onChange={(e) => set({ horaFim: e.target.value })}
              />
            </Field>
          </div>
        )}
        <FormButtons onCancel={onClose} saving={saving} label="Bloquear" />
      </form>
    </Modal>
  );
}
