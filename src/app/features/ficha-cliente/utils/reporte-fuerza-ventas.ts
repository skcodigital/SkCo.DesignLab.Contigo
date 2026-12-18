/**
 * «Reporte de fuerza de ventas» del Multifund: el mismo reporte que genera Contigo hoy en PDF (Reporte Fondo de
 * Pensiones Voluntarias Skandia Multifund), armado como documento HTML con datos ficticios. Se abre en el visor
 * de la pestaña Detalles (modal tipo visor de PDF) y desde ahí se descarga o imprime.
 */

export interface FilaReporte {
  readonly etiqueta: string;
  readonly valor: string;
}

export interface PortafolioReporte {
  readonly nombre: string;
  readonly participacion: string;
  readonly unidades: string;
  readonly valorUnidad: string;
  readonly saldo: string;
  readonly disponible: boolean;
}

export interface MovimientoReporte {
  readonly fecha: string;
  readonly tipo: string;
  readonly neto: string;
  readonly bruto: string;
}

export interface DatosReporteFuerzaVentas {
  readonly fechaGeneracion: string;
  readonly fechaConsulta: string;
  readonly cliente: readonly FilaReporte[];
  readonly planner: readonly FilaReporte[];
  readonly contrato: readonly FilaReporte[];
  readonly distribucion: readonly { readonly fondo: string; readonly porcentaje: string }[];
  /** Rentabilidad E.A. a 1, 3, 6 y 12 meses. */
  readonly rentabilidad: readonly string[];
  readonly rentabilidadInicio: string;
  readonly portafolios: readonly PortafolioReporte[];
  readonly movimientos: readonly MovimientoReporte[];
  /** URL absoluta del logo (el documento se abre desde un blob, sin base). */
  readonly logo: string;
}

export const TITULO_REPORTE_FV = 'Reporte Fondo de Pensiones Voluntarias Skandia Multifund';

const NOTA_LEGAL =
  'Las rentabilidades netas reportadas para los portafolios de Fondo de Pensiones Voluntarias Skandia Multifund son obtenidas mediante la aplicación del flujo de caja y expresadas en términos efectivos anuales, de acuerdo con lo estipulado por la Superintendencia Financiera de Colombia. Las rentabilidades de los portafolios están expresadas en pesos, de acuerdo a disposición de la Superintendencia Financiera de Colombia. La rentabilidad obtenida no es indicativa de futuros resultados. Si bien la rentabilidad puede ser una herramienta útil para la elección de un portafolio, también deben tenerse en cuenta otros factores tales como la política de inversión y el perfil del riesgo del mismo. *La información contenida en este reporte es válida única y exclusivamente en la Fecha de Consulta de la Información.';

/** Escapa el texto antes de ponerlo en el HTML. */
const e = (t: string): string =>
  t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const tablaDatos = (titulo: string, filas: readonly FilaReporte[]): string => `
  <section><h2>${e(titulo)}</h2>
    <table class="datos">${filas.map((f) => `<tr><th scope="row">${e(f.etiqueta)}</th><td>${e(f.valor)}</td></tr>`).join('')}</table>
  </section>`;

const tabla = (titulo: string, cabecera: readonly string[], filas: readonly (readonly string[])[]): string => `
  <section><h2>${e(titulo)}</h2>
    <table class="grilla"><thead><tr>${cabecera.map((c) => `<th scope="col">${e(c)}</th>`).join('')}</tr></thead>
      <tbody>${filas.map((f) => `<tr>${f.map((c) => `<td>${e(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>
  </section>`;

/** Documento HTML completo del reporte. */
export function reporteFuerzaVentasHtml(d: DatosReporteFuerzaVentas): string {
  return `<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8"><title>${e(TITULO_REPORTE_FV)}</title>
<style>
  @page { size: letter; margin: 14mm; }
  * { box-sizing: border-box; }
  body { margin: 0; background: #f2f2f2; color: #333; font: 12px/1.35 "Open Sans", Arial, sans-serif; }
  .hoja { max-width: 820px; margin: 24px auto; padding: 32px 40px; background: #fff; }
  .acciones { max-width: 820px; margin: 16px auto 0; display: flex; justify-content: flex-end; }
  .acciones button { border: 0; border-radius: 999px; padding: 10px 20px; background: #00c73d; color: #fff; font: 700 14px Montserrat, Arial, sans-serif; cursor: pointer; }
  .cab { display: flex; align-items: center; justify-content: space-between; }
  .cab img { height: 34px; }
  .cab b { font-size: 15px; color: #555; }
  .titulo { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 4px 16px; margin: 36px 0 20px; }
  .titulo h1 { margin: 0; font: 600 17px Montserrat, Arial, sans-serif; color: #333; }
  .titulo p { margin: 0; text-align: right; font-size: 11px; color: #555; }
  section { margin-bottom: 18px; break-inside: avoid; }
  h2 { margin: 0; padding: 4px 10px; background: #3c3c3c; color: #fff; font: 600 13px Montserrat, Arial, sans-serif; }
  table { width: 100%; border-collapse: collapse; }
  .datos th, .datos td { padding: 2px 10px; border-bottom: 2px solid #fff; background: #f2f2f2; text-align: left; vertical-align: top; }
  .datos th { width: 50%; font-weight: 600; }
  .datos td { color: #555; }
  .grilla th { padding: 3px 8px; border: 2px solid #fff; background: #777; color: #fff; font-weight: 600; }
  .grilla td { padding: 3px 8px; border: 2px solid #fff; background: #f2f2f2; text-align: center; color: #555; }
  .no { color: #c62828; font-weight: 600; }
  .nota { margin: 8px 0 0; font-size: 9px; line-height: 1.6; color: #555; text-align: justify; }
  .pie { margin-top: 28px; padding-top: 10px; border-top: 2px solid #00a651; text-align: right; font-size: 10px; color: #555; }
  @media print {
    body { background: #fff; }
    .acciones { display: none; }
    .hoja { margin: 0; padding: 0; max-width: none; }
    h2, .grilla th, .datos th, .datos td, .grilla td { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  }
</style></head>
<body>
  <div class="acciones"><button type="button" onclick="window.print()">Descargar PDF</button></div>
  <main class="hoja">
    <header class="cab"><img src="${e(d.logo)}" alt="Skandia"><b>Skandia Pensiones y Cesantías S.A.</b></header>
    <div class="titulo"><h1>${e(TITULO_REPORTE_FV)}</h1>
      <p>Fecha de Generación del Reporte ${e(d.fechaGeneracion)}<br>Fecha de Consulta de Información ${e(d.fechaConsulta)}*</p></div>
    ${tablaDatos('Información Básica del Cliente', d.cliente)}
    ${tablaDatos('Información Financial Planner', d.planner)}
    ${tablaDatos('Información Contrato', d.contrato)}
    ${tabla('Distribución para Futuros Aportes', ['Fondo', 'Porcentaje'], d.distribucion.map((x) => [x.fondo, x.porcentaje]))}
    ${tabla('Rentabilidad Efectiva Anual (E.A) del Contrato', ['1 mes', '3 meses', '6 meses', '12 meses'], [d.rentabilidad])}
    ${tabla('Rentabilidad Efectiva Anual (E.A) Actual del Contrato, desde su inicio.', ['Desde el inicio'], [[d.rentabilidadInicio]])}
    ${tabla('Composición Actual de Inversiones', ['', 'Portafolio', 'Participación'], d.portafolios.map((p, i) => [String(i + 1), p.nombre, p.participacion]))}
    <section><table class="grilla"><thead><tr><th scope="col">Portafolio</th><th scope="col">Nro. de Unidades</th><th scope="col">Valor de Unidad</th><th scope="col">Saldo Actual</th><th scope="col">Disponible</th></tr></thead>
      <tbody>${d.portafolios
        .map(
          (p, i) =>
            `<tr><td>${i + 1}</td><td>${e(p.unidades)}</td><td>${e(p.valorUnidad)}</td><td>${e(p.saldo)}</td><td${p.disponible ? '' : ' class="no"'}>${p.disponible ? 'Sí' : 'No'}</td></tr>`,
        )
        .join('')}</tbody></table></section>
    ${tabla('Últimos 5 movimientos', ['Fecha de Proceso', 'Tipo de Transacción', 'Valor Neto', 'Valor Bruto'], d.movimientos.slice(0, 5).map((m) => [m.fecha, m.tipo, m.neto, m.bruto]))}
    <p class="nota">${e(NOTA_LEGAL)}</p>
    <footer class="pie">Skandia Pensiones y Cesantías S.A. · Documento de ejemplo con datos ficticios</footer>
  </main>
</body></html>`;
}

/** Lista de etiqueta y valor del diseño nuevo («Nombre:  Óscar…»). */
const listaNueva = (titulo: string, filas: readonly FilaReporte[]): string => `
  <section><h2>${e(titulo)}</h2>
    <dl class="lista">${filas.map((f) => `<dt>${e(f.etiqueta)}:</dt><dd>${e(f.valor)}</dd>`).join('')}</dl>
  </section>`;

const tablaNueva = (titulo: string, cabecera: readonly string[], filas: readonly (readonly string[])[]): string => `
  <section>${titulo ? `<h2>${e(titulo)}</h2>` : ''}
    <table><thead><tr>${cabecera.map((c) => `<th scope="col">${e(c)}</th>`).join('')}</tr></thead>
      <tbody>${filas.map((f) => `<tr>${f.map((c) => `<td>${e(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>
  </section>`;

/**
 * El mismo reporte, con la misma información, secciones y títulos, pero con el diseño nuevo de los documentos de
 * Skandia (el del estado de póliza de Crea Ahorro): barra verde a la izquierda, títulos
 * verdes, tablas claras con filas alternas y los portafolios no disponibles con el triángulo amarillo.
 */
export function reporteFuerzaVentasNuevoHtml(d: DatosReporteFuerzaVentas): string {
  return `<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8"><title>${e(TITULO_REPORTE_FV)}</title>
<link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@400;500;600;700&display=swap" rel="stylesheet">
<style>
  @page { size: letter; margin: 0; }
  * { box-sizing: border-box; }
  body { margin: 0; background: #f2f2f2; color: #1a1a1a; font: 14px/1.45 Montserrat, Arial, sans-serif; }
  .hoja { position: relative; overflow: hidden; max-width: 820px; margin: 24px auto; padding: 56px 64px 40px 88px; background: #fff; }
  .hoja::before { content: ''; position: absolute; inset: 0 auto 0 0; width: 18px; background: linear-gradient(#a6e22e 0 120px, #00c73d 120px); }
  .deco { position: absolute; top: -46px; right: -46px; width: 130px; height: 130px; border-radius: 18px; background: #00c73d; transform: rotate(45deg); }
  .deco-punto { position: absolute; top: 96px; right: 72px; width: 26px; height: 26px; border-radius: 50%; background: #00c73d; }
  .cab { display: flex; align-items: center; justify-content: space-between; gap: 16px; margin-right: 56px; }
  .cab img { height: 30px; }
  .titulo { margin: 32px 0 0; font-size: 18px; font-weight: 600; }
  .fechas { margin: 6px 0 0; font-size: 12px; color: #555; }
  section { margin-top: 32px; break-inside: avoid; }
  h2 { margin: 0 0 16px; color: #00c73d; font-size: 20px; font-weight: 600; break-after: avoid; }
  .lista { display: grid; grid-template-columns: 260px 1fr; gap: 12px 16px; margin: 0; }
  .lista dt { font-weight: 600; }
  .lista dd { margin: 0; color: #333; }
  table { width: 100%; table-layout: fixed; border-collapse: collapse; border: 1px solid #e3e3e3; }
  th { padding: 12px 10px; background: #fff; font-weight: 600; text-align: center; vertical-align: middle; border: 1px solid #e3e3e3; }
  td { padding: 11px 10px; text-align: center; vertical-align: middle; color: #333; border: 1px solid #e3e3e3; }
  th.n, td.n { width: 64px; }
  tbody tr:nth-child(odd) td { background: #dedede; }
  tr.alerta td { border-top: 2px solid #ffc864; border-bottom: 2px solid #ffc864; }
  tr.alerta td:first-child { border-left: 2px solid #ffc864; }
  tr.alerta td:last-child { border-right: 2px solid #ffc864; }
  .tri { color: #ffc04d; margin-right: 8px; }
  .sub { margin-top: 16px; }
  .info { display: flex; gap: 16px; align-items: flex-start; margin: 32px 0 0; padding: 14px 16px; border-radius: 6px; background: #c4f0fb; break-inside: avoid; }
  .info svg { flex: none; }
  .info p { margin: 0; font-size: 11px; line-height: 1.6; text-align: justify; }
  .pie { margin-top: 28px; font-size: 11px; color: #555; text-align: right; }
  @media print {
    body { background: #fff; }
    .hoja { margin: 0; max-width: none; }
    .hoja::before, .deco, .deco-punto, td, .info { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  }
</style></head>
<body>
  <main class="hoja">
    <span class="deco" aria-hidden="true"></span><span class="deco-punto" aria-hidden="true"></span>
    <header class="cab"><img src="${e(d.logo)}" alt="Skandia"></header>
    <h1 class="titulo">${e(TITULO_REPORTE_FV)}</h1>
    <p class="fechas">Fecha de Generación del Reporte ${e(d.fechaGeneracion)} · Fecha de Consulta de Información ${e(d.fechaConsulta)}*</p>
    ${listaNueva('Información Básica del Cliente', d.cliente)}
    ${listaNueva('Información Financial Planner', d.planner)}
    ${listaNueva('Información Contrato', d.contrato)}
    ${tablaNueva('Distribución para Futuros Aportes', ['Fondo', 'Porcentaje'], d.distribucion.map((x) => [x.fondo, x.porcentaje]))}
    ${tablaNueva('Rentabilidad Efectiva Anual (E.A) del Contrato', ['1 mes', '3 meses', '6 meses', '12 meses'], [d.rentabilidad])}
    ${tablaNueva('Rentabilidad Efectiva Anual (E.A) Actual del Contrato, desde su inicio.', ['Desde el inicio'], [[d.rentabilidadInicio]])}
    <section><h2>Composición Actual de Inversiones</h2>
      <table><thead><tr><th scope="col" class="n"></th><th scope="col">Portafolio</th><th scope="col">Participación</th></tr></thead>
        <tbody>${d.portafolios.map((p, i) => `<tr><td class="n">${i + 1}</td><td>${e(p.nombre)}</td><td>${e(p.participacion)}</td></tr>`).join('')}</tbody></table>
      <table class="sub"><thead><tr><th scope="col">Portafolio</th><th scope="col">Nro. de Unidades</th><th scope="col">Valor de Unidad</th><th scope="col">Saldo Actual</th><th scope="col">Disponible</th></tr></thead>
        <tbody>${d.portafolios
          .map(
            (p, i) =>
              `<tr${p.disponible ? '' : ' class="alerta"'}><td>${i + 1}</td><td>${e(p.unidades)}</td><td>${e(p.valorUnidad)}</td><td>${e(p.saldo)}</td><td>${p.disponible ? 'Sí' : '<span class="tri" aria-hidden="true">▲</span>No'}</td></tr>`,
          )
          .join('')}</tbody></table>
    </section>
    ${tablaNueva('Últimos 5 movimientos', ['Fecha de Proceso', 'Tipo de Transacción', 'Valor Neto', 'Valor Bruto'], d.movimientos.slice(0, 5).map((m) => [m.fecha, m.tipo, m.neto, m.bruto]))}
    <div class="info">
      <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#1a1a1a" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M12 11v6"/><path d="M12 7.5h.01" stroke-width="2.4"/></svg>
      <p>${e(NOTA_LEGAL)}</p>
    </div>
    <footer class="pie">Skandia Pensiones y Cesantías S.A. · Documento de ejemplo con datos ficticios</footer>
  </main>
</body></html>`;
}
