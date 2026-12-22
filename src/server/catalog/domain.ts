export const sourceKinds = ["manufacturer", "inmetro", "fipe", "dealer", "press", "other"] as const;
export const reviewStatuses = ["pending", "verified", "rejected"] as const;
export const valueStates = ["known", "unknown", "not_applicable", "optional", "absent"] as const;
export const mediaKinds = ["photo", "cover", "glb"] as const;
export const priceTypes = ["list", "fipe", "offer"] as const;
export const fuels = ["gasoline", "ethanol", "diesel", "electricity", "natural_gas", "hydrogen"] as const;
export const cycles = ["city", "highway", "combined", "other"] as const;
export const categoricalFacts = {
  transmission_type: ["manual", "automatic", "cvt", "automated", "dual_clutch", "single_speed"],
  availability: ["available", "discontinued", "announced"],
  body_style: ["hatchback", "sedan", "suv", "pickup", "wagon", "van", "coupe", "convertible", "other"],
  propulsion: ["combustion", "hybrid", "plug_in_hybrid", "battery_electric", "fuel_cell"],
  energy_carrier: [...fuels, "flex", "gasoline_electricity", "ethanol_electricity", "flex_electricity", "diesel_electricity"],
} as const;

export const evidenceFields = [
  "make", "model", "generation", "model_year", "engine", "transmission", "transmission_type", "trim",
  "availability", "body_style", "propulsion", "energy_carrier", "seats", "isofix",
  "payload", "trunk", "length", "width", "height", "wheelbase", "power",
  "top_speed", "zero_to_hundred", "price", "consumption", "range",
] as const;

export const minModelYear = 1886;
export const maxModelYear = 9999;
export const maxPriceCents = 2_147_483_647;
export const idPattern = "^[a-z0-9]+(-[a-z0-9]+)*$";
export const consumptionUnits = [
  "km/L", "L/100km", "km/kWh", "Wh/km", "kWh/100km", "MJ/km", "km/kg", "kg/100km", "km/m³", "m³/100km",
] as const;

export function protocolKey(protocol: string) {
  return protocol.normalize("NFC").toLowerCase().normalize("NFC");
}
