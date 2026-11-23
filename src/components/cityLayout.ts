/**
 * Layout of the hero "city block" diorama.
 * Models: Kenney "Starter Kit City Builder" (CC0 / MIT), see /public/models/LICENSE.txt.
 * Pure data, no three.js imports, so it is easy to tweak.
 */
export type Tile = { m: string; x: number; z: number; r: number };

const MODEL: Record<string, string> = {
  a: "building-small-a", b: "building-small-b", c: "building-small-c", d: "building-small-d", G: "building-garage",
  g: "grass", t: "grass-trees", T: "grass-trees-tall", p: "pavement", F: "pavement-fountain",
};

// 5x5 inner block, row = z (north to south), column = x (west to east)
const INNER = [
  "gabdt",
  "tcpcT",
  "bpFpa",
  "gdpbt",
  "tGcag",
];

const H = Math.PI / 2;
// rotation (about Y) for the road corner tile at each corner of the ring
const CORNER: Record<string, number> = { NW: Math.PI, NE: H, SE: 0, SW: -H };

export const MODEL_FILES = [...new Set([...Object.values(MODEL), "road-straight", "road-straight-lightposts", "road-corner"])];

export function buildCity(): Tile[] {
  const out: Tile[] = [];
  for (let j = -3; j <= 3; j++) {
    for (let i = -3; i <= 3; i++) {
      const edge = Math.max(Math.abs(i), Math.abs(j)) === 3;
      if (edge) {
        const cornerX = Math.abs(i) === 3, cornerZ = Math.abs(j) === 3;
        if (cornerX && cornerZ) {
          out.push({ m: "road-corner", x: i, z: j, r: CORNER[`${j < 0 ? "N" : "S"}${i < 0 ? "W" : "E"}`] });
        } else {
          const alongX = cornerZ; // top/bottom edges run along x
          const lamp = (i + j) % 2 === 0;
          out.push({ m: lamp ? "road-straight-lightposts" : "road-straight", x: i, z: j, r: alongX ? H : 0 });
        }
        continue;
      }
      const ch = INNER[j + 2][i + 2];
      let r = 0;
      if ("abcdG".includes(ch)) {
        // face the nearest street
        if (Math.abs(i) > Math.abs(j)) r = i > 0 ? H : -H; else r = j > 0 ? 0 : Math.PI;
        if (i === 0 && j === 0) r = 0;
      }
      out.push({ m: MODEL[ch], x: i, z: j, r });
    }
  }
  return out;
}
