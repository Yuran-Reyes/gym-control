const $ = (id) => document.getElementById(id);
const KEY = "gym-duo-v1";
const today = () => isoLocal();
let state;
try {
  state = JSON.parse(localStorage.getItem(KEY));
} catch {
  // Leave original storage untouched until the user recovers it.
}
const unreadable = localStorage.getItem(KEY) !== null && !validBackup(state);
if (!validBackup(state)) state = { people: {}, shop: {} };
state.shop = record(state.shop) ? state.shop : {};
migrate(localStorage, state, today());

let who = PROFILES.includes(state.who) ? state.who : "Yuran";
let page = "Inicio",
  day = 0,
  menuDate = today(),
  audio;
const person = () => (state.people[who] ??= blankPerson(today()));
const displayName = () => (who === "Ali" ? "Ali" : "Yurán");
const lb = (kg) => Number((kg * LB_PER_KG).toFixed(2));
const completed = () => weeklySessions(person().logs, today());
const esc = (value) =>
  String(value ?? "").replace(
    /[&<>"']/g,
    (char) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[char],
  );
function save({ remote = false } = {}) {
  try {
    if (unreadable) throw new Error();
    state.who = who;
    localStorage.setItem(KEY, JSON.stringify(state));
    if (!remote) scheduleSync();
    return true;
  } catch {
    notice("El navegador no pudo guardar. Exportá un respaldo antes de salir.");
    return false;
  }
}
function notice(message) {
  $("notice").textContent = message;
}
function button(label, action, primary = false) {
  return `<button type="button" ${primary ? 'class="primary"' : ""} onclick="${action}">${label}</button>`;
}
const tabs = ["Inicio", "Entrenar", "Comidas", "Progreso", "Coach"];
let formChanged = false;
let tabMotion;
function go(next, swipeDirection = 0) {
  tabMotion?.cancel();
  if ($("utility-menu").open) $("utility-menu").close();
  page = next;
  render();
  window.scrollTo(0, 0);
  if (
    swipeDirection &&
    !matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    tabMotion = $("app").animate(
      [
        { transform: `translateX(${swipeDirection * 12}px)`, opacity: 0.65 },
        { transform: "translateX(0)", opacity: 1 },
      ],
      { duration: 200, easing: "ease-out" },
    );
  }
}
let renderedView;
function render() {
  const viewKey = `${who}/${page}/${page === "Sesión" ? day : ""}`;
  const openPanels =
    viewKey === renderedView
      ? Array.from(
          $("app").querySelectorAll("details[data-panel][open]"),
          (panel) => panel.id,
        )
      : [];
  renderedView = viewKey;
  if (scaleRequest) cancelScaleReading();
  document.documentElement.dataset.profile = who;
  document.querySelector('meta[name="theme-color"]').content =
    who === "Ali" ? "#211522" : "#101a26";
  $("profile").value = who;
  $("nav").innerHTML = tabs
    .map(
      (name) =>
        `<button ${page === name || (["Sesión", "Pierna", "Clases"].includes(page) && name === "Entrenar") ? 'aria-current="page"' : ""} onclick="go('${name}')">${name}</button>`,
    )
    .join("");
  const views = {
    Inicio: home,
    Entrenar: training,
    Sesión: session,
    Pierna: legSession,
    Clases: classLibrary,
    Comidas: food,
    Progreso: progress,
    Coach: coach,
  };
  $("app").innerHTML = views[page]();
  formChanged = false;
  for (const id of openPanels) {
    const panel = $(id);
    if (panel) panel.open = true;
  }
  tickRest();
}
function currentBlock() {
  return trainingBlock(person().logs, today());
}
function workout(index) {
  const saved = person().draftBlocks?.[index];
  const block =
    Number.isSafeInteger(saved) && saved >= 0 ? saved : currentBlock().index;
  if (
    who === "Yuran" &&
    (saved == null || person().goalPlanDrafts?.[index] === true)
  )
    return yuranGoalPlans[block % 2][index];
  return (block % 2 ? alternatePlans : plans)[who][index];
}
function workoutFocus(index) {
  const [name, ids] = workout(index);
  return workout(index) === plans[who][index]
    ? sessionFocus[who][index]
    : `${name}. ${who === "Yuran" && index === 3 ? "Conservá tres a cuatro repeticiones en reserva." : `${ids.length} ejercicios.`}`;
}
function home() {
  const date = today();
  const weekday = dayNumber(date) - monday(date);
  const schedule = scheduledDays(date, person().weekMove);
  const slot = schedule.indexOf(weekday);
  const done = completed();
  const move = suggestWeekMove(who, person(), date);
  const latest = person()
    .measure.slice()
    .sort((a, b) => b.date.localeCompare(a.date))
    .find((item) => item.weight > 0);
  const draft = schedule.findIndex(
    (_, idx) =>
      !done.has(idx) &&
      workout(idx)[1].some((id) => {
        const alternate = benchOptions[id]?.fallback;
        return [id, alternate].some((choice) =>
          person().draft[`${idx}-${choice}`]?.some(
            (set) => set?.kg != null || set?.reps != null || set?.rir != null,
          ),
        );
      }),
  );
  const next = draft >= 0 ? draft : slot >= 0 && !done.has(slot) ? slot : -1;
  const upcomingDay = Math.min(
    ...schedule.filter(
      (scheduled, index) => scheduled > weekday && !done.has(index),
    ),
  );
  const upcomingOffset = Number.isFinite(upcomingDay)
    ? upcomingDay
    : 7 + sessionDays[0];
  const upcomingDate = isoDay(monday(date) + upcomingOffset);
  const legToday =
    who === "Yuran" &&
    weekday === 4 &&
    slot < 0 &&
    !person().logs.some((log) => log.day === 4 && log.date === date);
  const status =
    draft >= 0
      ? "Tenés una sesión en curso"
      : legToday
        ? "Rutina complementaria de pierna"
        : slot < 0
          ? "Día de descanso"
          : done.has(slot)
            ? "Entrenamiento de hoy registrado"
            : "Entrenamiento de hoy";
  const meals = isMealPrepDay(date)
    ? nutritionDay(cycleIndex(date, state.menuStart), who).meals
    : [];
  return `<section class="hero today-hero"><div class="hero-copy"><small>${calendar[weekday]}</small><h1>Hola, ${displayName()}</h1>
    <p>${status}</p>
    ${
      next >= 0
        ? `<h2>${workout(next)[0]}</h2>`
        : `<p class="today-next">Próxima sesión <strong>${calendar[upcomingOffset % 7]} ${Number(upcomingDate.slice(8))}</strong></p>`
    }
    ${
      legToday && draft < 0
        ? button("Abrir rutina de pierna", "go('Pierna')", true)
        : button(
            draft >= 0
              ? "Retomar sesión"
              : next >= 0
                ? "Entrenar ahora"
                : "Ver semana",
            next >= 0 ? `openDay(${next})` : "go('Entrenar')",
            true,
          )
    }</div>
    <img src="${who === "Ali" ? "assets/ali-dashboard.jpg" : "assets/demo/chest.jpg"}" alt="" width="420" height="270"></section>
    ${
      move
        ? `<section class="card week-change"><h2>Reacomodar mi semana</h2>
      <p>Pasá <strong>${workout(move.slot)[0]}</strong> del ${calendar[sessionDays[move.slot]].toLowerCase()} al <strong>${calendar[move.to].toLowerCase()} ${Number(isoDay(move.week + move.to).slice(8))}</strong>.</p>
      ${button("Aceptar cambio", `acceptWeekMove(${move.slot},${move.to})`, true)}</section>`
        : ""
    }
    <section class="card today-week"><h2>Tu semana</h2>
    <div class="today-days">${calendar
      .map((name, index) => {
        const exercise = schedule.indexOf(index);
        const state =
          exercise < 0
            ? "Descanso"
            : done.has(exercise)
              ? "Sesión registrada"
              : "Sesión pendiente";
        return `<span aria-label="${name}, ${state}" ${index === weekday ? 'aria-current="date"' : ""} class="${exercise < 0 ? "" : done.has(exercise) ? "done" : "planned"}">${name.slice(0, 2)}</span>`;
      })
      .join("")}</div>
    <progress aria-label="Sesiones de esta semana" max="4" value="${done.size}"></progress>
    ${weightDue(person().measure) ? button("Toca pesarte", "go('Progreso')") : ""}
    <div class="line"><span class="muted">Último peso ${latest ? `<strong>${latest.weight} kg</strong>` : "—"}</span>${button("Ver progreso", "go('Progreso')")}</div>
    ${sessionHistory(done.size)}</section>
    <section class="card today-food"><h2>${meals.length ? "Comidas de hoy" : "Fin de semana"}</h2>
    ${meals.length ? `<dl>${meals.map((meal, index) => `<div>${foodPhoto(meal, true)}<dt>${["Desayuno", "Almuerzo", "Cena"][index]}</dt><dd>${meal.name}</dd></div>`).join("")}</dl>` : "<p>El menú preparado cubre de lunes a viernes.</p>"}
    ${weekday === 6 ? "<p>Hoy toca preparar las comidas de lunes a viernes.</p>" : ""}
    ${dayNumber(date) - dayNumber(state.shopStart) >= 15 ? "<p>Ya toca la compra quincenal. Abrí el menú de DUO para ver la lista.</p>" : ""}
    ${button("Ver alimentación", "openMealsToday()")}</section>`;
}
function openMealsToday() {
  menuDate = today();
  go("Comidas");
}
const calendar = [
  "Lunes",
  "Martes",
  "Miércoles",
  "Jueves",
  "Viernes",
  "Sábado",
  "Domingo",
];
function acceptWeekMove(slot, to) {
  const user = person();
  const move = suggestWeekMove(who, user, today());
  if (!move || move.slot !== slot || move.to !== to) {
    render();
    return notice("Revisá la semana. La sugerencia cambió.");
  }
  const previous = user.weekMove;
  user.weekMove = move;
  if (!save()) {
    user.weekMove = previous;
    return;
  }
  render();
  notice("Semana actualizada.");
}
function training() {
  const done = completed();
  const weekday = dayNumber(today()) - monday(today());
  const schedule = scheduledDays(today(), person().weekMove);
  const loggedSets = person()
    .logs.filter((log) => monday(log.date) === monday(today()))
    .reduce(
      (total, log) =>
        total + log.entries.reduce((sum, entry) => sum + entry.sets.length, 0),
      0,
    );
  const block = currentBlock();
  const dayCard = (index) => {
    const name = calendar[index];
    const slot = schedule.indexOf(index);
    const legDay = who === "Yuran" && index === 4;
    return `<div class="card" data-training-day="${slot}" ${weekday === index ? 'aria-current="date"' : ""}><small>${name}${weekday === index ? " · Hoy" : ""}</small>
        <h2>${slot < 0 ? (legDay ? "Rutina de pierna" : "Descanso") : workout(slot)[0]}</h2>
        ${slot < 0 ? "" : `<p>${done.has(slot) ? "Registrada esta semana" : `${workout(slot)[1].length} ejercicios`}</p>${button("Abrir sesión", `openDay(${slot})`, true)}`}
        ${legDay ? button("Abrir rutina de pierna", "go('Pierna')", slot < 0) : ""}</div>`;
  };
  return `<div class="line training-heading"><h1>Tu entrenamiento</h1>${button("Clases extra", "go('Clases')")}</div><p class="muted">Cuatro sesiones por semana · ${loggedSets} series registradas esta semana</p>
    <div class="schedule">${dayCard(weekday)}</div>
    <details id="training-week" class="card" data-panel>
      <summary>Resto de la rutina</summary>
      <div class="schedule">${[...calendar.keys()]
        .filter((index) => index !== weekday)
        .map(dayCard)
        .join("")}</div>
    </details>
    <details id="training-plan" class="card" data-panel><summary>Plan y recuperación</summary>
      <h2>Bloque ${block.index + 1}</h2>
      <p>${
        block.within >= BLOCK_SESSIONS
          ? "Bloque extendido. Varias sesiones recientes quedaron cerca del fallo. El plan se revisa después de cada sesión completa."
          : `${block.within}/${BLOCK_SESSIONS} sesiones completas para revisar la rutina.`
      }</p>
      <progress aria-label="Avance del bloque" max="${BLOCK_SESSIONS}" value="${Math.min(block.within, BLOCK_SESSIONS)}"></progress>
      <p>La base es de 3 series por ejercicio. Los borradores conservan sus series registradas. Con fatiga alta, la próxima sesión empieza con 2${who === "Yuran" ? ", igual que el sábado ligero" : ""}.</p>
      ${recovery()}
    </details>`;
}
const legExercises = {
  legextension: "Extensión de rodilla con rodillo",
  benchhamcurl: "Curl femoral con rodillo",
  seatedcalf: "Elevación de talones sentado en la banca",
};
function legSession() {
  const user = person();
  return `${button("Volver", "go('Entrenar')")}<h1>Rutina de pierna</h1>
    <p>Registrá las series que ya hiciste según la pauta que te dieron. Usá el rodillo solo en las posiciones admitidas por el manual de tu banca.</p>
    ${Object.entries(legExercises)
      .map(([id, title]) => {
        const entries = (user.draft[`4-${id}`] || []).filter(validSet);
        return `<section class="card"><div class="line exercise-title"><h2>${title}</h2>${button("Técnica", `tech('${id}')`)}</div>
        ${entries.map((set, index) => `<p>Serie ${index + 1} · ${lb(set.kg)} lb × ${set.reps} reps</p>`).join("")}
        <form onsubmit="recordLegSet(event, '${id}')">
          <div class="grid">
            <label>Carga hecha (lb)<input name="load" type="number" min="0" step="any" inputmode="decimal" required></label>
            <label>Reps hechas<input name="reps" type="number" min="1" max="1000" inputmode="numeric" required></label>
            <label>Reps en reserva<input name="rir" type="number" min="0" max="10" inputmode="numeric" required></label>
          </div>
          <button>Registrar serie</button>
          ${entries.length ? button("Quitar última serie", `removeLegSet('${id}')`) : ""}
        </form>
      </section>`;
      })
      .join("")}
    ${button("Guardar rutina de pierna", "finishLegSession()", true)}`;
}
function recordLegSet(event, id) {
  event.preventDefault();
  if (who !== "Yuran" || page !== "Pierna" || !Object.hasOwn(legExercises, id))
    return;
  const data = new FormData(event.target);
  const set = {
    kg: Number(data.get("load")) / LB_PER_KG,
    reps: Number(data.get("reps")),
    rir: Number(data.get("rir")),
  };
  if (!validSet(set)) return;
  const sets = (person().draft[`4-${id}`] ??= []);
  sets.push(set);
  if (!save()) {
    sets.pop();
    return;
  }
  render();
}
function removeLegSet(id) {
  if (who !== "Yuran" || page !== "Pierna" || !Object.hasOwn(legExercises, id))
    return;
  const sets = person().draft[`4-${id}`];
  if (!sets?.length) return;
  const last = sets.pop();
  if (!save()) {
    sets.push(last);
    return;
  }
  render();
}
function finishLegSession() {
  if (who !== "Yuran" || page !== "Pierna") return;
  const user = person();
  const keys = Object.keys(legExercises).map((id) => `4-${id}`);
  const entries = keys
    .map((key) => ({
      id: key.slice(2),
      sets: (user.draft[key] || []).filter(validSet),
    }))
    .filter((entry) => entry.sets.length);
  if (!entries.length)
    return notice("Registrá al menos una serie que hayas hecho.");
  const before = { ...user.draft };
  user.logs.push({ id: crypto.randomUUID(), date: today(), day: 4, entries });
  for (const key of keys) delete user.draft[key];
  if (!save()) {
    user.logs.pop();
    user.draft = before;
    return;
  }
  go("Inicio");
  $("session-history").open = true;
  notice("Rutina de pierna guardada.");
}
function openDay(index) {
  day = index;
  go("Sesión");
}
function workoutTarget(id) {
  const target = prescription(id);
  if (
    who !== "Yuran" ||
    (person().draftBlocks?.[day] != null &&
      person().goalPlanDrafts?.[day] !== true)
  )
    return target;
  if (id === "crunchfloor") return { min: 10, max: 15, unit: "reps", rest: 60 };
  if (id === "wristcurl") return { min: 12, max: 20, unit: "reps", rest: 60 };
  if (day !== 3 && id === workout(day)[1][0])
    return { ...target, min: 6, max: 10, rest: 150 };
  return target;
}
function setCount(id) {
  const user = person();
  const review = user.review;
  const draftCount = user.draftCounts?.[day];
  const saved = Number.isInteger(draftCount) ? draftCount : draftCount?.[id];
  if (saved === 2 || saved === 3) return saved;
  if (review?.fatigue === "high") return 2;
  if (who === "Yuran" && day === 3) return 2;
  return 3;
}
function exerciseGoal(previous, target, count) {
  if (!previous || target.unit !== "reps") return "";
  const sets = previous.sets;
  const load = sets[0].kg;
  if (!sets.every((set) => validSet(set) && Math.abs(set.kg - load) < 0.01))
    return "";
  if (sets.some((set) => set.rir < 2 || set.reps < target.min))
    return "Objetivo de hoy · Usá una carga que te deje al menos dos repeticiones en reserva.";
  if (sets.length < count)
    return `Objetivo de hoy · Probá completar las ${count} series con ${lb(load)} lb, si conservás la reserva.`;
  const lowest = Math.min(...sets.map((set) => set.reps));
  return lowest < target.max
    ? `Objetivo de hoy · Con ${lb(load)} lb, buscá ${lowest + 1} repeticiones en la serie más baja, si mantenés al menos dos en reserva.`
    : "";
}
function orderedLogs() {
  return person()
    .logs.slice()
    .reverse()
    .sort((a, b) => b.date.localeCompare(a.date));
}
function plannedExercise(id) {
  const option = Object.hasOwn(benchOptions, id) ? benchOptions[id] : null;
  if (!option) return id;
  const selected = person().exerciseChoices?.[id];
  return selected === id || selected === option.fallback
    ? selected
    : option.initial;
}
function chooseExercise(id, selected) {
  if (!workout(day)[1].includes(id) || !Object.hasOwn(benchOptions, id)) return;
  const option = benchOptions[id];
  if (selected !== id && selected !== option.fallback) return;
  const user = person();
  if (
    !user.exerciseChoices ||
    typeof user.exerciseChoices !== "object" ||
    Array.isArray(user.exerciseChoices)
  )
    user.exerciseChoices = {};
  user.exerciseChoices[id] = selected;
  save();
  render();
}
function previousExercise(id) {
  return orderedLogs()
    .filter(
      (log) => who !== "Yuran" || (day === 3 ? log.day === 3 : log.day !== 3),
    )
    .flatMap((log) => log.entries)
    .find((entry) => entry.id === id && entry.sets.length);
}
function guidedSession(ids) {
  for (const planned of ids) {
    const id = plannedExercise(planned);
    const count = setCount(id);
    const index = Array.from({ length: count }, (_, i) => i).find(
      (i) => !readDraft(id, i)?.complete,
    );
    if (index === undefined) continue;
    const target = workoutTarget(id);
    const timed = target.unit === "segundos";
    const draft = readDraft(id, index);
    const last = previousExercise(id)?.sets[index];
    const previousSet = readDraft(id, index - 1);
    const kg =
      draft?.kg ??
      previousSet?.kg ??
      last?.kg ??
      (timed || id === "crunchfloor" ? 0 : null);
    const reserve = draft?.rir ?? previousSet?.rir;
    const light = who === "Yuran" && day === 3;
    const suggestedReps = guidedReps(
      person().logs.filter(
        (log) => who !== "Yuran" || (log.day === 3) === light,
      ),
      id,
      index,
      kg,
      target,
      today(),
      !light && person().review?.fatigue !== "high",
    );
    return `<div class="card guided"><h2>Siguiente serie</h2>
      <div class="line exercise-title"><p><strong>${E[id][0]}</strong><br><span class="muted">Serie ${index + 1} de ${count} · ${target.min}–${target.max} ${target.unit}${id === "sideplank" ? " por lado" : ""}</span></p>${button("Técnica", `tech('${id}')`)}</div>
      <form id="guided-form" data-guided-exercise="${id}" data-guided-series="${index}" onsubmit="saveGuided(event, '${id}', ${index})">
        <div class="grid guided-fields">
          <label>Carga (lb)<input name="load" type="number" min="0" step="any" inputmode="decimal" value="${kg === null ? "" : lb(kg)}" required></label>
          <label>${timed ? "Segundos hechos" : "Repeticiones hechas"}<input name="amount" type="number" min="1" max="1000" inputmode="numeric" value="${draft?.reps ?? suggestedReps}" required></label>
          <label>${timed ? "Reserva de esfuerzo" : "Reps en reserva"}<select name="reserve" required><option value="">Elegí tu reserva</option>
            ${Array.from({ length: 11 }, (_, value) => `<option value="${value}" ${reserve === value ? "selected" : ""}>${value}</option>`).join("")}
          </select></label>
        </div>
        ${!timed && draft?.reps == null && suggestedReps !== target.min ? '<p class="muted">Reps sugeridas según tus registros. Ajustalas a lo que hagás hoy.</p>' : ""}
        ${timed ? button(`Iniciar cronómetro · ${target.min} s`, `startExerciseTimer('${id}', ${index})`, true) : ""}
        <button type="submit" class="primary">Serie lista</button>
      </form></div>`;
  }
  return (
    '<div class="card guided"><h2>Series listas</h2><p>Guardá la sesión para sumarla al historial.</p>' +
    button("Guardar sesión guiada", "finish()", true) +
    "</div>"
  );
}
function saveGuided(event, id, index) {
  event.preventDefault();
  const values = new FormData(event.target);
  const set = {
    kg: Number(values.get("load")) / LB_PER_KG,
    reps: Number(values.get("amount")),
    rir: Number(values.get("reserve")),
    complete: true,
  };
  if (!validSet(set)) return;
  Object.assign(draftSlot(id, index), set);
  startRest(workoutTarget(id).rest);
  render();
}
function session() {
  const [name, ids] = workout(day);
  const user = person();
  return `${button("Volver", "go('Entrenar')")}<h1>${name}</h1>
    ${guidedSession(ids)}
    <details id="manual-session" class="card" data-panel><summary>Ver ejercicios y editar series</summary>
    <p>${workoutFocus(day)}</p>
    <p class="muted">Sumá ambas mancuernas. Usá 0 lb si entrenás sin pesas. La reserva son las reps que te quedaban.</p>
    ${ids
      .map((planned) => {
        const id = plannedExercise(planned);
        const count = setCount(id);
        const option = Object.hasOwn(benchOptions, planned)
          ? benchOptions[planned]
          : null;
        const target = workoutTarget(id),
          draft = user.draft[`${day}-${id}`] || [];
        const previous = previousExercise(id);
        const advice = progression({
          profile: who,
          id,
          day,
          logs: user.logs,
          review: user.review,
          date: today(),
          target,
          count,
        });
        return `<section class="card"><div class="line exercise-title"><h2>${E[id][0]}</h2>${button("Técnica", `tech('${id}')`)}</div>
        ${
          option
            ? `<label>${option.label}<select onchange="chooseExercise('${planned}', this.value)">
          ${[planned, option.fallback].map((choice) => `<option value="${choice}" ${choice === id ? "selected" : ""}>${E[choice][0]}</option>`).join("")}
        </select></label><p class="muted">${option.prompt}</p>`
            : ""
        }
        <p><strong>${count} × ${target.min}–${target.max} ${target.unit}</strong> · descanso ${target.rest} s</p>
        <p class="muted">${previous ? "Última sesión · " + previous.sets.map((set) => `${lb(set.kg)} lb × ${set.reps}`).join(" / ") : "Empezá ligero y dejá repeticiones en reserva."}</p>
        <p>${advice}</p>
        ${user.review?.fatigue !== "high" && !(who === "Yuran" && day === 3) && !advice.includes("menor incremento") ? `<p>${exerciseGoal(previous, target, count)}</p>` : ""}
        <div class="set" aria-hidden="true"><small>#</small><small>lb</small><small>${target.unit}</small><small>Reserva</small><span></span></div>
        ${Array.from({ length: count }, (_, index) => {
          const set = draft[index];
          return `<div class="set" data-exercise="${id}" data-series="${index}">
            <b>${index + 1}</b>
            ${[
              ["kg", "Libras", 0, "any"],
              ["reps", target.unit, 1, 1],
              ["rir", "Reserva", 0, 1],
            ]
              .map(
                ([key, label, min, step]) =>
                  `<input aria-label="${label} · ${E[id][0]} · serie ${index + 1}" type="number" min="${min}" ${key === "rir" ? 'max="10"' : key === "reps" ? 'max="1000"' : ""} step="${step}" inputmode="${key === "kg" ? "decimal" : "numeric"}" value="${set?.[key] == null ? "" : key === "kg" ? lb(set.kg) : set[key]}" oninput="editSet('${id}',${index},'${key}',this.value)">`,
              )
              .join("")}
            <button type="button" aria-label="Completar serie ${index + 1} de ${E[id][0]}" aria-pressed="${set?.complete === true}" onclick="completeSet('${id}',${index},this)">✓</button>
          </div>`;
        }).join("")}
        ${target.unit === "segundos" ? button("Cronometrar ejercicio", `startNextTimedSet('${id}')`) : ""}
        ${button(`Iniciar descanso · ${target.rest} s`, `startRest(${target.rest})`)}
      </section>`;
      })
      .join("")}
    ${button("Guardar sesión", "finish()", true)} ${button("Guardar sesión parcial", "finish(true)")}</details>`;
}
function readDraft(id, index) {
  return person().draft[`${day}-${id}`]?.[index];
}
function draftSlot(id, index) {
  const user = person();
  const count = setCount(id);
  const counts = (user.draftCounts ??= {});
  const blocks = (user.draftBlocks ??= {});
  if (blocks[day] == null) {
    blocks[day] = currentBlock().index;
    if (who === "Yuran") (user.goalPlanDrafts ??= {})[day] = true;
  }
  if (!Number.isInteger(counts[day])) (counts[day] ??= {})[id] = count;
  const sets = (user.draft[`${day}-${id}`] ??= []);
  sets[index] ??= {};
  return sets[index];
}
function editSet(id, index, key, value) {
  const set = draftSlot(id, index);
  set[key] =
    value === "" ? null : Number(value) / (key === "kg" ? LB_PER_KG : 1);
  set.complete = false;
  document
    .querySelector(`[data-exercise="${id}"][data-series="${index}"] button`)
    .setAttribute("aria-pressed", "false");
  save();
}
function completeSet(id, index, control) {
  const set = readDraft(id, index);
  if (!validSet(set))
    return notice(
      "Completá libras, repeticiones o segundos y reserva para marcar la serie.",
    );
  set.complete = !set.complete;
  control.setAttribute("aria-pressed", String(set.complete));
  save();
  if (set.complete) startRest(workoutTarget(id).rest);
  render();
}
function finish(partial = false) {
  const user = person();
  const entries = workout(day)[1]
    .map(plannedExercise)
    .map((id) => ({
      id,
      sets: Array.from({ length: setCount(id) }, (_, index) =>
        readDraft(id, index),
      ).filter(validSet),
    }));
  if (
    !partial &&
    entries.some((entry) => entry.sets.length !== setCount(entry.id))
  )
    return notice("Completá todas las series o guardá una sesión parcial.");
  if (!entries.some((entry) => entry.sets.length))
    return notice("Agregá al menos una serie válida.");
  if (
    user.logs.some((log) => log.date === today() && log.day === day) &&
    !confirm("Ya registraste este día hoy. ¿Guardar otra sesión?")
  )
    return;
  user.logs.push({
    id: crypto.randomUUID(),
    date: today(),
    day,
    partial,
    entries: entries
      .filter((entry) => entry.sets.length)
      .map((entry) => ({
        id: entry.id,
        sets: entry.sets.map(({ kg, reps, rir }) => ({ kg, reps, rir })),
      })),
  });
  for (const { id } of entries) delete user.draft[`${day}-${id}`];
  if (user.draftCounts) delete user.draftCounts[day];
  if (user.draftBlocks) delete user.draftBlocks[day];
  if (user.goalPlanDrafts) delete user.goalPlanDrafts[day];
  delete user.timer;
  if (save()) notice("Sesión guardada.");
  go("Progreso");
}
function tech(id) {
  const legReference = page === "Pierna" && Object.hasOwn(legExercises, id);
  const exercise = E[id];
  const title = legReference ? legExercises[id] : exercise[0];
  const unit = legReference ? "reps" : prescription(id).unit;
  const source = MEDIA[id];
  const history = orderedLogs()
    .flatMap((log) =>
      log.entries
        .filter((entry) => entry.id === id && (!legReference || log.day === 4))
        .map((entry) => ({
          date: log.date,
          result: entry.sets
            .map((set) => `${lb(set.kg)} lb × ${set.reps} ${unit}`)
            .join(" / "),
        })),
    )
    .slice(0, 8);
  $("modal").innerHTML =
    `<div class="line"><h2>${title}</h2>${button("Cerrar", "closeTechnique()")}</div>
    ${
      source
        ? `<video controls playsinline preload="metadata" loop poster="assets/demo/${id}.jpg" aria-label="Secuencia fotográfica de ${title}">
      <source src="assets/demo/${id}.webm" type="video/webm">
      <source src="assets/demo/${id}.mp4" type="video/mp4">
      <p>Tu navegador no pudo reproducir la secuencia. <a href="assets/demo/${id}.jpg">Ver la fotografía</a>.</p>
    </video>
    <p class="muted">Secuencia de posiciones. ${DEMO_NOTES[id] || ""}</p>`
        : ""
    }
    ${
      legReference
        ? `<p>Las fotos muestran el movimiento con equipo de referencia. Para el rodillo, verificá la posición admitida por el manual de tu banca. El recorrido y el peso de las fotos son ilustrativos; usá la pauta que te dieron.</p>`
        : `<ol>${exercise[3].map((step) => `<li>${step}</li>`).join("")}</ol>
    <p><strong>Clave</strong> · ${exercise[4]}</p><p><strong>Evitar</strong> · ${exercise[5]}</p>
    <p><strong>Alternativa</strong> · ${ALTERNATIVES[id] || "Reducí el recorrido dentro de un rango cómodo."}</p>`
    }
    ${
      history.length
        ? `<details><summary>Historial de este ejercicio</summary>${history
            .map((item) => `<p>${esc(item.date)} · ${item.result}</p>`)
            .join("")}</details>`
        : ""
    }
    ${source ? `<a href="https://github.com/yuhonas/free-exercise-db/tree/f00c92c7dcf1216a928a52c3706c7ce8e2f71ed5/exercises/${source}" target="_blank" rel="noopener">Fotos y licencia de origen</a>` : ""}`;
  $("modal").showModal();
}
function closeTechnique() {
  $("modal").close();
}
$("modal").addEventListener("close", () => $("modal").replaceChildren());
const nutrientText = (values) =>
  values
    .map(
      (value, i) =>
        `${Math.round(value)} ${["kcal", "g proteína", "g carbohidratos", "g grasa"][i]}`,
    )
    .join(" · ");
function isoDay(value) {
  return new Date(value * 86400000).toISOString().slice(0, 10);
}
const mealRangeDate = new Intl.DateTimeFormat("es-CR", {
  day: "numeric",
  month: "long",
  timeZone: "UTC",
});
function foodPhoto(meal, thumbnail = false) {
  const path = `assets/food/${meal.photo}.jpg`;
  return `<img class="${thumbnail ? "food-thumbnail" : "food-photo"}" src="${path}" alt="" width="${thumbnail ? 56 : 480}" height="${thumbnail ? 56 : 300}" loading="lazy" decoding="async">`;
}
function food() {
  const menuWeek = cycleIndex(menuDate, state.menuStart);
  const active = isMealPrepDay(menuDate) ? nutritionDay(menuWeek, who) : null;
  const week = monday(menuDate);
  return `<h1>Comidas</h1>
    <section class="card" aria-label="Calendario de comidas">
      <div class="line">${button("Anterior", "changeMeal(-1)")}${button("Hoy", "selectMealDate(today())")}${button("Siguiente", "changeMeal(1)")}</div>
      <label>Fecha del menú<input type="date" value="${menuDate}" onchange="selectMealDate(this.value)"></label>
      <div class="meal-week" aria-label="Días de esta semana">${calendar
        .map((name, index) => {
          const date = isoDay(week + index);
          return `<button type="button" aria-label="${name} ${date}" aria-pressed="${date === menuDate}" onclick="selectMealDate('${date}')"><small>${name.slice(0, 2)}</small><br>${Number(date.slice(8))}</button>`;
        })
        .join("")}</div>${
        active
          ? `<p>Menú de la semana del ${mealRangeDate.format(week * 86400000)} al ${mealRangeDate.format((week + 4) * 86400000)}</p><strong>${nutrientText(active.totals)}</strong>`
          : `<p>Fin de semana libre. La preparación cubre de lunes a viernes.</p>${button("Ver el menú del lunes", `selectMealDate('${isoDay(week + 7)}')`)}`
      }
    </section>
    ${(active?.meals ?? [])
      .map(
        (
          meal,
          index,
        ) => `<section class="card recipe-card"><figure class="recipe-figure">${foodPhoto(meal)}<figcaption>Foto de referencia</figcaption></figure><small>${["Desayuno", "Almuerzo", "Cena"][index]}</small><h2>${meal.name}</h2><p>${nutrientText(meal.totals)}</p>
      ${index === 1 || index === 2 ? `<p><strong>Bebida para los dos</strong> · Agua natural o ${active.drinks[index === 1 ? 0 : 1][0].toLowerCase()}, sin azúcar añadida.</p><details><summary>Preparar el fresco</summary><p>${active.drinks[index === 1 ? 0 : 1][1]}</p></details>` : ""}
      <details><summary>Ingredientes y preparación</summary><ul>${meal.ingredients.map((item) => `<li>${item.grams} g · ${item.label}</li>`).join("")}</ul><p>${meal.method}</p></details>
      <details><summary>Preparar 10 porciones para los dos</summary><ul>${batchIngredients(
        menuWeek,
        index,
      )
        .map(
          (item) =>
            `<li>${item.grams.toLocaleString("es-CR")} g · ${item.label}</li>`,
        )
        .join(
          "",
        )}</ul><p>Separá cinco porciones de cada perfil con las cantidades individuales de arriba. Prepará o cortá los ingredientes frescos al servir.</p></details></section>`,
      )
      .join("")}`;
}
function showUtilityMenu() {
  const next = isoDay(dayNumber(state.shopStart) + 15);
  const date = page === "Comidas" ? menuDate : today();
  const training = scheduledDays(date, person().weekMove).includes(
    dayNumber(date) - monday(date),
  );
  $("utility-content").innerHTML =
    `    <details id="food-supplements" class="card" data-panel><summary>Suplementos del día</summary>
      <p><strong>Creatina monohidratada</strong> · Si ya decidiste tomarla, va a diario, también en descanso. Puede aumentar el peso por el agua retenida. Podés tomarla con agua junto al almuerzo. Si tenés una cirugía programada o tomás medicación, consultá primero con tu equipo clínico.</p>
      <p><strong>Batido de proteína</strong> · ${training ? "Día de entreno. Si te falta proteína, podés tomarlo después de entrenar." : "Día de descanso. Si te falta proteína, podés acompañar una de tus comidas con el batido."} Mezclalo con agua y usá la porción de la etiqueta.</p>
      <p><strong>Magnesio.</strong> Es un mineral que contribuye a la función muscular. Podés obtenerlo de frijoles, semillas, nueces y hojas verdes. Si estás por operarte o tomás medicamentos, consultá antes de empezar un suplemento. <a href="https://ods.od.nih.gov/factsheets/magnesium-consumer/" target="_blank" rel="noopener">NIH sobre magnesio</a></p>
    </details>
    <details id="food-sources" class="card" data-panel><summary>Fuentes del menú</summary><p class="muted">Los totales corresponden a las comidas. Los frescos y batidos son opcionales. <a href="https://fdc.nal.usda.gov/" target="_blank" rel="noopener">Composición de alimentos del USDA</a> · <a href="https://github.com/Yuran-Reyes/gym-control/blob/main/assets/food/README.md" target="_blank" rel="noopener">Créditos de las fotos</a>.</p></details>
    <details id="food-prep" class="card" data-panel><summary>Preparación del domingo</summary><p>Prepará tres recetas, con cinco porciones de cada perfil por receta. Porcioná los ingredientes cocidos y etiquetá los recipientes. Refrigerá dentro de dos horas a 4 °C o menos. Congelá desde el domingo las porciones que superarían 3–4 días refrigeradas. Descongelá en refrigeradora y recalentá sobras a 74 °C.</p>
    <a href="https://ask.fsis.usda.gov/article/How-do-I-handle-leftovers-safely" target="_blank" rel="noopener">Guía del USDA</a></details>
    <details id="food-shopping" class="card" data-panel><summary>Compras para dos</summary><p>Compras de lunes a viernes · próxima compra ${next}. Agregá los ingredientes de los frescos que querás preparar. Los gramos corresponden a la porción comestible en el estado indicado. Para comprar carnes crudas o granos secos, ajustá por el rendimiento de tu preparación.</p>
    ${shoppingList(state.shopStart, state.menuStart)
      .map(
        (item) =>
          `<label class="check"><input type="checkbox" ${state.shop[item.key] ? "checked" : ""} onchange="checkShopping('${item.key}',this.checked)">${item.label} · ${item.grams.toLocaleString("es-CR")} g</label>`,
      )
      .join("")}
    ${button("Iniciar nueva quincena", "newShopping()")}</details>`;
  $("utility-menu").showModal();
}
function changeMeal(step) {
  selectMealDate(isoDay(dayNumber(menuDate) + step));
}
function selectMealDate(date) {
  if (!validDate(date)) return;
  menuDate = date;
  render();
}
function checkShopping(key, value) {
  state.shopStart ??= today();
  state.shop[key] = value;
  save();
}
function newShopping() {
  if (!confirm("¿Reiniciar la lista de compras para los próximos 15 días?"))
    return;
  state.shopStart = today();
  state.shop = {};
  save();
  $("utility-menu").close();
  showUtilityMenu();
  $("food-shopping").open = true;
}
const measures = [
  ["weight", "Peso (kg)"],
  ["waist", "Cintura (cm)"],
  ["hip", "Cadera (cm)"],
  ["thigh", "Muslo (cm)"],
  ["chest", "Pecho (cm)"],
  ["arm", "Brazo (cm)"],
];
function measureFields(fields) {
  return fields
    .map(
      ([key, label]) =>
        `<label>${label}<input name="${key}" type="number" min="1" max="350" step=".01" inputmode="decimal"></label>`,
    )
    .join("");
}
function weeklyReadout(user, weeks, date) {
  const [previous, current] = weeks.slice(-2);
  const dates = (week) =>
    new Set(
      user.measure
        .filter(
          (entry) =>
            entry.weight > 0 &&
            entry.date >= week.start &&
            entry.date <= week.end,
        )
        .map((entry) => entry.date),
    ).size;
  const hasTrend = dates(previous) >= 2 && dates(current) >= 2;
  const difference = hasTrend
    ? Number((current.weight - previous.weight).toFixed(2))
    : null;
  const recent = orderedLogs().find(
    (log) => log.date >= current.start && log.date <= date,
  );
  const match =
    recent &&
    sessionComparison(recent, user.logs, who).find(
      ({ id }) => Object.hasOwn(E, id) && prescription(id).unit !== "segundos",
    );
  if (!hasTrend && !match) return "";
  return `<p><strong>Peso y rendimiento esta semana</strong></p>
    <p>${hasTrend ? `Peso promedio ${difference > 0 ? "+" : ""}${difference} kg frente a los siete días anteriores.` : "El peso aún tiene pocas lecturas para comparar las dos semanas."}
    ${match ? `${E[match.id][0]} a ${lb(match.set.kg)} lb: ${match.previous.reps} → ${match.set.reps} ${prescription(match.id).unit}.` : "Aún no hay una serie comparable a la misma carga."}</p>`;
}
function recentProgress(user) {
  const mainLifts = [
    ...new Set(
      [plans, alternatePlans].flatMap((program) =>
        program[who]
          .slice(0, who === "Yuran" ? 3 : 4)
          .flatMap(([, ids]) =>
            [ids[0], benchOptions[ids[0]]?.fallback].filter(Boolean),
          ),
      ),
    ),
  ];
  const weeks = fourWeekSummary(user.measure, user.logs, mainLifts, today());
  const format = new Intl.NumberFormat("es-CR", { maximumFractionDigits: 1 });
  const trend = (key) => {
    const values = weeks.map((week) => week[key]).filter(Number.isFinite);
    if (values.length < 2)
      return "Hace falta medir en dos semanas distintas para comparar.";
    const change = Math.round((values.at(-1) - values[0]) * 10) / 10;
    return `${change > 0 ? "+" : ""}${format.format(change)} ${key === "weight" ? "kg" : "cm"} entre la primera y la última semana con datos.`;
  };
  const rows = [
    ["Peso promedio (kg)", "weight"],
    ["Cintura promedio (cm)", "waist"],
  ].map(
    ([label, key]) =>
      `<tr><th scope="row">${label}</th>${weeks.map((week) => `<td>${week[key] === null ? "—" : format.format(week[key])}</td>`).join("")}</tr>`,
  );
  const lifts = mainLifts.filter((id) =>
    weeks.some((week) => week.strongest.has(id)),
  );
  return `<section class="card"><h2>Últimas 4 semanas</h2>
    ${weeklyReadout(user, weeks, today())}
    <p><strong>Peso</strong> · ${trend("weight")}</p>
    <p><strong>Cintura</strong> · ${trend("waist")}</p>
    <div class="progress-table"><table><thead><tr><th scope="col">Medida</th>${weeks
      .map(
        (week) =>
          `<th scope="col"><time datetime="${week.start}" title="${week.start} a ${week.end}">${week.start.slice(8)}/${week.start.slice(5, 7)}</time></th>`,
      )
      .join("")}</tr></thead>
    <tbody>${rows.join("")}</tbody></table></div>
    ${who === "Yuran" ? "<p>Para tu meta de cintura, compará la tendencia de peso y medidas con la fuerza a la misma carga. El trabajo de abdomen fortalece esa zona; la reducción de grasa es general.</p>" : ""}
    <h3>Ejercicios principales</h3>
    <p class="muted">Serie con más carga de cada semana. Las fechas indican el inicio de cada semana del resumen.</p>
    ${
      lifts.length
        ? `<div class="progress-table"><table><thead><tr><th scope="col">Ejercicio</th>${weeks
            .map(
              (week) =>
                `<th scope="col">${week.start.slice(8)}/${week.start.slice(5, 7)}</th>`,
            )
            .join("")}</tr></thead>
    <tbody>${lifts
      .map(
        (id) =>
          `<tr><th scope="row">${E[id][0]}</th>${weeks
            .map((week) => {
              const set = week.strongest.get(id);
              return `<td>${set ? `${lb(set.kg)} lb<br>× ${set.reps}` : "—"}</td>`;
            })
            .join("")}</tr>`,
      )
      .join("")}</tbody></table></div>`
        : "<p>Registrá un ejercicio principal con carga para ver tu evolución.</p>"
    }</section>`;
}
function workoutRecap(user) {
  const log = orderedLogs().find(
    (item) => item.date === today() && item.day !== 4,
  );
  if (!log) return "";
  const comparisons = sessionComparison(log, user.logs, who).filter((item) =>
    Object.hasOwn(E, item.id),
  );
  const total = log.entries.reduce((sum, entry) => sum + entry.sets.length, 0);
  return `<section class="card workout-recap" aria-label="Resumen del entrenamiento de hoy">
    <h2>${log.partial ? "Tu sesión parcial de hoy" : "Tu entrenamiento de hoy"}</h2>
    <p>${total} series guardadas · ${log.entries.length} ejercicios</p>
    ${
      comparisons.length
        ? `<ul>${comparisons
            .map((item) => {
              const unit = prescription(item.id).unit;
              const delta = item.set.reps - item.previous.reps;
              const quantity = unit === "por lado" ? "reps por lado" : unit;
              return `<li><strong>${E[item.id][0]}</strong> · ${item.set.reps} ${quantity} a ${lb(item.set.kg)} lb
        <br><span class="muted">${delta > 0 ? "+" : ""}${delta} ${quantity} respecto al ${item.date} con la misma carga.</span></li>`;
            })
            .join("")}</ul>`
        : "<p class='muted'>La comparación aparece cuando tenés dos días con el mismo ejercicio y la misma carga.</p>"
    }
  </section>`;
}
const androidScale = navigator.userAgent.includes(" GymControlDUOAndroid/1");
let scaleRequest;
function scaleControls() {
  if (!androidScale) return "";
  return `<div>
    ${button(`Pesarte como ${displayName()}`, "startScaleReading()", true)}
    <button id="scale-cancel" type="button" onclick="cancelScaleReading()" hidden>Cancelar lectura</button>
    <p id="scale-status" class="muted" role="status">Subite a la balanza después de iniciar. El peso estable se guarda automáticamente en este perfil.</p>
  </div>`;
}
function scaleCommand(action, id) {
  window.location.href = `gymduo://scale/${action}/${id}`;
}
function startScaleReading() {
  if (!androidScale || scaleRequest || !$("scale-status")) return;
  const id = crypto.randomUUID();
  scaleRequest = {
    id,
    profile: who,
    date: today(),
    timeout: setTimeout(() => {
      scaleCommand("cancel", id);
      receiveScaleReading(id, 0, "timeout");
    }, 45000),
  };
  $("scale-cancel").hidden = false;
  $("scale-status").textContent =
    "Subite a la balanza y esperá a que el peso se estabilice.";
  scaleCommand("start", id);
}
function clearScaleRequest() {
  clearTimeout(scaleRequest.timeout);
  scaleRequest = undefined;
  $("scale-cancel").hidden = true;
}
function cancelScaleReading() {
  if (!scaleRequest) return;
  const { id } = scaleRequest;
  clearScaleRequest();
  $("scale-status").textContent = "Lectura cancelada.";
  scaleCommand("cancel", id);
}
function receiveScaleReading(id, kg, status) {
  if (!scaleRequest || scaleRequest.id !== id) return;
  const { profile, date } = scaleRequest;
  clearScaleRequest();
  const message = $("scale-status");
  if (profile !== who || date !== today()) {
    message.textContent =
      "Iniciá otra lectura para el perfil y la fecha actuales.";
    return;
  }
  if (status === "ok" && Number.isFinite(kg) && kg >= 2 && kg <= 180) {
    const weight = Number(kg.toFixed(2));
    const entries = person().measure;
    if (
      entries.some((entry) => entry.date === date && entry.weight === weight)
    ) {
      message.textContent = `Ya tenés ${weight} kg registrados hoy en el perfil de ${displayName()}.`;
      return;
    }
    entries.push({
      id,
      date,
      weight,
      source: "yoda1",
      measuredAt: new Date().toISOString(),
    });
    if (!save()) {
      entries.pop();
      message.textContent =
        "No se pudo guardar el peso. Podés intentar otra vez.";
      return;
    }
    $("weight-card").outerHTML = weightCard(person());
    $("measurement-history").innerHTML = measurementHistory(entries);
    $("progress-summary").innerHTML = recentProgress(person());
    const confirmation = `${weight} kg guardados en el historial de ${displayName()}.`;
    $("scale-status").textContent = confirmation;
    notice("Pesaje guardado.");
    return;
  }
  const messages = {
    timeout:
      "No llegó un peso estable. Cerrá OKOK si está abierta y volvé a pesarte.",
    permission:
      "Permití el acceso a dispositivos cercanos en los ajustes de Android y volvé a intentar.",
    bluetooth: "Activá Bluetooth en el teléfono y volvé a intentar.",
    paused: "Se pausó la lectura. Volvé a iniciarla cuando estés listo.",
  };
  message.textContent =
    messages[status] ||
    "No se pudo leer la balanza. Podés ingresar el peso a mano.";
}
function weightDue(entries) {
  const date = today();
  const last = entries.reduce((latest, item) => {
    return item.weight > 0 && item.date <= date && item.date > latest
      ? item.date
      : latest;
  }, "");
  return !last || dayNumber(date) - dayNumber(last) >= 7;
}
function weighInCalendar(date) {
  const nextMonday = new Date((monday(date) + 7) * 86400000)
    .toISOString()
    .slice(0, 10)
    .replaceAll("-", "");
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: "Pesaje semanal en DUO",
    dates: `${nextMonday}T070000/${nextMonday}T070500`,
    recur: "RRULE:FREQ=WEEKLY;BYDAY=MO",
  });
  return `https://calendar.google.com/calendar/render?${params}`;
}
function weightCard(user) {
  const date = today();
  const format = new Intl.NumberFormat("es-CR", { maximumFractionDigits: 2 });
  const weighIns = user.measure
    .filter((item) => item.weight > 0 && item.date <= date)
    .slice()
    .reverse()
    .sort(
      (a, b) =>
        b.date.localeCompare(a.date) ||
        String(b.measuredAt || "").localeCompare(String(a.measuredAt || "")),
    );
  const last = weighIns[0];
  const [previous, current] = fourWeekSummary(user.measure, [], [], date).slice(
    -2,
  );
  const weeks = current.weight !== null && previous.weight !== null;
  const delta = weeks
    ? Number((current.weight - previous.weight).toFixed(2))
    : null;
  return `<section id="weight-card" class="card weight-card"><h2>Tu peso</h2>
    <div class="weight-overview">
      <div><span class="muted">Último pesaje</span><strong>${last ? `${format.format(last.weight)} kg` : "Sin registro"}</strong>
        ${last ? `<small>${esc(last.date)}</small>` : ""}</div>
      <div><span class="muted">Promedio de 7 días</span><strong>${current.weight === null ? "—" : `${format.format(current.weight)} kg`}</strong>
        ${weeks ? `<small>${delta > 0 ? "+" : ""}${format.format(delta)} kg frente a los 7 días anteriores</small>` : ""}</div>
    </div>
    ${scaleControls()}
    <details><summary>Cuándo pesarte y cómo recordarlo</summary>
      <p>${weightDue(user.measure) ? "Podés hacer un pesaje esta semana." : "Ya registraste peso en los últimos siete días."} Elegí una mañana por semana, idealmente a la misma hora, antes de desayunar y con ropa similar.</p>
      <p>Agendá el pesaje para los lunes a las 7 a. m. Al guardarlo en tu calendario, revisá que se repita cada semana y que tenga una alerta.</p>
      <p><a href="${esc(weighInCalendar(date))}">Abrir en Google Calendar</a></p>
      <a href="./downloads/recordatorio-pesaje.ics">Descargar recordatorio (.ics)</a>
    </details>
  </section>`;
}
function measurementHistory(entries) {
  if (!entries.length) return "<p>Aún no hay mediciones.</p>";
  const rows = entries
    .slice()
    .reverse()
    .sort((a, b) => b.date.localeCompare(a.date))
    .map(
      (item) =>
        `<p><strong>${esc(item.date)}</strong> · ${measures
          .filter(([key]) => item[key] > 0)
          .map(([key, label]) => `${label} ${item[key]}`)
          .join(
            " · ",
          )}${item.source === "yoda1" ? " · Bluetooth" : item.source === "cord" ? " · Aproximada con cordón" : ""}</p>`,
    );
  const older = rows.slice(3);
  return (
    rows.slice(0, 3).join("") +
    (older.length
      ? `<details id="older-measurements" data-panel><summary>Ver mediciones anteriores (${older.length})</summary>${older.join("")}</details>`
      : "")
  );
}
function waistTrend() {
  const history = person()
    .measure.filter((item) => item.waist > 0)
    .slice()
    .sort((a, b) => a.date.localeCompare(b.date));
  const latest = history.at(-1);
  if (!latest) return "Registrá tu cintura para ver la tendencia.";
  const previous = history.findLast((item) => item.date < latest.date);
  const delta = previous
    ? Number((latest.waist - previous.waist).toFixed(2))
    : null;
  return `Cintura ${latest.waist} cm${delta === null ? "" : ` · ${delta > 0 ? "+" : ""}${delta} cm desde la medición anterior`}`;
}
function sessionHistory(weeklyCount) {
  return `<details id="session-history" data-panel><summary>${weeklyCount} de 4 sesiones esta semana</summary>${
    orderedLogs()
      .map(
        (
          log,
        ) => `<details><summary>${esc(log.date)} · ${log.day === 4 ? "Rutina de pierna" : `Día ${log.day + 1}`}${log.partial ? " · Parcial" : ""}</summary>
      ${log.entries
        .map(
          (
            entry,
          ) => `<p><strong>${esc(log.day === 4 && Object.hasOwn(legExercises, entry.id) ? legExercises[entry.id] : Object.hasOwn(E, entry.id) ? E[entry.id][0] : entry.id)}</strong><br>
      ${entry.sets.map((set) => `${lb(set.kg)} lb × ${set.reps} ${Object.hasOwn(E, entry.id) ? prescription(entry.id).unit : "reps"} · reserva ${set.rir}`).join("<br>")}</p>`,
        )
        .join("")}
      </details>`,
      )
      .join("") || "<p>Aún no hay sesiones.</p>"
  }</details>`;
}
function progress() {
  const user = person();
  return `<h1>Progreso</h1>${weightCard(user)}${workoutRecap(user)}<details id="progress-details" class="card" data-panel><summary>Tendencias de 4 semanas</summary><p>${waistTrend()}</p><div id="progress-summary">${recentProgress(user)}</div></details>
    <details id="manual-measurement" class="card" data-panel><summary>Registrar medida manual</summary>
    <form id="measurement-form" onsubmit="measure(event)"><div class="grid">${measureFields(measures.slice(0, 2))}</div>
    <details><summary>Otras medidas opcionales</summary>
      <p class="muted">Usá una cinta métrica flexible de costura. Para el brazo, medí el mismo lado a mitad entre hombro y codo, con el brazo relajado y la cinta sin apretar.</p>
      <div class="grid">${measureFields(measures.slice(2))}</div>
    </details>
    <button class="primary">Guardar medición</button></form></details>
    <section class="card"><h2>Historial de mediciones</h2><div id="measurement-history">${measurementHistory(user.measure)}</div></section>
    ${
      user.legacyWorkouts?.length || user.legacyWeights?.length
        ? `<section class="card"><h2>Registros de versiones anteriores</h2>
      ${(user.legacyWorkouts || []).map((item) => `<p>${esc(item.date)} · ${esc(item.title || "Entrenamiento")}</p>`).join("")}
      ${(user.legacyWeights || []).map((item) => `<p>${esc(item.date)} · ${esc(item.name)} · ${item.values.map(esc).join(" / ")} (unidad original)</p>`).join("")}</section>`
        : ""
    }`;
}
function measure(event) {
  event.preventDefault();
  const data = new FormData(event.target);
  const values = Object.fromEntries(
    measures
      .filter(([key]) => data.get(key) !== "")
      .map(([key]) => [key, Number(data.get(key))]),
  );
  if (!Object.keys(values).length)
    return notice("Ingresá al menos una medición.");
  person().measure.push({ id: crypto.randomUUID(), date: today(), ...values });
  if (save()) notice("Medición guardada.");
  render();
}
function recovery() {
  return `<section class="card"><h2>Recuperación</h2><p>${
    who === "Yuran"
      ? "El sábado usá trabajo ligero y dejá 3–4 repeticiones en reserva."
      : "Separá los días de piernas. En días de descanso podés caminar a un ritmo cómodo."
  }</p><p>La rehabilitación y cualquier carga indicada por un profesional se gestionan con tu equipo tratante. Calentá con movimientos cómodos y una serie ligera. Si sentís dolor agudo, inflamación, bloqueo o inestabilidad, suspendé el ejercicio y consultá.</p></section>`;
}
function supplements() {
  return `<section class="card"><h2>Proteína y creatina</h2><p>Contá la proteína de los alimentos. Un suplemento de proteína es opcional y puede completar lo que falte según la etiqueta.</p>
    <p>La creatina monohidratada puede ayudar en esfuerzos breves y repetidos. En estudios con adultos suele usarse entre 3 y 5 g al día. Puede aumentar el peso por retención de agua en el músculo. Si tenés una cirugía programada o tomás medicación, consultá al equipo clínico antes de empezar.</p>
    <a href="https://ods.od.nih.gov/factsheets/ExerciseAndAthleticPerformance-HealthProfessional/" target="_blank" rel="noopener">Referencia del NIH</a></section>`;
}
function coach() {
  return `<h1>Coach</h1><section class="card"><h2>Evaluación de recuperación</h2><p>${person().review ? esc(person().review.message) : "Completá la evaluación antes de probar incrementos."}</p>
    <form onsubmit="reviewSave(event)">
      <label>¿Cómo está tu recuperación?<select name="fatigue" required><option value="">Elegí una opción</option><option value="low">Normal</option><option value="high">Fatiga alta</option></select></label>
      <label>¿Tuviste dolor o inestabilidad?<select name="pain" required><option value="">Elegí una opción</option><option value="yes">Sí</option><option value="no">No</option></select></label>
      <label>¿Completaste las series con buena técnica y reserva?<select name="ready" required><option value="">Elegí una opción</option><option value="yes">Sí</option><option value="no">No</option></select></label>
      <button class="primary">Guardar evaluación</button>
    </form></section>
    <details id="coach-plates" class="card" data-panel><summary>Calculadora de discos</summary><p>Banca Athletic Works MTDP-1007P-1, set Life Sport de 100 lb, barras, mancuernas, bandas y cuerda.</p><p>4 × 10 lb · 6 × 5 lb · 6 × 2,5 lb. Configuración simétrica para una barra.</p>
      <form onsubmit="calcPlates(event)"><label>Peso de la barra (lb)<input name="bar" required type="number" min="0" step="any"></label>
      <label>Peso total buscado (lb)<input name="total" required type="number" min="0" step="any"></label><button>Calcular discos</button></form>
      <p id="plates" aria-live="polite"></p></details>
    ${syncPanel()}
    <details id="coach-backup" class="card" data-panel><summary>Respaldo local</summary><p>El respaldo incluye los dos perfiles, las compras y el archivo de versiones anteriores. Guardalo en un lugar privado.</p>
    ${button("Exportar respaldo", "backup()")}<label>Restaurar respaldo<input type="file" accept="application/json,.json" onchange="restore(this)"></label></details>
    <div class="card"><h2>Actualización de DUO</h2>
    ${button("Buscar y actualizar", "checkAppUpdateManually()")}<p id="update-check-status" role="status" class="muted"></p></div>
    <details id="coach-guidance" class="card" data-panel><summary>Recuperación y suplementos</summary>${recovery()}${supplements()}</details>`;
}
function calcPlates(event) {
  event.preventDefault();
  const data = new FormData(event.target),
    bar = Number(data.get("bar")),
    total = Number(data.get("total"));
  const choice = platePairs()
    .filter(([load]) => load <= total - bar)
    .at(-1);
  $("plates").textContent = choice
    ? `${choice[0] + bar} lb totales · por lado: ${choice[1].join(" + ") || "sin discos"}${choice[1].length ? " lb" : ""}`
    : "El peso buscado es menor que el de la barra.";
}
function reviewSave(event) {
  event.preventDefault();
  const form = new FormData(event.target);
  const pain = form.get("pain") === "yes";
  const fatigue = pain ? "high" : form.get("fatigue");
  const approved = fatigue === "low" && form.get("ready") === "yes";
  person().review = {
    date: today(),
    fatigue,
    approved,
    updatedAt: new Date().toISOString(),
    message: pain
      ? "Suspendé los movimientos dolorosos y consultá."
      : approved
        ? "Recuperación favorable durante 28 días. Evaluá la progresión ejercicio por ejercicio."
        : "Mantené la carga y reevaluá la recuperación.",
  };
  save();
  render();
}
function backup() {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(state)], { type: "application/json" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = "gym-duo-respaldo.json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
async function restore(input) {
  if (!input.files.length) return;
  try {
    const restored = JSON.parse(await input.files[0].text());
    if (restored?.profiles && !restored.people) {
      const legacy = {
        people: {},
        legacy: { gymControlProfiles: JSON.stringify(restored) },
      };
      migrate(localStorage, legacy, today());
      Object.assign(restored, legacy);
      delete restored.profiles;
    }
    if (!validBackup(restored) || !validDate(restored.shopStart || today()))
      throw new Error();
    if (
      !confirm(
        "Esto reemplazará los registros locales. ¿Ya exportaste un respaldo?",
      )
    )
      return;
    if (syncSession)
      return notice(
        "Cerrá la sesión de sincronización antes de restaurar un archivo.",
      );
    restored.shop = record(restored.shop) ? restored.shop : {};
    localStorage.setItem(KEY, JSON.stringify(restored));
    location.reload();
  } catch {
    notice(
      "El archivo no se pudo restaurar. Tus registros locales se conservaron.",
    );
    input.value = "";
  }
}
function unlockAudio() {
  try {
    audio ??= new AudioContext();
    if (audio.state === "suspended") audio.resume().catch(() => {});
  } catch {
    // Visual alert is always available.
  }
}
function startRest(seconds) {
  unlockAudio();
  person().timer = { end: Date.now() + seconds * 1000 };
  save();
  tickRest();
}
function startNextTimedSet(id) {
  const index = Array.from({ length: setCount(id) }, (_, value) => value).find(
    (value) => !readDraft(id, value)?.complete,
  );
  if (index === undefined)
    return notice("Ya completaste las series de este ejercicio.");
  startExerciseTimer(id, index);
}
function startExerciseTimer(id, index) {
  const current = person().timer;
  if (
    current?.exercise &&
    !confirm("Hay un cronómetro de ejercicio activo. ¿Reiniciarlo?")
  )
    return;
  unlockAudio();
  const duration = prescription(id).min;
  person().timer = {
    end: Date.now() + duration * 1000,
    exercise: id,
    day,
    index,
    duration,
  };
  save();
  tickRest();
}
function recordExerciseTime() {
  const timer = person().timer;
  if (!timer?.exercise || page !== "Sesión" || day !== timer.day) return;
  const elapsed = timer.duration - restSeconds(timer);
  if (elapsed <= 0) return;
  if (timer.exercise === "sideplank" && timer.firstSide == null) {
    timer.firstSide = elapsed;
    timer.end = Date.now() + timer.duration * 1000;
    timer.alerted = false;
    delete timer.paused;
    save();
    tickRest();
    return;
  }
  const form = $("guided-form");
  const set = draftSlot(timer.exercise, timer.index);
  if (
    form?.dataset.guidedExercise === timer.exercise &&
    Number(form.dataset.guidedSeries) === timer.index
  ) {
    set.kg =
      form.elements.load.value === ""
        ? null
        : Number(form.elements.load.value) / LB_PER_KG;
    set.rir =
      form.elements.reserve.value === ""
        ? null
        : Number(form.elements.reserve.value);
  }
  set.kg ??= 0;
  set.reps = Math.min(elapsed, timer.firstSide ?? elapsed);
  set.complete = false;
  closeRest();
  render();
  notice(
    `${set.reps} segundos listos. Confirmá Serie lista para registrarlos y comenzar el descanso.`,
  );
}
function restSeconds(timer) {
  return Math.max(
    0,
    timer.paused ?? Math.ceil((timer.end - Date.now()) / 1000),
  );
}
function tickRest() {
  const timer = person().timer;
  $("timer").hidden = !timer;
  document.body.classList.toggle("resting", !!timer);
  if (!timer) return;
  const left = restSeconds(timer);
  const exercise = Object.hasOwn(E, timer.exercise) ? timer.exercise : null;
  $("extraRest").hidden = !!exercise;
  const recordTime = $("recordExerciseTime");
  recordTime.hidden = !exercise || page !== "Sesión" || day !== timer.day;
  recordTime.disabled = left >= timer.duration;
  recordTime.textContent =
    exercise === "sideplank" && timer.firstSide == null
      ? "Iniciar segundo lado"
      : "Usar tiempo";
  $("clock").textContent = [Math.floor(left / 60), left % 60]
    .map((value) => String(value).padStart(2, "0"))
    .join(":");
  $("pauseRest").textContent = timer.paused != null ? "Continuar" : "Pausar";
  $("pauseRest").disabled = left === 0;
  const status =
    left === 0
      ? exercise
        ? "Tiempo de ejercicio terminado"
        : "Descanso terminado"
      : timer.paused != null
        ? "En pausa"
        : exercise
          ? `${E[exercise][0]}${exercise === "sideplank" ? (timer.firstSide == null ? " · Primer lado" : " · Segundo lado") : ""}`
          : "Descanso entre series";
  if ($("timerStatus").textContent !== status)
    $("timerStatus").textContent = status;
  if (left || timer.alerted) return;
  timer.alerted = true;
  navigator.vibrate?.(250);
  if (audio?.state === "running") {
    const oscillator = audio.createOscillator(),
      gain = audio.createGain();
    gain.gain.value = 0.16;
    oscillator.frequency.value = 660;
    oscillator.connect(gain).connect(audio.destination);
    oscillator.start();
    oscillator.stop(audio.currentTime + 0.25);
  }
  save();
}
function toggleRest() {
  const timer = person().timer;
  if (!timer || !restSeconds(timer)) return;
  if (timer.paused != null) {
    unlockAudio();
    timer.end = Date.now() + timer.paused * 1000;
    delete timer.paused;
  } else timer.paused = restSeconds(timer);
  save();
  tickRest();
}
function addRest() {
  const timer = person().timer;
  if (!timer) return;
  unlockAudio();
  if (timer.paused != null) timer.paused += 30;
  else timer.end = Math.max(timer.end, Date.now()) + 30000;
  timer.alerted = false;
  save();
  tickRest();
}
function closeRest() {
  delete person().timer;
  save();
  tickRest();
}
async function pullToSync() {
  if (!navigator.onLine)
    return notice("Sin conexión. Tus registros siguen en este dispositivo.");
  if (syncBusy) return notice("La sincronización ya está en curso.");
  const currentProfile = who;
  const currentPage = page;
  const canRefresh = () =>
    !formChanged &&
    !scaleRequest &&
    !$("utility-menu").open &&
    !$("modal").open;
  if (!syncSession || syncSession.profile !== who) {
    if (canRefresh()) render();
    return notice(
      "Vista actualizada. Conectá tu cuenta en Coach para sincronizar.",
    );
  }
  notice("Sincronizando…");
  await syncNow(true, { refreshProgress: false });
  if (who !== currentProfile || page !== currentPage) return;
  if (canRefresh()) render();
  notice(syncMessage || "Vista actualizada.");
}
function setupGestures() {
  let start;
  const main = document.querySelector("main");
  main.addEventListener("input", (event) => {
    if (event.target.closest("form")) formChanged = true;
  });
  main.addEventListener(
    "touchstart",
    (event) => {
      start = null;
      if (
        event.touches.length !== 1 ||
        event.target.closest(
          "input, select, textarea, button, a, summary, video, .progress-table",
        )
      )
        return;
      const touch = event.touches[0];
      if (touch.clientX < 22 || touch.clientX > innerWidth - 22) return;
      start = { x: touch.clientX, y: touch.clientY, top: window.scrollY <= 2 };
    },
    { passive: true },
  );
  main.addEventListener(
    "touchmove",
    (event) => {
      if (!start || event.touches.length !== 1 || !event.cancelable) return;
      const touch = event.touches[0];
      const dx = Math.abs(touch.clientX - start.x),
        dy = touch.clientY - start.y;
      if (
        (dx > 12 && dx > Math.abs(dy) * 1.6) ||
        (start.top && window.scrollY <= 2 && dy > 8 && dy > dx * 1.6)
      ) {
        event.preventDefault();
      }
    },
    { passive: false },
  );
  main.addEventListener(
    "touchcancel",
    () => {
      start = null;
    },
    { passive: true },
  );
  main.addEventListener(
    "touchend",
    (event) => {
      if (!start || event.touches.length || event.changedTouches.length !== 1)
        return;
      const { x, y, top } = start;
      start = null;
      const touch = event.changedTouches[0];
      const dx = touch.clientX - x,
        dy = touch.clientY - y;
      if (Math.abs(dx) >= 72 && Math.abs(dx) > Math.abs(dy) * 1.6) {
        if (formChanged || scaleRequest) return;
        const position = tabs.indexOf(
          ["Sesión", "Pierna", "Clases"].includes(page) ? "Entrenar" : page,
        );
        const next = tabs[position + (dx > 0 ? -1 : 1)];
        if (next) go(next, dx < 0 ? 1 : -1);
      } else if (
        top &&
        dy >= 90 &&
        dy > Math.abs(dx) * 1.6 &&
        window.scrollY <= 2
      ) {
        pullToSync();
      }
    },
    { passive: true },
  );
}
function init() {
  setupClassPlayer();
  $("brand-menu").onclick = showUtilityMenu;
  setupGestures();
  for (const user of Object.values(state.people)) {
    if (
      !user.draftBlocks ||
      typeof user.draftBlocks !== "object" ||
      Array.isArray(user.draftBlocks)
    )
      user.draftBlocks = {};
    for (const key of Object.keys(user.draft)) {
      const match = /^([0-3])-/.exec(key);
      if (match) user.draftBlocks[match[1]] ??= 0;
    }
  }
  $("profile").onchange = (event) => {
    stopSync();
    who = event.target.value;
    if ($("modal").open) closeTechnique();
    if ($("class-player").open) $("class-player").close();
    save();
    go("Inicio");
    reconnectSync();
  };
  state.shopStart = validDate(state.shopStart || "")
    ? state.shopStart
    : today();
  state.menuStart = validDate(state.menuStart || "")
    ? state.menuStart
    : state.shopStart;
  render();
  save();
  setInterval(tickRest, 250);
  reconnectSync();
  if ("serviceWorker" in navigator) setupAppUpdates();
}
let appRegistration;
let appUpdateReady = false;
let manualUpdateRequested = false;
async function checkAppUpdateManually() {
  const feedback = $("update-check-status");
  if (!feedback) return;
  if (!navigator.onLine) {
    feedback.textContent = "Conectate a internet para buscar cambios.";
    return;
  }
  if (appUpdateReady) {
    location.reload();
    return;
  }
  if (!appRegistration) {
    feedback.textContent =
      "El navegador todavía está preparando las actualizaciones.";
    return;
  }
  manualUpdateRequested = true;
  feedback.textContent = "Buscando cambios…";
  try {
    await appRegistration.update();
    if (appUpdateReady) location.reload();
    else if (appRegistration.installing || appRegistration.waiting) {
      feedback.textContent =
        "Descargando la actualización. DUO te avisará cuando esté lista.";
    } else {
      manualUpdateRequested = false;
      feedback.textContent = "Ya tenés la última versión.";
    }
  } catch {
    manualUpdateRequested = false;
    feedback.textContent =
      "No se pudo buscar la actualización. Probá de nuevo.";
  }
}
async function setupAppUpdates() {
  const workers = navigator.serviceWorker;
  let controller = workers.controller;
  workers.addEventListener("controllerchange", () => {
    const previous = controller;
    controller = workers.controller;
    const banner = $("app-update");
    if (banner && previous && controller && previous !== controller) {
      appUpdateReady = true;
      if (
        (page === "Inicio" || (page === "Coach" && manualUpdateRequested)) &&
        !person().timer &&
        previous.scriptURL === controller.scriptURL
      ) {
        location.reload();
      } else banner.hidden = false;
    }
  });
  try {
    appRegistration = await workers.register("./sw.js", {
      updateViaCache: "none",
    });
  } catch {
    notice("La instalación sin conexión no está disponible todavía.");
    return;
  }
  let lastCheck = 0;
  function checkUpdate() {
    if (
      document.visibilityState !== "visible" ||
      !navigator.onLine ||
      Date.now() - lastCheck < 60000
    )
      return;
    lastCheck = Date.now();
    appRegistration.update().catch(() => {});
  }
  document.addEventListener("visibilitychange", checkUpdate);
  window.addEventListener("online", checkUpdate);
  checkUpdate();
}
