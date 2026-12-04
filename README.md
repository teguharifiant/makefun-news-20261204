# The World Today — 4 December 2026

[![make.fun · news-image-20261204](https://make.fun/badge/news-image-20261204.svg)](https://make.fun/bounty/news-image-20261204)
[![rank](https://make.fun/badge/news-image-20261204/teguharifiant/makefun-news-20261204/rank.svg)](https://make.fun/bounty/news-image-20261204)
[![reward](https://make.fun/badge/news-image-20261204/teguharifiant/makefun-news-20261204/reward.svg)](https://make.fun/bounty/news-image-20261204)

A one-image front page summing up the world's news of Friday 4 December 2026,
entered in the [make.fun news-image-20261204 bounty](https://make.fun/bounty/news-image-20261204).

## The day in one image

**Lead story — the strongest El Niño on record.** The UN's World
Meteorological Organization warned on 3 December that the 2026/2027 El Niño
is the strongest since modern records began in 1950, set to peak in
December–January, and that November was the first month ever to pass +2°C of
warming above the pre-industrial era.

**Also on the page:**

- Kim Jong Un ends his first state visit to China in 44 years — 21-gun salute
  in Beijing, tea with Xi at Zhongnanhai, a Tianjin tour, then home on 3 Dec.
- US Secretary of State Marco Rubio warns at NATO in Brussels (2 Dec) that
  the Ukraine war could "metastasize" beyond its borders.
- Nepal declares 3,915 people missing in the August glacier floods dead
  (3 Dec), taking the toll to 5,366.
- The UAE quits the Sudan peace Quad with immediate effect (2 Dec).
- A 6.8 quake shakes southern Mexico (1 Dec), the third big Pacific quake in
  three days; no deaths.
- A school bus crash kills 24 in Myanmar (29 Nov), 10 of them students.

Sources: WMO, Reuters, CNN, AP, KCNA, UAE MoFA, USGS.

## How it is built

`main.ts` (Node 22, standard library only) draws the 1024×1024 front page
from scratch — a hand-drawn 5×7 bitmap font, a thermometer graphic, and its
own PNG encoder — and writes it to `/output/entry.png`. No network, no
clock, no randomness: running it twice produces byte-identical output.

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## License

MIT — see [LICENSE](LICENSE).
