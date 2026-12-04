# Guía de configuración

Paso a paso para dejar una partida con las cámaras de VDO.Ninja dentro de Foundry y, si emites, recogidas en OBS.

1. [Requisitos](#1-requisitos)
2. [Foundry por HTTPS](#2-foundry-por-https)
3. [Instalar y activar el módulo](#3-instalar-y-activar-el-módulo)
4. [Ajustes del módulo](#4-ajustes-del-módulo)
5. [Usuarios e identificadores](#5-usuarios-e-identificadores)
6. [Qué hacen los jugadores](#6-qué-hacen-los-jugadores)
7. [Recoger las cámaras en OBS](#7-recoger-las-cámaras-en-obs-opcional)
8. [Comprobación antes de la partida](#8-comprobación-antes-de-la-partida)
9. [Problemas frecuentes](#9-problemas-frecuentes)

---

## 1. Requisitos

- Foundry VTT **v13 o v14**.
- Foundry accesible por **HTTPS** con un certificado válido (apartado 2). Es obligatorio: sin HTTPS el navegador no da cámara ni micro.
- Navegadores actuales (Chrome, Edge, Firefox) con cámara y micro.
- Una sala de VDO.Ninja. No hay que crearla: basta inventar un nombre (por ejemplo `MiPartida2026`) y, si quieres, una contraseña.

## 2. Foundry por HTTPS

Si tu Foundry ya abre con `https://` y candado, salta al apartado 3.

Si no, lo más sencillo es ponerlo detrás de un proxy inverso que saque el certificado, con un dominio o subdominio que apunte a tu servidor (registro A en tu DNS).

### Con Caddy

Caddy obtiene y renueva el certificado solo:

```caddy
foundry.midominio.com {
    encode zstd gzip
    request_body {
        max_size 200MB
    }
    reverse_proxy localhost:30000
}
```

Si Foundry va en Docker en la misma red que Caddy, cambia `localhost:30000` por `nombre-del-contenedor:30000`.

### Con nginx

```nginx
server {
    listen 443 ssl http2;
    server_name foundry.midominio.com;
    ssl_certificate     /etc/letsencrypt/live/foundry.midominio.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/foundry.midominio.com/privkey.pem;
    client_max_body_size 200M;

    location / {
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_pass http://localhost:30000;
    }
}
```

Las cabeceras `Upgrade` y `Connection` son necesarias: Foundry usa websockets.

### Decirle a Foundry que va detrás del proxy

En `Config/options.json` de la carpeta de datos de Foundry (con Foundry parado):

```json
{
  "hostname": "foundry.midominio.com",
  "proxySSL": true,
  "proxyPort": 443
}
```

Con la imagen de Docker `felddy/foundryvtt`, lo mismo con variables de entorno: `FOUNDRY_HOSTNAME=foundry.midominio.com`, `FOUNDRY_PROXY_SSL=true` y `FOUNDRY_PROXY_PORT=443`.

Arranca Foundry y comprueba que `https://foundry.midominio.com` abre con candado.

> Foundry también puede servir HTTPS por sí mismo (`sslCert` y `sslKey` en `options.json`), pero el certificado tiene que ser válido para el navegador; uno autofirmado da avisos y puede bloquear la cámara.

## 3. Instalar y activar el módulo

1. En la pantalla de configuración de Foundry: **Módulos complementarios → Instalar módulo**.
2. En **URL del manifiesto**, pega:
   ```
   https://github.com/Alvaro-Campesino/horador-vdo-ninja/releases/latest/download/module.json
   ```
   y pulsa **Instalar**.
3. Lanza el mundo, entra como máster y ve a **Ajustes del juego → Gestionar módulos**. Marca **Cámaras de VDO.Ninja (Horador)** y guarda. Foundry recarga.

Instalación manual (sin internet en el servidor): descarga `horador-vdo-ninja.zip` de la [última versión](https://github.com/Alvaro-Campesino/horador-vdo-ninja/releases/latest) y descomprímelo en `Data/modules/horador-vdo-ninja/`, de forma que `module.json` quede en esa carpeta.

## 4. Ajustes del módulo

Como máster: **Ajustes del juego → Configurar ajustes → Cámaras de VDO.Ninja (Horador)**. Son ajustes del mundo: valen para todos los usuarios.

| Ajuste | Qué poner | Por defecto |
|---|---|---|
| **Sala de VDO.Ninja** | El nombre de la sala. Solo letras y números, sin espacios. Sin sala, el panel no se abre y sale un aviso. | vacío |
| **Contraseña de la sala** | Opcional, pero recomendable: sin ella, cualquiera que adivine el nombre de la sala entra y la ve. | vacío |
| **Identificador del máster** | Con qué identificador emite el máster. Cámbialo solo si tu OBS espera otro. | `DM01` |
| **Usuarios sin panel** | Nombres de usuario de Foundry, separados por comas, que no abren panel. No distingue mayúsculas. | `OBS` |
| **Mostrar el panel de cámaras** | Desmárcalo para apagar el panel a todos sin desactivar el módulo. | sí |

Después de cambiar un ajuste, cada usuario tiene que **recargar** Foundry (F5) para que su panel lo use.

## 5. Usuarios e identificadores

El módulo deduce el identificador con el que emite cada uno (`push` de VDO.Ninja):

- Cualquier usuario con rol de **máster** (Gamemaster) → el ajuste *Identificador del máster* (`DM01`).
- Cualquier otro usuario → su **nombre de usuario de Foundry** sin tildes, espacios ni símbolos, más `01`.

| Nombre de usuario en Foundry | Identificador |
|---|---|
| `Gamemaster` (rol máster) | `DM01` |
| `LunaRoja` | `LunaRoja01` |
| `Luna Roja` | `LunaRoja01` |
| `Kira_2077` | `Kira207701` |
| `María José` | `MariaJose01` |

Consecuencias:

- **Crea un usuario de Foundry por jugador** y no compartas usuarios: dos personas con el mismo usuario emitirían con el mismo identificador.
- Evita nombres que solo se diferencien en tildes o símbolos (`Ana` y `Aña` dan `Ana01` los dos).
- Si emites, crea un usuario aparte para OBS (por ejemplo `OBS`, rol jugador u observador) y déjalo en *Usuarios sin panel*.
- Los identificadores no cambian aunque el jugador cambie de personaje. El nombre del personaje asignado solo aparece en la etiqueta: `LunaRoja (Vex)`.

## 6. Qué hacen los jugadores

1. Abrir `https://foundry.midominio.com` (con **https**), elegir su usuario y entrar.
2. El navegador pide permiso para la **cámara y el micro**: **Permitir**. En el panel aparece su cámara y, según entran, las de los demás.
3. Colocar el panel a su gusto: se arrastra por la cabecera, se cambia de tamaño desde la esquina inferior derecha y se pliega con el botón `—`. Cada navegador recuerda la posición.

Para cambiar de cámara o de micro: el **engranaje** de VDO.Ninja dentro del panel. Por defecto usa los predeterminados del navegador.

Lo que **no** deben hacer:

- Abrir aparte un enlace de VDO.Ninja de la partida.
- Tener Foundry abierto en dos pestañas o dos dispositivos con el mismo usuario.

En ambos casos emitirían dos veces con el mismo identificador y en OBS podría salir la conexión equivocada o ninguna.

## 7. Recoger las cámaras en OBS (opcional)

Para emitir o grabar, en OBS se añade una **fuente de navegador por persona** que mira solo su identificador.

### Copiar los enlaces desde Foundry

No hace falta escribirlos a mano. Como máster: **Ajustes del juego → Configurar ajustes → Cámaras de VDO.Ninja (Horador) → Enlaces para OBS → «Ver y copiar enlaces»**. Se abre una ventana con:

- un enlace por usuario de Foundry (el máster con su identificador, cada jugador con el suyo), sin los de *Usuarios sin panel*;
- el enlace de **director** de la sala;
- la dirección del **mapa** de Foundry para OBS.

Cada enlace tiene su botón de copiar, y **Copiar todos** copia la lista entera («Nombre: enlace», uno por línea). Los enlaces se generan en el momento con los usuarios y ajustes actuales: si creas un usuario o cambias la sala, vuelve a abrir la ventana.

### Cómo es cada enlace


```
https://vdo.ninja/?view=LunaRoja01&solo&room=MiPartida2026&cleanoutput&password=MiClave
```

- `view`: el identificador de esa persona (apartado 5).
- `room` y `password`: los mismos que en los ajustes del módulo.
- `cleanoutput`: sin botones ni textos sobre el vídeo.
- Añade `&novideo` si solo quieres su audio.

En la fuente de navegador de OBS:

- Ancho y alto: los de la cámara (por ejemplo 1280 × 720).
- Marca **Controlar el audio a través de OBS**, para que la voz de cada persona tenga su propio fader y puedas mandarla a su pista de grabación.

Para mostrar el mapa en la emisión, añade otra fuente de navegador con `https://foundry.midominio.com/join` a tamaño 1920 × 1080. Con clic derecho → **Interactuar**, entra con el usuario `OBS`. Como está en *Usuarios sin panel*, no abre panel ni entra en la sala.

Si quieres controlar la sala (silenciar, expulsar, ver quién está): `https://vdo.ninja/?director=MiPartida2026&password=MiClave`.

## 8. Comprobación antes de la partida

- [ ] `https://foundry.midominio.com` abre con candado.
- [ ] Módulo activado y ajustes guardados (sala y contraseña).
- [ ] Un usuario de Foundry por jugador, y el usuario `OBS` si emites.
- [ ] Entrando como máster, el panel muestra tu cámara.
- [ ] Entrando como un jugador desde otro navegador o una ventana privada, los dos os veis.
- [ ] En OBS, la fuente `view=DM01…` (copiada de *Enlaces para OBS*) muestra la cámara del máster.

## 9. Problemas frecuentes

| Síntoma | Causa y solución |
|---|---|
| Aviso «entra por https para poder usar la cámara y el micro» | Se ha entrado por `http://` o por la IP. Usa la dirección `https://` del dominio. |
| Aviso «falta la sala en los ajustes del módulo» | El ajuste *Sala de VDO.Ninja* está vacío (apartado 4). |
| No aparece el panel y no hay aviso | El módulo no está activado en ese mundo, *Mostrar el panel* está desmarcado o el usuario está en *Usuarios sin panel*. |
| El panel sale pero en negro, sin pedir permisos | El navegador bloqueó la cámara para el sitio: candado de la barra de direcciones → permisos → Cámara y Micrófono: Permitir, y recarga. |
| «Cámara en uso» o no la encuentra | Otra aplicación (Discord, Zoom, OBS) tiene la cámara. Ciérrala o elige otra cámara en el engranaje del panel. |
| Se oye eco | Alguien no lleva cascos y su micro recoge los altavoces. Cascos, o que silencie el micro cuando no hable. |
| En OBS no sale una persona | Comprueba su identificador (apartado 5) y que la `room` y la `password` de la URL de OBS son las del módulo. |
| En OBS sale una persona a ratos o la conexión salta | Está emitiendo dos veces: tiene Foundry en dos pestañas o ha abierto además un enlace de VDO.Ninja. |
| Un jugador ve el panel encima del chat o de la barra lateral | Que lo arrastre a otra zona o lo pliegue. La posición se guarda en su navegador. |
| Cambié la sala y alguien sigue en la anterior | Tiene que recargar Foundry (F5). |
| Desinstalé y reinstalé el módulo y vuelve a salir la sala de antes | Es normal en Foundry: la sala, la contraseña y el resto de ajustes se guardan **en el mundo** (`worlds/<mundo>/data/settings`), no en la carpeta del módulo, y desinstalar no los borra. Para cambiar de sala, cámbiala en los ajustes del módulo (apartado 4) y que todos recarguen. Para empezar de cero, deja la sala en blanco y guarda: el panel no se abre hasta que pongas otra. Un mundo nuevo empieza sin sala. La posición y el tamaño del panel se guardan aparte, en cada navegador. |
