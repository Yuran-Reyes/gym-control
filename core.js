const LB_PER_KG = 2.20462262185;
const PROFILES = ["Yuran", "Ali"];
const LEGACY_KEYS = [
  "gymControlProfiles",
  "ft2",
  "ftProgress",
  "ftStart",
  "ali_plan_start_v2",
  "ali_state_v2",
  "ali_progress_v2",
  "ali_progress",
];
const DATE = /^\d{4}-\d{2}-\d{2}$/;

function isoLocal(date = new Date()) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}
function dayNumber(date) {
  return Date.parse(date + "T00:00:00Z") / 86400000;
}
function validDate(date) {
  if (typeof date !== "string" || !DATE.test(date)) return false;
  const day = dayNumber(date);
  return (
    Number.isFinite(day) &&
    new Date(day * 86400000).toISOString().slice(0, 10) === date
  );
}
function monday(date) {
  const day = dayNumber(date);
  return day - ((((day + 3) % 7) + 7) % 7);
}
function weeklySessions(logs, date) {
  return new Set(
    logs
      .filter(
        (log) =>
          validDate(log.date) &&
          monday(log.date) === monday(date) &&
          Number.isInteger(log.day) &&
          log.day >= 0 &&
          log.day < 4,
      )
      .map((log) => log.day),
  );
}
const sessionDays = [0, 1, 3, 5];
function scheduledDays(date, move) {
  if (
    move?.week !== monday(date) ||
    !Number.isInteger(move.slot) ||
    move.slot < 0 ||
    move.slot >= sessionDays.length ||
    !Number.isInteger(move.to) ||
    move.to < 0 ||
    move.to > 6 ||
    sessionDays.includes(move.to)
  )
    return sessionDays;
  return sessionDays.map((day, slot) => (slot === move.slot ? move.to : day));
}
function suggestWeekMove(profile, user, date) {
  const week = monday(date);
  const today = dayNumber(date);
  const now = today - week;
  if (
    scheduledDays(date, user.weekMove) !== sessionDays ||
    user.review?.fatigue === "high"
  )
    return null;
  const done = weeklySessions(user.logs, date);
  const actual = user.logs.filter((log) => validDate(log.date));
  const legSlot = (slot) => slot === 0 || slot === 2;
  const occupied = new Set(actual.map((log) => dayNumber(log.date) - week));
  const legDays = new Set(
    actual
      .filter((log) => legSlot(log.day))
      .map((log) => dayNumber(log.date) - week),
  );
  for (const [slot, day] of sessionDays.entries()) {
    if (day < now || done.has(slot)) continue;
    occupied.add(day);
    if (legSlot(slot)) legDays.add(day);
  }
  occupied.add(7);
  legDays.add(7);
  for (const [slot, original] of sessionDays.entries()) {
    if (
      original >= now ||
      week + original < dayNumber(user.start) ||
      done.has(slot) ||
      (profile === "Yuran" && slot === 3)
    )
      continue;
    for (let to = now; to <= 6; to++) {
      if (sessionDays.includes(to) || occupied.has(to)) continue;
      const threeInARow = [to - 2, to - 1, to].some((start) =>
        [start, start + 1, start + 2].every(
          (day) => day === to || occupied.has(day),
        ),
      );
      if (
        threeInARow ||
        (profile === "Ali" &&
          legSlot(slot) &&
          (legDays.has(to - 1) || legDays.has(to + 1)))
      )
        continue;
      return { week, slot, to };
    }
  }
  return null;
}
function validSet(set) {
  return (
    !!set &&
    Number.isFinite(set.kg) &&
    set.kg >= 0 &&
    Number.isInteger(set.reps) &&
    set.reps > 0 &&
    set.reps <= 1000 &&
    Number.isInteger(set.rir) &&
    set.rir >= 0 &&
    set.rir <= 10
  );
}
function sessionComparison(log, history, profile) {
  const previous = history
    .slice()
    .reverse()
    .filter(
      (candidate) =>
        candidate.date < log.date &&
        !candidate.partial &&
        (profile !== "Yuran" || (candidate.day === 3) === (log.day === 3)),
    )
    .sort((a, b) => b.date.localeCompare(a.date));
  const loadKey = (kg) => Math.round(kg * LB_PER_KG * 100);
  return log.entries.flatMap((entry) => {
    const last = previous.find((candidate) =>
      candidate.entries.some((item) => item.id === entry.id),
    );
    if (!last) return [];
    const earlier = last.entries
      .find((item) => item.id === entry.id)
      .sets.filter((set) => validSet(set) && set.kg > 0);
    const current = entry.sets
      .filter((set) => validSet(set) && set.kg > 0)
      .sort((a, b) => b.kg - a.kg || b.reps - a.reps);
    for (const set of current) {
      const match = earlier
        .filter((item) => loadKey(item.kg) === loadKey(set.kg))
        .sort((a, b) => b.reps - a.reps)[0];
      if (match)
        return [{ id: entry.id, set, previous: match, date: last.date }];
    }
    return [];
  });
}
function fourWeekSummary(measurements, logs, exercises, date) {
  const first = dayNumber(date) - 27;
  const days = new Map();
  for (const item of measurements) {
    if (!validDate(item.date)) continue;
    const day = dayNumber(item.date);
    if (day >= first && item.date <= date) {
      const values = days.get(day) || {};
      for (const key of ["weight", "waist"]) {
        if (Number.isFinite(item[key]) && item[key] > 0)
          values[key] = item[key];
      }
      days.set(day, values);
    }
  }
  return Array.from({ length: 4 }, (_, index) => {
    const start = first + index * 7;
    const end = start + 6;
    const iso = (day) => new Date(day * 86400000).toISOString().slice(0, 10);
    const entries = [...days]
      .filter(([day]) => day >= start && day <= end)
      .map(([, values]) => values);
    const averages = Object.fromEntries(
      ["weight", "waist"].map((key) => {
        const values = entries.map((item) => item[key]).filter(Number.isFinite);
        return [
          key,
          values.length
            ? values.reduce((sum, value) => sum + value, 0) / values.length
            : null,
        ];
      }),
    );
    const strongest = new Map();
    for (const log of logs) {
      const day = dayNumber(log.date);
      if (!(day >= start && day <= end)) continue;
      for (const { id, sets } of log.entries) {
        if (!exercises.includes(id)) continue;
        for (const set of sets) {
          if (!validSet(set) || !set.kg) continue;
          const previous = strongest.get(id);
          if (
            !previous ||
            set.kg > previous.kg ||
            (set.kg === previous.kg && set.reps > previous.reps)
          )
            strongest.set(id, set);
        }
      }
    }
    return { start: iso(start), end: iso(end), ...averages, strongest };
  });
}
const BLOCK_SESSIONS = 24;
// Keep the original rotation for blocks that already ended before this release.
const ADAPTIVE_BLOCKS_FROM = "2026-12-04";
function trainingBlock(logs, date) {
  const sessions = new Map();
  for (const log of logs) {
    if (
      log.partial ||
      !validDate(log.date) ||
      log.date > date ||
      !Number.isInteger(log.day) ||
      log.day < 0 ||
      log.day > 3
    )
      continue;
    const sets = log.entries.flatMap((entry) => entry.sets.filter(validSet));
    if (!sets.length) continue;
    const hard =
      sets.length >= 2 &&
      sets.filter((set) => set.rir < 2).length * 2 >= sets.length;
    sessions.set(log.date, hard || sessions.get(log.date) === true);
  }
  let index = 0;
  let within = 0;
  const recent = [];
  for (const [sessionDate, hard] of [...sessions].sort(([first], [second]) =>
    first.localeCompare(second),
  )) {
    within++;
    recent.push(hard);
    if (recent.length > 4) recent.shift();
    if (
      within >= BLOCK_SESSIONS &&
      (sessionDate < ADAPTIVE_BLOCKS_FROM || recent.filter(Boolean).length < 3)
    ) {
      index++;
      within = 0;
      recent.length = 0;
    }
  }
  return { index, within };
}
function guidedReps(logs, id, index, kg, target, date, canAdvance) {
  if (target.unit === "segundos") return "";
  if (!Number.isFinite(kg)) return target.min;
  const days = new Map();
  for (const log of logs) {
    if (log.partial || log.date > date) continue;
    const set = log.entries.find((entry) => entry.id === id)?.sets[index];
    if (!validSet(set)) continue;
    days.set(log.date, set);
  }
  const [latest, previous] = [...days]
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([, set]) => set);
  const sameLoad = (set) => set && Math.abs(set.kg - kg) < 0.01;
  if (!sameLoad(latest)) return target.min;
  const stable =
    canAdvance &&
    sameLoad(previous) &&
    latest.rir >= 2 &&
    previous.rir >= 2 &&
    latest.reps >= target.min &&
    previous.reps >= latest.reps;
  return Math.min(
    target.max,
    latest.rir < 2
      ? Math.min(target.min, latest.reps)
      : latest.reps + Number(stable),
  );
}
function progression({ profile, id, day, logs, review, date, target, count }) {
  const hold = "Mantené la carga y completá el rango con control.";
  if (
    profile === "Yuran" &&
    (![
      "chest",
      "incline",
      "drow",
      "pullover",
      "lyingtri",
      "closepress",
      "bandpull",
      "row",
      "preacher",
      "hammer",
      "seatedpress",
      "seatedlateral",
      "rear",
      "seatedcurl",
    ].includes(id) ||
      day === 3)
  )
    return hold;
  if (review?.fatigue === "high")
    return "Priorizá la recuperación. Evitá aumentar la carga.";
  if (
    !review?.approved ||
    !validDate(review.date) ||
    review.date > date ||
    dayNumber(date) - dayNumber(review.date) >= 28
  )
    return hold;
  if (target.unit !== "reps") return hold;
  const dates = new Map();
  for (const log of logs
    .filter((log) => log.date <= date && (profile !== "Yuran" || log.day !== 3))
    .slice()
    .sort((a, b) => a.date.localeCompare(b.date))) {
    const entry = log.entries.find((entry) => entry.id === id);
    if (entry) dates.set(log.date, entry);
  }
  const recent = [...dates.values()].slice(-2);
  if (
    recent.length !== 2 ||
    !recent.every(
      (entry) =>
        entry.sets.length >= count &&
        entry.sets.every(
          (set) =>
            validSet(set) &&
            set.kg > 0 &&
            set.reps >= target.max &&
            set.rir >= 2,
        ),
    )
  )
    return hold;
  const load = recent[0].sets[0].kg;
  if (
    !recent.every((entry) =>
      entry.sets.every((set) => Math.abs(set.kg - load) < 0.01),
    )
  )
    return hold;
  return "Dos sesiones al máximo del rango con reserva. Probá el menor incremento disponible solo si conservás la técnica.";
}
function platePairs() {
  const combinations = new Map();
  for (let ten = 0; ten <= 2; ten++) {
    for (let five = 0; five <= 3; five++) {
      for (let two = 0; two <= 3; two++) {
        const load = ten * 20 + five * 10 + two * 5;
        const plates = [
          ...Array(ten).fill(10),
          ...Array(five).fill(5),
          ...Array(two).fill(2.5),
        ];
        if (
          !combinations.has(load) ||
          combinations.get(load).length > plates.length
        )
          combinations.set(load, plates);
      }
    }
  }
  return [...combinations].sort(([a], [b]) => a - b);
}
function record(value) {
  return !!value && typeof value === "object" && !Array.isArray(value);
}
function blankPerson(date) {
  return { start: date, logs: [], measure: [], meals: {}, draft: {} };
}
function validBackup(value) {
  if (
    !record(value?.people) ||
    !Object.keys(value.people).every((name) => PROFILES.includes(name))
  )
    return false;
  return Object.values(value.people).every(
    (person) =>
      record(person) &&
      validDate(person.start) &&
      Array.isArray(person.logs) &&
      person.logs.every(
        (log) =>
          validDate(log?.date) &&
          Number.isInteger(log.day) &&
          Array.isArray(log.entries) &&
          log.entries.every(
            (entry) =>
              typeof entry?.id === "string" &&
              Array.isArray(entry.sets) &&
              entry.sets.every(validSet),
          ),
      ) &&
      Array.isArray(person.measure) &&
      person.measure.every(
        (entry) =>
          validDate(entry?.date) &&
          ["weight", "waist", "thigh", "hip", "chest", "arm"].every(
            (key) => entry[key] == null || Number.isFinite(entry[key]),
          ),
      ) &&
      (person.timer == null ||
        (record(person.timer) &&
          Number.isFinite(person.timer.end) &&
          (person.timer.paused == null ||
            Number.isFinite(person.timer.paused)))) &&
      (person.legacyWorkouts == null ||
        (Array.isArray(person.legacyWorkouts) &&
          person.legacyWorkouts.every(record))) &&
      (person.legacyWeights == null ||
        (Array.isArray(person.legacyWeights) &&
          person.legacyWeights.every(
            (entry) => record(entry) && Array.isArray(entry.values),
          ))) &&
      record(person.draft) &&
      Object.values(person.draft).every(
        (sets) =>
          Array.isArray(sets) &&
          sets.every(
            (set) =>
              set == null ||
              (record(set) &&
                ["kg", "reps", "rir"].every(
                  (key) => set[key] == null || Number.isFinite(set[key]),
                )),
          ),
      ),
  );
}
function migrate(store, state, date) {
  const legacy = record(state.legacy) ? state.legacy : {};
  const keys = [
    ...LEGACY_KEYS,
    ...Object.keys(store).filter((key) => key.startsWith("ali_ex_")),
  ];
  for (const key of keys) {
    const raw = store.getItem(key);
    if (raw !== null) legacy[key] ??= raw;
  }
  if (!Object.keys(legacy).length) return;
  state.legacy = legacy;
  if (state.legacyMigrated) return;
  const source = (key) => {
    try {
      return JSON.parse(legacy[key]);
    } catch {
      return null;
    }
  };
  function measurements(person, entries) {
    if (!Array.isArray(entries)) return;
    for (const entry of entries) {
      if (!record(entry)) continue;
      const match = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(entry.date);
      const at = validDate(entry.date)
        ? entry.date
        : match
          ? [
              match[3],
              match[2].padStart(2, "0"),
              match[1].padStart(2, "0"),
            ].join("-")
          : null;
      if (!validDate(at)) continue;
      const measurement = { date: at };
      for (const field of ["weight", "waist", "hip", "thigh", "chest", "arm"]) {
        const value =
          entry[field] ?? entry[{ weight: "w", waist: "wa", hip: "h" }[field]];
        if (
          value !== "" &&
          value != null &&
          Number.isFinite(Number(value)) &&
          Number(value) > 0
        )
          measurement[field] = Number(value);
      }
      if (
        Object.keys(measurement).length > 1 &&
        !person.measure.some(
          (item) =>
            item.date === at &&
            ["weight", "waist", "hip", "thigh", "chest", "arm"].every(
              (key) => (item[key] || 0) === (measurement[key] || 0),
            ),
        )
      )
        person.measure.push(measurement);
    }
  }
  const profiles = source("gymControlProfiles")?.profiles;
  for (const name of PROFILES) {
    const profile = profiles?.[name.toLowerCase()];
    if (!record(profile) && name !== "Ali") continue;
    const person = (state.people[name] ??= blankPerson(date));
    measurements(person, profile?.measurements);
    if (name === "Ali")
      for (const key of ["ali_progress", "ali_progress_v2", "ftProgress"])
        measurements(person, source(key));
    if (Array.isArray(profile?.workouts)) {
      person.legacyWorkouts = profile.workouts.filter((workout) =>
        validDate(workout?.date),
      );
    }
    if (record(profile?.weights)) {
      person.legacyWeights = Object.values(profile.weights).flatMap((weight) =>
        Array.isArray(weight?.history)
          ? weight.history.filter(
              (entry) => record(entry) && Array.isArray(entry.values),
            )
          : [],
      );
    }
  }
  state.legacyMigrated = true;
}
if (typeof module !== "undefined")
  module.exports = {
    isoLocal,
    monday,
    weeklySessions,
    scheduledDays,
    suggestWeekMove,
    trainingBlock,
    guidedReps,
    fourWeekSummary,
    sessionComparison,
    validSet,
    validBackup,
    migrate,
    progression,
    platePairs,
  };
