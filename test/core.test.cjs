const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync, existsSync } = require("node:fs");
const { runInNewContext } = require("node:vm");
const {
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
} = require("../core.js");
const {
  nutritionDay,
  shoppingList,
  cycleIndex,
  batchIngredients,
  isMealPrepDay,
} = require("../nutrition.js");
test("ISO dates, distinct training days and Monday rollover", () => {
  const logs = [
    { date: "2026-11-29", day: 0 },
    { date: "2026-11-30", day: 1 },
    { date: "2026-12-02", day: 1 },
    { date: "2026-12-05", day: 3 },
  ];
  assert.deepEqual([...weeklySessions(logs, "2026-12-02")], [1, 3]);
  assert.deepEqual([...weeklySessions(logs, "2026-12-07")], []);
});
test("validates numeric sets and rejects malformed backups", () => {
  assert.equal(validSet({ kg: 0, reps: 12, rir: 0 }), true);
  assert.equal(validSet({ kg: 0, reps: 0, rir: 0 }), false);
  assert.equal(validSet({ kg: "0", reps: 12, rir: 0 }), false);
  assert.equal(
    validBackup({
      people: {
        Yuran: {
          start: "2026-12-02",
          measure: [],
          logs: [{ date: "2026-12-02", day: 0, entries: [{}] }],
          draft: {},
        },
      },
    }),
    false,
  );
});
test("legacy migration preserves raw archive and deduplicates numeric measurements", () => {
  const raw = JSON.stringify({
    profiles: {
      yuran: {
        measurements: [{ date: "2026-12-02", weight: "80" }],
        workouts: [{ date: "2026-12-02", title: "Original" }],
        weights: { a: { history: [{ name: "Original", values: ["15"] }] } },
      },
      ali: { measurements: [] },
    },
  });
  const oldAli = JSON.stringify([{ date: "2/12/2026", w: 60, wa: 72 }]);
  const store = {
    getItem: (key) =>
      ({ gymControlProfiles: raw, ftProgress: oldAli, ali_progress: oldAli })[
        key
      ] ?? null,
  };
  const state = { people: {} };
  migrate(store, state, "2026-12-02");
  migrate(store, state, "2026-12-02");
  assert.equal(state.legacy.gymControlProfiles, raw);
  assert.equal(state.people.Yuran.measure.length, 1);
  assert.deepEqual(state.people.Ali.measure, [
    { date: "2026-12-02", weight: 60, waist: 72 },
  ]);
  assert.equal(state.people.Yuran.legacyWeights.length, 1);
  assert.equal(validBackup(state), true);
});
test("progression requires two consistent sessions and recovery, excludes knee and light day", () => {
  const set = { kg: 10, reps: 12, rir: 2 };
  const options = {
    profile: "Yuran",
    id: "chest",
    day: 0,
    logs: ["2026-11-30", "2026-12-01"].map((date) => ({
      date,
      entries: [{ id: "chest", sets: [set, set] }],
    })),
    review: { date: "2026-11-30", approved: true, fatigue: "low" },
    date: "2026-12-02",
    target: { max: 12, unit: "reps" },
    count: 2,
  };
  assert.match(progression(options), /menor incremento/);
  assert.doesNotMatch(progression({ ...options, day: 3 }), /menor incremento/);
  assert.doesNotMatch(
    progression({ ...options, id: "goblet" }),
    /menor incremento/,
  );
  assert.doesNotMatch(
    progression({ ...options, date: "2026-12-29" }),
    /menor incremento/,
  );
  assert.match(
    progression({ ...options, review: { fatigue: "high" } }),
    /recuperación/,
  );
  assert.doesNotMatch(
    progression({ ...options, logs: options.logs.slice(1) }),
    /menor incremento/,
  );
});
test("inventory uses paired discs and never exceeds 85 lb", () => {
  const inventory = { 10: 2, 5: 3, 2.5: 3 };
  assert.deepEqual(platePairs().at(-1)[0], 85);
  for (const [load, plates] of platePairs()) {
    assert.equal(plates.reduce((a, b) => a + b, 0) * 2, load);
    for (const [plate, max] of Object.entries(inventory))
      assert.ok(plates.filter((x) => x === Number(plate)).length <= max);
  }
});
test("three daily meals and exact shopping aggregation across both profiles", () => {
  const sums = {};
  const start = "2026-12-02";
  for (let offset = 0; offset < 15; offset++) {
    const date = new Date(Date.parse(start) + offset * 86400000)
      .toISOString()
      .slice(0, 10);
    if (!isMealPrepDay(date)) continue;
    const day = cycleIndex(date, start);
    assert.ok(
      nutritionDay(day, "Ali").totals[0] < nutritionDay(day, "Yuran").totals[0],
    );
    for (const profile of ["Yuran", "Ali"]) {
      const data = nutritionDay(day, profile);
      assert.equal(data.meals.length, 3);
      assert.equal(data.totals.length, 4);
      for (const meal of data.meals)
        for (const item of meal.ingredients)
          sums[item.key] = (sums[item.key] || 0) + item.grams;
    }
  }
  assert.ok(
    Math.abs(nutritionDay(0, "Yuran").meals[0].totals[0] - 1109.92) < 0.001,
  );
  assert.deepEqual(
    Object.fromEntries(
      shoppingList(start, start).map(({ key, grams }) => [key, grams]),
    ),
    sums,
  );
});
test("every active exercise has instructions, an alternative, and local licensed media", () => {
  const scripts = ["data.js", "media.js"]
    .map((path) => readFileSync(path, "utf8"))
    .join("\n");
  const { plans, E, MEDIA, ALTERNATIVES } = runInNewContext(
    scripts + "\n({plans,E,MEDIA,ALTERNATIVES})",
  );
  assert.equal(plans.Ali.length, 4);
  assert.equal(plans.Yuran.length, 4);
  assert.ok(
    !plans.Yuran.flatMap(([, ids]) => ids).some((id) =>
      ["goblet", "legcurl", "rdl", "bridge", "sideleg", "deadbug"].includes(id),
    ),
  );
  for (const [, exercises] of Object.values(plans).flat())
    for (const id of exercises) {
      assert.ok(E[id][3].length && MEDIA[id] && ALTERNATIVES[id], id);
      for (const ext of ["jpg", "webm", "mp4"])
        assert.ok(existsSync(`assets/demo/${id}.${ext}`), id);
    }
  assert.match(readFileSync("assets/demo/LICENSE.md", "utf8"), /public domain/);
});

test("calendar repeats across years and profiles get the appropriate dairy and drinks", () => {
  assert.equal(cycleIndex("2027-01-01", "2026-12-02"), 0);
  assert.equal(cycleIndex("2024-02-29", "2024-03-01"), 0);
  assert.equal(cycleIndex("2024-03-04", "2024-03-01"), 1);
  const chicken = batchIngredients(0, 1).find((item) => item.key === "pollo");
  assert.equal(chicken.grams, (175 + 135) * 5);
  for (let index = 0; index < 2; index++) {
    const yuran = nutritionDay(index, "Yuran");
    const ali = nutritionDay(index, "Ali");
    assert.ok(
      !yuran.meals.some((meal) =>
        meal.ingredients.some((item) => item.key === "yogur"),
      ),
    );
    assert.ok(
      ali.meals.some((meal) =>
        meal.ingredients.some((item) => item.key === "yogur"),
      ),
    );
    assert.deepEqual(yuran.drinks, ali.drinks);
  }
});

test("bench alternatives have technique and remain outside Yurán's workout", () => {
  const scripts = ["data.js", "media.js"]
    .map((path) => readFileSync(path, "utf8"))
    .join("\n");
  const { plans, E, MEDIA, benchOptions } = runInNewContext(
    scripts + "\n({plans,E,MEDIA,benchOptions})",
  );
  for (const [exercise, option] of Object.entries(benchOptions)) {
    assert.ok(plans.Ali.some(([, ids]) => ids.includes(exercise)));
    assert.ok(
      !plans.Yuran.some(
        ([, ids]) => ids.includes(exercise) || ids.includes(option.fallback),
      ),
    );
    assert.ok(E[option.fallback][3].length && MEDIA[option.fallback]);
  }
  assert.equal(benchOptions.legextension.initial, "split");
});

test("routine blocks advance after 24 distinct complete training days", () => {
  const logs = Array.from({ length: 24 }, (_, index) => ({
    date: new Date(Date.UTC(2026, 10, 1 + index)).toISOString().slice(0, 10),
    day: index % 4,
    entries: [{ id: "chest", sets: [{ kg: 12, reps: 9, rir: 2 }] }],
  }));
  const [last] = logs.slice(-1);
  assert.deepEqual(
    trainingBlock(
      [...logs.slice(0, -1), { ...last, partial: true }, logs[0]],
      "2026-12-03",
    ),
    { index: 0, within: 23 },
  );
  assert.deepEqual(trainingBlock(logs, "2026-12-03"), { index: 1, within: 0 });
});

test("the block holds after repeated near-failure and rechecks on the next complete day", () => {
  const logs = Array.from({ length: 25 }, (_, index) => ({
    date: new Date(Date.UTC(2026, 11, 4 + index)).toISOString().slice(0, 10),
    day: index % 4,
    entries: [
      {
        id: "chest",
        sets: Array.from({ length: 3 }, () => ({
          kg: 12,
          reps: 9,
          rir: index >= 20 && index <= 22 ? 1 : 3,
        })),
      },
    ],
  }));
  assert.deepEqual(trainingBlock(logs, logs[23].date), {
    index: 0,
    within: 24,
  });
  assert.deepEqual(trainingBlock(logs, logs[24].date), { index: 1, within: 0 });
});
test("guided reps use two same-load days and respect the range and recovery", () => {
  const target = { min: 8, max: 12, unit: "reps" };
  const log = (date, kg, reps, rir) => ({
    date,
    entries: [{ id: "chest", sets: [{ kg, reps, rir }] }],
  });
  const good = [log("2026-12-01", 10, 10, 3), log("2026-12-03", 10, 10, 2)];
  const reps = (logs, ready = true) =>
    guidedReps(logs, "chest", 0, 10, target, "2026-12-04", ready);
  assert.equal(reps(good), 11);
  assert.equal(reps(good, false), 10);
  assert.equal(reps([good[0], log("2026-12-03", 10, 9, 1)]), 8);
  assert.equal(reps([log("2026-12-01", 9, 10, 2), good[1]]), 10);
  assert.equal(
    reps([log("2026-12-01", 10, 12, 3), log("2026-12-03", 10, 12, 3)]),
    12,
  );
});

test("four-week summary keeps missing weeks empty and compares actual loaded sets", () => {
  const measure = [
    { date: "2026-11-05", weight: 93 },
    { date: "2026-11-06", weight: 82, waist: 92 },
    { date: "2026-11-06", waist: 90 },
    { date: "2026-11-12", weight: 80 },
    { date: "2026-12-03", weight: 79, waist: 87 },
  ];
  const logs = [
    {
      date: "2026-11-15",
      entries: [
        {
          id: "chest",
          sets: [
            { kg: 10, reps: 10, rir: 2 },
            { kg: 12, reps: 8, rir: 2 },
          ],
        },
      ],
    },
  ];
  const summary = fourWeekSummary(measure, logs, ["chest"], "2026-12-03");
  assert.equal(summary[0].weight, 81);
  assert.equal(summary[0].waist, 90);
  assert.equal(summary[1].strongest.get("chest").reps, 8);
  assert.equal(summary[2].weight, null);
  assert.equal(summary[3].waist, 87);
});

test("session comparisons require the same exercise, load, and regular or light context", () => {
  const make = (date, day, kg, reps, partial = false) => ({
    date,
    day,
    partial,
    entries: [{ id: "chest", sets: [{ kg, reps, rir: 2 }] }],
  });
  const current = make("2026-12-03", 0, 20, 10);
  const logs = [
    make("2026-11-24", 0, 20, 8),
    make("2026-11-28", 3, 20, 13),
    make("2026-12-01", 0, 20, 5, true),
    make("2026-12-03", 0, 20, 6),
  ];
  const results = sessionComparison(current, logs, "Yuran");
  assert.equal(results[0].previous.reps, 8);
  assert.equal(results[0].set.reps, 10);
  assert.deepEqual(
    sessionComparison(make("2026-12-03", 0, 25, 10), logs, "Yuran"),
    [],
  );
});

test("a missed Tuesday can move to Wednesday only for its own week", () => {
  const user = { start: "2026-11-30", logs: [{ date: "2026-11-30", day: 0 }] };
  const move = suggestWeekMove("Yuran", user, "2026-12-02");
  assert.equal(move.slot, 1);
  assert.equal(move.to, 2);
  assert.deepEqual(scheduledDays("2026-12-02", move), [0, 2, 3, 5]);
  assert.deepEqual(scheduledDays("2026-12-07", move), [0, 1, 3, 5]);
  assert.equal(
    suggestWeekMove("Yuran", { ...user, weekMove: move }, "2026-12-03"),
    null,
  );
  assert.equal(
    suggestWeekMove(
      "Yuran",
      { ...user, review: { fatigue: "high" } },
      "2026-12-02",
    ),
    null,
  );
});
test("recovery rules protect adjacent leg days and the Saturday light session", () => {
  const start = "2026-11-30";
  assert.equal(
    suggestWeekMove(
      "Ali",
      { start, logs: [{ date: "2026-12-01", day: 1 }] },
      "2026-12-02",
    ),
    null,
  );
  assert.equal(
    suggestWeekMove(
      "Yuran",
      {
        start,
        logs: [
          { date: "2026-11-30", day: 0 },
          { date: "2026-12-01", day: 1 },
          { date: "2026-12-03", day: 2 },
        ],
      },
      "2026-12-06",
    ),
    null,
  );
  assert.equal(
    suggestWeekMove("Yuran", { start: "2026-12-02", logs: [] }, "2026-12-02"),
    null,
  );
});
