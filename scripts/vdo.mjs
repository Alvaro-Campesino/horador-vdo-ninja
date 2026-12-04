// Cámaras de VDO.Ninja dentro de Foundry (Horador de Surcos).
// Un panel flotante con la sala de VDO.Ninja: cada usuario emite su cámara y su micro con el identificador de su
// enlace y ve a los demás. Necesita Foundry por HTTPS (el navegador no da cámara ni micro en páginas inseguras).
const ID = "horador-vdo-ninja";
const CLAVE_POS = `${ID}.posicion`;

/** «Héctor Pérez» → «HectorPerez01», igual que obs_partida.py (identificador de VDO.Ninja). */
function identificador(nombre) {
  return nombre.normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[^A-Za-z0-9]/g, "") + "01";
}

/** Identificador con el que emite un usuario: el del máster si es GM; si no, el de su nombre. */
function idDe(usuario) {
  return usuario.isGM ? game.settings.get(ID, "idMaster") : identificador(usuario.name);
}

const escapar = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

/** Ventana con los enlaces para OBS: una fuente de navegador por cámara, el director y el mapa. */
class EnlacesOBS extends foundry.applications.api.ApplicationV2 {
  static DEFAULT_OPTIONS = {
    id: `${ID}-enlaces`,
    tag: "div",
    classes: [`${ID}-enlaces`],
    window: { title: "Enlaces de las cámaras para OBS", icon: "fa-solid fa-link", resizable: true },
    position: { width: 760, height: "auto" },
    actions: { copiar: EnlacesOBS.copiar, copiarTodo: EnlacesOBS.copiarTodo }
  };

  /** Lista de [quién, enlace, nota], con los usuarios y ajustes actuales. */
  enlaces() {
    const sala = game.settings.get(ID, "sala").trim();
    const pass = game.settings.get(ID, "contrasena").trim();
    if (!sala) return [];
    // Parámetros sin valor («solo», «cleanoutput») sin el «=» final, como en obs_partida.py
    const vdo = params => {
      const q = new URLSearchParams(params);
      if (pass) q.set("password", pass);
      return `https://vdo.ninja/?${q.toString().replace(/=(&|$)/g, "$1")}`;
    };
    const excluidos = game.settings.get(ID, "excluir").split(",").map(s => s.trim().toLowerCase()).filter(Boolean);
    const filas = [];
    const vistos = new Set();
    const usuarios = [...game.users].sort((a, b) => (b.isGM - a.isGM) || a.name.localeCompare(b.name));
    for (const u of usuarios) {
      if (excluidos.includes(u.name.toLowerCase())) continue;
      const id = idDe(u);
      if (vistos.has(id)) continue;   // varios GM comparten el identificador del máster
      vistos.add(id);
      filas.push([u.isGM ? `${u.name} (máster)` : u.name,
                  vdo({ view: id, solo: "", room: sala, cleanoutput: "" }), `cámara y voz · ${id}`]);
    }
    filas.push(["Director de la sala", vdo({ director: sala }), "para silenciar, expulsar o ver quién está (no va en OBS)"]);
    filas.push(["Mapa de Foundry", `${window.location.origin}/join`,
                `fuente de navegador 1920 × 1080; entrar con un usuario sin panel (${game.settings.get(ID, "excluir").split(",")[0].trim() || "OBS"})`]);
    return filas;
  }

  async _renderHTML() {
    const filas = this.enlaces();
    if (!filas.length) return `<p class="hvn-aviso">Falta la sala de VDO.Ninja en los ajustes del módulo.</p>`;
    const lineas = filas.map(([quien, url, nota]) => `
      <li>
        <div class="hvn-quien"><strong>${escapar(quien)}</strong> <span>${escapar(nota)}</span></div>
        <div class="hvn-fila">
          <input type="text" readonly value="${escapar(url)}">
          <button type="button" data-action="copiar" data-url="${escapar(url)}" title="Copiar"><i class="fa-solid fa-copy"></i></button>
        </div>
      </li>`).join("");
    return `
      <p class="hvn-ayuda">En OBS, añade una <em>fuente de navegador</em> por persona con su enlace (por ejemplo a 1280 × 720)
      y marca «Controlar el audio a través de OBS». Los enlaces salen de los usuarios y ajustes actuales.</p>
      <ul class="hvn-lista">${lineas}</ul>
      <footer class="hvn-pie"><button type="button" data-action="copiarTodo"><i class="fa-solid fa-copy"></i> Copiar todos</button></footer>`;
  }

  _replaceHTML(html, contenido) {
    contenido.innerHTML = html;
    for (const campo of contenido.querySelectorAll("input[readonly]")) campo.addEventListener("focus", () => campo.select());
  }

  static async copiar(_ev, boton) {
    await game.clipboard.copyPlainText(boton.dataset.url);
    ui.notifications.info("Enlace copiado.");
  }

  static async copiarTodo() {
    await game.clipboard.copyPlainText(this.enlaces().map(([quien, url]) => `${quien}: ${url}`).join("\n"));
    ui.notifications.info("Enlaces copiados.");
  }
}

Hooks.once("init", () => {
  game.settings.registerMenu(ID, "enlaces", {
    name: "Enlaces para OBS",
    label: "Ver y copiar enlaces",
    hint: "El enlace de VDO.Ninja de la cámara de cada usuario, para añadirlo como fuente de navegador en OBS.",
    icon: "fa-solid fa-link",
    type: EnlacesOBS,
    restricted: true
  });
  const ajuste = (clave, datos) => game.settings.register(ID, clave, { scope: "world", config: true, ...datos });
  ajuste("sala", { name: "Sala de VDO.Ninja", type: String, default: "" });
  ajuste("contrasena", { name: "Contraseña de la sala", type: String, default: "" });
  ajuste("idMaster", { name: "Identificador del máster", hint: "El del enlace del DM (por defecto DM01).", type: String, default: "DM01" });
  ajuste("excluir", {
    name: "Usuarios sin panel", hint: "Separados por comas. Por ejemplo, el usuario con el que OBS mira la partida.",
    type: String, default: "OBS"
  });
  ajuste("activo", { name: "Mostrar el panel de cámaras", type: Boolean, default: true });
});

Hooks.once("ready", () => {
  if (!game.settings.get(ID, "activo")) return;
  const sala = game.settings.get(ID, "sala").trim();
  if (!sala) return ui.notifications.warn("Cámaras de VDO.Ninja: falta la sala en los ajustes del módulo.");
  const excluidos = game.settings.get(ID, "excluir").split(",").map(s => s.trim().toLowerCase()).filter(Boolean);
  if (excluidos.includes(game.user.name.toLowerCase())) return;
  if (!window.isSecureContext) {
    return ui.notifications.warn("Cámaras de VDO.Ninja: entra por https para poder usar la cámara y el micro.");
  }

  const push = idDe(game.user);
  const etiqueta = game.user.isGM ? `${game.user.name} (DM)` : (game.user.character?.name
    ? `${game.user.name} (${game.user.character.name})` : game.user.name);
  const q = new URLSearchParams({ room: sala, push, label: etiqueta });
  const pass = game.settings.get(ID, "contrasena").trim();
  if (pass) q.set("password", pass);
  // webcam + autostart: entra directamente con la cámara y el micro por defecto; los demás se ven en la cuadrícula.
  const url = `https://vdo.ninja/?${q.toString()}&webcam&autostart&hidetranslate`;

  const panel = document.createElement("section");
  panel.id = ID;
  panel.innerHTML = `
    <header class="hvn-cabecera" title="Arrastra para mover">
      <span class="hvn-titulo"><i class="fa-solid fa-video"></i> Cámaras</span>
      <button type="button" class="hvn-plegar" title="Plegar o desplegar"><i class="fa-solid fa-window-minimize"></i></button>
    </header>
    <iframe src="${url}" allow="camera; microphone; autoplay; fullscreen; display-capture; clipboard-write"
            referrerpolicy="no-referrer"></iframe>`;
  document.body.appendChild(panel);

  // Posición, tamaño y plegado guardados en este navegador
  const guardado = JSON.parse(localStorage.getItem(CLAVE_POS) || "{}");
  for (const k of ["left", "top", "width", "height"]) if (guardado[k]) panel.style[k] = guardado[k];
  if (guardado.plegado) panel.classList.add("plegado");
  const guardar = () => localStorage.setItem(CLAVE_POS, JSON.stringify({
    left: panel.style.left, top: panel.style.top, width: panel.style.width, height: panel.style.height,
    plegado: panel.classList.contains("plegado")
  }));
  new ResizeObserver(() => { if (!panel.classList.contains("plegado")) guardar(); }).observe(panel);

  panel.querySelector(".hvn-plegar").addEventListener("click", () => { panel.classList.toggle("plegado"); guardar(); });

  // Arrastrar por la cabecera (el iframe se tapa mientras, si no se traga el ratón)
  const cabecera = panel.querySelector(".hvn-cabecera");
  cabecera.addEventListener("pointerdown", ev => {
    if (ev.target.closest("button")) return;
    const r = panel.getBoundingClientRect(), dx = ev.clientX - r.left, dy = ev.clientY - r.top;
    panel.classList.add("moviendo");
    cabecera.setPointerCapture(ev.pointerId);
    const mover = e => {
      panel.style.left = Math.max(0, Math.min(window.innerWidth - 120, e.clientX - dx)) + "px";
      panel.style.top = Math.max(0, Math.min(window.innerHeight - 40, e.clientY - dy)) + "px";
      panel.style.right = panel.style.bottom = "auto";
    };
    const soltar = () => {
      panel.classList.remove("moviendo");
      cabecera.removeEventListener("pointermove", mover);
      cabecera.removeEventListener("pointerup", soltar);
      guardar();
    };
    cabecera.addEventListener("pointermove", mover);
    cabecera.addEventListener("pointerup", soltar);
  });
});
