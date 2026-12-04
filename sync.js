// This publishable key identifies the public client. Row access requires a user session.
const defaultSyncConfig = {
  url: "https://keunnodwqazmaxapwzgf.supabase.co",
  key: "sb_publishable_s14AFth0RKmsnyVNB0kqlA_tM0eI3bM",
};
const syncConfigKey = "gym-duo-sync-config";
let syncSession,
  syncTimeout,
  syncBusy = false;
let syncMessage = "";
const rememberedKey = (profile) => `gym-duo-remember-${profile}`;
let reconnecting;
let syncGeneration = 0;

function remembered(profile) {
  try {
    const value = JSON.parse(localStorage.getItem(rememberedKey(profile)));
    return value &&
      /^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(value.url) &&
      publicCredential(value.key) &&
      typeof value.owner === "string" &&
      typeof value.refresh === "string" &&
      value.refresh
      ? value
      : null;
  } catch {
    return null;
  }
}
function forgetSession(profile) {
  localStorage.removeItem(rememberedKey(profile));
}
function rememberSession(session) {
  try {
    const { url, key, owner, refresh } = session;
    localStorage.setItem(
      rememberedKey(session.profile),
      JSON.stringify({ url, key, owner, refresh }),
    );
  } catch {
    statusSync("La cuenta se conectó. Este navegador no pudo recordarla.");
  }
}
function rememberCurrent(value) {
  const session = syncSession;
  if (!session || session.profile !== who) return;
  session.remember = value;
  if (value) rememberSession(session);
  else forgetSession(who);
}
async function refreshSession(session) {
  const run = async () => {
    const stored = session.remember ? remembered(session.profile) : null;
    if (
      session.restoring &&
      (!stored || stored.owner !== session.owner || stored.url !== session.url)
    )
      return false;
    const refresh =
      stored?.owner === session.owner && stored.url === session.url
        ? stored.refresh
        : session.refresh;
    const response = await api(
      session,
      "/auth/v1/token?grant_type=refresh_token",
      {
        method: "POST",
        body: { refresh_token: refresh },
      },
    );
    if (!response.ok) {
      if (response.code === 400 || response.code === 401) {
        if (stored && remembered(session.profile)?.refresh === refresh)
          forgetSession(session.profile);
        return false;
      }
      throw new Error(
        "Supabase no está disponible. La app volverá a intentar al abrirla.",
      );
    }
    if (
      response.data.user?.id !== session.owner ||
      !response.data.access_token ||
      !response.data.refresh_token
    )
      return false;
    setTokens(session, response.data);
    if (
      session.remember &&
      stored &&
      remembered(session.profile)?.refresh === refresh
    )
      rememberSession(session);
    return true;
  };
  return navigator.locks
    ? navigator.locks.request(rememberedKey(session.profile), run)
    : run();
}
async function reconnectSync() {
  const profile = who;
  if (
    syncSession ||
    reconnecting?.profile === profile ||
    syncBusy ||
    unreadable ||
    !navigator.onLine
  )
    return;
  const stored = remembered(profile);
  const binding = state.people[profile]?.syncOwner;
  if (!stored || binding?.id !== stored.owner || binding?.url !== stored.url)
    return;
  const generation = syncGeneration;
  const session = { ...stored, profile, remember: true, restoring: true };
  reconnecting = session;
  try {
    const restored = await refreshSession(session);
    if (generation !== syncGeneration || who !== profile || syncSession) return;
    if (!restored) {
      statusSync("La sesión expiró. Volvé a conectar tu cuenta.");
      return;
    }
    session.restoring = false;
    syncSession = session;
    if (page === "Coach") render();
    if (syncBusy) scheduleSync();
    else await syncNow(true);
  } catch {
    if (generation === syncGeneration && who === profile)
      statusSync("Sin conexión. Tus registros siguen disponibles.");
  } finally {
    if (reconnecting === session) reconnecting = undefined;
  }
}
async function resumeOrSync() {
  if (syncSession) await syncNow();
  else await reconnectSync();
}

function configForProfile() {
  try {
    return {
      ...defaultSyncConfig,
      ...JSON.parse(localStorage.getItem(syncConfigKey)),
    };
  } catch {
    return defaultSyncConfig;
  }
}
function syncPanel() {
  const config = configForProfile();
  const active = syncSession?.profile === who;
  return `<section class="card"><h2>Sincronización de ${displayName()}</h2>
    <p>Usá una cuenta distinta para cada perfil. Se sincronizan las sesiones, mediciones y evaluación. Los borradores, el cronómetro y las compras se guardan en este dispositivo.</p>
    <p id="syncStatus" role="status">${esc(syncMessage || (active ? "Cuenta conectada" : "Modo local"))}</p>
    ${
      active
        ? button("Sincronizar ahora", "syncNow(true)", true) +
          " " +
          button("Cerrar sesión", "disconnectSync()") +
          `<label class="check"><input type="checkbox" ${active && syncSession.remember ? "checked" : ""} onchange="rememberCurrent(this.checked)">Recordar sesión en este dispositivo personal</label>`
        : `
    <details><summary>Conectar cuenta</summary><form onsubmit="connectSync(event)">
    <details><summary>Configuración del servidor</summary><label>URL de Supabase<input name="url" type="url" value="${esc(config.url || "")}" required></label>
    <label>Clave publicable<input name="key" value="${esc(config.key || "")}" autocomplete="off" required></label></details>
    <label>Correo<input name="email" type="email" autocomplete="username" required></label>
    <label>Contraseña<input name="password" type="password" autocomplete="current-password" required></label>
    <label class="check"><input type="checkbox" required>Sincronizar los registros de este perfil con la cuenta indicada.</label>
    <label class="check"><input type="checkbox" name="remember">Recordar sesión en este dispositivo personal</label><button class="primary">Conectar y sincronizar</button>
    </form></details>
    ${remembered(who) ? button("Olvidar sesión de este dispositivo", "disconnectSync()") : ""}`
    }
    <p class="muted">Si activás Recordar sesión, el navegador guarda un token para reconectar. Usá esa opción en un dispositivo personal y cerrá sesión si lo compartís.</p></section>`;
}
function statusSync(message) {
  syncMessage = message;
  if ($("syncStatus")) $("syncStatus").textContent = message;
}
function publicCredential(key) {
  if (/^sb_publishable_[\w-]+$/.test(key)) return true;
  try {
    const parts = key.split(".");
    return (
      parts.length === 3 &&
      JSON.parse(atob(parts[1].replace(/-/g, "+").replace(/_/g, "/"))).role ===
        "anon"
    );
  } catch {
    return false;
  }
}
async function api(
  session,
  path,
  { method = "GET", body, token, prefer } = {},
) {
  const headers = { apikey: session.key };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body != null) headers["Content-Type"] = "application/json";
  if (prefer) headers.Prefer = prefer;
  const response = await fetch(session.url + path, {
    method,
    headers,
    body: body == null ? undefined : JSON.stringify(body),
    cache: "no-store",
    redirect: "error",
    referrerPolicy: "no-referrer",
    signal: AbortSignal.timeout(12000),
  });
  return {
    code: response.status,
    ok: response.ok,
    data: response.status === 204 ? null : await response.json(),
  };
}
async function connectSync(event) {
  event.preventDefault();
  if (syncBusy || reconnecting?.profile === who || unreadable) return;
  const form = event.target;
  const data = new FormData(form);
  const profile = who;
  const key = String(data.get("key")).trim();
  const url = String(data.get("url")).trim().replace(/\/$/, "");
  if (
    !/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url) ||
    !publicCredential(key)
  ) {
    return statusSync("Ingresá una URL de Supabase y su clave publicable.");
  }
  syncBusy = true;
  const button = form.querySelector("button");
  button.disabled = true;
  statusSync("Conectando…");
  try {
    const session = {
      profile,
      url,
      key,
      remember: data.get("remember") === "on",
    };
    session.rememberPending = session.remember;
    const response = await api(session, "/auth/v1/token?grant_type=password", {
      method: "POST",
      body: { email: data.get("email"), password: data.get("password") },
    });
    if (
      !response.ok ||
      !response.data.user?.id ||
      !response.data.access_token
    ) {
      return statusSync(
        "No se pudo iniciar sesión. Verificá la cuenta y su confirmación.",
      );
    }
    if (who !== profile) return;
    session.owner = response.data.user.id;
    const binding = state.people[profile]?.syncOwner;
    if (binding && (binding.id !== session.owner || binding.url !== url)) {
      return statusSync(
        "Este perfil local ya está vinculado a otra cuenta o proyecto.",
      );
    }
    setTokens(session, response.data);
    if (!session.remember) forgetSession(profile);
    localStorage.setItem(syncConfigKey, JSON.stringify({ url, key }));
    syncSession = session;
  } catch {
    return statusSync("No se pudo conectar con Supabase.");
  } finally {
    syncBusy = false;
    button.disabled = false;
    form.elements.password.value = "";
    if (who !== profile) reconnectSync();
  }
  render();
  await syncNow(true);
}
function setTokens(session, data) {
  session.token = data.access_token;
  session.refresh = data.refresh_token;
  session.expires = Date.now() + (data.expires_in || 3600) * 1000;
}
function stopSync() {
  syncGeneration++;
  syncSession = undefined;
  clearTimeout(syncTimeout);
  statusSync("Modo local");
}
function disconnectSync() {
  const session = syncSession;
  if (session) session.remember = false;
  forgetSession(who);
  stopSync();
  render();
  if (session && navigator.onLine) {
    api(session, "/auth/v1/logout?scope=local", {
      method: "POST",
      token: session.token,
    }).catch(() => {});
  }
}
function scheduleSync() {
  if (
    !syncSession ||
    syncSession.profile !== who ||
    syncBusy ||
    !navigator.onLine
  )
    return;
  clearTimeout(syncTimeout);
  syncTimeout = setTimeout(() => syncNow(), 1400);
}
function mergedRecords(remote = [], local = []) {
  // Historical entries without UUIDs use their original content for matching.
  const canonical = (value) =>
    Array.isArray(value)
      ? value.map(canonical)
      : record(value)
        ? Object.fromEntries(
            Object.keys(value)
              .sort()
              .map((key) => [key, canonical(value[key])]),
          )
        : value;
  const identity = (value) =>
    typeof value.id === "string" ? value.id : JSON.stringify(canonical(value));
  const merged = remote.slice();
  const counts = new Map();
  for (const item of remote) {
    const key = identity(item);
    counts.set(key, (counts.get(key) || 0) + 1);
  }
  for (const item of local) {
    const key = identity(item);
    const count = counts.get(key) || 0;
    if (count) counts.set(key, count - 1);
    else merged.push(item);
  }
  return merged;
}
function syncPayload(remote, local) {
  const reviewStamp = (review) => review?.updatedAt || review?.date || "";
  return {
    start:
      remote?.start && remote.start < local.start ? remote.start : local.start,
    logs: mergedRecords(remote?.logs, local.logs),
    measure: mergedRecords(remote?.measure, local.measure),
    legacyWorkouts: mergedRecords(remote?.legacyWorkouts, local.legacyWorkouts),
    legacyWeights: mergedRecords(remote?.legacyWeights, local.legacyWeights),
    review:
      reviewStamp(remote?.review) > reviewStamp(local.review)
        ? remote.review
        : local.review || null,
  };
}
async function syncNow(interactive = false, { refreshProgress = true } = {}) {
  const session = syncSession;
  if (
    !session ||
    session.profile !== who ||
    syncBusy ||
    unreadable ||
    !navigator.onLine
  )
    return;
  syncBusy = true;
  if (interactive) statusSync("Sincronizando…");
  let requeue = false;
  try {
    if (Date.now() + 60000 >= session.expires) {
      if (!(await refreshSession(session))) {
        if (session === syncSession) {
          disconnectSync();
          statusSync("La sesión expiró. Volvé a conectar tu cuenta.");
        }
        return;
      }
      if (session !== syncSession || who !== session.profile) return;
    }
    const path = "/rest/v1/gym_duo_profiles";
    const rowQuery = `?owner_id=eq.${encodeURIComponent(session.owner)}`;
    for (let attempt = 0; attempt < 3; attempt++) {
      const result = await api(session, path + rowQuery, {
        token: session.token,
      });
      if (!result.ok)
        throw new Error(
          "No se pudo leer el perfil remoto. Verificá la configuración de Supabase.",
        );
      if (session !== syncSession || who !== session.profile) return;
      const row = result.data[0],
        local = person();
      if (row && row.profile !== session.profile) {
        disconnectSync();
        return statusSync(
          "Esta cuenta ya está registrada para el otro perfil.",
        );
      }
      if (
        row &&
        !validBackup({
          people: { [session.profile]: { ...row.payload, draft: {} } },
        })
      ) {
        throw new Error("El registro remoto no tiene un formato compatible.");
      }
      const payload = syncPayload(row?.payload, local);
      const sent = syncPayload(null, local);
      if (
        !row ||
        JSON.stringify(payload) !==
          JSON.stringify(syncPayload(null, row.payload))
      ) {
        const response = await api(
          session,
          row ? path + rowQuery + `&version=eq.${row.version}` : path,
          {
            token: session.token,
            method: row ? "PATCH" : "POST",
            prefer: "return=representation",
            body: row
              ? { payload, version: row.version + 1 }
              : { profile: session.profile, payload },
          },
        );
        if (response.code === 409 || (response.ok && !response.data.length))
          continue;
        if (!response.ok)
          throw new Error(
            "No se pudo guardar el perfil remoto. Tus registros siguen en este navegador.",
          );
      }
      if (session !== syncSession || who !== session.profile) return;
      requeue =
        JSON.stringify(sent) !== JSON.stringify(syncPayload(null, local));
      Object.assign(local, syncPayload(payload, local), {
        syncOwner: { id: session.owner, url: session.url },
      });
      if (save({ remote: true })) {
        statusSync("Sincronizado.");
        if (session.remember && session.rememberPending) {
          session.rememberPending = false;
          rememberSession(session);
        }
      }
      if (
        refreshProgress &&
        page === "Progreso" &&
        !scaleRequest &&
        !document.activeElement?.matches("input")
      )
        render();
      return;
    }
    statusSync("Otro dispositivo está guardando cambios. Reintentando…");
    requeue = true;
  } catch (error) {
    statusSync(
      error instanceof TypeError || error.name === "TimeoutError"
        ? "Sin conexión con Supabase. Los registros locales se conservaron."
        : error.message,
    );
  } finally {
    syncBusy = false;
    if (requeue || (syncSession && syncSession !== session)) scheduleSync();
    if (who !== session.profile && !syncSession) reconnectSync();
  }
}
window.addEventListener("online", resumeOrSync);
window.addEventListener("focus", resumeOrSync);
window.addEventListener("storage", (event) => {
  if (
    event.key === rememberedKey(who) &&
    !event.newValue &&
    syncSession?.remember
  ) {
    stopSync();
    if (page === "Coach") render();
  }
});
