import locations from './zones.json'

// Public-domain tzdb zone.tab positions, rounded to 0.01 degrees, including
// legacy Intl aliases. These are representative cities, not GPS locations.
const cities: Record<string, number[]> = locations
const rad = Math.PI / 180

// NOAA General Solar Position Calculations, using UTC throughout so the
// sun moves continuously through DST changes and midnight at the date line.
// https://www.gml.noaa.gov/grad/solcalc/solareqns.PDF
export function sunlight(instant: Date, zone: string) {
  const hours = instant.getUTCHours() + instant.getUTCMinutes() / 60
  const year = instant.getUTCFullYear()
  const jan = Date.UTC(year, 0, 1)
  const days = (Date.UTC(year + 1, 0, 1) - jan) / 86400000
  const n = Math.floor((+instant - jan) / 86400000)
  const g = 2 * Math.PI / days * (n + (hours - 12) / 24)
  const eot = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g)
    - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g))
  const declination = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g)
    - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g)
    - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g)

  // For UTC and fixed offsets use an equatorial clock at the local meridian.
  const [latitude, longitude] = cities[zone] ?? [0, -instant.getTimezoneOffset() / 4]
  const angle = (15 * (hours - 12) + eot / 4 + longitude) * rad
  const lat = latitude * rad
  const sinAltitude = Math.sin(lat) * Math.sin(declination)
    + Math.cos(lat) * Math.cos(declination) * Math.cos(angle)

  return {
    altitude: Math.asin(Math.max(-1, Math.min(1, sinAltitude))) / rad,
    // Compress the east-west arc into the open sky on the right of the print.
    eastWest: Math.sin(angle),
  }
}

export type Sunlight = ReturnType<typeof sunlight>

export function fade(lo: number, hi: number, value: number) {
  const t = Math.max(0, Math.min(1, (value - lo) / (hi - lo)))
  return t * t * (3 - 2 * t)
}
