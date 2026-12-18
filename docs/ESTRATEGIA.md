# Revisión de estrategia de inversión en el laboratorio: brief para llevarla a producción

A diferencia de [MONITOR.md](MONITOR.md) y [RECOMENDACION.md](RECOMENDACION.md), que traen al laboratorio algo que ya
está en producción, este journey **nació aquí**: el prototipo funcional es la referencia y producción lo lleva a la
pestaña Planeación Pro de la ficha (`SkCo.WealthPlanning.Contigo.Angular`). Este documento dice qué piezas hay en
`src/app/features/asesoria-pro/estrategia`, qué simula el laboratorio y qué tiene que conectar producción en su lugar.

El repo es público: aquí solo hay datos ficticios y ningún servicio. Los contratos de los servicios, el almacenamiento
de la definición y de las conversaciones, los eventos y las reglas están en la documentación funcional privada de
Planeación Pro (`docs/` de `SkCo.WealthPlanning.Contigo.Angular`) y en el backlog de la implementación en Azure DevOps,
donde se sube la evidencia de las pruebas.

## Qué es

Una conversación guiada en la que el asesor revisa con el cliente cómo está invertido un contrato de Multifund, arma
con él una estrategia (la Estrategia Invested de Skandia o la autogestión) y registra lo que el cliente decidió. Las
partes se recorren en cualquier orden. **Ninguna decisión ejecuta movimientos:** Invested pasa por la Recomendación
Profesional de Contigo; la autogestión es de solo ejecución, por los canales de siempre.

## Cómo se abre

1. Ficha del cliente, pestaña «Planeación Pro» (`/ficha?tab=copiloto`): la tarjeta «Sugerido» o «Otras misiones»
   (`features/asesoria-pro/components/copiloto-panel` y `cop-otras`).
2. Si hay una conversación en curso, se retoma. Si no, el modal «Misión de prueba» (`marco/mision-prueba-modal`) pide
   el motivo y crea la misión.
3. Pantalla de carga (`nc-journey-carga`) y el journey a pantalla completa: `<nc-estrategia (cerrar) (calificar)>`.
4. El Historial de la pestaña lista las conversaciones del journey y deja calificar la experiencia de cada una.

En producción la misión la trae el motor transversal de misiones (con su motivo, contratos, asesor, origen, fecha y
vigencia): el modal «Misión de prueba» no se lleva.

## Las partes

| Paso                    | Id             | Componente                                                                       | Lógica pura (`logica/estrategia/`)                                                                                                  |
| ----------------------- | -------------- | -------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| Situación               | `situacion`    | `partes/cliente` (contratos, motivo, objetivo, última Recomendación Profesional) | `parte-cliente`, `contratos`, `objetivo-revision`, `tir-contrato`, `diversificacion`, `seleccion`, `claves`                         |
| Composición y desempeño | `portafolio`   | `partes/portafolio` (en qué está invertido, cómo le fue, desempeño, mercado)     | `parte-portafolio`, `datos`, `como-le-fue`, `desempeno`, `concentracion`, `mercado`, `relacion-mercado`, `marcas-movimiento`        |
| Armar estrategia        | `alternativas` | `partes/alternativas` (Invested, autogestión, monitor, comparación y resultados) | `parte-alternativas`, `alternativas`, `propuesta`, `autogestion`, `calibrador`, `comparacion`, `monitor-estrategia`, `historico(s)` |
| Conversación (oculta)   | `conversacion` | `partes/conversacion`                                                            | `parte-conversacion`, `claves`                                                                                                      |
| Cierre                  | `decision`     | `partes/decision` y `resumen-cierre`                                             | `parte-decision`, `correo-cierre`                                                                                                   |

- «Conversación» está oculta desde el 15 de diciembre de 2026 (`PARTES_OCULTAS` en `constants/textos.ts`); la barra
  muestra cuatro pasos. Para volver a mostrarla se quita de esa lista.
- «Objetivo del cliente» (Situación) se muestra como «Muy pronto» desde el 17 de diciembre de 2026: un aviso, sin crear
  objetivos. El interruptor es `ESTADO_OBJETIVO_CLIENTE` en `constants/textos.ts`: con `'activo'` vuelve el componente
  completo (`objetivo-revision`) y su línea en el cierre y el historial; con `'oculto'` la sección no aparece.
- En el resumen del cierre, las etapas conversadas se llaman como en la definición del journey: «Motivo de la
  revisión», «Composición del contrato», «Alternativas para analizar», «Claves para la conversación» y «Decisión y
  seguimiento».
- Cierre: las decisiones son las de `DECISIONES` (Estrategia Invested de Skandia; Autogestión con gestión total,
  parcial o de aportes futuros; mantener su estrategia actual) y los próximos pasos, los de `PROXIMOS_PASOS` (enviar el
  resumen, confirmar la información pendiente, programar un seguimiento).
- Cierre, fuera de perfil: si la autogestión armada queda por fuera del perfil de riesgo, la nota
  `TEXTO_FUERA_DE_PERFIL` va junto a «Registrar la decisión», sin bloquearla.
- Correo al cliente (`correo-cierre`, con las secciones de `utils/correo-cliente.ts`): «Lo que hablamos» con el resumen
  de la sesión grabada, si la hubo, y lo decidido, la Recomendación Profesional y los próximos pasos de ese resumen
  sumados a sus secciones; la línea de la última Recomendación Profesional (fecha, perfil y mezcla); y, fuera de
  perfil, la de la Recomendación Profesional en la que el cliente deja constancia. Las alertas del resumen son para el
  asesor: no van al correo. «Acompañamiento al retirar» suma el resumen de la sesión de la misma forma.

## Estructura (`src/app/features/asesoria-pro/estrategia`)

```
estrategia.ts          nc-estrategia: el journey a pantalla completa (SAMI, pasos, Resumen, parte, panel de detalle,
                       cierre exitoso y panel «Prototipo»). Salidas: cerrar (segundos abierto) y calificar
constants/             textos.ts (partes, motivos, DECISIONES, PROXIMOS_PASOS, textos), sami.ts, prototipo.ts, periodos.ts
data/                  datos ficticios y generadores deterministas (*.mock.ts, series, mezclas, casos)
interfaces/            modelos de vista: contigo.ts, estrategia.ts, ficha-tecnica.ts, seccion.ts, valores.ts
logica/estrategia/     lógica pura de cada parte, con sus *.spec.ts
logica/portafolios/    cálculos compartidos (fichas, volatilidad, ventanas, formatos)
marco/                 etapa-estrategia, mision-prueba-modal, panel-detalle, prototipo-estrategia,
                       resumen-estrategia, wrapped-portafolio (presentaciones)
partes/                cliente, portafolio, alternativas, conversacion, decision
piezas/                piezas de interfaz sin negocio (aviso, barras, dona, etiqueta, fuente, sección, sin dato…)
sami/                  sami-journey, sami-panel, sami-riel
state/                 EstrategiaStore, EstrategiaUiStore, CasosEstrategia, DatosEstrategia
styles/_tema.scss
```

- Cada dato llega como una sección (`interfaces/seccion.ts`): `ok`, `sin-datos` o `error` con el texto que se muestra.
  Lo que no llega se dice; nunca se completa con un valor inventado. Producción conserva esa forma.
- La lógica de `logica/` no depende de Angular: se lleva con sus pruebas.

## Grabar sesión

«Grabar sesión» va en la cabecera de los dos journeys, este y «Acompañamiento al retirar», como en el prototipo
funcional. Es compartido, fuera de `estrategia/`: el control `components/grabar-sesion` (`nc-grabar-sesion`, con
`dialogo-grabar` y `panel-transcripcion`), el estado en `state/sesion-grabada.store.ts`, la lógica pura en
`utils/sesion-grabada.ts` y los textos en `constants/textos-sesion.ts`.

- Para empezar, el asesor marca que le informó al cliente y que este autorizó grabar (Ley 1581 de 2012) y elige si la
  reunión es presencial o virtual.
- Mientras graba: el estado, el tiempo, Pausar o Reanudar, Detener y «Ver transcripción». Al detener se transcribe lo
  que falta; «Seguir grabando» continúa la misma transcripción.
- El panel lateral muestra la transcripción con el minuto y quién habla («Conversación» en presencial), «Copiar» e «Ir
  a lo último». El «Resumen con IA» trae lo que se habló, lo que se decidió, la Recomendación Profesional, los próximos
  pasos y las alertas. «Borrar transcripción» pide confirmación.
- Una sola grabación a la vez. Salir del journey la detiene y lo avisa.
- Cada conversación tiene su transcripción (`claveSesion` de cada store). Vive solo en la memoria de la pestaña y se
  pierde al recargar.
- En una conversación ya registrada no se graba; si hubo transcripción, se puede ver.

## Qué necesita cada parte de producción

En el laboratorio todo sale de `data/` a través de `state/datos-estrategia.ts`. En producción cada fila es un dato del
cliente autorizado, de solo lectura; el servicio que lo trae está en la documentación privada.

| Parte                   | Dato                                                                                                                                                                                                  |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Situación               | Contratos voluntarios del cliente con su saldo y portafolios; perfil y objetivo de cada contrato (en pensión voluntaria, también horizonte y tolerancia); la mezcla Invested del contrato si la tiene |
| Situación y Cierre      | Historial de Recomendaciones Profesionales del asesor con el cliente y el detalle de la última finalizada o radicada                                                                                  |
| Composición y desempeño | Composición por clase de activo, calidad, Colombia o exterior y moneda (fichas técnicas); posiciones; aportes y retiros; valor de unidad por portafolio; indicadores de mercado                       |
| Armar estrategia        | Catálogo de portafolios Skandia; pesos de cada mezcla Invested al último rebalanceo; métricas de Monitor por portafolio en el periodo elegido                                                         |
| Cierre                  | El registro de la decisión, los próximos pasos y la encuesta de experiencia con la conversación                                                                                                       |

## Lo que el laboratorio simula y producción conecta

| Aquí                                                                                                                                    | En producción                                                                                                                                                                                               |
| --------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Datos ficticios (`data/`, `state/datos-estrategia.ts`) y demoras del panel «Prototipo»                                                  | Los servicios de Contigo de cada dato, con sus estados de consulta, sin datos y error                                                                                                                       |
| «Misión de prueba» (`marco/mision-prueba-modal`)                                                                                        | La misión del motor transversal de misiones                                                                                                                                                                 |
| Conversaciones en el navegador (`EstrategiaStore`, `localStorage`)                                                                      | El registro de journeys de Planeación Pro: la definición versionada, la conversación, las partes visitadas, lo que se dejó en cada una y la decisión                                                        |
| Sin eventos                                                                                                                             | Cada interacción se registra con el código y la versión del bloque, para la base de inteligencia comercial                                                                                                  |
| Encuesta de experiencia: las respuestas se descartan (`calificar` solo marca la conversación)                                           | Las respuestas se guardan con la conversación                                                                                                                                                               |
| SAMI con un guion fijo (`constants/sami.ts`)                                                                                            | Los textos de SAMI que trae la definición del journey y el SAMI de Skandia                                                                                                                                  |
| Correo: «Copiar» y un aviso al «Enviar»                                                                                                 | El resumen sale desde el Outlook del propio asesor, de tú o de usted                                                                                                                                        |
| Presentaciones y resumen sin descarga                                                                                                   | Las mismas presentaciones, con su nota legal                                                                                                                                                                |
| «Grabar sesión» con un guion fijo (`data/guion-sesion.mock.ts`): una parte cada 5 segundos y un resumen armado con las marcas del guion | El micrófono (en virtual, también el audio de la pestaña de la reunión), la transcripción en el computador del asesor sin que el audio salga de él y el resumen con la IA de Skandia, en todos los journeys |

## Reglas de Legal y Cumplimiento que ya están en el código

- **Decisión del cliente en las Recomendaciones Profesionales:** solo se muestra cuando la recomendación está aprobada
  (finalizada o radicada): «Cliente acepta la recomendación de Skandia» o «Cliente se aparta de la recomendación de
  Skandia». El estado operativo va aparte. `TEXTOS_DECISION_CLIENTE` y `textoDecisionCliente` en
  `logica/estrategia/parte-decision.ts`.
- **Simulaciones:** el aviso de simulación (`AVISO_SIMULACION` en `logica/estrategia/comparacion.ts`) acompaña los
  resultados y el correo; las presentaciones cierran con la nota legal (`NOTA_LEGAL_PRESENTACION` en
  `marco/wrapped-portafolio`).
- **Perfil de riesgo:** la alerta cuando la estrategia no coincide con el perfil (`alertaPerfil` en `comparacion.ts`)
  solo advierte; nunca impide continuar.
- **Fuera de perfil:** si la autogestión queda por fuera del perfil, el Cierre lo dice sin bloquear el registro
  (`TEXTO_FUERA_DE_PERFIL` y `fueraDePerfil` en `logica/estrategia/parte-decision.ts`). El correo le dice al cliente
  que se hará la Recomendación Profesional en la que deja constancia de que se aparta de la recomendación de Skandia
  para su perfil y asume ese riesgo.
- **Correo al cliente:** el asesor elige tú o usted (`state/trato-correo.store.ts`, compartido con «Acompañamiento al
  retirar»; por defecto, usted).
- **Grabar sesión:** solo con la autorización del cliente marcada (Ley 1581 de 2012). El audio no se guarda y la
  transcripción no sale de la pestaña. Las alertas del resumen no van al correo del cliente.
- **Textos:** todos los de `constants/textos.ts`, `constants/sami.ts` y `constants/textos-sesion.ts`, y los del correo
  en `utils/correo-cliente.ts`, son nuevos y van a Cumplimiento. Los del panel «Prototipo» (`constants/prototipo.ts`)
  no son diseño: no pasan a producción.

## Qué no se trae al laboratorio

- Servicios, HTTP, interceptores, sesión, cifrado ni analítica: el laboratorio no tiene backend.
- Nombres de servicios, endpoints, tablas ni campos de las APIs: los modelos de `interfaces/` son modelos de vista.
- Descargar archivos, enviar correos o abrir el calendario de verdad: se muestra el aviso del laboratorio.
- Respuestas reales de SAMI.
- Grabar de verdad: ni micrófono, ni audio de la pestaña, ni transcripción, ni resumen con IA.

## Datos de ejemplo

Todo es ficticio. El cliente es Óscar (CC 111111111) y «hoy» es el 16 de noviembre de 2026: cuatro contratos
voluntarios («Mi ahorro», «Pensión y seguro», «Proyecto finca» y uno sin nombre), más la pensión obligatoria y las
cesantías solo como contexto. Tres Recomendaciones Profesionales: una finalizada de hoy, una finalizada de septiembre
de 2026 (perfil Observador, mezcla Paciente) y una radicada de noviembre de 2025. Las seis mezclas Invested (de Cauta a
Audaz), el catálogo, las fichas técnicas, las métricas y los indicadores tienen cifras inventadas; los emisores también.
Las series se generan con funciones deterministas (`data/azar.ts`, con semilla) para que las pruebas y la vista sean
estables.

## Escenarios para revisar el diseño

El botón «Prototipo» del journey abre el panel de casos (no es parte del diseño):

| Caso             | Qué muestra                                                                                                                                      |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `completo`       | Los cuatro contratos y la última Recomendación Profesional con la mezcla Paciente                                                                |
| `sin-rp`         | Sin Recomendación Profesional: las mezclas Invested salen del perfil y una decisión que cambia la asignación queda pendiente de la recomendación |
| `un-contrato`    | Solo «Mi ahorro»                                                                                                                                 |
| `sin-voluntario` | Solo pensión obligatoria y cesantías: no hay contrato sobre el cual armar la estrategia                                                          |
| `sin-respuesta`  | Las Recomendaciones Profesionales y los indicadores de mercado no responden a tiempo                                                             |

- «Demoras como en producción» hace esperar cada dato como en Contigo y cada parte dice qué está consultando.
- «Empezar de nuevo» borra las conversaciones del prototipo.

## Lo que se guarda en el navegador

| Dónde            | Clave                       | Qué                           |
| ---------------- | --------------------------- | ----------------------------- |
| `localStorage`   | `nc-estrategia-lab-v1`      | Conversaciones del journey    |
| `localStorage`   | `nc-estrategia-caso`        | Caso del panel «Prototipo»    |
| `localStorage`   | `nc-estrategia-sami`        | SAMI acoplado o recogido      |
| `localStorage`   | `nc.planeacion.correoTrato` | Tú o usted en el correo       |
| `sessionStorage` | `nc-estrategia-demoras`     | Demoras encendidas o apagadas |
| `sessionStorage` | `nc-estrategia-prototipo`   | Panel «Prototipo» abierto     |

En producción las conversaciones viven en el registro de journeys, no en el navegador. La transcripción de «Grabar
sesión» no se guarda en ninguno de los dos: vive en la memoria de la pestaña (`SesionGrabadaStore`).

## Quién toca qué

| Quién                   | Qué                                                                                                                  |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------- |
| Diseño                  | Partes, piezas y textos en `laboratory`; cada cambio de texto visible se lista en el PR para Cumplimiento            |
| Desarrollo              | La integración en la pestaña Planeación Pro de `SkCo.WealthPlanning.Contigo.Angular`, con el backlog de Azure DevOps |
| Cumplimiento y Legal    | Los textos del journey, de SAMI, del correo, del aviso de simulación y de la nota legal                              |
| Líder de Planeación Pro | El alcance y qué pasa a producción                                                                                   |

## Verificación

1. `npx ng test --watch=false --include='src/app/features/asesoria-pro/**/*.spec.ts'` y `npm run build` sin errores.
   El journey tiene 61 archivos de pruebas; «Grabar sesión», 3 (`components/grabar-sesion`,
   `state/sesion-grabada.store` y `utils/sesion-grabada`).
2. Las pruebas corren sin aislamiento entre archivos: cada una limpia lo que deja en `localStorage` y las que pintan el
   desempeño de un fondo usan `sinGraficaEnDesempeno` (`piezas/detalle-fondo/desempeno/sin-grafica.testing.ts`).
3. Recorrer los cinco casos del panel «Prototipo», con y sin demoras, de la misión al cierre y la encuesta.
