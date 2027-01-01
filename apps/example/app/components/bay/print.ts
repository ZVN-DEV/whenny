import type { Sunlight } from './sunlight'
import { fade } from './sunlight'

// Coordinates in the two original prints. Keep islands, the boat and the
// lighthouse out of the water displacement, even when the viewport crops.
export const wide = {
  url: '/whenny-bay.webp',
  horizon: 780, clouds: 664, lamp: [1434, 810],
  disk: [1262, 466, 228, 236],
  flock: [876, 280, 1032, 432],
  water: `M1090 780H1443L1415 795L1415 840L1361 866L1296 937L1235 992H1120L950 953L837 965L749 915L590 876L440 861L470 844L619 841L605 821L723 817L685 803L829 799L822 790L888 789L818 811L852 815L1053 803Z
          M650 868L728 823L791 812L858 829L904 867Z M1025 888L1048 846L1061 889Z`,
  grass: [[0, 445, 843], [1310, 1586, 864]],
}

export const tall: typeof wide = {
  url: '/whenny-bay-tall.webp',
  horizon: 1645, clouds: 1523, lamp: [736, 1680],
  disk: [526, 1317, 177, 187],
  flock: [222, 1174, 357, 1305],
  water: `M444 1646H737L718 1661L711 1702L667 1741L647 1790L585 1847L558 1847L453 1808L375 1742L292 1720L188 1698L314 1683L433 1671L414 1660L338 1652Z
          M330 1715L357 1689L418 1676L472 1698L482 1715Z M501 1734L523 1698L534 1734Z`,
  grass: [[0, 344, 1716], [657, 851, 1740]],
}

export function surface(width: number, height: number) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  return canvas.getContext('2d')!
}

type Color = [number, number, number]

const mix = (a: Color, b: Color, weight: number) =>
  a.map((v, i) => v + (b[i] - v) * weight) as Color

// Screenprint inks at the top, halfway down the sky, and at the horizon.
const noon: Color[] = [[130, 192, 225], [250, 239, 208], [255, 190, 138]]
const morning: Color[] = [[189, 197, 229], [255, 218, 180], [255, 137, 86]]
const sunset: Color[] = [[169, 167, 211], [255, 193, 151], [255, 119, 76]]
const dusk: Color[] = [[31, 46, 96], [85, 86, 146], [255, 143, 101]]
const night: Color[] = [[8, 19, 47], [26, 53, 99], [111, 147, 181]]

export function lighting({ altitude, eastWest }: Sunlight) {
  const daylight = fade(-6, 4, altitude)
  const dark = altitude < -2
  const blueHour = fade(-15, -3, altitude)
  const brightness = fade(1, 36, altitude)
  const lowSun = eastWest < 0 ? morning : sunset
  const sky = night.map((color, i) => mix(
    mix(color, dusk[i], blueHour),
    mix(lowSun[i], noon[i], brightness),
    dark ? daylight * .2 : .63 + daylight * .37,
  ))
  return { sky, daylight, blueHour, brightness, dark }
}

// Extract the largest bird's brushwork as an alpha silhouette. Its two
// wings can then turn independently, without another image request.
function gull(pixels: ImageData, portrait: boolean) {
  const [sx, sy, w, h] = portrait ? [244, 1180, 73, 45] : [895, 287, 92, 50]
  const bird = surface(w, h)
  const feather = bird.createImageData(w, h)
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const source = ((sy + y) * pixels.width + sx + x) * 4
      const dest = 4 * (y * w + x)
      feather.data[dest] = 24
      feather.data[dest + 1] = 30
      feather.data[dest + 2] = 42
      feather.data[dest + 3] = (218 - pixels.data[source]) * 1.45
    }
  }
  bird.putImageData(feather, 0, 0)
  return bird.canvas
}

export function separatePrint(img: HTMLImageElement, layout: typeof wide) {
  const { naturalWidth: width, naturalHeight: height } = img
  const print = surface(width, height)
  print.drawImage(img, 0, 0)
  const pixels = print.getImageData(0, 0, width, height)
  const bird = gull(pixels, layout === tall)
  const [cx, cy, rx, ry] = layout.disk
  const [left, top, right, bottom] = layout.flock
  const { data } = pixels
  // Borrow clear sky from the same scanline where the printed sun and
  // gulls used to be. Do this once per artwork, never in the frame loop.
  for (let y = Math.min(top, cy - ry) - 36; y < cy + ry + 36; y++) {
    for (let x = left - 14; x < cx + rx + 36; x++) {
      const distance = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2
      const outsideBirds = Math.max(left - x, x - right, top - y, y - bottom)
      const weight = 1 - Math.min(fade(1.075, 1.29, distance), fade(0, 14, outsideBirds))
      if (!weight) continue
      const sampleX = layout === tall ? 12 + x % 180 : 380 + x % 472
      const src = 4 * (y * width + sampleX)
      const dest = 4 * (y * width + x)
      for (let c = 0; c < 3; c++) {
        data[dest + c] += (data[src + c] - data[dest + c]) * weight
      }
    }
  }
  return { pixels, bird, width, height, layout, water: new Path2D(layout.water) }
}

export type Print = ReturnType<typeof separatePrint>

// Re-ink the sky from its original paper texture. Keep the source colors
// below the clouds in daylight; at night use a blue duotone for the coast.
export function expose(print: Print, sun: Sunlight) {
  const { pixels, width, height, layout } = print
  const { sky, daylight, blueHour, brightness, dark } = lighting(sun)
  const out = surface(width, height)
  const frame = out.createImageData(width, height)
  const dest = frame.data
  const src = pixels.data
  const warmth = daylight * (1 - brightness)
  const ink = 1 - (1 - daylight) * (.84 + .1 * blueHour)
  const edge = layout.clouds - 8
  for (let y = 0; y < height; y++) {
    const progress = y / layout.horizon
    const wash = progress < .52 ? mix(sky[0], sky[1], progress / .52)
      : mix(sky[1], sky[2], (progress - .52) / .48)
    const detail = fade(edge, layout.horizon, y)
    let mean = 0
    if (y < layout.horizon) {
      for (let x = 0; x < width; x += 8) mean += src[4 * (y * width + x) + 1]
      mean /= Math.ceil(width / 8)
    }
    for (let i = y * width * 4; i < (y + 1) * width * 4; i += 4) {
      const r = src[i], g = src[i+1], b = src[i+2]
      const luma = .32 * r + .56 * g + .12 * b
      const land = y >= layout.horizon ? 1 : y < edge ? 0 : 1 - fade(166, 215, r)
      // Remove the slow variation in the old sky, retaining its fine paper
      // texture. At the horizon, preserve the much wider cloud strokes.
      const local = y === 0 || detail === 1 ? g
        : (src[i-11] + src[i+13] + src[i-31] + src[i+33]) * .25
      const grain = (g - local + (local - mean) * detail) * (.72 + daylight * .18)
      const blend = Math.max(land, detail * daylight)
      const cold = (1 - daylight) * land
      const x = (i / 4 % width) / width
      const sunset = dark && layout === wide ? (1 - fade(.39, .69, x)) * fade(.45, .76, progress) : 0
      const skyMix = (1 - blend) * (1 - (.26 + blueHour * .18) * sunset)
      const silver = y < layout.horizon ? 0 : cold * fade(180, 251, luma) * 88
      dest[i] = (wash[0] + grain) * skyMix + (r * ink + warmth * 8) * blend + cold * (.16 * luma) + silver
      dest[i + 1] = (wash[1] + grain) * skyMix + g * (ink - warmth * .09) * blend + cold * (.31 * luma + 4) + silver
      dest[i + 2] = (wash[2] + grain) * skyMix + b * ink * blend + cold * (.56 * luma + 17) + silver
      dest[i + 3] = 255
    }
  }
  out.putImageData(frame, 0, 0)
  return out.canvas
}
