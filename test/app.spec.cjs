const { test, expect } = require("@playwright/test");
const nav = (page, name) =>
  page
    .getByRole("navigation")
    .getByRole("button", { name, exact: true })
    .click();
const profile = (page, name) =>
  page.getByLabel("Perfil", { exact: true }).selectOption(name);
const openPanel = async (page, id) => {
  const panel = page.locator(`#${id}`);
  if ((await panel.getAttribute("open")) === null)
    await panel.locator(":scope > summary").click();
};
const trainingDay = (page, day) =>
  page
    .locator(`[data-training-day="${day}"]`)
    .getByRole("button", { name: "Abrir sesión" });
const openTrainingDay = async (page, day) => {
  const session = trainingDay(page, day);
  if (!(await session.isVisible())) await openPanel(page, "training-week");
  await session.click();
};
const openUtility = (page) =>
  page.getByRole("button", { name: "Abrir menú de DUO" }).click();
const closeUtility = (page) =>
  page.getByRole("button", { name: "Cerrar menú" }).click();
const firstSession = async (page) => {
  await nav(page, "Entrenar");
  await openTrainingDay(page, 0);
  await openPanel(page, "manual-session");
};
test("mobile navigation, schedule, separate drafts, full workout and timer controls", async ({
  page,
}) => {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.clock.install({ time: new Date("2026-11-30T12:00:00") });
  await page.goto("./");
  const hero = page.locator(".today-hero img");
  await expect(hero).toHaveAttribute("src", "assets/demo/chest.jpg");
  await profile(page, "Ali");
  await expect(hero).toHaveAttribute("src", "assets/ali-dashboard.jpg");
  await expect
    .poll(() => hero.evaluate((img) => img.naturalWidth))
    .toBeGreaterThan(0);
  await profile(page, "Yuran");
  await expect(
    page.getByRole("heading", { name: "Hola, Yurán" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Entrenar ahora" }).click();
  await expect(
    page.getByRole("heading", { name: "Pecho y tríceps" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Volver" }).click();
  await openPanel(page, "training-week");
  await expect(
    page.getByRole("heading", { name: "Descanso", exact: true }),
  ).toHaveCount(2);
  await expect(page.getByRole("button", { name: "Abrir sesión" })).toHaveCount(
    4,
  );
  for (const index of [1, 2, 3]) {
    await openTrainingDay(page, index);
    await openPanel(page, "manual-session");
    await expect(
      page.getByRole("button", { name: "Técnica" }).first(),
    ).toBeVisible();
    await page.getByRole("button", { name: "Volver" }).click();
  }
  await openTrainingDay(page, 0);
  await openPanel(page, "manual-session");
  await page
    .getByRole("button", { name: "Guardar sesión", exact: true })
    .click();
  await expect(page.locator("#notice")).toContainText("Completá todas");
  const series = page.locator("[data-series]");
  for (const row of await series.all()) {
    const fields = row.getByRole("spinbutton");
    await fields.nth(0).fill("25");
    await fields.nth(1).fill("12");
    await fields.nth(2).fill("2");
  }
  await series.first().getByRole("button").click();
  await expect(page.locator("#clock")).toHaveText("02:30");
  await page.getByRole("button", { name: "Pausar" }).click();
  await page.clock.fastForward(180000);
  await expect(page.locator("#clock")).toHaveText("02:30");
  await page.getByRole("button", { name: "+30 s" }).click();
  await expect(page.locator("#clock")).toHaveText("03:00");
  await page.getByRole("button", { name: "Continuar" }).click();
  await page.clock.fastForward(181000);
  await expect(page.locator("#timerStatus")).toHaveText("Descanso terminado");
  await page.locator("#timer").getByRole("button", { name: "Cerrar" }).click();
  await profile(page, "Ali");
  await firstSession(page);
  await expect(
    page.getByRole("heading", { name: "Cuádriceps y glúteos" }),
  ).toBeVisible();
  await expect(page.locator("[data-series] input").first()).toHaveValue("");
  await profile(page, "Yuran");
  await page.reload();
  await firstSession(page);
  await expect(page.locator("[data-series] input").first()).toHaveValue("25");
  await nav(page, "Inicio");
  await page.getByRole("button", { name: "Retomar sesión" }).click();
  await openPanel(page, "manual-session");
  await expect(page.locator("[data-series] input").first()).toHaveValue("25");
  await page
    .getByRole("button", { name: "Guardar sesión", exact: true })
    .click();
  await nav(page, "Inicio");
  await expect(
    page.getByText("1 de 4 sesiones esta semana", { exact: true }),
  ).toBeVisible();
  await nav(page, "Inicio");
  await openPanel(page, "session-history");
  await page.locator("summary").filter({ hasText: "Día 1" }).click();
  await expect(page.getByText(/25 lb × 12 reps/).first()).toBeVisible();
  await nav(page, "Inicio");
  await expect(page.getByText("1 de 4 sesiones esta semana")).toBeVisible();
  await page.getByRole("button", { name: "Ver progreso" }).click();
  await openPanel(page, "manual-measurement");
  await page.getByLabel("Peso (kg)").fill("76");
  await page.getByText("Otras medidas opcionales").click();
  await page.getByLabel("Brazo (cm)").fill("35");
  await page.getByRole("button", { name: "Guardar medición" }).click();
  await expect(page.getByText(/76.*35/)).toBeVisible();
  await profile(page, "Ali");
  await firstSession(page);
  const aliSeries = page
    .locator("[data-series]")
    .first()
    .getByRole("spinbutton");
  for (const [index, value] of ["0", "8", "2"].entries())
    await aliSeries.nth(index).fill(value);
  await page
    .getByRole("button", { name: /Iniciar descanso/ })
    .first()
    .click();
  await expect(page.locator("#timer")).toBeVisible();
  await page.getByRole("button", { name: "Guardar sesión parcial" }).click();
  await nav(page, "Inicio");
  await openPanel(page, "session-history");
  await expect(page.getByText(/Día 1 · Parcial/)).toBeVisible();
  await expect(page.getByText(/76.*35/)).toHaveCount(0);
  for (const width of [320, 390, 768, 1280]) {
    await page.setViewportSize({ width, height: 850 });
    for (const name of ["Inicio", "Entrenar", "Comidas", "Progreso", "Coach"]) {
      await nav(page, name);
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBeTruthy();
    }
  }
  expect(errors).toEqual([]);
});
test("nutrition, shopping reset, review, plates and export/restore", async ({
  page,
}) => {
  await page.clock.install({ time: new Date("2026-12-02T12:00:00") });
  await page.goto("./");
  await expect(page.locator("html")).toHaveAttribute("data-profile", "Yuran");
  await expect(page.locator(".food-thumbnail")).toHaveCount(3);
  await page.getByRole("button", { name: "Ver alimentación" }).click();
  const photos = page.locator(".recipe-card .food-photo");
  const verifyPhotos = async () => {
    await expect(photos).toHaveCount(3);
    for (const photo of await photos.all()) {
      await photo.scrollIntoViewIfNeeded();
      await expect
        .poll(() => photo.evaluate((img) => img.naturalWidth))
        .toBeGreaterThan(0);
    }
  };
  await verifyPhotos();
  const yurans = await page
    .getByText(/kcal.*g proteína/)
    .first()
    .textContent();
  await page.getByRole("button", { name: "Siguiente" }).click();
  await expect(page.getByLabel("Fecha del menú")).toHaveValue("2026-12-03");
  await page.getByRole("button", { name: "Anterior" }).click();
  await expect(page.getByLabel("Fecha del menú")).toHaveValue("2026-12-02");
  await expect(page.getByLabel("Fecha del menú")).toHaveAttribute(
    "type",
    "date",
  );
  await expect(
    page.getByText("Menú de la semana del 30 de noviembre al 4 de diciembre"),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Avena con banano y huevos" }),
  ).toBeVisible();
  await expect(page.getByText(/Bebida para los dos/)).toHaveCount(2);
  await openUtility(page);
  await openPanel(page, "food-supplements");
  await expect(page.getByText(/Día de descanso/)).toBeVisible();
  await closeUtility(page);
  await page.getByLabel("Fecha del menú").fill("2027-01-01");
  await expect(
    page.getByRole("heading", { name: "Avena con banano y huevos" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Jueves 2026-12-31" }).click();
  await expect(
    page.getByText("Menú de la semana del 28 de diciembre al 1 de enero"),
  ).toBeVisible();
  await openUtility(page);
  await openPanel(page, "food-supplements");
  await expect(page.getByText(/Día de entreno/)).toBeVisible();
  await closeUtility(page);
  await page.getByText("Ingredientes y preparación").first().click();
  await expect(page.getByText(/Cociná la avena/).first()).toBeVisible();
  await expect(
    page.getByText("Preparar 10 porciones para los dos"),
  ).toHaveCount(3);
  await page.getByLabel("Fecha del menú").fill("2027-01-02");
  await expect(page.getByText(/Fin de semana libre/)).toBeVisible();
  await expect(
    page.getByText("Preparar 10 porciones para los dos"),
  ).toHaveCount(0);
  await page.getByRole("button", { name: "Ver el menú del lunes" }).click();
  await expect(page.getByLabel("Fecha del menú")).toHaveValue("2027-01-04");
  await expect(
    page.getByRole("heading", { name: "Gallo pinto con huevos" }),
  ).toBeVisible();
  await verifyPhotos();
  await openUtility(page);
  await openPanel(page, "food-shopping");
  const checkbox = page.getByRole("checkbox").first();
  await checkbox.check();
  await page.reload();
  await profile(page, "Ali");
  await expect(page.locator("html")).toHaveAttribute("data-profile", "Ali");
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute(
    "content",
    "#211522",
  );
  await nav(page, "Comidas");
  await expect(page.getByText(/kcal.*g proteína/).first()).not.toHaveText(
    yurans,
  );
  await expect(
    page.getByRole("heading", { name: "Avena con banano y yogur" }),
  ).toBeVisible();
  await openUtility(page);
  await openPanel(page, "food-shopping");
  await expect(checkbox).toBeChecked();
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Iniciar nueva quincena" }).click();
  await expect(checkbox).not.toBeChecked();
  await closeUtility(page);
  await nav(page, "Coach");
  await page.locator("[name=fatigue]").selectOption("low");
  await page.locator("[name=pain]").selectOption("yes");
  await page.locator("[name=ready]").selectOption("yes");
  await page.getByRole("button", { name: "Guardar evaluación" }).click();
  await expect(
    page.getByText("Suspendé los movimientos dolorosos y consultá."),
  ).toBeVisible();
  await openPanel(page, "coach-plates");
  await page.getByLabel("Peso de la barra (lb)").fill("15");
  await page.getByLabel("Peso total buscado (lb)").fill("38");
  await page.getByRole("button", { name: "Calcular discos" }).click();
  await expect(page.locator("#plates")).toContainText("35 lb totales");
  await openPanel(page, "coach-backup");
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "Exportar respaldo" }).click(),
  ]);
  expect(download.suggestedFilename()).toBe("gym-duo-respaldo.json");
  await page.getByLabel("Restaurar respaldo").setInputFiles({
    name: "invalid.json",
    mimeType: "application/json",
    buffer: Buffer.from('{"people":[]}'),
  });
  await expect(page.locator("#notice")).toContainText(
    "registros locales se conservaron",
  );
  const restored = Buffer.from(
    JSON.stringify({
      people: {
        Ali: {
          start: "2026-12-02",
          logs: [],
          measure: [{ date: "2026-12-02", weight: 68 }],
          draft: {},
        },
      },
      who: "Ali",
    }),
  );
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByLabel("Restaurar respaldo").setInputFiles({
    name: "valid.json",
    mimeType: "application/json",
    buffer: restored,
  });
  await expect(page.getByRole("heading", { name: "Hola, Ali" })).toBeVisible();
  await expect(page.getByText("68 kg")).toBeVisible();
});
test("video playback for every active exercise, offline reload and service worker range requests", async ({
  page,
  context,
}) => {
  await page.goto("./");
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await expect
    .poll(() => page.evaluate(() => !!navigator.serviceWorker.controller))
    .toBe(true);
  const played = new Set();
  for (const name of ["Yuran", "Ali"]) {
    await profile(page, name);
    for (let day = 0; day < 4; day++) {
      await nav(page, "Entrenar");
      await openTrainingDay(page, day);
      await openPanel(page, "manual-session");
      for (const exercise of await page.locator("section.card").all()) {
        const title = await exercise.getByRole("heading").textContent();
        if (played.has(title)) continue;
        played.add(title);
        await exercise.getByRole("button", { name: "Técnica" }).click();
        const video = page.locator("dialog video");
        await expect(video).toBeVisible();
        await video.evaluate(async (element) => {
          element.muted = true;
          await element.play();
        });
        await expect
          .poll(() => video.evaluate((element) => element.currentTime))
          .toBeGreaterThan(0);
        await page
          .getByRole("dialog")
          .getByRole("button", { name: "Cerrar" })
          .click();
      }
    }
  }
  for (const [day, label, choice] of [
    [0, "Trabajo de cuádriceps", "legextension"],
    [2, "Trabajo de glúteos", "bridge"],
  ]) {
    await nav(page, "Entrenar");
    await openTrainingDay(page, day);
    await openPanel(page, "manual-session");
    await page.getByLabel(label).selectOption(choice);
    await page
      .locator("section.card")
      .filter({ has: page.getByLabel(label) })
      .getByRole("button", { name: "Técnica" })
      .click();
    const video = page.locator("dialog video");
    await video.evaluate(async (element) => {
      element.muted = true;
      await element.play();
    });
    await expect
      .poll(() => video.evaluate((element) => element.currentTime))
      .toBeGreaterThan(0);
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Cerrar" })
      .click();
  }
  expect(played.size).toBe(24);
  expect(played.has("Crunch en el piso")).toBe(true);
  expect(played.has("Extensión de muñeca con mancuerna")).toBe(true);
  await page.reload();
  await firstSession(page);
  await expect(page.getByLabel("Trabajo de cuádriceps")).toHaveValue(
    "legextension",
  );
  const roller = page
    .locator('[data-exercise="legextension"]')
    .first()
    .getByRole("spinbutton");
  for (const [index, value] of ["5", "12", "3"].entries())
    await roller.nth(index).fill(value);
  await page.getByRole("button", { name: "Guardar sesión parcial" }).click();
  await nav(page, "Inicio");
  await openPanel(page, "session-history");
  await page.getByText(/Día 1 · Parcial/).click();
  await expect(
    page.getByText("Extensión de piernas con rodillo", { exact: true }),
  ).toBeVisible();
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole("heading", { name: "Hola, Ali" })).toBeVisible();
  await firstSession(page);
  await page.getByRole("button", { name: "Técnica" }).first().click();
  await page.locator("video").evaluate(async (element) => {
    element.muted = true;
    await element.play();
  });
  await expect
    .poll(() =>
      page.locator("video").evaluate((element) => element.currentTime),
    )
    .toBeGreaterThan(0);
  expect(
    await page.evaluate(async () => {
      const r = await fetch("./assets/demo/goblet.webm", {
        headers: { Range: "bytes=0-9" },
      });
      return [r.status, (await r.arrayBuffer()).byteLength];
    }),
  ).toEqual([206, 10]);
});
test("browser sync merges both devices and survives an offline write using simulated Supabase", async ({
  browser,
  browserName,
}) => {
  const settings = { baseURL: "http://127.0.0.1:3173/gym-control/" };
  const first = await browser.newContext(settings),
    second = await browser.newContext(settings);
  const owner = "00000000-0000-4000-8000-000000000001";
  let row;
  let refreshes = 0;
  const fakeSupabase = ({ url: address, method, authorization, body }) => {
    const url = new URL(address);
    if (url.pathname.endsWith("/logout")) return [204, null];
    if (url.pathname.startsWith("/auth/")) {
      if (url.searchParams.get("grant_type") === "refresh_token") refreshes++;
      return [
        200,
        {
          user: { id: owner },
          access_token: "test-token",
          refresh_token: "test-refresh",
        },
      ];
    }
    if (authorization !== "Bearer test-token") return [401, {}];
    if (method === "GET") return [200, row ? [row] : []];
    const data = JSON.parse(body);
    if (method === "POST") {
      if (row) return [409, {}];
      row = { ...data, owner_id: owner, version: 1 };
    } else {
      if (url.searchParams.get("version") !== `eq.${row.version}`)
        return [200, []];
      row = { ...row, ...data };
    }
    return [200, [row]];
  };
  for (const context of [first, second]) {
    if (browserName === "webkit") {
      // WebKit's cross-origin interception does not fulfill this mock preflight.
      await context.exposeBinding("qaSupabase", (_, request) =>
        fakeSupabase(request),
      );
      await context.addInitScript(() => {
        const fetchReal = globalThis.fetch.bind(globalThis);
        globalThis.fetch = async (url, options) => {
          if (!String(url).startsWith("https://gym-example.supabase.co/"))
            return fetchReal(url, options);
          if (!navigator.onLine) throw new TypeError("Offline");
          const [status, data] = await globalThis.qaSupabase({
            url,
            method: options.method,
            authorization: new Headers(options.headers).get("authorization"),
            body: options.body,
          });
          return new Response(data === null ? null : JSON.stringify(data), {
            status,
          });
        };
      });
      continue;
    }
    await context.route("https://gym-example.supabase.co/**", async (route) => {
      const req = route.request();
      const headers = {
        "access-control-allow-origin": "http://127.0.0.1:3173",
        "access-control-allow-headers":
          "apikey, content-type, authorization, prefer",
        "access-control-allow-methods": "GET,POST,PATCH,OPTIONS",
      };
      if (req.method() === "OPTIONS")
        return route.fulfill({ status: 200, headers });
      const [status, json] = fakeSupabase({
        url: req.url(),
        method: req.method(),
        authorization: req.headers().authorization,
        body: req.postData(),
      });
      return route.fulfill(
        json === null ? { status, headers } : { status, headers, json },
      );
    });
  }
  try {
    const a = await first.newPage(),
      b = await second.newPage();
    for (const p of [a, b]) {
      await p.goto("./");
      await profile(p, "Ali");
      await nav(p, "Coach");
      await p.getByText("Conectar cuenta").click();
      await expect(p.getByLabel("URL de Supabase")).toHaveValue(
        /^https:\/\/.+\.supabase\.co$/,
      );
      await p.getByText("Configuración del servidor").click();
      await p
        .getByLabel("URL de Supabase")
        .fill("https://gym-example.supabase.co");
      await p.getByLabel("Clave publicable").fill("sb_publishable_fake");
      await p.getByLabel("Correo").fill("test@example.test");
      await p.getByLabel("Contraseña").fill("test-password");
      await p
        .getByRole("checkbox", { name: /Sincronizar los registros/ })
        .check();
      if (p === b)
        await p.getByRole("checkbox", { name: /Recordar sesión/ }).check();
      await p.getByRole("button", { name: "Conectar y sincronizar" }).click();
      await expect(p.locator("#syncStatus")).toHaveText("Sincronizado.");
      expect(
        await p.evaluate(() => JSON.stringify(localStorage)),
      ).not.toContain("test-token");
    }
    expect(
      await a.evaluate(() => localStorage.getItem("gym-duo-remember-Ali")),
    ).toBeNull();
    const saved = await b.evaluate(() =>
      localStorage.getItem("gym-duo-remember-Ali"),
    );
    expect(saved).toContain("test-refresh");
    expect(saved).not.toContain("test-password");
    await b.reload();
    await nav(b, "Coach");
    await expect(b.locator("#syncStatus")).toHaveText("Sincronizado.");
    expect(refreshes).toBeGreaterThan(0);
    await profile(b, "Yuran");
    await nav(b, "Coach");
    await expect(b.getByText("Conectar cuenta", { exact: true })).toBeVisible();
    await profile(b, "Ali");
    await nav(b, "Coach");
    await expect(b.locator("#syncStatus")).toHaveText("Sincronizado.");
    await second.setOffline(true);
    for (const [p, weight] of [
      [a, "66"],
      [b, "67"],
    ]) {
      await nav(p, "Progreso");
      await openPanel(p, "manual-measurement");
      await p.getByLabel("Peso (kg)").fill(weight);
      await p.getByRole("button", { name: "Guardar medición" }).click();
    }
    await expect.poll(() => row.payload.measure.length).toBe(1);
    await second.setOffline(false);
    await expect.poll(() => row.payload.measure.length).toBe(2);
    await nav(a, "Inicio");
    await a.evaluate(() => pullToSync());
    await expect(a.locator("#notice")).toHaveText("Sincronizado.");
    await nav(a, "Progreso");
    await expect(a.getByText(/Peso \(kg\) 67/)).toBeVisible();
    await nav(a, "Coach");
    await a.getByRole("button", { name: "Cerrar sesión" }).click();
    await expect(a.locator("#syncStatus")).toHaveText("Modo local");
    await nav(b, "Coach");
    await b.getByRole("button", { name: "Cerrar sesión" }).click();
    expect(
      await b.evaluate(() => localStorage.getItem("gym-duo-remember-Ali")),
    ).toBeNull();
    await b.reload();
    await nav(b, "Coach");
    await expect(b.locator("#syncStatus")).toHaveText("Modo local");
  } finally {
    await first.close();
    await second.close();
  }
});

test("existing service worker upgrades while the app stays open and keeps local records", async ({
  page,
  context,
}) => {
  await page.goto("./test/legacy-shell.html");
  await page.evaluate(async () => {
    localStorage.setItem(
      "gym-duo-v1",
      JSON.stringify({
        people: {
          Yuran: {
            start: "2026-12-02",
            logs: [],
            measure: [{ date: "2026-12-02", weight: 73 }],
            draft: {},
          },
        },
      }),
    );
    await caches.open("unrelated-cache");
    await navigator.serviceWorker.register("./legacy-worker.js", {
      scope: "../",
    });
    await navigator.serviceWorker.ready;
  });
  await expect
    .poll(() =>
      page.evaluate(() => navigator.serviceWorker.controller?.scriptURL),
    )
    .toContain("legacy-worker.js");
  await page.goto("./");
  await expect(page.getByText("73 kg")).toBeVisible();
  await expect
    .poll(() =>
      page.evaluate(() => navigator.serviceWorker.controller?.scriptURL),
    )
    .toMatch(/\/sw\.js$/);
  await expect(
    page.getByRole("button", { name: "Actualizar DUO" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Actualizar DUO" }).click();
  await expect(page.getByText("73 kg")).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Actualizar DUO" }),
  ).toBeHidden();
  const keys = await page.evaluate(() => caches.keys());
  expect(keys).toContain("gym-duo-v33-metas-yuran");
  expect(keys).toContain("unrelated-cache");
  expect(keys).not.toContain("gym-duo-test-legacy");
});

test("progression cues compare two days, honor fatigue and keep Saturday light", async ({
  page,
}) => {
  await page.clock.install({ time: new Date("2026-12-02T12:00:00") });
  await page.addInitScript(() => {
    if (localStorage.getItem("gym-duo-v1")) return;
    const sets = [
      { kg: 10, reps: 12, rir: 2 },
      { kg: 10, reps: 12, rir: 2 },
    ];
    localStorage.setItem(
      "gym-duo-v1",
      JSON.stringify({
        who: "Yuran",
        people: {
          Yuran: {
            start: "2026-11-27",
            measure: [],
            draft: {},
            logs: ["2026-11-27", "2026-11-30"].map((date) => ({
              date,
              day: 0,
              entries: [
                { id: "chest", sets },
                { id: "incline", sets },
              ],
            })),
            review: { date: "2026-12-02", approved: true, fatigue: "low" },
          },
        },
      }),
    );
  });
  await page.goto("./");
  await firstSession(page);
  await expect(page.locator(".guided")).toContainText("6–10 reps");
  await expect(page.locator('[data-exercise="crunchfloor"]')).toHaveCount(3);
  await expect(page.locator('[data-exercise="chest"]')).toHaveCount(3);
  await expect(page.locator('[data-exercise="incline"]')).toHaveCount(3);
  await expect(page.getByText(/Probá el menor incremento/)).toHaveCount(0);
  await expect(
    page
      .locator("section.card")
      .filter({ has: page.locator('[data-exercise="chest"]') })
      .getByText(/Probá completar las 3 series con 22.05 lb/),
  ).toBeVisible();
  await page.getByRole("button", { name: "Técnica" }).first().click();
  await page.getByText("Historial de este ejercicio").click();
  await expect(page.getByRole("dialog").getByText(/22.05 lb/)).toHaveCount(2);
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Cerrar" })
    .click();
  await nav(page, "Entrenar");
  await openTrainingDay(page, 3);
  await openPanel(page, "manual-session");
  await expect(page.getByText(/Probá el menor incremento/)).toHaveCount(0);
  await expect(page.locator('[data-exercise="wristcurl"]')).toHaveCount(2);
  await expect(page.locator("[data-series]")).toHaveCount(8);
  await nav(page, "Coach");
  await page.locator("[name=fatigue]").selectOption("high");
  await page.locator("[name=pain]").selectOption("no");
  await page.locator("[name=ready]").selectOption("yes");
  await page.getByRole("button", { name: "Guardar evaluación" }).click();
  await firstSession(page);
  await expect(page.getByText(/Evitá aumentar la carga/)).toHaveCount(3);
  await expect(page.locator('[data-exercise="chest"]')).toHaveCount(2);
});

test("completed training switches the program and preserves a draft from the previous block", async ({
  page,
}) => {
  await page.clock.install({ time: new Date("2026-12-03T12:00:00") });
  await page.addInitScript(() => {
    if (localStorage.getItem("gym-duo-v1")) return;
    const set = { kg: 10, reps: 10, rir: 3 };
    const logs = Array.from({ length: 23 }, (_, index) => ({
      date: new Date(Date.UTC(2026, 10, 1 + index)).toISOString().slice(0, 10),
      day: index % 4,
      entries: [{ id: "chest", sets: [set] }],
    }));
    localStorage.setItem(
      "gym-duo-v1",
      JSON.stringify({
        who: "Yuran",
        people: {
          Yuran: {
            start: "2026-11-01",
            logs,
            measure: [
              { date: "2026-11-20", weight: 76, waist: 90 },
              { date: "2026-11-30", weight: 76, waist: 89 },
            ],
            draft: { "1-preacher": [set] },
          },
        },
      }),
    );
  });
  await page.goto("./");
  await nav(page, "Progreso");
  await openPanel(page, "progress-details");
  await expect(
    page.getByText(/−1 cm|-1 cm desde la medición anterior/),
  ).toBeVisible();
  await nav(page, "Entrenar");
  await openPanel(page, "training-plan");
  await expect(
    page.getByRole("heading", { name: "Bloque 1", exact: true }),
  ).toBeVisible();
  await openTrainingDay(page, 0);
  await openPanel(page, "manual-session");
  for (const row of await page.locator("[data-series]").all()) {
    const fields = row.getByRole("spinbutton");
    for (const [index, value] of ["20", "10", "3"].entries())
      await fields.nth(index).fill(value);
  }
  await page
    .getByRole("button", { name: "Guardar sesión", exact: true })
    .click();
  await nav(page, "Entrenar");
  await openPanel(page, "training-plan");
  await expect(
    page.getByRole("heading", { name: "Bloque 2", exact: true }),
  ).toBeVisible();
  await openPanel(page, "training-week");
  await expect(
    page.getByRole("heading", { name: "Press y tríceps", exact: true }),
  ).toBeVisible();
  await openTrainingDay(page, 1);
  await openPanel(page, "manual-session");
  await expect(
    page.getByRole("heading", { name: "Curl predicador con mancuerna" }),
  ).toBeVisible();
  await expect(
    page
      .locator('[data-exercise="preacher"]')
      .first()
      .getByRole("spinbutton")
      .first(),
  ).toHaveValue("22.05");
});

test("rest-day dashboard shows the next planned training date", async ({
  page,
}) => {
  await page.clock.install({ time: new Date("2026-12-02T12:00:00") });
  await page.goto("./");
  await expect(
    page.getByText("Día de descanso", { exact: true }),
  ).toBeVisible();
  await expect(page.getByText("Jueves 3", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Ver semana" }).click();
  await expect(
    page.getByRole("heading", { name: "Tu entrenamiento" }),
  ).toBeVisible();
});

test("session recap appears automatically after saving and compares the same load", async ({
  page,
}) => {
  await page.clock.install({ time: new Date("2026-12-03T12:00:00") });
  await page.addInitScript(() => {
    if (localStorage.getItem("gym-duo-v1")) return;
    const kg = 25 / 2.20462262185;
    localStorage.setItem(
      "gym-duo-v1",
      JSON.stringify({
        people: {
          Yuran: {
            start: "2026-11-20",
            measure: [],
            draft: {},
            logs: [
              {
                date: "2026-11-30",
                day: 0,
                entries: [{ id: "chest", sets: [{ kg, reps: 8, rir: 2 }] }],
              },
            ],
          },
        },
        who: "Yuran",
      }),
    );
  });
  await page.goto("./");
  await firstSession(page);
  const fields = page
    .locator('[data-exercise="chest"]')
    .first()
    .getByRole("spinbutton");
  for (const [index, value] of ["25", "10", "2"].entries())
    await fields.nth(index).fill(value);
  await page.getByRole("button", { name: "Guardar sesión parcial" }).click();
  const recap = page.getByRole("region", {
    name: "Resumen del entrenamiento de hoy",
  });
  await expect(recap.getByText(/10 reps a 25 lb/)).toBeVisible();
  await expect(recap.getByText(/\+2 reps respecto/)).toBeVisible();
});

test("Android scale automatically saves and deduplicates weight and discards readings after profile switch", async ({
  browser,
  baseURL,
}) => {
  const context = await browser.newContext({
    userAgent: "Test GymControlDUOAndroid/1",
  });
  const page = await context.newPage();
  try {
    await page.clock.install({ time: new Date("2026-12-04T08:00:00") });
    await page.addInitScript(() => {
      if (!localStorage.getItem("gym-duo-v1")) {
        localStorage.setItem(
          "gym-duo-v1",
          JSON.stringify({
            people: {
              Yuran: {
                start: "2026-11-24",
                logs: [],
                meals: {},
                draft: {},
                measure: [{ date: "2026-11-25", weight: 74.25, waist: 88 }],
              },
            },
            shop: {},
          }),
        );
      }
    });
    await page.goto(baseURL);
    await page.evaluate(() => {
      window.scaleCommand = (action, id) => {
        window.lastScaleCommand = { action, id };
      };
    });
    await nav(page, "Progreso");
    const scan = page.getByRole("button", { name: /Pesarte como/ });
    const weight = page.getByLabel("Peso (kg)", { exact: true });
    await scan.click();
    const id = await page.evaluate(() => window.lastScaleCommand.id);
    await page.evaluate(
      (request) => receiveScaleReading(request, 73.25, "ok"),
      id,
    );
    await expect(weight).toHaveValue("");
    await expect(page.locator("#scale-status")).toContainText(
      "historial de Yurán",
    );
    const record = page
      .locator("#measurement-history")
      .getByText(/Peso \(kg\) 73\.25 · Bluetooth/);
    await expect(record).toHaveCount(1);
    await expect(page.locator("#weight-card")).toContainText(
      "Promedio de 7 días",
    );
    await expect(page.locator("#weight-card")).toContainText(
      "-1 kg frente a los 7 días anteriores",
    );
    await expect(page.locator("#measurement-history")).toContainText(
      "Cintura (cm) 88",
    );
    await page.getByText("Cuándo pesarte y cómo recordarlo").click();
    const reminder = page.getByRole("link", {
      name: "Descargar recordatorio (.ics)",
    });
    const calendar = await context.request.get(
      new URL(await reminder.getAttribute("href"), baseURL).href,
    );
    expect(calendar.ok()).toBeTruthy();
    expect(await calendar.text()).toContain("RRULE:FREQ=WEEKLY;BYDAY=MO");
    await scan.click();
    await page.evaluate(() =>
      receiveScaleReading(window.lastScaleCommand.id, 73.25, "ok"),
    );
    await expect(page.locator("#scale-status")).toContainText("Ya tenés");
    await expect(record).toHaveCount(1);
    await scan.click();
    const stale = await page.evaluate(() => window.lastScaleCommand.id);
    await profile(page, "Ali");
    expect(await page.evaluate(() => window.lastScaleCommand)).toEqual({
      action: "cancel",
      id: stale,
    });
    await nav(page, "Progreso");
    await page.evaluate(
      (request) => receiveScaleReading(request, 75, "ok"),
      stale,
    );
    await expect(weight).toHaveValue("");
    await expect(page.getByText("Aún no hay mediciones.")).toBeVisible();
    await scan.click();
    await page.evaluate(() =>
      receiveScaleReading(window.lastScaleCommand.id, 0, "timeout"),
    );
    await expect(page.locator("#scale-status")).toContainText(
      "No llegó un peso estable",
    );
    await page.reload();
    await profile(page, "Yuran");
    await nav(page, "Progreso");
    await expect(page.getByText(/Peso \(kg\) 73\.25/)).toBeVisible();
  } finally {
    await context.close();
  }
});

test("guided timer records an exercise and keeps its rest separate", async ({
  page,
}) => {
  await page.clock.install({ time: new Date("2026-12-04T08:00:00") });
  await page.goto("./");
  await profile(page, "Ali");
  await firstSession(page);
  await expect(page.locator(".guided")).toContainText("Serie 1 de 3");
  const guided = page.locator("#guided-form");
  await guided.locator('[name="load"]').fill("20");
  await guided.locator('[name="reserve"]').selectOption("3");
  await guided.getByRole("button", { name: "Serie lista" }).click();
  await expect(page.locator("#timerStatus")).toHaveText(
    "Descanso entre series",
  );
  const plank = page.locator("section.card").filter({
    has: page.getByRole("heading", { name: "Plancha", exact: true }),
  });
  await plank.getByRole("button", { name: "Cronometrar ejercicio" }).click();
  await expect(page.locator("#timerStatus")).toHaveText("Plancha");
  await page.clock.fastForward(20000);
  await expect(page.locator("#timerStatus")).toHaveText(
    "Tiempo de ejercicio terminado",
  );
  await page.getByRole("button", { name: "Usar tiempo" }).click();
  await expect(plank.getByRole("spinbutton").nth(1)).toHaveValue("20");
  await expect(page.locator("#timer")).toBeHidden();
  await nav(page, "Entrenar");
  await openTrainingDay(page, 2);
  await openPanel(page, "manual-session");
  const side = page.locator("section.card").filter({
    has: page.getByRole("heading", { name: "Plancha lateral", exact: true }),
  });
  await side.getByRole("button", { name: "Cronometrar ejercicio" }).click();
  await page.clock.fastForward(16000);
  await page.getByRole("button", { name: "Iniciar segundo lado" }).click();
  await expect(page.locator("#timerStatus")).toContainText("Segundo lado");
  await page.clock.fastForward(20000);
  await page.getByRole("button", { name: "Usar tiempo" }).click();
  await expect(side.getByRole("spinbutton").nth(1)).toHaveValue("16");
});

test("clean mobile views hide secondary controls and retain old cord measurements", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.addInitScript(() => {
    localStorage.setItem(
      "gym-duo-v1",
      JSON.stringify({
        people: {
          Ali: {
            start: "2026-12-02",
            logs: [],
            draft: {},
            measure: [{ date: "2026-12-02", waist: 83, source: "cord" }],
          },
        },
        who: "Ali",
      }),
    );
  });
  await page.goto("./");
  await nav(page, "Entrenar");
  await openTrainingDay(page, 2);
  await expect(page.locator("#manual-session")).not.toHaveAttribute("open", "");
  const technique = page
    .locator(".guided")
    .getByRole("button", { name: "Técnica" });
  await expect(technique).toHaveCSS("white-space", "nowrap");
  await technique.click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Cerrar" })
    .click();
  await nav(page, "Progreso");
  await expect(page.getByText("Medirte sin cinta")).toHaveCount(0);
  await expect(page.locator("#measurement-history")).toContainText(
    "Cintura (cm) 83 · Aproximada con cordón",
  );
  await expect(
    page.getByRole("button", { name: "Guardar medición" }),
  ).toBeHidden();
  await nav(page, "Coach");
  await expect(
    page.getByRole("button", { name: "Buscar y actualizar" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Calcular discos" }),
  ).toBeHidden();
});

test("mobile gestures navigate, refresh and put the current Friday first", async ({
  browser,
  browserName,
  baseURL,
}) => {
  test.skip(browserName !== "chromium", "Touch input uses Chromium DevTools.");
  const context = await browser.newContext({
    isMobile: true,
    hasTouch: true,
    viewport: { width: 390, height: 800 },
  });
  try {
    const page = await context.newPage();
    await page.clock.install({ time: new Date("2026-12-04T12:00:00") });
    await page.addInitScript(() => {
      const animate = Element.prototype.animate;
      window.duoSwipes = [];
      Element.prototype.animate = function (frames, options) {
        if (this.id === "app") window.duoSwipes.push(frames[0].transform);
        return animate.call(this, frames, options);
      };
    });
    await page.goto(baseURL);
    const cdp = await context.newCDPSession(page);
    const swipe = async (x, y, dx, dy) => {
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchStart",
        touchPoints: [{ x, y }],
      });
      for (let step = 1; step <= 8; step++) {
        await cdp.send("Input.dispatchTouchEvent", {
          type: "touchMove",
          touchPoints: [{ x: x + (dx * step) / 8, y: y + (dy * step) / 8 }],
        });
      }
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchEnd",
        touchPoints: [],
      });
    };
    await swipe(285, 78, -170, 0);
    const todayCard = page.locator(".schedule > .card").first();
    await expect(todayCard).toHaveText(/Viernes · Hoy.*Rutina de pierna/s);
    await expect(page.locator("#training-week")).not.toHaveAttribute(
      "open",
      "",
    );
    await expect(trainingDay(page, 0)).toBeHidden();
    await openPanel(page, "training-week");
    await expect(trainingDay(page, 0)).toBeVisible();
    await page.locator("#training-week > summary").click();
    await expect(trainingDay(page, 0)).toBeHidden();
    expect(await page.evaluate(() => window.duoSwipes)).toEqual([
      "translateX(12px)",
    ]);
    await page.emulateMedia({ reducedMotion: "reduce" });
    expect(await todayCard.evaluate((card) => card.offsetWidth)).toBe(
      await page
        .locator(".schedule")
        .first()
        .evaluate((grid) => grid.clientWidth),
    );
    await expect(page.locator("main")).toHaveCSS("user-select", "none");
    await swipe(102, 78, 180, 0);
    await expect(
      page.getByRole("heading", { name: "Hola, Yurán" }),
    ).toBeVisible();
    expect(await page.evaluate(() => window.duoSwipes)).toHaveLength(1);
    await swipe(185, 78, 0, 150);
    await expect(page.locator("#notice")).toContainText("Vista actualizada");
    await context.setOffline(true);
    await swipe(185, 78, 0, 150);
    await expect(page.locator("#notice")).toContainText("Sin conexión");
    await expect(page.locator("#brand-menu i")).toHaveCount(0);
    await openUtility(page);
    await openPanel(page, "food-supplements");
    await expect(page.getByText(/Magnesio/).first()).toBeVisible();
  } finally {
    await context.close();
  }
});

test("extra classes play inside DUO and a saved video replays offline", async ({
  page,
  context,
}) => {
  await context.route("https://www.youtube-nocookie.com/embed/**", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: "<p>Reproductor de prueba</p>",
    }),
  );
  await page.goto("./");
  const openClasses = async () => {
    await nav(page, "Entrenar");
    await page.getByRole("button", { name: "Clases extra" }).click();
  };
  await openClasses();
  await expect(
    page.getByRole("heading", { name: "Clases extra" }),
  ).toBeVisible();
  const iframeRequest = page.waitForRequest((request) =>
    request.url().includes("/embed/Ng7v8lPokx4"),
  );
  await page.getByRole("button", { name: "Ver clase" }).first().click();
  const embed = await iframeRequest;
  expect(new URL(embed.headers().referer).origin).toBe(
    new URL(page.url()).origin,
  );
  await expect(
    page
      .frameLocator("#class-player iframe")
      .getByText("Reproductor de prueba"),
  ).toBeVisible();
  const large = page.locator("#class-expand");
  await large.click();
  await expect(large).toHaveAttribute("aria-pressed", "true");
  const dimensions = () =>
    page.locator("#class-player").evaluate((dialog) => ({
      width: dialog.clientWidth,
      height: dialog.clientHeight,
      expectedWidth: innerWidth,
      expectedHeight: innerHeight,
    }));
  let size = await dimensions();
  expect([size.width, size.height]).toEqual([
    size.expectedWidth,
    size.expectedHeight,
  ]);
  await page.keyboard.press("Escape");
  await expect(large).toHaveAttribute("aria-pressed", "false");
  await expect(
    page
      .frameLocator("#class-player iframe")
      .getByText("Reproductor de prueba"),
  ).toBeVisible();
  await page.getByRole("button", { name: "Cerrar video" }).click();
  await expect(page.locator("#class-player iframe")).toHaveCount(0);

  await openPanel(page, "add-class");
  await page.getByLabel("Título").fill("Mi enlace");
  await page
    .getByLabel("Enlace de YouTube")
    .fill("https://example.org/watch?v=GDLoVPOukaY");
  await page.getByRole("button", { name: "Guardar clase" }).click();
  await expect(page.locator("#class-save-status")).toContainText(
    "enlace válido",
  );
  await page
    .getByLabel("Enlace de YouTube")
    .fill("https://youtu.be/GDLoVPOukaY");
  await page.getByRole("button", { name: "Guardar clase" }).click();
  await expect(page.getByRole("heading", { name: "Mi enlace" })).toBeVisible();

  await openPanel(page, "add-class");
  await page.getByLabel("Título").fill("Video local");
  await page
    .getByLabel("O elegí un video del teléfono")
    .setInputFiles("assets/demo/bridge.mp4");
  await page.getByRole("button", { name: "Guardar clase" }).click();
  await expect(
    page.getByRole("heading", { name: "Video local" }),
  ).toBeVisible();
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => null));
  await expect
    .poll(() => page.evaluate(() => !!navigator.serviceWorker.controller))
    .toBe(true);
  await context.setOffline(true);
  await page.reload();
  await openClasses();
  await page
    .locator(".extra-class")
    .filter({ hasText: "Video local" })
    .getByRole("button", { name: "Ver clase" })
    .click();
  const video = page.locator("#class-player video");
  await video.evaluate(async (element) => {
    element.muted = true;
    await element.play();
  });
  await expect
    .poll(() => video.evaluate((element) => element.currentTime))
    .toBeGreaterThan(0);
  const original = await video.evaluate((element) => element.src);
  await large.click();
  await page.setViewportSize({ width: 800, height: 390 });
  size = await dimensions();
  expect([size.width, size.height]).toEqual([
    size.expectedWidth,
    size.expectedHeight,
  ]);
  await expect(video).toHaveAttribute("src", original);
  await expect
    .poll(() => video.evaluate((element) => element.currentTime))
    .toBeGreaterThan(0);
  await large.click();
  await page.getByRole("button", { name: "Cerrar video" }).click();
  await profile(page, "Ali");
  await openClasses();
  await expect(page.getByRole("heading", { name: "Video local" })).toHaveCount(
    0,
  );
  await profile(page, "Yuran");
  await openClasses();
  page.once("dialog", (dialog) => dialog.accept());
  await page
    .locator(".extra-class")
    .filter({ hasText: "Video local" })
    .getByRole("button", { name: "Quitar" })
    .click();
  await expect(page.getByRole("heading", { name: "Video local" })).toHaveCount(
    0,
  );
});

test("a weekly swap needs approval, survives reload and keeps the session identity", async ({
  page,
}) => {
  await page.clock.install({ time: new Date("2026-12-02T12:00:00") });
  await page.addInitScript(() => {
    if (localStorage.getItem("gym-duo-v1")) return;
    const user = {
      start: "2026-11-30",
      measure: [],
      draft: {},
      logs: [
        {
          date: "2026-11-30",
          day: 0,
          entries: [{ id: "chest", sets: [{ kg: 10, reps: 10, rir: 3 }] }],
        },
      ],
    };
    localStorage.setItem(
      "gym-duo-v1",
      JSON.stringify({ who: "Yuran", people: { Yuran: user } }),
    );
  });
  await page.goto("./");
  const suggestion = page.locator(".week-change");
  await expect(suggestion).toContainText("del martes al miércoles 2");
  await nav(page, "Entrenar");
  await expect(page.locator(".schedule").first()).toContainText("Descanso");
  await nav(page, "Inicio");
  await page.getByRole("button", { name: "Aceptar cambio" }).click();
  await expect(suggestion).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Entrenar ahora" }),
  ).toBeVisible();
  await page.reload();
  await nav(page, "Entrenar");
  const todayCard = page.locator('.schedule [aria-current="date"]');
  await expect(todayCard).toHaveAttribute("data-training-day", "1");
  await expect(todayCard).toContainText("Espalda y bíceps");
  await profile(page, "Ali");
  await nav(page, "Entrenar");
  await expect(page.locator(".schedule").first()).toContainText("Descanso");
  await profile(page, "Yuran");
  await page.clock.fastForward(5 * 86400000);
  await nav(page, "Entrenar");
  await expect(page.locator('.schedule [aria-current="date"]')).toHaveAttribute(
    "data-training-day",
    "0",
  );
});

test("Yurán can open and record the Friday leg routine without prescribed sets", async ({
  page,
}) => {
  await page.clock.install({ time: new Date("2026-12-04T12:00:00") });
  await page.goto("./");
  await nav(page, "Entrenar");
  await expect(page.locator('.schedule [aria-current="date"]')).toContainText(
    "Rutina de pierna",
  );
  await page.getByRole("button", { name: "Abrir rutina de pierna" }).click();
  const names = [
    "Extensión de rodilla con rodillo",
    "Curl femoral con rodillo",
    "Elevación de talones sentado en la banca",
  ];
  for (const name of names) {
    const card = page
      .locator("section.card")
      .filter({ has: page.getByRole("heading", { name, exact: true }) });
    await card.getByRole("button", { name: "Técnica" }).click();
    const dialog = page.getByRole("dialog");
    await expect(
      dialog.getByRole("heading", { name, exact: true }),
    ).toBeVisible();
    const video = dialog.locator("video");
    await video.evaluate(async (element) => {
      element.muted = true;
      await element.play();
    });
    await expect
      .poll(() => video.evaluate((element) => element.currentTime))
      .toBeGreaterThan(0);
    await dialog.getByRole("button", { name: "Cerrar" }).click();
    await expect(card.getByLabel("Carga hecha (lb)")).toHaveValue("");
    await expect(card.getByLabel("Reps hechas")).toHaveValue("");
    await card.getByLabel("Carga hecha (lb)").fill("0");
    await card.getByLabel("Reps hechas").fill("10");
    await card.getByLabel("Reps en reserva").fill("3");
    await card.getByRole("button", { name: "Registrar serie" }).click();
    await expect(card).toContainText("Serie 1");
  }
  await page.getByRole("button", { name: "Guardar rutina de pierna" }).click();
  await expect(page.locator("#notice")).toHaveText(
    "Rutina de pierna guardada.",
  );
  await expect(page.locator("#session-history > summary")).toContainText(
    "0 de 4",
  );
  await page
    .getByText("2026-12-04 · Rutina de pierna", { exact: true })
    .click();
  for (const name of names)
    await expect(page.getByText(name, { exact: true })).toBeVisible();
  await profile(page, "Ali");
  await nav(page, "Entrenar");
  await expect(
    page.getByRole("button", { name: "Abrir rutina de pierna" }),
  ).toHaveCount(0);
});
