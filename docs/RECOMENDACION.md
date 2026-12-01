# Recomendación profesional en el laboratorio: brief de conversión

Se trae al laboratorio la Recomendación profesional de Contigo **igual a como está hoy en producción**, para que diseño
la itere aquí. Reglas generales: [CONVERSION.md](CONVERSION.md) (obligatorias) y, para los estilos del portal y las
gráficas, las mismas equivalencias de [MONITOR.md](MONITOR.md). El repo es público: solo datos ficticios, sin URLs,
hosts, servicios ni detalles de APIs.

## Las dos entradas

| Entrada | Ruta | Qué muestra |
| --- | --- | --- |
| Pestaña «Recomendación Prof.» de la ficha | `/ficha?tab=recomendacion` | El historial del cliente de la ficha (Óscar), su detalle y el asistente para una nueva |
| Menú → Afiliaciones → «Recomendación profesional 🏆» | `/recomendacion` | Las recomendaciones del asesor a futuros clientes (sin ficha), con su buscador, su detalle y el asistente |

En producción es un solo módulo con dos modos (cliente y página aparte). Aquí es el mismo componente
`nc-rp-historial` con `vista="cliente"` o `vista="asesor"`.

## Estructura (`src/app/features/recomendacion`)

Ya está la base (no se cambia sin decirlo en el reporte):

- `interfaces/recomendacion.ts`: el modelo. Las respuestas del asistente conservan la forma que arma el asistente de
  producción en cada paso (`identification`, `survey`, `categorization`, `selection`, `distribution`).
- `data/recomendaciones.mock.ts`: recomendaciones ficticias de Óscar (CC 111111111) y de futuros clientes, hechas por
  el asesor del laboratorio (Juan Alberto Rodríguez González).
- `state/recomendacion.store.ts`: `RecomendacionStore` en memoria (`providedIn: 'root'`): `historial(vista)`,
  `detalle(id)`, `crear`, `guardar` (paso por paso), `finalizar` y `eliminar` (solo borradores).
- `components/historial/historial.ts` y `components/asistente/asistente.ts`: provisionales con su contrato
  (`nc-rp-historial` y `nc-rp-asistente`); la conversión los reemplaza sin cambiar sus entradas y salidas.
- `pages/recomendacion-page`: la página del menú, que pinta `<nc-rp-historial vista="asesor" />`.

## De dónde sale (producción)

Repo de producción, rama `dev` (cada etapa recibe la ruta de una copia local de solo lectura en su encargo).

| Producción | Aquí |
| --- | --- |
| `ui/components/generate-recommendation/generate-recommendation.component.*` (historial, filtros, detalle con la dona, PDF, correo, eliminar) | `components/historial/*` y `components/detalle/*` |
| `ui/components/generate-recommendation/generate-recommendation-wizard/*`, `steps/*`, `services/recommendation-wizard-state.service.ts` | `components/asistente/*`, `components/asistente/pasos/*`, `state/asistente.store.ts` |
| `ui/components/generate-recommendation/utils/*` (catálogos, validaciones, categorización, encuesta) | `utils/*` y `data/*.ts` (los catálogos son datos: se copian con sus valores) |
| `shared/components/*` (full-table, searcher, dropdown, select, datepicker, checkbox, not-data, not-data-modal, alert-inline, pdf-viewer) | Se reutilizan los ya convertidos en `features/monitor/components/comunes` cuando son el mismo componente; si difieren, una versión propia en `components/comunes` |
| `ui/page/page.component.*` (sin relación con el cliente: «No tienes acceso a esta sección») | Fuera: el cliente de la ficha siempre es del asesor |

## Qué no se trae

- Servicios, interceptores, cifrado, sesión, OIDC, Event Hubs, roles de Liferay: el laboratorio no tiene HTTP.
  «Nueva recomendación» siempre se ve (en producción hoy la validación de rol está apagada).
- La encuesta de perfil que en producción viene de un servicio: sus preguntas y opciones se copian como datos
  ficticios con la misma forma y el mismo número de preguntas.
- El PDF real: «Descargar PDF» deja el botón en espera como producción y muestra el aviso «En el laboratorio no se
  descargan archivos»; «Enviar por correo» muestra el mismo aviso de éxito de producción (`AvisoStore`).
- `console.*`, comentarios con nombres de APIs o endpoints.

## Datos de ejemplo

Coherentes con la ficha y con el formato que guarda producción: Óscar es persona natural, perfil Observador, con una
recomendación finalizada (9 sep 2026, mezcla `PACIENTE`), una radicada que se aparta de la mezcla (FVP, FIC y
productos fuera de catálogo) y un borrador. Los futuros clientes son ficticios (`ejemplo.com`): ruta FastTrack, personas
jurídicas, una radicada con un producto fuera de catálogo y una de 2025 para el filtro por periodo.
Se pueden agregar casos para revisar el diseño (persona jurídica, ruta FastTrack, distribución con productos fuera de
catálogo); van en `data/recomendaciones.mock.ts` y los agrega solo la etapa del historial.

## Quién toca qué

| Etapa | Carpetas |
| --- | --- |
| A · Historial y detalle | `components/historial`, `components/detalle`, `components/comunes`, `data/recomendaciones.mock.ts`, `utils/detalle*`, `constants/textos.ts` |
| B · Asistente | `components/asistente`, `state/asistente.store.ts`, `data/` (catálogos del asistente, menos `recomendaciones.mock.ts`), `utils/` (menos `utils/detalle*`), `constants/textos-asistente.ts` |

Las dos etapas trabajan a la vez: lo compartido (`interfaces/recomendacion.ts`, `state/recomendacion.store.ts`, rutas,
menú, ficha) ya está listo. Si una etapa necesita cambiarlo, lo dice en su reporte en vez de cambiarlo.

## Verificación de cada etapa

1. `npx ng test --watch=false --include='src/app/features/recomendacion/**/*.spec.ts'` y
   `npx ng build --configuration development --output-path=dist-rp-<etapa>` sin errores en sus archivos (borrar la
   carpeta al terminar).
2. Pruebas de la lógica pura (validaciones, categorización, cálculo del perfil, filtros, armado de la dona).
3. Reporte final: archivos, qué quedó fuera y por qué, equivalencias de estilo aproximadas y textos visibles nuevos.
