import { StatusBadge, WooAutoHeader } from "@/components/auto/auto-ui";

const DAYS = ["Seg", "Ter", "Qua", "Qui", "Sex"];
const HOURS = ["09:00", "10:00", "11:00", "14:00", "15:00"];
const BOOKINGS: Record<string, string> = {
  "09:00-Ter": "Carlos — Visita",
  "11:00-Qua": "Test-drive Corolla",
  "14:00-Sex": "Mariana — Entrega",
};

export default function WooAutoAgendaPage() {
  return (
    <div>
      <WooAutoHeader
        title="Agenda"
        subtitle="UI06 — Visita e test-drive sem dupla reserva (exclusion constraint Postgres + hold TTL 5 min). Independe de crédito."
      />
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
        <table className="w-full min-w-[640px] border-separate border-spacing-2 text-xs">
          <thead>
            <tr>
              <th className="w-16 text-left text-slate-500">Hora</th>
              {DAYS.map((day) => (
                <th key={day} className="text-left font-semibold text-[#0c1f33]">
                  {day}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {HOURS.map((hour) => (
              <tr key={hour}>
                <td className="font-medium text-slate-500">{hour}</td>
                {DAYS.map((day) => {
                  const key = `${hour}-${day}`;
                  const booking = BOOKINGS[key];
                  return (
                    <td
                      key={key}
                      className={`h-12 rounded-lg border px-2.5 align-middle ${
                        booking
                          ? "border-teal-300 bg-teal-50 font-semibold text-teal-900"
                          : "border-slate-100 bg-slate-50 text-slate-400"
                      }`}
                    >
                      {booking ?? "Livre"}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-4">
        <StatusBadge
          label="Regra AC17: Agendamento independe de análise ou aprovação de crédito"
          tone="teal"
        />
      </div>
    </div>
  );
}
