/**
 * Telefone só com números (DDD + número), para comparar e evitar duplicados:
 * "(51) 99999-9999", "051 99999-9999" e "+55 51 99999-9999" => "51999999999".
 * Números de outros países (com "+") mantêm o "+". Vazio => undefined.
 */
export function normalizePhone(telefone) {
  const texto = String(telefone || "").trim();
  let digitos = texto.replace(/\D/g, "");
  if (!digitos) return undefined;
  if (texto.startsWith("+") && !digitos.startsWith("55")) return `+${digitos}`;
  digitos = digitos.replace(/^0+/, "");
  if (digitos.length >= 12 && digitos.startsWith("55")) {
    digitos = digitos.slice(2).replace(/^0+/, "");
  }
  return digitos || undefined;
}

/** Telefone completo: DDD + 8 ou 9 dígitos, ou internacional com "+". */
export function isPhoneValid(telefone) {
  const n = normalizePhone(telefone);
  return /^\d{10,11}$/.test(n || "") || /^\+\d{8,15}$/.test(n || "");
}
