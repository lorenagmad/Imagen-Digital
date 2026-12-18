// xapi.js
// Envío de trazas xAPI (perfil xAPI-SG) al LRS de INDESS
//
// En Imagen digital no hace falta llamarlo a mano: el módulo XA de cada página
// lo carga solo y, cada vez que guarda una acción en el navegador, envía una
// copia anónima al LRS con relay(). El jugador se identifica con su código
// anónimo PF-XXXXXX (el mismo que usa el panel); nunca se envían nombre ni correo.
//
// Uso manual (si se quisiera):
//   import { xapi } from "./xapi.js";
//   xapi.start();
//   xapi.access("escenas/playa", "Playa");
//   xapi.interact("items/llave", "Llave");
//   xapi.select("preguntas/p1", "Pregunta 1", "b", true);
//   xapi.progress("niveles/1", "Nivel 1", 0.5);
//   xapi.complete("niveles/1", "Nivel 1", { score: 80, durationSec: 330 });
//   xapi.complete("", null, { durationSec: 1200 }); // juego completado

const LRS = {
  endpoint: "https://intraindess.uca.es/xapi-juego/",
  key: "a64542629d4db5d3b2e9a64b4bde7636e3ea476a35bdf7d757cb33ef50fa1323",
  secret: "3c5ac5529d255c2c581d336757653280629dbcf4eddd50a44897b463d2bdddc9",
};

const GAME_ID = "https://lorenagmad.github.io/Imagen-Digital"; // IRI único del juego (URL del repo)
const GAME_NAME = "Imagen digital"; // Nombre del juego

// Identificador anónimo del jugador: el código PF-XXXXXX de la identificación
// común del sitio (clave uca_id). Si no hay, uno aleatorio que se mantiene.
function getPlayerId() {
  try {
    const u = JSON.parse(localStorage.getItem("uca_id") || "null");
    if (u && u.anon) return u.anon;
  } catch (e) {}
  let id = null;
  try { id = localStorage.getItem("xapi_player"); } catch (e) {}
  if (!id) {
    id = crypto.randomUUID();
    try { localStorage.setItem("xapi_player", id); } catch (e) {}
  }
  return id;
}

// Identificador de la partida actual
const registration = crypto.randomUUID();

function getActor() {
  const id = getPlayerId();
  return { objectType: "Agent", name: id, account: { homePage: GAME_ID, name: id } };
}

export async function sendStatement(verbId, verbName, object, extra = {}) {
  const statement = {
    id: extra.id || crypto.randomUUID(),
    actor: getActor(),
    verb: { id: verbId, display: { "es-ES": verbName } },
    object,
    context: {
      registration,
      contextActivities: {
        grouping: [
          {
            id: GAME_ID,
            objectType: "Activity",
            definition: { name: { "es-ES": GAME_NAME } },
          },
        ],
      },
      ...extra.context,
    },
    ...(extra.result && { result: extra.result }),
    timestamp: extra.timestamp || new Date().toISOString(),
  };

  try {
    const res = await fetch(LRS.endpoint + "statements", {
      method: "POST",
      keepalive: true, // para que se envíe aunque se cierre la pestaña
      headers: {
        "Content-Type": "application/json",
        "X-Experience-API-Version": "1.0.3",
        Authorization: "Basic " + btoa(LRS.key + ":" + LRS.secret),
      },
      body: JSON.stringify(statement),
    });
    if (!res.ok) console.warn("xAPI error", res.status, await res.text());
  } catch (e) {
    console.warn("xAPI no enviado", e); // nunca debe romper el juego
  }
}

// Ayudante para crear actividades
export function activity(path, name, type) {
  return {
    objectType: "Activity",
    id: path ? `${GAME_ID}/${path}` : GAME_ID,
    definition: {
      name: { "es-ES": name || GAME_NAME },
      type: type,
    },
  };
}

// Tipos de actividad y verbos xAPI-SG
export const TYPES = {
  game: "https://w3id.org/xapi/seriousgames/activity-types/serious-game",
  level: "https://w3id.org/xapi/seriousgames/activity-types/level",
  area: "https://w3id.org/xapi/seriousgames/activity-types/area",
  item: "https://w3id.org/xapi/seriousgames/activity-types/item",
  question: "https://w3id.org/xapi/seriousgames/activity-types/question",
};

export const VERBS = {
  initialized: ["http://adlnet.gov/expapi/verbs/initialized", "inició"],
  accessed: ["https://w3id.org/xapi/seriousgames/verbs/accessed", "accedió"],
  interacted: ["http://adlnet.gov/expapi/verbs/interacted", "interactuó"],
  selected: ["https://w3id.org/xapi/adb/verbs/selected", "seleccionó"],
  progressed: ["http://adlnet.gov/expapi/verbs/progressed", "progresó"],
  completed: ["http://adlnet.gov/expapi/verbs/completed", "completó"],
  // Pausas y reinicios (verbos ADL)
  suspended: ["http://adlnet.gov/expapi/verbs/suspended", "pausó"],
  resumed: ["http://adlnet.gov/expapi/verbs/resumed", "retomó"],
  terminated: ["http://adlnet.gov/expapi/verbs/terminated", "reinició"],
};

// Atajos para usar en el juego
export const xapi = {
  start: () =>
    sendStatement(...VERBS.initialized, activity("", GAME_NAME, TYPES.game)),

  access: (path, name) =>
    sendStatement(...VERBS.accessed, activity(path, name, TYPES.area)),

  interact: (path, name) =>
    sendStatement(...VERBS.interacted, activity(path, name, TYPES.item)),

  select: (path, name, response, success) =>
    sendStatement(...VERBS.selected, activity(path, name, TYPES.question), {
      result: { response: String(response), ...(success !== undefined && { success }) },
    }),

  progress: (path, name, progress) =>
    sendStatement(...VERBS.progressed, activity(path, name, TYPES.level), {
      result: {
        extensions: { "https://w3id.org/xapi/seriousgames/extensions/progress": progress },
      },
    }),

  complete: (path, name, { success = true, score, durationSec } = {}) =>
    sendStatement(...VERBS.completed, activity(path, name, path ? TYPES.level : TYPES.game), {
      result: {
        completion: true,
        success,
        ...(score !== undefined && { score: { raw: score } }),
        ...(durationSec !== undefined && { duration: `PT${durationSec}S` }),
      },
    }),
};

// ---------------------------------------------------------------------------
// Puente con el módulo XA de Imagen digital
// Traduce cada acción guardada en el navegador a una traza xAPI-SG anónima.
//   s    = traza que acaba de guardar XA (misma id y hora, para poder cruzarlas)
//   verb = verbo de XA (launched, attempted, answered, passed…)
//   kind = juego | nivel | reto | herramienta
//   app  = portal | pixel-pimienta | graficas-toner | sin-filtro | formulas
// ---------------------------------------------------------------------------
const FOLDER = { juego: "", nivel: "niveles", reto: "retos", herramienta: "herramientas" };

export function relay(s, { verb, kind, app }) {
  const appPath = app === "portal" ? "" : app;
  const appName = (s.context && s.context.platform) || GAME_NAME;
  const sub = s.object.id.split("/").pop(); // ya va codificado
  const name = s.object.definition.name["es-ES"];
  const path = kind === "juego" ? appPath : [appPath, FOLDER[kind] || kind, sub].filter(Boolean).join("/");

  let v, type;
  if (kind === "juego") {
    type = TYPES.game;
    v = { launched: "initialized", completed: "completed", suspended: "suspended", resumed: "resumed", terminated: "terminated" }[verb];
  } else if (kind === "nivel") {
    type = TYPES.level;
    v = { attempted: "initialized", completed: "completed", failed: "completed", terminated: "terminated" }[verb];
  } else if (kind === "reto") {
    type = verb === "asked" ? TYPES.item : TYPES.question;
    v = { attempted: "accessed", answered: "selected", passed: "completed", failed: "completed", asked: "interacted" }[verb];
  } else {
    type = verb === "experienced" ? TYPES.area : TYPES.item;
    v = verb === "experienced" ? "accessed" : "interacted";
  }
  if (!v) v = "interacted";

  const grouping = [{ id: GAME_ID, objectType: "Activity", definition: { name: { "es-ES": GAME_NAME } } }];
  if (appPath) grouping.push({ id: `${GAME_ID}/${appPath}`, objectType: "Activity", definition: { name: { "es-ES": appName } } });

  return sendStatement(...VERBS[v], activity(path, kind === "juego" ? appName : name, type), {
    id: s.id,
    timestamp: s.timestamp,
    result: s.result,
    context: {
      registration: (s.context && s.context.registration) || registration,
      platform: appName,
      language: "es-ES",
      contextActivities: { grouping },
      extensions: (s.context && s.context.extensions) || {},
    },
  });
}
