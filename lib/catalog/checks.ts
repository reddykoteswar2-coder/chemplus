import type { Catalog, CatalogItem, Product } from "./schema"

/** Checks CAS format and its check digit, e.g. 910463-68-2. */
export function isValidCas(cas: string): boolean {
  const match = cas.match(/^(\d{2,7})-(\d{2})-(\d)$/)
  if (!match) return false
  const digits = (match[1] + match[2]).split("").reverse()
  const sum = digits.reduce((total, digit, index) => total + Number(digit) * (index + 1), 0)
  return sum % 10 === Number(match[3])
}

const ATOMIC_WEIGHTS: Record<string, number> = {
  H: 1.008, C: 12.011, N: 14.007, O: 15.999, S: 32.06, P: 30.974, F: 18.998, Cl: 35.45,
  Br: 79.904, I: 126.904, Na: 22.99, K: 39.098, Ca: 40.078, Mg: 24.305, Zn: 65.38, Se: 78.971, B: 10.81, Si: 28.085,
}

/** Weight of a simple formula such as C187H291N45O59, or null when it cannot be worked out (salts, brackets). */
export function formulaWeight(formula: string): number | null {
  if (!/^(?:[A-Z][a-z]?\d*)+$/.test(formula)) return null
  let total = 0
  for (const [, element, count] of formula.matchAll(/([A-Z][a-z]?)(\d*)/g)) {
    const weight = ATOMIC_WEIGHTS[element]
    if (!weight) return null
    total += weight * Number(count || 1)
  }
  return total
}

const WEIGHT_TOLERANCE = 1

/** Things worth a second look. They never block saving. */
export function itemWarnings(item: Partial<CatalogItem>): string[] {
  const warnings: string[] = []
  if (item.casNo && !isValidCas(item.casNo)) warnings.push(`CAS number ${item.casNo} is not valid`)
  if (item.molecularFormula && item.molecularWeight && /^\d+(\.\d+)?$/.test(item.molecularWeight)) {
    const expected = formulaWeight(item.molecularFormula)
    if (expected !== null && Math.abs(expected - Number(item.molecularWeight)) > WEIGHT_TOLERANCE) {
      warnings.push(`Weight ${item.molecularWeight} does not match the formula (about ${expected.toFixed(2)})`)
    }
  }
  return warnings
}

const itemsOf = (product: Product): CatalogItem[] => [product, ...product.impurities, ...product.related]

/** All warnings for one product, including CAS numbers and formulas shared with other products. */
export function productWarnings(product: Product, catalog: Catalog): string[] {
  const warnings = itemsOf(product).flatMap((item) => itemWarnings(item).map((text) => `${item.name}: ${text}`))
  for (const other of catalog.products) {
    if (other.id === product.id) continue
    if (product.casNo && other.casNo === product.casNo) {
      warnings.push(`${product.name}: same CAS number as ${other.name}`)
    }
    if (product.molecularFormula && other.molecularFormula === product.molecularFormula) {
      warnings.push(`${product.name}: same formula as ${other.name}`)
    }
  }
  return warnings
}

/** Invalid CAS numbers that were not already in the catalog. These block saving. */
export function newInvalidCas(next: Product, current: Catalog): string[] {
  const known = new Set(current.products.flatMap(itemsOf).map((item) => item.casNo))
  return itemsOf(next)
    .filter((item) => item.casNo && !isValidCas(item.casNo) && !known.has(item.casNo))
    .map((item) => `${item.name}: CAS number ${item.casNo} is not valid. Check the digits.`)
}
