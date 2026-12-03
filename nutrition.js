// Valores de referencia aproximados por 100 g de porción comestible.
const INGREDIENTS = {
  avena: ["Avena seca", 379, 13.2, 67.7, 6.5],
  leche: ["Leche semidescremada", 50, 3.3, 4.8, 2],
  banano: ["Banano sin cáscara", 89, 1.1, 22.8, 0.3],
  huevo: ["Huevo sin cáscara", 143, 12.6, 0.7, 9.5],
  arroz: ["Arroz cocido", 130, 2.7, 28.2, 0.3],
  frijol: ["Frijoles negros cocidos", 132, 8.9, 23.7, 0.5],
  pollo: ["Pechuga de pollo cocida", 165, 31, 0, 3.6],
  carne: ["Carne molida magra cocida", 217, 26.1, 0, 11.8],
  atun: ["Atún en agua escurrido", 116, 25.5, 0, 0.8],
  papa: ["Papa cocida", 87, 1.9, 20.1, 0.1],
  tomate: ["Tomate", 18, 0.9, 3.9, 0.2],
  zanahoria: ["Zanahoria", 41, 0.9, 9.6, 0.2],
  aguacate: ["Aguacate sin cáscara", 160, 2, 8.5, 14.7],
  aceite: ["Aceite vegetal", 884, 0, 0, 100],
  pan: ["Pan integral", 252, 12.5, 42.7, 3.5],
  almendra: ["Almendras", 579, 21.2, 21.6, 49.9],
  naranja: ["Naranja sin cáscara", 47, 0.9, 11.8, 0.1],
  cottage: ["Queso cottage bajo en grasa", 82, 11.1, 3.4, 2.3],
  yogur: ["Yogur griego natural sin grasa", 59, 10.2, 3.6, 0.4],
};
const RECIPES = {
  avena: [
    "Avena con banano y yogur",
    "Cociná la avena con la leche. Agregá banano, yogur y almendras al servir.",
    {
      avena: [72, 52],
      leche: [240, 190],
      banano: [120, 95],
      yogur: [180, 155],
      almendra: [15, 12],
    },
  ],
  avenaHuevos: [
    "Avena con banano y huevos",
    "Cociná la avena con leche. Agregá banano y almendras. Serví con los huevos cocidos aparte.",
    { avena: [72], leche: [240], banano: [120], almendra: [15], huevo: [100] },
  ],
  meriendaQueso: [
    "Queso cottage, naranja y almendras",
    "Serví el queso con la naranja en gajos y las almendras aparte.",
    { cottage: [180], naranja: [175], almendra: [26] },
  ],
  pinto: [
    "Gallo pinto con huevos",
    "Mezclá el arroz y los frijoles cocidos con tomate y aceite. Serví con huevos cocidos y naranja.",
    {
      arroz: [155, 110],
      frijol: [125, 100],
      huevo: [150, 100],
      tomate: [90, 90],
      aceite: [5, 4],
      naranja: [160, 140],
    },
  ],
  pollo: [
    "Tazón de pollo, arroz y frijoles",
    "Cociná el pollo por completo. Serví con arroz, frijoles, zanahoria y aceite.",
    {
      pollo: [175, 135],
      arroz: [175, 125],
      frijol: [110, 85],
      zanahoria: [115, 115],
      aceite: [8, 5],
    },
  ],
  carne: [
    "Picadillo de carne y papa",
    "Cociná completamente la carne molida. Incorporá papa cocida, tomate y zanahoria.",
    {
      carne: [175, 125],
      papa: [290, 220],
      tomate: [125, 100],
      zanahoria: [90, 90],
      aceite: [6, 4],
    },
  ],
  atun: [
    "Tostadas de atún y aguacate",
    "Escurrí el atún. Mezclalo con tomate y serví con aguacate sobre pan integral tostado.",
    {
      atun: [150, 110],
      pan: [115, 80],
      aguacate: [85, 65],
      tomate: [120, 100],
    },
  ],
  ensalada: [
    "Ensalada tibia de pollo y papa",
    "Mezclá pollo cocido, papa y zanahoria. Añadí el tomate y aliñá con aceite al servir.",
    {
      pollo: [165, 125],
      papa: [270, 200],
      zanahoria: [130, 100],
      tomate: [100, 100],
      aceite: [10, 7],
    },
  ],
  merienda: [
    "Yogur con naranja y almendras",
    "Serví el yogur con naranja en gajos y almendras.",
    { yogur: [220, 170], naranja: [175, 130], almendra: [26, 18] },
  ],
  tostada: [
    "Tostadas de huevo y aguacate",
    "Cociná el huevo por completo. Armá las tostadas y serví con banano.",
    {
      huevo: [150, 100],
      pan: [100, 75],
      aguacate: [75, 55],
      banano: [120, 95],
    },
  ],
};
const MENU = [
  ["avena", "pollo", "carne"],
  ["pinto", "ensalada", "atun"],
];
function recipe(id, profileIndex) {
  const [name, method, amounts] = RECIPES[id];
  let totals = [0, 0, 0, 0];
  const ingredients = Object.entries(amounts).map(([key, portions]) => {
    const [label, ...values] = INGREDIENTS[key];
    const grams = portions[profileIndex];
    totals = totals.map(
      (total, index) => total + (grams * values[index]) / 100,
    );
    return { key, label, grams };
  });
  return {
    name,
    method,
    ingredients,
    totals,
    photo: id === "avenaHuevos" ? "avena" : id,
  };
}
const YURAN_RECIPES = { avena: "avenaHuevos", merienda: "meriendaQueso" };
const FRESCOS = [
  [
    "Agua con limón y hierbabuena",
    "Agregá una rodaja de limón y hierbabuena al agua fría. Serví con hielo.",
  ],
  [
    "Agua fría de jamaica",
    "Prepará una infusión de flor de jamaica, colala y refrigerala. Serví con hielo.",
  ],
  [
    "Agua con pepino y limón",
    "Dejá reposar rodajas de pepino y limón en agua fría. Serví con hielo.",
  ],
];
function cycleIndex(date, anchor) {
  const weekday = (new Date(anchor + "T00:00:00Z").getUTCDay() + 6) % 7;
  const offset = (Date.parse(date) - Date.parse(anchor)) / 86400000 + weekday;
  const week = Math.floor(offset / 7);
  return ((week % MENU.length) + MENU.length) % MENU.length;
}
function combineIngredients(meals) {
  const totals = new Map();
  for (const meal of meals) {
    for (const { key, label, grams } of meal.ingredients) {
      totals.set(key, {
        key,
        label,
        grams: (totals.get(key)?.grams || 0) + grams,
      });
    }
  }
  return [...totals.values()];
}
function nutritionDay(index, profile) {
  const profileIndex = profile === "Ali" ? 1 : 0;
  const forProfile = (id) =>
    recipe(profileIndex ? id : YURAN_RECIPES[id] || id, profileIndex);
  const meals = MENU[index].map(forProfile);
  const side = forProfile("merienda");
  const breakfast = meals[0];
  meals[0] = {
    ...breakfast,
    method:
      breakfast.method +
      " Acompañá el desayuno con la porción fría. " +
      side.method,
    ingredients: combineIngredients([breakfast, side]),
    totals: breakfast.totals.map((value, index) => value + side.totals[index]),
  };
  return {
    meals,
    drinks: [FRESCOS[index], FRESCOS[index + 1]],
    totals: meals.reduce(
      (sum, meal) => sum.map((total, i) => total + meal.totals[i]),
      [0, 0, 0, 0],
    ),
  };
}
function batchIngredients(index, mealIndex) {
  const meals = ["Yuran", "Ali"].map(
    (profile) => nutritionDay(index, profile).meals[mealIndex],
  );
  return combineIngredients(meals).map((item) => ({
    ...item,
    grams: item.grams * 5,
  }));
}
function isMealPrepDay(date) {
  const weekday = new Date(date + "T00:00:00Z").getUTCDay();
  return weekday >= 1 && weekday <= 5;
}
function shoppingList(start, anchor) {
  const meals = Array.from({ length: 15 }, (_, index) => {
    const date = new Date(Date.parse(start) + index * 86400000)
      .toISOString()
      .slice(0, 10);
    if (!isMealPrepDay(date)) return [];
    const week = cycleIndex(date, anchor);
    return ["Yuran", "Ali"].flatMap(
      (profile) => nutritionDay(week, profile).meals,
    );
  }).flat();
  return combineIngredients(meals).sort((a, b) =>
    a.label.localeCompare(b.label, "es"),
  );
}
if (typeof module !== "undefined")
  module.exports = {
    nutritionDay,
    shoppingList,
    cycleIndex,
    batchIngredients,
    isMealPrepDay,
  };
