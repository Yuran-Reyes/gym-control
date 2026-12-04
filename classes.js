const classCategories = [
  "Spinning",
  "Zumba",
  "Boxeo con saco",
  "Cardio",
  "Yoga",
  "Otra",
];
const youtubeClassId = /^[A-Za-z0-9_-]{11}$/;
const featuredClasses = [
  {
    id: "Ng7v8lPokx4",
    title: "Spinning para empezar",
    category: "Spinning",
    credit: "20 min · GCN Training · Inglés",
  },
  {
    id: "un9inxYgTTA",
    title: "Zumba latina para principiantes",
    category: "Zumba",
    credit: "30 min · Zumba · Español",
  },
  {
    id: "yUp5450cEyo",
    title: "Boxeo con saco para seguir en casa",
    category: "Boxeo con saco",
    credit: "15 min · FightCamp · Inglés",
  },
  {
    id: "D3bQxOx8DAk",
    title: "Spinning por ritmo para principiantes",
    category: "Spinning",
    credit: "32 min aprox. · Kaleigh Cohen Cycling · Inglés",
  },
  {
    id: "RACYeRf3Nw8",
    title: "Boxeo con saco por rondas",
    category: "Boxeo con saco",
    credit: "30 min aprox. · Nate Bower Fitness · Inglés",
  },
  {
    id: "hC0gtxfi5iw",
    title: "Cardio en casa sin saltos",
    category: "Cardio",
    credit: "30 min aprox. · Español",
  },
  {
    id: "IQRNEq0D0rA",
    title: "Cardio sentado en silla",
    category: "Cardio",
    credit: "30 min aprox. · Caroline Jordan · Inglés",
  },
  {
    id: "AB3Y-4a3ZrU",
    title: "Yoga para principiantes",
    category: "Yoga",
    credit: "30 min aprox. · Yoga With Adriene · Inglés",
  },
];

function parseClassLink(value) {
  let link;
  try {
    link = new URL(value);
  } catch {
    return null;
  }
  if (link.protocol !== "https:" || link.username || link.password || link.port)
    return null;
  let id;
  if (link.hostname === "youtu.be") {
    id = /^\/([A-Za-z0-9_-]{11})\/?$/.exec(link.pathname)?.[1];
  } else if (
    ["youtube.com", "www.youtube.com", "m.youtube.com"].includes(link.hostname)
  ) {
    id =
      link.pathname === "/watch"
        ? link.searchParams.get("v")
        : /^\/(?:embed|shorts|live)\/([A-Za-z0-9_-]{11})\/?$/.exec(
            link.pathname,
          )?.[1];
  }
  return youtubeClassId.test(id || "") ? id : null;
}

function localClasses() {
  const entries = person().extraClasses;
  return Array.isArray(entries)
    ? entries.filter(
        (entry) =>
          typeof entry?.title === "string" &&
          entry.title.length <= 80 &&
          classCategories.includes(entry.category) &&
          (entry.local === true
            ? /^[a-f0-9-]{36}$/.test(entry.id)
            : youtubeClassId.test(entry.id)),
      )
    : [];
}

function classLibrary() {
  const saved = localClasses();
  return `${button("Volver a entrenar", "go('Entrenar')")}<h1>Clases extra</h1>
    ${who === "Yuran" ? '<p class="muted">Las clases son opcionales. Si una clase exige apoyo, giros o carga sobre tu rodilla, consultá con tu equipo tratante antes de hacerla.</p>' : ""}
    <div class="extra-class-list">${[...featuredClasses, ...saved]
      .map((entry, index) => {
        const custom = index >= featuredClasses.length;
        return `<section class="card extra-class">
        <small>${esc(entry.category)}</small><h2>${esc(entry.title)}</h2>
        <p class="muted">${esc(custom ? (entry.local ? "Video de este dispositivo" : "Guardada en este perfil") : entry.credit)}</p>
        <div class="extra-class-actions">
          ${button("Ver clase", `playExtraClass(${index})`, true)}
          ${custom ? button("Quitar", `removeExtraClass(${index - featuredClasses.length})`) : ""}
        </div>
      </section>`;
      })
      .join("")}</div>
    <details id="add-class" class="card" data-panel><summary>Agregar una clase</summary>
      <form onsubmit="saveExtraClass(event)">
        <label>Título<input name="title" maxlength="80" required></label>
        <label for="class-category">Actividad</label><select id="class-category" name="category">${classCategories.map((name) => `<option>${name}</option>`).join("")}</select>
        <label>Enlace de YouTube<input name="link" type="url" placeholder="https://youtu.be/…"></label>
        <label>O elegí un video del teléfono<input name="file" type="file" accept="video/mp4,video/webm,.mp4,.webm"></label>
        <p class="muted">Los videos de YouTube requieren internet y permiso de inserción. Tus clases guardadas quedan en este dispositivo.</p>
        <button type="submit" class="primary">Guardar clase</button>
        <p id="class-save-status" role="status"></p>
      </form>
    </details>`;
}

function classFiles(mode, run) {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("gym-duo-class-videos", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("videos");
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error("Video storage blocked"));
    request.onsuccess = () => {
      const db = request.result;
      const transaction = db.transaction("videos", mode);
      const operation = run(transaction.objectStore("videos"));
      transaction.oncomplete = () => {
        db.close();
        resolve(operation.result);
      };
      transaction.onabort = () => {
        db.close();
        reject(transaction.error);
      };
    };
  });
}

async function saveExtraClass(event) {
  event.preventDefault();
  const form = event.target;
  const status = $("class-save-status");
  const storage = person();
  const profile = who;
  const data = new FormData(form);
  const title = String(data.get("title")).trim();
  const category = data.get("category");
  const file = data.get("file");
  const link = String(data.get("link")).trim();
  const local = file?.size > 0;
  const id = local ? crypto.randomUUID() : parseClassLink(link);
  if (
    !title ||
    title.length > 80 ||
    !classCategories.includes(category) ||
    !id ||
    (local && link)
  ) {
    status.textContent =
      "Indicá un título y elegí un video o un enlace válido de YouTube.";
    return;
  }
  if (
    local &&
    (!/\.(mp4|webm)$/i.test(file.name) || file.size > 150 * 1024 * 1024)
  ) {
    status.textContent = "Elegí un MP4 o WebM de hasta 150 MB.";
    return;
  }
  const entries = localClasses();
  if (
    !local &&
    [...featuredClasses, ...entries].some((entry) => entry.id === id)
  ) {
    status.textContent = "Esa clase ya está en la lista.";
    return;
  }
  const submit = form.querySelector('button[type="submit"]');
  submit.disabled = true;
  const key = `${profile}/${id}`;
  try {
    if (local) await classFiles("readwrite", (store) => store.put(file, key));
    const before = storage.extraClasses;
    storage.extraClasses = (Array.isArray(before) ? before : []).concat({
      id,
      title,
      category,
      local,
    });
    if (!save()) {
      storage.extraClasses = before;
      if (local) await classFiles("readwrite", (store) => store.delete(key));
      status.textContent = "No se pudo guardar la clase.";
      return;
    }
    if (who === profile && page === "Clases") {
      render();
      $("add-class").open = false;
      notice("Clase guardada.");
    }
  } catch {
    status.textContent =
      "No se pudo guardar el video. Revisá el espacio disponible y volvé a intentar.";
  } finally {
    submit.disabled = false;
  }
}

let classVideoUrl;
let classPlayback = 0;
async function playExtraClass(index) {
  const entry = [...featuredClasses, ...localClasses()][index];
  if (!entry) return;
  const dialog = $("class-player");
  const body = $("class-player-content");
  const playback = ++classPlayback;
  $("class-player-title").textContent = entry.title;
  body.textContent = entry.local ? "Abriendo video…" : "";
  dialog.showModal();
  if (!entry.local) {
    if (!navigator.onLine) {
      body.textContent = "Conectate a internet para ver esta clase de YouTube.";
      return;
    }
    const frame = document.createElement("iframe");
    frame.title = entry.title;
    frame.referrerPolicy = "strict-origin-when-cross-origin";
    frame.allow = "encrypted-media; picture-in-picture; fullscreen";
    frame.setAttribute(
      "sandbox",
      "allow-scripts allow-same-origin allow-presentation",
    );
    frame.src = `https://www.youtube-nocookie.com/embed/${entry.id}?playsinline=1&rel=0`;
    const note = document.createElement("p");
    note.className = "muted";
    note.textContent =
      "Si YouTube indica que la clase no está disponible aquí, podés elegir otra o agregar un video del teléfono.";
    body.append(frame, note);
    $("class-expand").disabled = false;
    return;
  }
  try {
    const key = `${who}/${entry.id}`;
    const file = await classFiles("readonly", (store) => store.get(key));
    if (!dialog.open || playback !== classPlayback) return;
    if (!file) {
      body.textContent =
        "El archivo ya no está disponible en este dispositivo.";
      return;
    }
    const video = document.createElement("video");
    video.controls = true;
    video.playsInline = true;
    video.src = classVideoUrl = URL.createObjectURL(file);
    video.addEventListener("error", () => {
      if (dialog.open && playback === classPlayback) {
        body.textContent = "Este teléfono no admite el formato del video.";
        $("class-expand").disabled = true;
        setClassExpanded(false);
      }
    });
    body.replaceChildren(video);
    $("class-expand").disabled = false;
  } catch {
    if (dialog.open && playback === classPlayback)
      body.textContent = "No se pudo abrir el archivo guardado.";
  }
}

async function removeExtraClass(index) {
  const saved = localClasses();
  const entry = saved[index];
  if (!entry || !confirm(`¿Quitar «${entry.title}» de tus clases?`)) return;
  const profile = who;
  const user = person();
  const before = user.extraClasses;
  user.extraClasses = before.filter((item) => item !== entry);
  if (!save()) {
    user.extraClasses = before;
    return;
  }
  render();
  if (entry.local) {
    try {
      await classFiles("readwrite", (store) =>
        store.delete(`${profile}/${entry.id}`),
      );
    } catch {
      notice("Se quitó la clase. El navegador no pudo liberar el archivo.");
    }
  }
}

function setClassExpanded(expanded) {
  $("class-player").classList.toggle("class-player-expanded", expanded);
  const control = $("class-expand");
  control.setAttribute("aria-pressed", String(expanded));
  control.textContent = expanded ? "Reducir" : "Pantalla grande";
}

function setupClassPlayer() {
  const dialog = $("class-player");
  const control = $("class-expand");
  control.addEventListener("click", () =>
    setClassExpanded(!dialog.classList.contains("class-player-expanded")),
  );
  dialog.addEventListener("cancel", (event) => {
    if (!dialog.classList.contains("class-player-expanded")) return;
    event.preventDefault();
    setClassExpanded(false);
    control.focus();
  });
  dialog.addEventListener("close", () => {
    setClassExpanded(false);
    control.disabled = true;
    classPlayback++;
    $("class-player-content").replaceChildren();
    if (classVideoUrl) URL.revokeObjectURL(classVideoUrl);
    classVideoUrl = undefined;
  });
}
