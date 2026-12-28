export const PLANT_TECH = {
  "JSW - Jharsugda": "straight_grate",
  "Chaliyama Steel - Chaibasa": "straight_grate",
  "Dhenkanal Steel - Dhenkanal": "straight_grate",
  "Kamanada Steel - Koira": "straight_grate",
  "Gallent Ispat - Gorkhpur": "traveling_grate_kiln",
  "GR Integrate - Raipur": "traveling_grate_kiln",
  "Shree Jagnath Steel - Barbil": "straight_grate",
  "Envirocare - Rourkela": "traveling_grate_kiln",
  "Shree Mahaveer - Rourkel": "traveling_grate_kiln",
  "Orissa Metalic Pvt. Ltd - Khargpur": "traveling_grate_kiln",
  "Shyam Metalics - Samblpur": "traveling_grate_kiln",
  "Super Smelter - Jamuria": "traveling_grate_kiln",
  "Shyam Sel & Power Ltd. - Jamuria": "traveling_grate_kiln",
  "JSW - Bellary": "straight_grate",
  "Minera Steel - Bellary": "straight_grate",
  "MSPL - Baldota": "traveling_grate_kiln",
  "Prakash Spong - Chitradurga": "traveling_grate_kiln",
  "BMM Ispat - Hospet": "traveling_grate_kiln",
  "Lloyds Metalics Energy Ltd. - Konsari": "straight_grate",
  "Shree Bajrang Power & Ispat Ltd. - Tilda": "straight_grate",
  "Russia": "straight_grate"
};

// Ore type that is selected automatically with the plant (Hematite unless listed here)
export const PLANT_ORE = { "Russia": "Magnetite" }
export const oreForPlant = (plant) => PLANT_ORE[plant] || "Hematite"

export const PLANTS = Object.keys(PLANT_TECH)
