import { BancoMf, UnidadMovMf, DestinatarioMf, fechaMov, HOY_MOV_MF, MetodoMf, MovimientoMf } from '../utils/movimientos-mf';

/**
 * Movimientos de ejemplo del contrato Multifund (56, los mismos del prototipo «Nuevo Contigo»): datos ficticios.
 * Cada aporte trae certificado, exento, cuenta contingente, traslado, saldos y rentabilidad; cada retiro, destinatario,
 * método y banco; cada transferencia, portafolio origen y destino.
 */
function generar(): readonly MovimientoMf[] {
  const mov: [string, string, number, number][] = [
    ['Aporte programado', '05/11/2026', 500000, 500000],
    ['Aporte único', '28/10/2026', 2000000, 2000000],
    ['Retiro', '21/10/2026', -1200000, -1195200],
    ['Ajuste', '15/10/2026', 1250, 1250],
    ['Transferencia', '10/10/2026', 3000000, 3000000],
    ['Comisión', '30/09/2026', -45300, -45300],
    ['Devolución de comisión', '30/09/2026', 12400, 12400],
    ['Sustitución fondo', '18/09/2026', 8500000, 8500000],
    ['Beneficio permanencia', '10/09/2026', 150000, 150000],
    ['Transferencia automática', '05/09/2026', 500000, 500000],
  ];
  for (let m = 8, y = 2026, k = 0; mov.length < 56; m--, k++) {
    if (m < 1) {
      m = 12;
      y--;
    }
    const mm = String(m).padStart(2, '0');
    const mes: [string, string, number, number][] = [
      ['Aporte programado', '05', 500000, 500000],
      ['Comisión', '28', -44800, -44800],
      ['Transferencia automática', '05', 500000, 500000],
    ];
    for (const f of mes) if (mov.length < 56) mov.push([f[0], `${f[1]}/${mm}/${y}`, f[2], f[3]]);
    if (k % 3 === 1 && mov.length < 56) mov.push(['Retiro', `17/${mm}/${y}`, -800000, -796800]);
    if (k % 4 === 2 && mov.length < 56) mov.push(['Aporte único', `20/${mm}/${y}`, 1000000, 1000000]);
  }

  const TR_MANUAL: [string, string][] = [['FVP Especial CAT 12 meses - D', 'FPV Strategist Liquidez Col']];
  const TR_AUTO: [string, string][] = [
    ['FPV Strategist Liquidez Col', 'FVP Especial CAT 30/04/2030'],
    ['FPV Strategist Liquidez Col', 'FVP Renta Fija Marzo 2029-I'],
  ];
  const RET: [DestinatarioMf, MetodoMf, BancoMf | ''][] = [
    ['titular', 'girado', 'bancolombia'],
    ['tercero', 'ach', 'bogota'],
    ['titular', 'cheque', ''],
    ['titular', 'ach', 'bbva'],
    ['tercero', 'girado', 'bancolombia'],
  ];
  // Sustitución de fondo: vende un portafolio y compra otro por el mismo valor (datos ficticios).
  const unidad = (portafolio: string, tipo: 'Compra' | 'Venta', valor: number, valorUnidad: number): UnidadMovMf => {
    const total = tipo === 'Venta' ? -valor : valor;
    return { portafolio, tipo, unidades: total / valorUnidad, valorUnidad, total };
  };
  const SUSTITUCION = (valor: number): readonly UnidadMovMf[] => [
    unidad('FPV Especial Activos Alternativos', 'Compra', valor, 11938.28),
    unidad('FPV Especial Inmobiliario Global', 'Venta', valor, 15821.45),
  ];
  let ia = 0;
  let ir = 0;
  let it = 0;
  return mov.map(([tipo, fecha, bruto, neto]) => {
    if (tipo === 'Aporte programado' || tipo === 'Aporte único') {
      const i = ia++;
      const meses = Math.max(0, (HOY_MOV_MF.getTime() - fechaMov(fecha).getTime()) / 2.63e9);
      const rentab = 8.4 + ((i * 37) % 30) / 10;
      return {
        tipo, fecha, bruto, neto,
        cert: i % 3 !== 0,
        exento: i % 2 === 0,
        conting: i % 4 === 1,
        traslado: i % 5 === 2,
        vigente: i % 3 !== 2,
        rentab,
        capital: bruto,
        rend: bruto * (Math.pow(1 + rentab / 100, meses / 12) - 1),
      };
    }
    if (tipo === 'Transferencia' || tipo === 'Transferencia automática') {
      const tr = tipo === 'Transferencia' ? TR_MANUAL : TR_AUTO;
      const [origen, destino] = tr[it++ % tr.length];
      return { tipo, fecha, bruto, neto, origen, destino };
    }
    if (tipo === 'Retiro') {
      const [dest, metodo, banco] = RET[ir++ % RET.length];
      return { tipo, fecha, bruto, neto, dest, metodo, banco };
    }
    if (tipo === 'Sustitución fondo') return { tipo, fecha, bruto, neto, unidades: SUSTITUCION(bruto) };
    return { tipo, fecha, bruto, neto };
  });
}

export const MOVIMIENTOS_MF: readonly MovimientoMf[] = generar();
