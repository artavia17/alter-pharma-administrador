import { useState, useEffect } from "react";
import PageBreadcrumb from "../../../components/common/PageBreadCrumb";
import PageMeta from "../../../components/common/PageMeta";
import Button from "../../../components/ui/button/Button";
import Label from "../../../components/form/Label";
import Input from "../../../components/form/input/InputField";
import Alert from "../../../components/ui/alert/Alert";
import api from "../../../services/api";

interface DayRow {
  fecha: string;
  cantidad: number;
}

interface NewRecordRow {
  fecha: string;
  total: number;
  correctos: number;
  incorrectos: number;
}

interface HealthReport {
  filters: { start_date: string; end_date: string };
  totals: {
    expirados_incorrectos: number;
    disponibles_fecha_incorrecta: number;
  };
  expirados_incorrectos_por_dia: DayRow[];
  disponibles_fecha_incorrecta_por_dia: DayRow[];
  nuevos_registros_por_dia: NewRecordRow[];
}

const formatDate = (d: string) =>
  new Date(d + "T00:00:00").toLocaleDateString("es-ES", {
    day: "2-digit", month: "short", year: "numeric",
  });

export default function IntegridadComprasPage() {
  const today = new Date().toISOString().split("T")[0];
  const thirtyDaysAgo = new Date(Date.now() - 30 * 86400000).toISOString().split("T")[0];

  const [startDate, setStartDate] = useState(thirtyDaysAgo);
  const [endDate, setEndDate] = useState(today);
  const [report, setReport] = useState<HealthReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({ start_date: startDate, end_date: endDate });
      const res = await api.get(`/administrator/reports/redemptions/health?${params}`);
      setReport(res.data.data);
    } catch (e: any) {
      setError(e?.response?.data?.message || "Error al cargar el reporte");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const allGood =
    report &&
    report.totals.expirados_incorrectos === 0 &&
    report.totals.disponibles_fecha_incorrecta === 0;

  return (
    <>
      <PageMeta title="Integridad de Compras" description="Monitoreo de compras expiradas incorrectamente" />
      <PageBreadcrumb pageTitle="Integridad de Compras" />

      {/* Filters */}
      <div className="mb-6 flex flex-wrap items-end gap-4 rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03]">
        <div>
          <Label>Desde</Label>
          <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
        </div>
        <div>
          <Label>Hasta</Label>
          <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
        </div>
        <Button size="sm" onClick={load} disabled={loading}>
          {loading ? "Cargando..." : "Consultar"}
        </Button>
      </div>

      {error && (
        <div className="mb-6">
          <Alert variant="error" title="Error" message={error} />
        </div>
      )}

      {report && (
        <>
          {/* Status banner */}
          <div className={`mb-6 rounded-2xl p-5 ${allGood ? "bg-success-50 border border-success-200 dark:bg-success-500/10 dark:border-success-800" : "bg-error-50 border border-error-200 dark:bg-error-500/10 dark:border-error-800"}`}>
            <p className={`text-lg font-semibold ${allGood ? "text-success-700 dark:text-success-400" : "text-error-700 dark:text-error-400"}`}>
              {allGood
                ? "✓ Todo correcto — no hay compras con fecha de expiración incorrecta"
                : "⚠ Se detectaron compras con problemas de expiración"}
            </p>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Período: {formatDate(report.filters.start_date)} — {formatDate(report.filters.end_date)}
            </p>
          </div>

          {/* Totals */}
          <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03]">
              <p className="text-sm text-gray-500 dark:text-gray-400">Expirados incorrectamente (actualmente)</p>
              <p className={`mt-1 text-3xl font-semibold ${report.totals.expirados_incorrectos === 0 ? "text-success-600 dark:text-success-400" : "text-error-600 dark:text-error-400"}`}>
                {report.totals.expirados_incorrectos}
              </p>
              <p className="mt-1 text-xs text-gray-400">Compras expiradas que aún tienen vigencia de 1 año</p>
            </div>
            <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03]">
              <p className="text-sm text-gray-500 dark:text-gray-400">Disponibles con fecha incorrecta (actualmente)</p>
              <p className={`mt-1 text-3xl font-semibold ${report.totals.disponibles_fecha_incorrecta === 0 ? "text-success-600 dark:text-success-400" : "text-error-600 dark:text-error-400"}`}>
                {report.totals.disponibles_fecha_incorrecta}
              </p>
              <p className="mt-1 text-xs text-gray-400">Disponibles con expiration_date menor al año correcto</p>
            </div>
          </div>

          {/* New records per day */}
          <div className="mb-6 rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03]">
            <h3 className="mb-4 text-base font-semibold text-gray-800 dark:text-white/90">
              Compras nuevas por día — vigencia (debe ser siempre 365 días)
            </h3>
            {report.nuevos_registros_por_dia.length === 0 ? (
              <p className="text-sm text-gray-500">No hay compras nuevas en el período seleccionado</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-800">
                      <th className="pb-3 text-left font-medium text-gray-500 dark:text-gray-400">Fecha</th>
                      <th className="pb-3 text-right font-medium text-gray-500 dark:text-gray-400">Total</th>
                      <th className="pb-3 text-right font-medium text-gray-500 dark:text-gray-400">Con 365 días ✓</th>
                      <th className="pb-3 text-right font-medium text-gray-500 dark:text-gray-400">Con fecha incorrecta</th>
                    </tr>
                  </thead>
                  <tbody>
                    {report.nuevos_registros_por_dia.map((row) => (
                      <tr key={row.fecha} className="border-b border-gray-100 dark:border-gray-800">
                        <td className="py-3 text-gray-700 dark:text-gray-300">{formatDate(row.fecha)}</td>
                        <td className="py-3 text-right text-gray-700 dark:text-gray-300">{row.total}</td>
                        <td className="py-3 text-right text-success-600 dark:text-success-400">{row.correctos}</td>
                        <td className="py-3 text-right">
                          {row.incorrectos > 0 ? (
                            <span className="font-semibold text-error-600 dark:text-error-400">{row.incorrectos}</span>
                          ) : (
                            <span className="text-gray-400">0</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Incorrectly expired per day */}
          {report.expirados_incorrectos_por_dia.length > 0 && (
            <div className="mb-6 rounded-2xl border border-error-200 bg-white p-5 dark:border-error-800 dark:bg-white/[0.03]">
              <h3 className="mb-4 text-base font-semibold text-error-700 dark:text-error-400">
                Compras expiradas incorrectamente por día (en el período)
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-800">
                      <th className="pb-3 text-left font-medium text-gray-500 dark:text-gray-400">Fecha</th>
                      <th className="pb-3 text-right font-medium text-gray-500 dark:text-gray-400">Cantidad</th>
                    </tr>
                  </thead>
                  <tbody>
                    {report.expirados_incorrectos_por_dia.map((row) => (
                      <tr key={row.fecha} className="border-b border-gray-100 dark:border-gray-800">
                        <td className="py-3 text-gray-700 dark:text-gray-300">{formatDate(row.fecha)}</td>
                        <td className="py-3 text-right font-semibold text-error-600 dark:text-error-400">{row.cantidad}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </>
  );
}
