export const QUALITY_MULTIPLIERS = {
  basic: { multiplier: 0.8, label: "Basic" },
  mid: { multiplier: 1.0, label: "Mid-Range" },
  premium: { multiplier: 1.5, label: "Premium" },
} as const

export type QualityLevel = keyof typeof QUALITY_MULTIPLIERS

// Default pricing database
export const DEFAULT_PRICING: Record<string, { type: "area" | "fixed"; price: number; unit: string }> = {
  "False Ceiling": { type: "area", price: 120, unit: "sqft" },
  "Flooring - Tiles": { type: "area", price: 85, unit: "sqft" },
  "Flooring - Wooden": { type: "area", price: 150, unit: "sqft" },
  "Flooring - Vinyl": { type: "area", price: 65, unit: "sqft" },
  Painting: { type: "area", price: 25, unit: "sqft" },
  "Wall Putty": { type: "area", price: 18, unit: "sqft" },
  "Wall Decoration": { type: "fixed", price: 15000, unit: "per room" },
  "Wooden Wall Paneling": { type: "area", price: 180, unit: "sqft" },
  "TV Panel": { type: "fixed", price: 25000, unit: "per unit" },
  "Bed - Queen": { type: "fixed", price: 35000, unit: "per unit" },
  "Bed - King": { type: "fixed", price: 45000, unit: "per unit" },
  "Sofa - 3 Seater": { type: "fixed", price: 40000, unit: "per unit" },
  "Sofa - 5 Seater": { type: "fixed", price: 65000, unit: "per unit" },
  "Wardrobe - Standard": { type: "fixed", price: 55000, unit: "per unit" },
  "Wardrobe - Walk-in": { type: "fixed", price: 120000, unit: "per unit" },
  "Electrical Work": { type: "area", price: 35, unit: "sqft" },
  "Kitchen Cabinets": { type: "area", price: 1200, unit: "sqft" },
  "Bathroom Fixtures": { type: "fixed", price: 30000, unit: "per bathroom" },
  "Tiles Work": { type: "area", price: 75, unit: "sqft" },
  Plumbing: { type: "area", price: 45, unit: "sqft" },
  "Door - Wooden": { type: "fixed", price: 18000, unit: "per unit" },
  "Window - UPVC": { type: "fixed", price: 12000, unit: "per unit" },
}

// Room type to available services mapping
export const ROOM_SERVICES: Record<string, string[]> = {
  Bedroom: [
    "False Ceiling",
    "Flooring - Tiles",
    "Flooring - Wooden",
    "Painting",
    "Wall Putty",
    "Wall Decoration",
    "Wooden Wall Paneling",
    "TV Panel",
    "Bed - Queen",
    "Bed - King",
    "Wardrobe - Standard",
    "Wardrobe - Walk-in",
    "Electrical Work",
  ],
  "Living Room": [
    "False Ceiling",
    "Flooring - Tiles",
    "Flooring - Wooden",
    "Flooring - Vinyl",
    "Painting",
    "Wall Putty",
    "Wall Decoration",
    "Wooden Wall Paneling",
    "TV Panel",
    "Sofa - 3 Seater",
    "Sofa - 5 Seater",
    "Electrical Work",
  ],
  Kitchen: [
    "False Ceiling",
    "Flooring - Tiles",
    "Painting",
    "Wall Putty",
    "Kitchen Cabinets",
    "Tiles Work",
    "Electrical Work",
    "Plumbing",
  ],
  Bathroom: [
    "False Ceiling",
    "Flooring - Tiles",
    "Painting",
    "Wall Putty",
    "Tiles Work",
    "Bathroom Fixtures",
    "Electrical Work",
    "Plumbing",
  ],
  "Dining Room": [
    "False Ceiling",
    "Flooring - Tiles",
    "Flooring - Wooden",
    "Painting",
    "Wall Putty",
    "Wall Decoration",
    "Electrical Work",
  ],
  "Study Room": [
    "False Ceiling",
    "Flooring - Tiles",
    "Flooring - Wooden",
    "Painting",
    "Wall Putty",
    "Wardrobe - Standard",
    "Electrical Work",
  ],
  "Guest Room": [
    "False Ceiling",
    "Flooring - Tiles",
    "Flooring - Wooden",
    "Painting",
    "Wall Putty",
    "Wall Decoration",
    "Bed - Queen",
    "Wardrobe - Standard",
    "Electrical Work",
  ],
  Balcony: ["Flooring - Tiles", "Painting", "Wall Putty", "Electrical Work"],
  "Pooja Room": ["False Ceiling", "Flooring - Tiles", "Painting", "Wall Putty", "Wall Decoration", "Electrical Work"],
}

export const ROOM_TYPES = Object.keys(ROOM_SERVICES)
export const PROPERTY_TYPES = ["Residential", "Commercial", "Villa", "Apartment"]

// Calculate room areas based on dimensions
export function calculateRoomAreas(length: number, breadth: number, height: number) {
  const floorArea = length * breadth
  const wallArea = 2 * (length + breadth) * height
  const skirtingHeight = 4 / 12
  const skirtingPerimeter = 2 * (length + breadth)
  const tilesArea = floorArea + skirtingPerimeter * skirtingHeight
  const ceilingArea = floorArea

  return {
    floorArea: Number.parseFloat(floorArea.toFixed(2)),
    wallArea: Number.parseFloat(wallArea.toFixed(2)),
    tilesArea: Number.parseFloat(tilesArea.toFixed(2)),
    ceilingArea: Number.parseFloat(ceilingArea.toFixed(2)),
    paintArea: Number.parseFloat(wallArea.toFixed(2)),
  }
}

// Calculate service cost
export function calculateServiceCost(
  serviceName: string,
  areas: ReturnType<typeof calculateRoomAreas>,
  quantity = 1,
  quality: QualityLevel = "mid",
  customPricing?: Record<string, { type: "area" | "fixed"; price: number; unit: string }>,
) {
  const pricing = customPricing?.[serviceName] || DEFAULT_PRICING[serviceName]
  if (!pricing) return 0

  const qualityMultiplier = QUALITY_MULTIPLIERS[quality]?.multiplier || 1.0
  let baseCost = 0

  if (pricing.type === "area") {
    let area = 0
    if (serviceName.includes("Flooring") || serviceName.includes("Tiles Work")) {
      area = areas.tilesArea
    } else if (serviceName.includes("Ceiling")) {
      area = areas.ceilingArea
    } else if (serviceName.includes("Painting") || serviceName.includes("Wall")) {
      area = areas.paintArea
    } else {
      area = areas.floorArea
    }
    baseCost = area * pricing.price * quantity
  } else {
    baseCost = pricing.price * quantity
  }

  return baseCost * qualityMultiplier
}

// Format currency
export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount)
}
