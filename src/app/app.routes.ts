import { Routes } from '@angular/router';
import { RUTAS } from '@core/constants/rutas';
import { entrarDirectoGuard, loginGuard, raizGuard } from '@core/guards/sesion.guards';

export const routes: Routes = [
  { path: '', pathMatch: 'full', canActivate: [raizGuard], children: [] },
  {
    path: RUTAS.login,
    canActivate: [loginGuard],
    title: 'Iniciar sesión · Portal Contigo',
    loadComponent: () => import('@features/login/pages/login-page/login-page').then((m) => m.LoginPage),
  },
  {
    // Shell: menú lateral + header. Las vistas del asesor van adentro.
    path: '',
    canActivateChild: [entrarDirectoGuard],
    loadComponent: () => import('@layout/shell/shell').then((m) => m.Shell),
    children: [
      {
        path: RUTAS.inicio,
        title: 'Inicio · Portal Contigo',
        loadComponent: () =>
          import('@features/dashboard/pages/dashboard-page/dashboard-page').then((m) => m.DashboardPage),
      },
      {
        path: RUTAS.ficha,
        title: 'Ficha cliente · Portal Contigo',
        loadChildren: () => import('@features/ficha-cliente/ficha.routes').then((m) => m.FICHA_ROUTES),
      },
      {
        path: RUTAS.radiografia,
        title: 'Radiografía de empresa · Portal Contigo',
        loadComponent: () =>
          import('@features/radiografia/pages/radiografia-page/radiografia-page').then((m) => m.RadiografiaPage),
      },
      {
        path: RUTAS.misClientes,
        title: 'Mis clientes · Portal Contigo',
        loadComponent: () =>
          import('@features/mis-clientes/pages/mis-clientes-page/mis-clientes-page').then((m) => m.MisClientesPage),
      },
      {
        path: RUTAS.simuladores,
        title: 'Simuladores · Portal Contigo',
        loadComponent: () =>
          import('@features/simuladores/pages/simuladores-page/simuladores-page').then((m) => m.SimuladoresPage),
      },
      {
        path: RUTAS.simuladorConsolidacion,
        title: 'Consolidación de deuda · Simuladores · Portal Contigo',
        loadComponent: () =>
          import('@features/simuladores/pages/consolidacion-page/consolidacion-page').then((m) => m.ConsolidacionPage),
      },
      {
        path: RUTAS.simuladorLibertad,
        title: 'Libertad Financiera · Simuladores · Portal Contigo',
        loadComponent: () =>
          import('@features/simuladores/pages/libertad-page/libertad-page').then((m) => m.LibertadPage),
      },
      {
        path: RUTAS.herramientas,
        title: 'Herramientas · Portal Contigo',
        data: { seccion: 'comercial' },
        loadComponent: () =>
          import('@features/herramientas/pages/herramientas-page/herramientas-page').then((m) => m.HerramientasPage),
      },
      {
        path: RUTAS.herramientasOperativo,
        title: 'Herramientas · Operativo · Portal Contigo',
        data: { seccion: 'operativo' },
        loadComponent: () =>
          import('@features/herramientas/pages/herramientas-page/herramientas-page').then((m) => m.HerramientasPage),
      },
      {
        path: RUTAS.vinculaciones,
        title: 'Vinculaciones Digitales · Portal Contigo',
        loadComponent: () =>
          import('@features/vinculaciones/pages/vinculaciones-page/vinculaciones-page').then((m) => m.VinculacionesPage),
      },
      {
        path: RUTAS.notificaciones,
        title: 'Notificaciones · Portal Contigo',
        loadComponent: () =>
          import('@features/notificaciones/pages/notificaciones-page/notificaciones-page').then(
            (m) => m.NotificacionesPage,
          ),
      },
      {
        path: RUTAS.novedades,
        title: 'Centro de novedades · Portal Contigo',
        loadComponent: () =>
          import('@features/novedades/pages/novedades-page/novedades-page').then((m) => m.NovedadesPage),
      },
      {
        path: RUTAS.monitor,
        title: 'Monitor Contigo · Portal Contigo',
        loadComponent: () =>
          import('@features/monitor/pages/monitor-exterior-page/monitor-exterior-page').then(
            (m) => m.MonitorExteriorPage,
          ),
      },
      {
        path: RUTAS.recomendacion,
        title: 'Recomendación profesional · Portal Contigo',
        loadComponent: () =>
          import('@features/recomendacion/pages/recomendacion-page/recomendacion-page').then(
            (m) => m.RecomendacionPage,
          ),
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
