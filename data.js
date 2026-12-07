const E = {
  squat: [
    "Sentadilla a silla",
    "Piernas · Glúteos",
    "assets/squat-reference.jpg",
    [
      "Pies al ancho de caderas y silla estable detrás.",
      "Llevá la cadera atrás y bajá controlado.",
      "Tocá suavemente la silla sin dejarte caer.",
      "Empujá el piso con todo el pie para subir.",
    ],
    "Espalda neutra, rodillas alineadas con los pies y abdomen activo.",
    "Rodillas hacia adentro, levantar talones o sentarse bruscamente.",
  ],
  bridge: [
    "Puente de glúteos en el piso",
    "Glúteos · Core",
    "assets/bridge.jpg",
    [
      "Boca arriba con rodillas flexionadas.",
      "Apoyá los pies firmes.",
      "Elevá la cadera apretando glúteos.",
      "Bajá lento sin perder control.",
    ],
    "Terminá con glúteos, no arqueando la espalda.",
    "Empujar desde la zona lumbar o abrir demasiado los pies.",
  ],
  rdl: [
    "Peso muerto rumano",
    "Glúteos · Femoral",
    "assets/rdl.jpg",
    [
      "Sostené la pesa cerca de los muslos.",
      "Flexioná apenas las rodillas.",
      "Llevá la cadera atrás con espalda neutra.",
      "Subí contrayendo glúteos.",
    ],
    "La pesa permanece cerca del cuerpo.",
    "Redondear la espalda o convertirlo en sentadilla.",
  ],
  abduction: [
    "Abducción de cadera",
    "Glúteo medio",
    "assets/abduction.jpg",
    [
      "Colocá la banda sobre rodillas o tobillos.",
      "Adoptá postura estable.",
      "Separá la pierna lateralmente.",
      "Regresá lento manteniendo tensión.",
    ],
    "Pelvis estable y movimiento controlado.",
    "Inclinar el tronco o girar la cadera.",
  ],
  deadbug: [
    "Dead bug",
    "Core",
    "assets/deadbug.svg",
    [
      "Boca arriba con cadera y rodillas a 90°.",
      "Pegá suavemente la zona lumbar al piso.",
      "Extendé brazo y pierna contrarios.",
      "Regresá y alterná.",
    ],
    "Exhalá al extender.",
    "Arquear la espalda o acelerar.",
  ],
  plank: [
    "Plancha",
    "Core",
    "assets/plank.jpg",
    [
      "Antebrazos debajo de hombros.",
      "Extendé piernas y activá glúteos.",
      "Formá una línea hombros-cadera-talones.",
      "Respirá manteniendo tensión.",
    ],
    "Abdomen y glúteos activos.",
    "Cadera muy alta o caída.",
  ],
  row: [
    "Remo con banda",
    "Espalda · Brazos",
    "assets/row.svg",
    [
      "Anclá la banda de forma segura.",
      "Pecho alto.",
      "Llevá codos hacia atrás.",
      "Regresá lento.",
    ],
    "Juntá escápulas sin encoger hombros.",
    "Usar impulso o arquear la espalda.",
  ],
  press: [
    "Press de hombros",
    "Hombros · Tríceps",
    "assets/press.svg",
    [
      "Pisá la banda o sostené la pesa al hombro.",
      "Activá abdomen.",
      "Empujá verticalmente.",
      "Bajá controlado.",
    ],
    "Costillas controladas.",
    "Arquear la espalda.",
  ],
  curl: [
    "Curl de bíceps",
    "Bíceps",
    "assets/curl.svg",
    [
      "Pisá la banda.",
      "Codos pegados al cuerpo.",
      "Flexioná los codos.",
      "Bajá lentamente.",
    ],
    "Codos quietos.",
    "Balancear el tronco.",
  ],
  triceps: [
    "Extensión de tríceps",
    "Tríceps",
    "assets/triceps.svg",
    [
      "Anclá la banda arriba.",
      "Codos estables.",
      "Extendé brazos.",
      "Regresá controlado.",
    ],
    "Mover principalmente antebrazos.",
    "Abrir codos o usar impulso.",
  ],
  lateral: [
    "Elevación lateral",
    "Hombros",
    "assets/lateral.svg",
    [
      "Pisá la banda.",
      "Leve flexión de codo.",
      "Elevá hasta altura de hombros.",
      "Bajá lento.",
    ],
    "Hombros lejos de orejas.",
    "Encoger hombros.",
  ],
  bird: [
    "Bird dog",
    "Core · Estabilidad",
    "assets/bird.svg",
    [
      "Cuatro apoyos.",
      "Extendé brazo y pierna contrarios.",
      "Pausá con cadera nivelada.",
      "Regresá y alterná.",
    ],
    "Pelvis estable.",
    "Rotar la cadera.",
  ],
  bandsquat: [
    "Sentadilla con banda",
    "Piernas · Glúteos",
    "assets/bandsquat.svg",
    [
      "Banda sobre rodillas.",
      "Pies cómodos.",
      "Cadera atrás al bajar.",
      "Mantené tensión suave hacia afuera.",
    ],
    "Rodillas alineadas con pies.",
    "Rodillas colapsan hacia adentro.",
  ],
  kickback: [
    "Patada de glúteo",
    "Glúteos",
    "assets/kickback.svg",
    [
      "Banda en tobillos o pies.",
      "Apoyate en silla estable.",
      "Llevá una pierna atrás.",
      "Contraé glúteo y regresá lento.",
    ],
    "Pelvis estable.",
    "Arquear espalda o lanzar pierna.",
  ],
  mobility: [
    "Movilidad suave",
    "Preparación",
    "assets/mobility.svg",
    [
      "Marchá suave en sitio.",
      "Mové hombros y cadera.",
      "Movilizá tobillos.",
      "Sentadillas parciales cómodas.",
    ],
    "Debe preparar, no cansar.",
    "Rebotes agresivos.",
  ],
  rope: [
    "Cuerda por intervalos",
    "Cardio",
    "assets/rope.svg",
    [
      "Codos cerca del cuerpo.",
      "Girás con muñecas.",
      "Saltos bajos.",
      "Aterrizajes suaves.",
    ],
    "Ritmo cómodo.",
    "Saltos altos o continuar con dolor.",
  ],
};
Object.assign(E, {
  chest: [
    "Press de pecho con mancuernas",
    "Pecho",
    "",
    [
      "Acostate en banca estable.",
      "Bajá las mancuernas hacia los lados del pecho.",
      "Empujá hacia arriba sin chocar las pesas.",
    ],
    "Muñecas neutras.",
    "No uses impulso.",
  ],
  incline: [
    "Press inclinado con mancuernas",
    "Pecho",
    "",
    [
      "Ajustá el respaldo a inclinación moderada.",
      "Bajá las pesas controladas.",
      "Empujá hacia arriba.",
    ],
    "Espalda apoyada.",
    "No arquees excesivamente.",
  ],
  drow: [
    "Remo con pecho apoyado",
    "Espalda",
    "",
    [
      "Apoyá el pecho en respaldo inclinado.",
      "Llevá los codos atrás.",
      "Bajá lento.",
    ],
    "Cuello neutro.",
    "No encoger hombros.",
  ],
  goblet: [
    "Sentadilla goblet",
    "Cuádriceps",
    "",
    [
      "Sostené una mancuerna al pecho.",
      "Bajá hasta un rango cómodo.",
      "Subí con control.",
    ],
    "Pies firmes.",
    "No forzar profundidad.",
  ],
  quad: [
    "Contracción de cuádriceps",
    "Rodilla · solo con autorización",
    "",
    [
      "Acostado con pierna apoyada.",
      "Contraé el muslo suavemente según indicación clínica.",
    ],
    "Sin carga adicional.",
    "Detener ante dolor o inestabilidad.",
  ],
  ham: [
    "Activación de isquiotibiales",
    "Rodilla · solo con autorización",
    "",
    ["Realizá únicamente la variante enseñada por fisioterapia."],
    "No añadir peso.",
    "No improvisar resistencia.",
  ],
  calf: [
    "Elevación de talones",
    "Pantorrillas",
    "",
    [
      "Sujetate a un apoyo firme.",
      "Elevá talones lentamente.",
      "Bajá controlado.",
    ],
    "Sin rebotes.",
    "No perder equilibrio.",
  ],
});
Object.assign(E, {
  seatedpress: [
    "Press sentado con mancuernas",
    "Hombros · tríceps",
    "",
    [
      "Sentate con espalda apoyada y pies cómodos, sin empujar con piernas.",
      "Desde altura de hombros, empujá verticalmente.",
      "Bajá lentamente.",
    ],
    "Costillas controladas.",
    "No arquees la espalda.",
  ],
  seatedcurl: [
    "Curl sentado con mancuernas",
    "Bíceps",
    "",
    [
      "Sentate con brazos a los lados.",
      "Flexioná codos sin mover hombros.",
      "Bajá lentamente.",
    ],
    "Muñecas neutras.",
    "No balancear.",
  ],
  seatedlateral: [
    "Elevación lateral sentado",
    "Hombros",
    "",
    [
      "Sentate con pesas a los lados.",
      "Elevá brazos con codos ligeramente flexionados hasta altura de hombros.",
      "Bajá lento.",
    ],
    "Sin impulso.",
    "No encoger hombros.",
  ],
  lyingtri: [
    "Extensión de tríceps acostado",
    "Tríceps",
    "",
    [
      "Acostate con mancuernas ligeras sobre hombros.",
      "Flexioná codos acercando pesas a los lados de la cabeza.",
      "Extendé codos sin mover brazos superiores.",
    ],
    "Control y agarre firme.",
    "No usar cargas difíciles de controlar.",
  ],
  sideplank: [
    "Plancha lateral",
    "Abdomen",
    "",
    [
      "Apoyá antebrazo bajo hombro y rodillas flexionadas.",
      "Elevá cadera hasta alinear hombros y rodillas.",
      "Respirá y mantené.",
    ],
    "Sin girar tronco.",
    "No hundir hombro.",
  ],
  legcurl: [
    "Curl femoral con banda",
    "Isquiotibiales",
    "",
    [
      "Acostate boca abajo, banda fijada a un anclaje bajo seguro.",
      "Flexioná una rodilla acercando talón a glúteo.",
      "Regresá lentamente.",
    ],
    "Cadera apoyada.",
    "No tirar de un anclaje inestable.",
  ],
});
const prescription = (id) =>
  ["plank", "sideplank"].includes(id)
    ? { min: 20, max: 30, unit: "segundos", rest: 60 }
    : ["deadbug", "bird", "sideleg", "kickback", "split"].includes(id)
      ? { min: 8, max: 12, unit: "por lado", rest: 60 }
      : [
            "abduction",
            "kickback",
            "calf",
            "seatedlateral",
            "legcurl",
            "legextension",
          ].includes(id)
        ? { min: 12, max: 15, unit: "reps", rest: 75 }
        : { min: 8, max: 12, unit: "reps", rest: 120 };

Object.assign(E, {
  preacher: [
    "Curl predicador con mancuerna",
    "Bíceps",
    "",
    [
      "Ajustá el apoyo y sentate estable.",
      "Apoyá el brazo completo y flexioná el codo.",
      "Bajá despacio sin bloquear el codo.",
    ],
    "No despegues el brazo.",
    "No fuerces la extensión.",
  ],
  rear: [
    "Elevación posterior con pecho apoyado",
    "Deltoides posterior",
    "",
    [
      "Apoyá el pecho en el respaldo inclinado.",
      "Con codos ligeramente flexionados abrí los brazos.",
      "Bajá lentamente.",
    ],
    "Usá poco peso.",
    "No encoger hombros.",
  ],
  hammer: [
    "Curl martillo sentado",
    "Bíceps y antebrazo",
    "",
    [
      "Sentate estable con palmas enfrentadas.",
      "Flexioná los codos sin balancearte.",
      "Bajá controlado.",
    ],
    "Muñeca neutra.",
    "No mover hombros.",
  ],
  closepress: [
    "Press con mancuernas agarre neutro",
    "Pecho y tríceps",
    "",
    [
      "Acostate en la banca con palmas enfrentadas.",
      "Bajá con codos cerca del torso.",
      "Empujá sin chocar las pesas.",
    ],
    "Controlá la carga.",
    "No rebotes.",
  ],
});
// Keep historical exercise IDs readable while using verified variants in current plans.
Object.assign(E, {
  bandpull: [
    "Apertura horizontal con banda sentado",
    "Espalda alta",
    "",
    [
      "Sentate en una banca estable y sostené la banda a la altura del pecho.",
      "Separá las manos con codos ligeramente flexionados.",
      "Volvé lentamente sin soltar la tensión.",
    ],
    "Mantené los hombros bajos.",
    "Evitar el impulso y las bandas dañadas.",
  ],
  sideleg: [
    "Patada de glúteos en cuatro apoyos",
    "Glúteos",
    "",
    [
      "Apoyá manos y rodillas en una colchoneta.",
      "Elevá un muslo conservando la rodilla doblada y la pelvis nivelada.",
      "Bajá despacio y alterná.",
    ],
    "Usá un recorrido controlado.",
    "No arqueés la espalda.",
  ],
  legcurl: [
    "Curl femoral sentado con banda",
    "Isquiotibiales",
    "",
    [
      "Sentate en una banca estable frente a un anclaje bajo y firme.",
      "Con la banda sujeta a los tobillos, doblá las rodillas hacia la banca.",
      "Pausá y regresá lentamente.",
    ],
    "Comprobá el anclaje antes de tensar la banda.",
    "Evitar el impulso.",
  ],
  rear: [
    "Elevación posterior sentado",
    "Deltoides posterior",
    "",
    [
      "Sentate y flexioná el tronco hacia adelante desde las caderas, con espalda neutra.",
      "Con mancuernas ligeras y codos algo flexionados, abrí los brazos.",
      "Bajá lentamente.",
    ],
    "Mantené el tronco estable.",
    "No encoger los hombros.",
  ],
  kickback: [
    "Extensión de cadera de pie con banda",
    "Glúteos",
    "",
    [
      "Fijá la banda a un anclaje bajo seguro y al tobillo.",
      "Sujetate a un apoyo estable y mové la pierna hacia atrás.",
      "Regresá lentamente sin girar la pelvis.",
    ],
    "Mantené el tronco quieto.",
    "No arqueés la espalda.",
  ],
});

Object.assign(E, {
  hipthrust: [
    "Hip thrust con apoyo en banca",
    "Glúteos",
    "",
    [
      "Bloqueá el respaldo plano y comprobá que la banca no se deslice ni se vuelque al apoyarte. Si el manual no admite este uso, elegí el puente en el piso.",
      "Apoyá la espalda alta en el borde, con ambos pies firmes. Practicá primero sin carga.",
      "Elevá la cadera sin arquear la espalda. Pausá arriba y bajá con control.",
    ],
    "Terminá con las costillas bajas y el movimiento de la cadera.",
    "No apoyés el cuello ni cargués una banca inestable.",
  ],
  legextension: [
    "Extensión de piernas con rodillo",
    "Cuádriceps",
    "",
    [
      "Usá el accesorio únicamente si el manual de tu banca confirma la extensión sentada y el montaje.",
      "Fijá el pasador y el seguro del disco. Comprobá sin carga que el rodillo queda por encima de los tobillos y el eje cerca de las rodillas.",
      "Estirá las piernas con control dentro de un rango cómodo y bajá lentamente.",
    ],
    "Empezá con el accesorio vacío y seguí los límites del manual.",
    "No uses el accesorio si el eje no se alinea, falta el seguro o la banca se mueve.",
  ],
  split: [
    "Sentadilla dividida",
    "Cuádriceps y glúteos",
    "",
    [
      "Colocá un pie adelante y otro atrás, ambos en el piso.",
      "Empezá sin carga. Si ocupás equilibrio, sujetate a un apoyo fijo con una mano.",
      "Bajá con control, empujá el piso con el pie delantero y completá el mismo número de repeticiones por lado.",
    ],
    "Mantené firme el pie delantero y la rodilla alineada con el pie.",
    "No levantes el talón delantero ni acelerés la bajada.",
  ],
  pullover: [
    "Pullover con mancuerna",
    "Pecho y espalda",
    "",
    [
      "Acostate a lo largo de la banca plana y sostené una mancuerna ligera con ambas manos sobre el pecho.",
      "Con los codos ligeramente doblados, mové la mancuerna hacia atrás hasta un rango cómodo del hombro.",
      "Volvé sobre el pecho con control y sin impulso de piernas.",
    ],
    "Mantené estables las costillas y la posición de los codos.",
    "Evitá arquear la espalda o forzar el hombro.",
  ],
});

const plans = {
  Yuran: [
    ["Pecho y tríceps", ["chest", "incline", "lyingtri", "seatedlateral"]],
    ["Espalda y bíceps", ["drow", "bandpull", "preacher", "pullover"]],
    [
      "Hombros y espalda alta",
      ["seatedpress", "seatedlateral", "rear", "bandpull"],
    ],
    [
      "Torso complementario ligero",
      ["closepress", "drow", "hammer", "lyingtri"],
    ],
  ],
  Ali: [
    [
      "Cuádriceps y glúteos",
      ["goblet", "legextension", "sideleg", "calf", "plank"],
    ],
    [
      "Pecho, espalda y brazos",
      ["chest", "drow", "preacher", "lyingtri", "deadbug"],
    ],
    ["Femorales y glúteos", ["hipthrust", "rdl", "legcurl", "sideplank"]],
    [
      "Hombros y torso",
      ["incline", "seatedpress", "seatedlateral", "rear", "hammer"],
    ],
  ],
};

// The roller is opt-in. The default movement keeps both feet on the floor.
const benchOptions = {
  legextension: {
    fallback: "split",
    initial: "split",
    label: "Trabajo de cuádriceps",
    prompt:
      "Elegí el rodillo solo si el manual de tu banca confirma la extensión sentada.",
  },
  hipthrust: {
    fallback: "bridge",
    initial: "hipthrust",
    label: "Trabajo de glúteos",
    prompt:
      "Si la banca se mueve o su manual no admite el apoyo, elegí el puente en el piso.",
  },
};
const sessionFocus = {
  Yuran: [
    "Dos ángulos de press y trabajo de tríceps y hombro lateral.",
    "Remo, pullover y trabajo de brazos. El remo reaparece el sábado para seguir el progreso.",
    "Press de hombros y refuerzo de la espalda alta.",
    "Torso ligero. Conservá tres a cuatro repeticiones en reserva.",
  ],
  Ali: [
    "Sentadilla y trabajo de cuádriceps, glúteo lateral, pantorrilla y abdomen.",
    "Empuje y tirón de torso, brazos y abdomen.",
    "Hip thrust para glúteos, bisagra y curl para femorales, más abdomen.",
    "Pecho inclinado, hombros y brazos.",
  ],
};

// Keep core movement patterns and exercise IDs across blocks so history stays comparable.
const alternatePlans = {
  Yuran: [
    ["Press y tríceps", ["closepress", "incline", "lyingtri", "seatedlateral"]],
    ["Espalda y curl martillo", ["drow", "rear", "hammer", "pullover"]],
    ["Hombros y remo", ["seatedpress", "seatedlateral", "drow", "bandpull"]],
    ["Torso ligero", ["chest", "drow", "seatedcurl", "lyingtri"]],
  ],
  Ali: [
    [
      "Cuádriceps y glúteos en banca",
      ["goblet", "legextension", "hipthrust", "calf", "sideplank"],
    ],
    [
      "Pecho, espalda y brazos",
      ["chest", "drow", "hammer", "lyingtri", "plank"],
    ],
    ["Femorales y glúteos en piso", ["rdl", "legcurl", "bridge", "deadbug"]],
    [
      "Hombros y torso",
      ["closepress", "seatedpress", "seatedlateral", "bandpull", "preacher"],
    ],
  ],
};

Object.assign(E, {
  crunchfloor: [
    "Crunch en el piso",
    "Abdomen",
    "assets/demo/crunchfloor.jpg",
    [
      "Acostate boca arriba con las piernas apoyadas en una posición cómoda.",
      "Exhalá mientras levantás apenas los hombros. Bajá con control.",
    ],
    "Pensá en acercar las costillas a la pelvis.",
    "Evitar tirar del cuello o usar impulso.",
  ],
  wristcurl: [
    "Extensión de muñeca con mancuerna",
    "Antebrazo",
    "assets/demo/wristcurl.jpg",
    [
      "Sentate y apoyá el antebrazo con la palma hacia abajo y la muñeca libre.",
      "Mové la muñeca hacia arriba, y regresá con control.",
    ],
    "El antebrazo se mantiene apoyado.",
    "Evitar balancear el codo o girar el antebrazo.",
  ],
});
// Older drafts use the exercise order that was active when they were started.
const yuranGoalPlans = [
  [
    ["Pecho y tríceps", ["chest", "incline", "lyingtri", "crunchfloor"]],
    ["Espalda y bíceps", ["drow", "pullover", "hammer", "wristcurl"]],
    [
      "Hombros y espalda alta",
      ["seatedpress", "drow", "seatedlateral", "rear"],
    ],
    [
      "Torso complementario ligero",
      ["closepress", "seatedcurl", "wristcurl", "crunchfloor"],
    ],
  ],
  [
    ["Press y tríceps", ["closepress", "incline", "lyingtri", "crunchfloor"]],
    ["Espalda y brazos", ["drow", "bandpull", "preacher", "wristcurl"]],
    ["Hombros y remo", ["seatedpress", "drow", "seatedlateral", "rear"]],
    ["Torso ligero", ["chest", "hammer", "wristcurl", "crunchfloor"]],
  ],
];
