import { LIMA_DISTRICTS, PRODUCT_CATEGORIES } from '@cuanto/shared';

export const dynamic = 'force-dynamic';

export default function ExportPage() {
  const thisMonth = new Date();
  const monthOptions: { value: string; label: string }[] = [];
  for (let i = 0; i < 12; i++) {
    const d = new Date(thisMonth.getFullYear(), thisMonth.getMonth() - i, 1);
    const value = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    monthOptions.push({
      value,
      label: d.toLocaleDateString('es-PE', { month: 'long', year: 'numeric' }),
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <header>
        <h1 className="text-3xl font-bold">Exportar reportes</h1>
        <p className="text-ink-muted">
          Descarga CSV con todos los reportes verificados del periodo seleccionado. Útil para
          generar el reporte mensual público o vender data B2B.
        </p>
      </header>

      <form action="/api/admin/export" method="get" className="card flex flex-col gap-3">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <label className="flex flex-col gap-1">
            <span className="text-xs uppercase text-ink-muted">Mes</span>
            <select name="month" className="input h-9" required>
              {monthOptions.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-xs uppercase text-ink-muted">Categoría (opcional)</span>
            <select name="category" className="input h-9">
              <option value="">Todas</option>
              {PRODUCT_CATEGORIES.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.label_es}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-xs uppercase text-ink-muted">Distrito (opcional)</span>
            <select name="district" className="input h-9">
              <option value="">Todos</option>
              {LIMA_DISTRICTS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </label>
        </div>
        <button type="submit" className="btn btn-primary self-start">
          ⬇️ Descargar CSV
        </button>
      </form>
    </div>
  );
}
