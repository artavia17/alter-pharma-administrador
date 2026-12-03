import { useState, useCallback, useMemo } from "react";
import PageBreadcrumb from "../../../components/common/PageBreadCrumb";
import PageMeta from "../../../components/common/PageMeta";
import Button from "../../../components/ui/button/Button";
import Input from "../../../components/form/input/InputField";
import Label from "../../../components/form/Label";
import Alert from "../../../components/ui/alert/Alert";
import {
  Table, TableBody, TableCell, TableHeader, TableRow,
} from "../../../components/ui/table";
import { getReversedInRestockReport } from "../../../services/protected/reports.services";
import * as XLSX from "xlsx";

interface ReversedRedemption {
  id: number;
  pharmacy: string | null;
  sub_pharmacy: string | null;
  patient: { id: number; full_name: string; identification_number: string } | null;
  product: string | null;
  dose: string | null;
  quantity_received: number;
  redemption_date: string;
  reversed_at: string;
  month: string;
}

interface MonthGroup {
  month: string;
  total_reversed: number;
  total_quantity: number;
  redemptions: ReversedRedemption[];
}

const formatDate = (dateString: string) => {
  const d = new Date(dateString);
  return d.toLocaleDateString("es-ES", { year: "numeric", month: "short", day: "numeric" });
};

export default function CanjesReversadosEnRestockPage() {
  const [groups, setGroups] = useState<MonthGroup[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [hasSearched, setHasSearched] = useState(false);

  const [filterMonth, setFilterMonth] = useState("");
  const [search, setSearch] = useState("");

  const loadReport = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage("");
    try {
      const params: { month?: string } = {};
      if (filterMonth) params.month = filterMonth;
      const res = await getReversedInRestockReport(params);
      if (res.status === 200) {
        setGroups(res.data ?? []);
        setHasSearched(true);
        setSearch("");
      }
    } catch (err: any) {
      setErrorMessage(err.response?.data?.message || "Ocurrió un error al obtener el reporte");
      setGroups([]);
    } finally {
      setIsLoading(false);
    }
  }, [filterMonth]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    loadReport();
  };

  const resetFilters = () => {
    setFilterMonth("");
    setSearch("");
    setGroups([]);
    setHasSearched(false);
    setErrorMessage("");
  };

  // Flatten all redemptions for search and export
  const allRedemptions = useMemo(() => groups.flatMap((g) => g.redemptions), [groups]);

  const filteredRedemptions = useMemo(() => {
    if (!search.trim()) return allRedemptions;
    const term = search.toLowerCase();
    return allRedemptions.filter((r) =>
      r.pharmacy?.toLowerCase().includes(term) ||
      r.sub_pharmacy?.toLowerCase().includes(term) ||
      r.patient?.full_name.toLowerCase().includes(term) ||
      r.patient?.identification_number.toLowerCase().includes(term) ||
      r.product?.toLowerCase().includes(term)
    );
  }, [allRedemptions, search]);

  // Re-group filtered results by month
  const filteredGroups = useMemo(() => {
    const map = new Map<string, MonthGroup>();
    for (const r of filteredRedemptions) {
      if (!map.has(r.month)) {
        map.set(r.month, { month: r.month, total_reversed: 0, total_quantity: 0, redemptions: [] });
      }
      const g = map.get(r.month)!;
      g.redemptions.push(r);
      g.total_reversed++;
      g.total_quantity += r.quantity_received;
    }
    return Array.from(map.values()).sort((a, b) => b.month.localeCompare(a.month));
  }, [filteredRedemptions]);

  const totalReversed = useMemo(() => filteredGroups.reduce((s, g) => s + g.total_reversed, 0), [filteredGroups]);

  const handleExport = async () => {
    setIsExporting(true);
    try {
      const rows = filteredRedemptions.map((r) => ({
        "Mes":              r.month,
        "ID Canje":         r.id,
        "Farmacia":         r.pharmacy ?? "",
        "Sucursal":         r.sub_pharmacy ?? "",
        "Paciente":         r.patient?.full_name ?? "",
        "Cédula":           r.patient?.identification_number ?? "",
        "Producto":         r.product ?? "",
        "Presentación":     r.dose ?? "",
        "Cantidad":         r.quantity_received,
        "Fecha Canje":      formatDate(r.redemption_date),
        "Fecha Reversión":  formatDate(r.reversed_at),
      }));
      const ws = XLSX.utils.json_to_sheet(rows);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Reversados en Restock");
      ws["!cols"] = [
        { wch: 10 }, { wch: 10 }, { wch: 28 }, { wch: 28 }, { wch: 28 },
        { wch: 14 }, { wch: 24 }, { wch: 16 }, { wch: 10 }, { wch: 14 }, { wch: 16 },
      ];
      XLSX.writeFile(wb, `CanjesReversadosEnRestock_${new Date().toISOString().split("T")[0]}.xlsx`);
    } catch {
      setErrorMessage("Error al exportar el reporte");
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <>
      <PageMeta title="Canjes Reversados en Restock | Alter Pharma" description="Canjes reversados incluidos en órdenes de reabastecimiento" />
      <div className="flex flex-col gap-6">
        <PageBreadcrumb pageTitle="Canjes Reversados en Restock" />

        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <h2 className="text-2xl font-semibold text-gray-800 dark:text-white/90">Canjes Reversados en Restock</h2>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Canjes que fueron reversados pero quedaron incluidos en una orden de reabastecimiento, agrupados por mes.
            </p>
          </div>
          {hasSearched && filteredRedemptions.length > 0 && (
            <Button onClick={handleExport} size="md" variant="outline" disabled={isExporting}>
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5 mr-2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" />
              </svg>
              {isExporting ? "Exportando..." : "Exportar a Excel"}
            </Button>
          )}
        </div>

        {/* Filtros */}
        <div className="rounded-xl border border-gray-200 bg-white p-6 dark:border-white/[0.05] dark:bg-white/[0.03]">
          {errorMessage && (
            <div className="mb-4">
              <Alert variant="error" title="Error" message={errorMessage} />
            </div>
          )}
          <form onSubmit={handleSearch}>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label>Mes (opcional)</Label>
                <input
                  type="month"
                  className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm text-gray-700 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300"
                  value={filterMonth}
                  onChange={(e) => setFilterMonth(e.target.value)}
                />
              </div>
            </div>
            <div className="flex items-center gap-3 mt-4">
              <Button type="submit" disabled={isLoading}>
                {isLoading ? "Buscando..." : "Buscar"}
              </Button>
              <Button type="button" variant="outline" onClick={resetFilters}>
                Limpiar
              </Button>
              {hasSearched && (
                <span className="text-sm text-gray-500 dark:text-gray-400">
                  {totalReversed} canje{totalReversed !== 1 ? "s" : ""} en {filteredGroups.length} mes{filteredGroups.length !== 1 ? "es" : ""}
                </span>
              )}
            </div>
          </form>
        </div>

        {/* Buscador */}
        {hasSearched && (
          <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-white/[0.05] dark:bg-white/[0.03]">
            <Input
              type="text"
              placeholder="Buscar por farmacia, paciente, cédula o producto..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        )}

        {/* Resultados por mes */}
        {hasSearched && !isLoading && (
          filteredGroups.length === 0 ? (
            <div className="rounded-xl border border-gray-200 bg-white p-12 text-center dark:border-white/[0.05] dark:bg-white/[0.03]">
              <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <h3 className="mt-2 text-sm font-medium text-gray-900 dark:text-white/90">Sin resultados</h3>
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                {search ? "No hay coincidencias con tu búsqueda." : "No se encontraron canjes reversados en restock para el período seleccionado."}
              </p>
            </div>
          ) : (
            filteredGroups.map((group) => (
              <div key={group.month} className="overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-white/[0.05] dark:bg-white/[0.03]">
                {/* Header del mes */}
                <div className="flex items-center justify-between border-b border-gray-100 bg-gray-50 px-5 py-3 dark:border-white/[0.05] dark:bg-white/[0.02]">
                  <div className="flex items-center gap-4">
                    <span className="font-semibold text-gray-800 dark:text-white/90">{group.month}</span>
                    <span className="inline-flex items-center rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-medium text-red-800 dark:bg-red-900/30 dark:text-red-400">
                      {group.total_reversed} canje{group.total_reversed !== 1 ? "s" : ""} reversado{group.total_reversed !== 1 ? "s" : ""}
                    </span>
                    <span className="text-sm text-gray-500 dark:text-gray-400">
                      {group.total_quantity} unidad{group.total_quantity !== 1 ? "es" : ""} incluidas en restock
                    </span>
                  </div>
                </div>

                <div className="max-w-full overflow-x-auto">
                  <Table>
                    <TableHeader className="border-b border-gray-100 dark:border-white/[0.05]">
                      <TableRow>
                        <TableCell isHeader className="px-5 py-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400">ID</TableCell>
                        <TableCell isHeader className="px-5 py-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400">Farmacia / Sucursal</TableCell>
                        <TableCell isHeader className="px-5 py-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400">Paciente</TableCell>
                        <TableCell isHeader className="px-5 py-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400">Producto</TableCell>
                        <TableCell isHeader className="px-5 py-3 font-medium text-gray-500 text-center text-theme-xs dark:text-gray-400">Cantidad</TableCell>
                        <TableCell isHeader className="px-5 py-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400">Fecha Canje</TableCell>
                        <TableCell isHeader className="px-5 py-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400">Fecha Reversión</TableCell>
                      </TableRow>
                    </TableHeader>
                    <TableBody className="divide-y divide-gray-100 dark:divide-white/[0.05]">
                      {group.redemptions.map((r) => (
                        <TableRow key={r.id}>
                          <TableCell className="px-5 py-4 text-gray-500 text-theme-sm dark:text-gray-400">#{r.id}</TableCell>
                          <TableCell className="px-5 py-4 text-start">
                            <span className="block font-medium text-gray-800 text-theme-sm dark:text-white/90">{r.pharmacy ?? "—"}</span>
                            {r.sub_pharmacy && <span className="block text-xs text-gray-500 dark:text-gray-400">{r.sub_pharmacy}</span>}
                          </TableCell>
                          <TableCell className="px-5 py-4 text-start">
                            <span className="block font-medium text-gray-800 text-theme-sm dark:text-white/90">{r.patient?.full_name ?? "—"}</span>
                            {r.patient && <span className="block text-xs text-gray-500 dark:text-gray-400">{r.patient.identification_number}</span>}
                          </TableCell>
                          <TableCell className="px-5 py-4 text-start">
                            <span className="block font-medium text-gray-800 text-theme-sm dark:text-white/90">{r.product ?? "—"}</span>
                            {r.dose && <span className="block text-xs text-gray-500 dark:text-gray-400">{r.dose}</span>}
                          </TableCell>
                          <TableCell className="px-5 py-4 text-center text-gray-700 text-theme-sm dark:text-gray-300">{r.quantity_received}</TableCell>
                          <TableCell className="px-5 py-4 text-gray-500 text-theme-sm dark:text-gray-400 whitespace-nowrap">{formatDate(r.redemption_date)}</TableCell>
                          <TableCell className="px-5 py-4 text-theme-sm whitespace-nowrap">
                            <span className="text-red-600 dark:text-red-400">{formatDate(r.reversed_at)}</span>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </div>
            ))
          )
        )}

        {isLoading && (
          <div className="py-12 text-center">
            <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-current border-r-transparent" role="status" />
          </div>
        )}
      </div>
    </>
  );
}
