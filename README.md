# Cámaras de VDO.Ninja para Foundry VTT

Módulo de [Foundry VTT](https://foundryvtt.com/) (v13 y v14) que mete la sala de [VDO.Ninja](https://vdo.ninja/) de la partida en un **panel flotante dentro de Foundry**. Cada usuario emite su cámara y su micro y ve a los demás sin salir del tablero.

Lo hicimos en [Horador de Surcos](https://horadordesurcos.com) para las partidas online que emitimos: los jugadores entran solo en Foundry, y OBS recoge cada cámara de la misma sala de VDO.Ninja por su identificador para montar la emisión.

> 📖 **Guía de configuración paso a paso: [docs/CONFIGURACION.md](docs/CONFIGURACION.md)** — HTTPS con Caddy o nginx, instalación, ajustes, usuarios e identificadores, qué hacen los jugadores, OBS, lista de comprobación y problemas frecuentes.

*English summary: a Foundry VTT module that embeds a VDO.Ninja room in a floating, draggable panel. The GM pushes as `DM01` and each player as their user name stripped of accents and symbols plus `01`, so OBS can pick up every camera by a predictable stream ID.*

## Instalación

En Foundry: **Configuración → Módulos complementarios → Instalar módulo** y pega esta URL de manifiesto:

```
https://github.com/Alvaro-Campesino/horador-vdo-ninja/releases/latest/download/module.json
```

Después actívalo en el mundo (Gestionar módulos). Instalación manual y detalles: [guía, apartado 3](docs/CONFIGURACION.md#3-instalar-y-activar-el-módulo).

## Configuración

En **Configurar ajustes → Cámaras de VDO.Ninja (Horador)** (detalle en la [guía, apartado 4](docs/CONFIGURACION.md#4-ajustes-del-módulo)):

| Ajuste | Para qué |
|---|---|
| Sala de VDO.Ninja | El nombre de la sala (`room`). Sin sala, el panel no se abre. |
| Contraseña de la sala | Opcional (`password`). |
| Identificador del máster | Con qué identificador emite el GM. Por defecto `DM01`. |
| Usuarios sin panel | Nombres separados por comas que no abren panel. Por defecto `OBS`: el usuario con el que la emisión mira el mapa. |
| Mostrar el panel de cámaras | Apaga el panel para todos sin desactivar el módulo. |

En el mismo sitio, el botón **Enlaces para OBS → «Ver y copiar enlaces»** (solo para el máster) muestra el enlace de VDO.Ninja de la cámara de cada usuario, el del director de la sala y el del mapa, cada uno con su botón de copiar y uno para copiarlos todos.

> Los ajustes se guardan en el mundo, no en el módulo: si lo desinstalas y lo vuelves a instalar, la sala de antes sigue ahí. Ver [problemas frecuentes](docs/CONFIGURACION.md#9-problemas-frecuentes).

## Cómo funciona

Al entrar, cada usuario carga en el panel:

```
https://vdo.ninja/?room=<sala>&password=<contraseña>&push=<ID>&label=<nombre>&webcam&autostart
```

- **`push`**: el máster usa el identificador del ajuste (`DM01`). Cada jugador usa su nombre de usuario sin tildes, espacios ni símbolos, más `01`. Por ejemplo, `Luna Roja` emite como `LunaRoja01`.
- **`label`**: el nombre del usuario y, si tiene, el de su personaje.
- **`webcam&autostart`**: entra directamente con la cámara y el micro por defecto.

Como los identificadores son previsibles, en OBS basta una fuente de navegador por persona con `https://vdo.ninja/?view=LunaRoja01&solo&room=<sala>&cleanoutput&password=<contraseña>`. No hace falta escribirlos: salen en *Enlaces para OBS*.

El panel se arrastra por la cabecera, cambia de tamaño desde la esquina y se pliega con su botón. Cada navegador recuerda la posición.

## Requisitos y avisos

- **Foundry tiene que ir por HTTPS.** El navegador solo da cámara y micro en páginas seguras. Por `http://` el módulo avisa y no abre el panel. Lo habitual es poner Foundry detrás de un proxy inverso (Caddy, nginx) con certificado.
- Los jugadores **no deben abrir además su enlace de VDO.Ninja**, ni Foundry en dos pestañas: emitirían dos veces con el mismo identificador.
- La cámara y el micro son los predeterminados del navegador. Se cambian desde el engranaje de VDO.Ninja dentro del panel.
- Es independiente del A/V propio de Foundry. Déjalo desactivado para no duplicar cámaras.
- VDO.Ninja es un servicio externo y gratuito. Este módulo no tiene relación con sus autores.

## Licencia

[MIT](LICENSE).
