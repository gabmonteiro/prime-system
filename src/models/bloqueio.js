import mongoose from "mongoose";

// Folga, feriado ou horário sem atendimento na agenda. Sem horas = dia inteiro.
const BloqueioSchema = new mongoose.Schema(
  {
    dataInicio: { type: Date, required: true },
    dataFim: { type: Date, required: true },
    horaInicio: { type: String },
    horaFim: { type: String },
    motivo: { type: String, trim: true },
  },
  { timestamps: true },
);

BloqueioSchema.index({ dataInicio: 1, dataFim: 1 });

export default mongoose.models.Bloqueio ||
  mongoose.model("Bloqueio", BloqueioSchema);
