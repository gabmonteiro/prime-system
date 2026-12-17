import mongoose from "mongoose";
import { formatPhone, normalizePhone } from "../libs/phone.js";

export function normalizeName(nome) {
  return String(nome || "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

const ClienteSchema = new mongoose.Schema(
  {
    nome: { type: String, required: [true, "Nome é obrigatório"], trim: true },
    // Nome normalizado (sem acento, minúsculo) para busca e para evitar duplicados
    nomeNormalizado: { type: String, index: true },
    telefone: { type: String, trim: true },
    // Só os números: único entre os clientes que têm telefone (ver índice abaixo)
    telefoneNormalizado: { type: String },
    // Endereço de busca do veículo
    endereco: { type: String, trim: true },
    obs: { type: String, trim: true },
  },
  { timestamps: true },
);

ClienteSchema.pre("validate", function (next) {
  this.nomeNormalizado = normalizeName(this.nome);
  this.telefone = formatPhone(this.telefone);
  this.telefoneNormalizado = normalizePhone(this.telefone);
  next();
});

// Parcial: clientes sem telefone não conflitam entre si
ClienteSchema.index(
  { telefoneNormalizado: 1 },
  {
    unique: true,
    partialFilterExpression: { telefoneNormalizado: { $type: "string" } },
  },
);

export default mongoose.models.Cliente ||
  mongoose.model("Cliente", ClienteSchema);
