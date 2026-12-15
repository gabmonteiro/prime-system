"use client";
import { useState } from "react";
import { inputClass } from "./Field";
import {
  formatPhone,
  isPhoneValid,
  maskPhone,
  phoneProblem,
} from "../../libs/phone";

/**
 * Campo de celular: formata ao digitar, normaliza o que for colado (inclusive do
 * WhatsApp, sem o 9) e, ao sair do campo, avisa se o número estiver incompleto.
 */
export default function PhoneInput({
  value,
  onChange,
  className = "",
  ...props
}) {
  const [focado, setFocado] = useState(false);
  const problema = focado ? null : phoneProblem(value);

  return (
    <div className={className}>
      <input
        type="tel"
        placeholder="(51)99999-9999"
        {...props}
        value={value || ""}
        className={`${inputClass} ${problema ? "!border-amber-500" : ""}`}
        aria-invalid={Boolean(problema)}
        onChange={(e) => onChange(maskPhone(e.target.value, value))}
        onPaste={(e) => {
          const colado = e.clipboardData.getData("text");
          if (isPhoneValid(colado)) {
            e.preventDefault();
            onChange(formatPhone(colado));
          }
        }}
        onFocus={() => setFocado(true)}
        onBlur={() => {
          setFocado(false);
          const formatado = formatPhone(value);
          if (formatado !== value) onChange(formatado);
        }}
      />
      {problema && (
        <p role="alert" className="text-xs mt-1 text-amber-700">
          {problema.mensagem}
          {problema.sugestao ? ": " : "."}
          {problema.sugestao && (
            <button
              type="button"
              onClick={() => onChange(problema.sugestao)}
              className="font-medium text-blue-600 underline"
            >
              usar {problema.sugestao}
            </button>
          )}
        </p>
      )}
    </div>
  );
}
