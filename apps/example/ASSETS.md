# Whenny site assets

The Ligature mark, favicon and 1200 by 630 share image are original Whenny work
under the [repository MIT license](../../LICENSE). Interface icons are
provided by the existing lucide-react package (ISC). The Whenny wordmark
uses Instrument Sans at weight 610.

The two original coastal prints, [landscape](public/whenny-bay.webp) and
[portrait](public/whenny-bay-tall.webp), were generated for Whenny with OpenAI
Image Generation and are included under the same MIT license. The animation
uses the grain and shoreline from those prints. At decode, the foreground
reeds and boat are separated from the hills and water. The fixed terrain
canvas only repaints for changes in lighting or artwork. An independent
transparent canvas draws the articulated reeds, drifting seeds, water
highlights, boat, lighthouse beam and gulls. These shapes are original
Whenny artwork under the same MIT license. The clock hands and dial are SVG.
The original stills remain the fallback and social preview.

The sky follows estimated solar elevation in the browser’s time zone.
[zones.json](app/components/bay/zones.json) contains representative coordinates
rounded to two decimal places from the public-domain [IANA time zone table](https://data.iana.org/time-zones/tzdb/zone.tab)
and aliases used by Intl. The calculation uses [NOAA’s solar position equations](https://www.gml.noaa.gov/grad/solcalc/solareqns.PDF).
Fixed offsets use the equator. The path fits the artwork, not a compass;
the moon is a nighttime clock, not a lunar ephemeris. No location permission
or network lookup is required.

The Latin variable fonts are served locally under the SIL Open Font License 1.1:

- [Anybody](https://fontsource.org/fonts/anybody), weight and width:
  [license](public/fonts/anybody-OFL.txt).
- [Instrument Sans](https://fontsource.org/fonts/instrument-sans), weight and width:
  [license](public/fonts/instrument-sans-OFL.txt).
