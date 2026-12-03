import { ChangeDetectionStrategy, Component } from '@angular/core';
import { IndicadoresMercado } from '../../components/indicadores-mercado/indicadores-mercado';
import { LoNuevo } from '../../components/lo-nuevo/lo-nuevo';
import { Logros } from '../../components/logros/logros';
import { PlaneacionSemana } from '../../components/planeacion-semana/planeacion-semana';
import { DashboardStore } from '../../state/dashboard.store';

/**
 * Inicio del asesor (Figma Portal Contigo · AMPLIADOS): indicadores de mercado, aviso, módulos
 * (Planeación Pro · Tu semana + «Lo nuevo en Contigo») y Logros del mes.
 */
@Component({
  selector: 'nc-dashboard-page',
  imports: [IndicadoresMercado, PlaneacionSemana, LoNuevo, Logros],
  templateUrl: './dashboard-page.html',
  styleUrl: './dashboard-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [DashboardStore],
})
export class DashboardPage {}
