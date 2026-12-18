import { DatosReporteFuerzaVentas } from '../utils/reporte-fuerza-ventas';
import { CLIENTE_OSCAR } from './cliente.mock';
import { FECHA_HOY, PORTAFOLIOS, STANDING_ALLOCATION } from './composicion.mock';
import { DETALLES_MF, MOVIMIENTOS_FIC, PRODUCTOS } from './productos.mock';

const pesos = (n: number, dec = 0): string =>
  '$' + n.toLocaleString('es-CO', { minimumFractionDigits: dec, maximumFractionDigits: dec });
const fecha = (d: Date): string =>
  `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
/** «$ -1.200.000» de los movimientos → «-$1.200.000». */
const monto = (t: string): string => t.replace(/\$\s*(-?)/, '$1$$');
const detalle = (etiqueta: string): string => DETALLES_MF.contrato.find((c) => c.etiqueta === etiqueta)?.valor ?? '-';

const mf = PRODUCTOS.mf;
const fondos = PORTAFOLIOS.mf;
const total = fondos.reduce((s, f) => s + f.saldo, 0);
const consulta = new Date(FECHA_HOY.getFullYear(), FECHA_HOY.getMonth(), FECHA_HOY.getDate() - 1);

/**
 * Datos del «Reporte de fuerza de ventas» del Multifund de Óscar. Todo es ficticio y sale de los mismos datos de
 * la ficha (saldos, Detalles, composición y movimientos), para que el reporte coincida con lo que se ve en pantalla.
 */
export const REPORTE_FV_MF: Omit<DatosReporteFuerzaVentas, 'logo'> = {
  fechaGeneracion: fecha(FECHA_HOY),
  fechaConsulta: fecha(consulta),
  cliente: [
    { etiqueta: 'Nombre', valor: CLIENTE_OSCAR.nombre.toUpperCase() },
    { etiqueta: 'Dirección', valor: 'Cra 15 No 93 - 40 Apto. 502' },
    { etiqueta: 'Ciudad', valor: 'BOGOTÁ D.C., BOGOTÁ' },
    { etiqueta: 'Teléfono', valor: '3044444444' },
    { etiqueta: 'E-mail', valor: 'oschernandez@gmail.com' },
    { etiqueta: 'Envío comunicaciones', valor: 'Electrónico' },
  ],
  planner: [
    { etiqueta: 'Financial Planner', valor: detalle('Asesor').toUpperCase() },
    { etiqueta: 'Teléfono', valor: '6015550188' },
    { etiqueta: 'E-mail', valor: 'jarodriguez@ejemplo.com' },
    { etiqueta: 'Celular', valor: '3005550142' },
  ],
  contrato: [
    { etiqueta: 'Producto', valor: mf.fondo },
    { etiqueta: 'Contrato', valor: mf.contrato },
    { etiqueta: 'Programa', valor: detalle('Programa') },
    { etiqueta: 'Perfil de Inversión', valor: 'Moderado' },
    { etiqueta: 'Saldo Capital', valor: mf.capital },
    { etiqueta: 'Saldo Rendimientos', valor: mf.rendimientos },
    { etiqueta: 'Saldo Total', valor: mf.saldoTotal },
    { etiqueta: 'Cuenta Contingente', valor: '$0' },
    { etiqueta: 'Total Capital Retirado', valor: detalle('Total capital retirado') },
    { etiqueta: 'Total Rendimientos Retirados', valor: detalle('Total rendimientos retirados') },
    { etiqueta: 'Primas Brutas', valor: detalle('Primas brutas') },
  ],
  distribucion: [{ fondo: STANDING_ALLOCATION.portafolio, porcentaje: '100,00%' }],
  rentabilidad: ['9,8512 %', '10,4207 %', '10,9733 %', '11,3018 %'],
  rentabilidadInicio: '8,7421 %',
  portafolios: fondos.map((f) => ({
    nombre: f.nombre,
    participacion: ((f.saldo / total) * 100).toLocaleString('es-CO', { maximumFractionDigits: 2 }) + ' %',
    unidades: f.unidades.toLocaleString('es-CO', { maximumFractionDigits: 6 }),
    valorUnidad: pesos(f.valorUnidad, 4),
    saldo: pesos(f.saldo),
    disponible: f.disponible,
  })),
  movimientos: MOVIMIENTOS_FIC.slice(0, 5).map((m) => ({
    fecha: m.fecha,
    tipo: m.tipo,
    neto: monto(m.neto),
    bruto: monto(m.bruto),
  })),
};
