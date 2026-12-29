/* eslint-disable no-bitwise -- PNG headers and row filters are defined in bytes and bit operations */
/**
 * Reading a picture of the page: PNG to an ink map, regions, and cutting lines against them. Pure; nothing here
 * imports sn-plugin-lib or a PNG library (the caller passes the inflate function, so tests need no zlib).
 * A cell grid divides the page into square cells of `cell` pixels; each cell holds 0 or 1.
 */
import type {Point, Rect, Segment} from './geometry';

export type CellGrid = {cols: number; rows: number; cell: number; cells: Uint8Array};

/** One cell per 4 x 4 pixels: fine enough to keep thin template lines, small enough to flood-fill quickly. */
export const CELL = 4;

/** Ink is a pixel that is opaque (alpha above 128) and dark (luminance below 128). */
export function isInkPixel(r: number, g: number, b: number, a: number): boolean {
  return a > 128 && 299 * r + 587 * g + 114 * b < 128000;
}

// ---- PNG to ink map -------------------------------------------------------------------------------------------

export type PngInfo = {width: number; height: number; idat: Uint8Array};

/** Reads the header and joins the IDAT chunks. Only 8-bit RGBA (colour type 6) with no interlacing is accepted. */
export function parsePng(bytes: Uint8Array): PngInfo {
  const sig = [137, 80, 78, 71, 13, 10, 26, 10];
  if (bytes.length < 33 || sig.some((v, i) => bytes[i] !== v)) {
    throw new Error('The template picture is not a PNG file.');
  }
  const u32 = (o: number) => ((bytes[o] << 24) | (bytes[o + 1] << 16) | (bytes[o + 2] << 8) | bytes[o + 3]) >>> 0;
  let width = 0;
  let height = 0;
  const parts: Uint8Array[] = [];
  let total = 0;
  let o = 8;
  while (o + 8 <= bytes.length) {
    const len = u32(o);
    const type = String.fromCharCode(bytes[o + 4], bytes[o + 5], bytes[o + 6], bytes[o + 7]);
    const data = o + 8;
    if (type === 'IHDR') {
      width = u32(data);
      height = u32(data + 4);
      const depth = bytes[data + 8];
      const colourType = bytes[data + 9];
      const interlace = bytes[data + 12];
      if (depth !== 8 || colourType !== 6 || interlace !== 0) {
        throw new Error(
          `The template picture is a kind this plugin cannot read (bit depth ${depth}, colour type ${colourType}, interlace ${interlace}); it needs 8-bit RGBA.`,
        );
      }
    } else if (type === 'IDAT') {
      parts.push(bytes.subarray(data, data + len));
      total += len;
    } else if (type === 'IEND') {
      break;
    }
    o = data + len + 4;
  }
  if (!width || !height || parts.length === 0) {
    throw new Error('The template picture has no image data.');
  }
  const idat = new Uint8Array(total);
  let at = 0;
  for (const p of parts) {
    idat.set(p, at);
    at += p.length;
  }
  return {width, height, idat};
}

/**
 * Undoes the PNG row filters one row at a time and pools the pixels into cells, without keeping a copy of the picture.
 * `raw` is the inflated data: each row is a filter byte, then width x 4 bytes (RGBA).
 */
export function inkMapFromRaw(raw: Uint8Array, width: number, height: number, cell: number = CELL): CellGrid {
  const rowsDone = inkMapRows(raw, width, height, cell);
  let step = rowsDone.next();
  while (!step.done) {
    step = rowsDone.next();
  }
  return step.value;
}

/**
 * The same work as `inkMapFromRaw`, in blocks of `every` rows: after each block it yields the share of rows done (0 to
 * 1), so a caller can let the screen update between blocks. The returned value is the ink map.
 */
export function* inkMapRows(raw: Uint8Array, width: number, height: number, cell: number = CELL, every: number = 64): Generator<number, CellGrid, void> {
  const stride = width * 4;
  if (raw.length < height * (stride + 1)) {
    throw new Error('The template picture data is shorter than its size says.');
  }
  const cols = Math.ceil(width / cell);
  const rows = Math.ceil(height / cell);
  const cells = new Uint8Array(cols * rows);
  let prev = new Uint8Array(stride);
  let cur = new Uint8Array(stride);
  for (let y = 0; y < height; y++) {
    const base = y * (stride + 1);
    const filter = raw[base];
    const src = base + 1;
    switch (filter) {
      case 0:
        for (let i = 0; i < stride; i++) {
          cur[i] = raw[src + i];
        }
        break;
      case 1:
        for (let i = 0; i < stride; i++) {
          cur[i] = raw[src + i] + (i >= 4 ? cur[i - 4] : 0);
        }
        break;
      case 2:
        for (let i = 0; i < stride; i++) {
          cur[i] = raw[src + i] + prev[i];
        }
        break;
      case 3:
        for (let i = 0; i < stride; i++) {
          cur[i] = raw[src + i] + (((i >= 4 ? cur[i - 4] : 0) + prev[i]) >> 1);
        }
        break;
      case 4:
        for (let i = 0; i < stride; i++) {
          const a = i >= 4 ? cur[i - 4] : 0;
          const b = prev[i];
          const c = i >= 4 ? prev[i - 4] : 0;
          const p = a + b - c;
          const pa = Math.abs(p - a);
          const pb = Math.abs(p - b);
          const pc = Math.abs(p - c);
          cur[i] = raw[src + i] + (pa <= pb && pa <= pc ? a : pb <= pc ? b : c);
        }
        break;
      default:
        throw new Error('The template picture uses an unknown row filter: ' + filter);
    }
    const rowStart = Math.floor(y / cell) * cols;
    for (let x = 0, i = 0; x < width; x++, i += 4) {
      if (cur[i + 3] > 128 && 299 * cur[i] + 587 * cur[i + 1] + 114 * cur[i + 2] < 128000) {
        cells[rowStart + Math.floor(x / cell)] = 1;
      }
    }
    const t = prev;
    prev = cur;
    cur = t;
    if ((y + 1) % every === 0 && y + 1 < height) {
      yield (y + 1) / height;
    }
  }
  return {cols, rows, cell, cells};
}

/** PNG bytes to an ink map. `inflate` is a zlib inflate (pako's). Returns the picture's size with the map. */
export function inkMapFromPng(
  png: Uint8Array,
  inflate: (data: Uint8Array) => Uint8Array,
  cell: number = CELL,
): CellGrid & {width: number; height: number} {
  const info = parsePng(png);
  const raw = inflate(info.idat);
  return {...inkMapFromRaw(raw, info.width, info.height, cell), width: info.width, height: info.height};
}

// ---- Template walls: thin template lines are not panel borders ------------------------------------------------------

/**
 * Template ink counts as a panel border only where it is at least this many pixels thick (rule R1, Edwin 2026-12-20).
 * Rulings, dots and thin grid lines are thinner. InkCells.kt under android/app/src/main/java/ holds the same number under
 * the same name; change both together.
 */
export const TEMPLATE_WALL_MIN_THICKNESS_PX = 4;
/** Template ink counts as a panel border only where it is at least this many pixels long. Dots and text are shorter. */
export const TEMPLATE_WALL_MIN_LENGTH_PX = 48;
/**
 * A slanted border counts only where straight ink runs at least this many pixels (and the same thickness as above). It is
 * longer than the limit for level and upright ink, so that a thick round drawing 400 px across is not taken for straight
 * sides: a circle that big and 10 px thick holds a straight piece of 126 px. InkCells.kt holds the same number.
 */
export const TEMPLATE_SLANT_MIN_LENGTH_PX = 144;

/** Across a slanted border, only pixels of runs this long count, so that another line crossing it adds no thickness. */
const SLANT_RUN_PX = 16;
/** The slopes of 3, 6, ... 45 degrees in 1/1024, whole numbers so that both readers walk the same pixels. */
const SLANT_SLOPES = [54, 108, 162, 218, 274, 333, 393, 456, 522, 591, 665, 744, 829, 922, 1024];
/** Fewer thick pixels than this that the level and upright rule leaves out, and no slant is looked for. */
const SLANT_MIN_LEFT_PX = 256;
/** Slants are looked for only near such pixels: in squares this wide that hold SLANT_BLOCK_LEFT_PX of them, and beside those. */
const SLANT_BLOCK_PX = 32;
const SLANT_BLOCK_LEFT_PX = 16;

const ALONG_ROW = 1;
const ALONG_COLUMN = 2;
const KEPT = 4;

/**
 * Marks the template pixels that stay walls. `ink` holds one byte per pixel, row by row, 1 for ink. A pixel stays when it
 * lies on a straight piece of ink at least `thick` pixels thick and `long` pixels long, level or upright:
 * - a level piece: the pixel's run of ink along its row is at least `long`, and the pixels above and below it that also
 *   lie on such long runs make a run at least `thick` high;
 * - an upright piece: the same with rows and columns swapped.
 * The thickness is counted among the pixels of long runs only. At a crossing of two 1 px grid lines both runs through the
 * crossing pixel are long, so a count over all ink would keep a dot at every crossing; this count gives 1 and drops it.
 * Slanted pieces are added by `markSlants`.
 * Each pass walks only the ink, so a page of mostly paper costs little. Returns the marks: bit KEPT for a pixel that stays.
 */
function markTemplateWalls(ink: Uint8Array, width: number, height: number, thick: number, long: number): Uint8Array {
  const mark = new Uint8Array(width * height);
  const total = width * height;
  for (let y = 0; y < height; y++) {
    const base = y * width;
    const row = ink.subarray(base, base + width);
    // Level runs of ink at least `long`.
    for (let a = row.indexOf(1); a >= 0; ) {
      const gap = row.indexOf(0, a);
      const b = gap < 0 ? width : gap;
      if (b - a >= long) {
        for (let i = base + a; i < base + b; i++) {
          mark[i] |= ALONG_ROW;
        }
      }
      a = gap < 0 ? -1 : row.indexOf(1, gap);
    }
    // Upright runs of ink at least `long`, each walked from its top pixel.
    for (let x = row.indexOf(1); x >= 0; x = row.indexOf(1, x + 1)) {
      const top = base + x;
      if (y > 0 && ink[top - width] === 1) {
        continue;
      }
      let end = top;
      while (end < total && ink[end] === 1) {
        end += width;
      }
      if ((end - top) / width >= long) {
        for (let i = top; i < end; i += width) {
          mark[i] |= ALONG_COLUMN;
        }
      }
    }
  }
  for (let y = 0; y < height; y++) {
    const base = y * width;
    const row = ink.subarray(base, base + width);
    // Level pieces: upright runs, among pixels of long level runs, at least `thick` high.
    for (let x = row.indexOf(1); x >= 0; x = row.indexOf(1, x + 1)) {
      const top = base + x;
      if ((mark[top] & ALONG_ROW) === 0 || (y > 0 && (mark[top - width] & ALONG_ROW) !== 0)) {
        continue;
      }
      let end = top;
      while (end < total && (mark[end] & ALONG_ROW) !== 0) {
        end += width;
      }
      if ((end - top) / width >= thick) {
        for (let i = top; i < end; i += width) {
          mark[i] |= KEPT;
        }
      }
    }
    // Upright pieces: level runs, among pixels of long upright runs, at least `thick` wide.
    for (let x = row.indexOf(1); x >= 0; ) {
      if ((mark[base + x] & ALONG_COLUMN) === 0) {
        x = row.indexOf(1, x + 1);
        continue;
      }
      const start = x;
      while (x < width && (mark[base + x] & ALONG_COLUMN) !== 0) {
        x++;
      }
      if (x - start >= thick) {
        for (let i = base + start; i < base + x; i++) {
          mark[i] |= KEPT;
        }
      }
      x = x < width ? row.indexOf(1, x) : -1;
    }
  }
  markSlants(ink, width, height, mark, thick, TEMPLATE_SLANT_MIN_LENGTH_PX);
  return mark;
}

/**
 * The thick ink that may be a slanted border, as a list of pixels, each also marked 1 in `on`: ink at least `thick` pixels
 * along its row and along its column, in a patch (joined across corners too) at least `long` across of which at least
 * SLANT_MIN_LEFT_PX pixels are not already kept. A page of level and upright borders gives an empty list.
 */
function slantCandidates(ink: Uint8Array, width: number, height: number, mark: Uint8Array, thick: number, long: number): {list: Int32Array; on: Uint8Array} {
  const total = width * height;
  // Bit 1: thick enough along the row. Bit 2: along the column.
  const runs = new Uint8Array(total);
  for (let y = 0; y < height; y++) {
    const base = y * width;
    const row = ink.subarray(base, base + width);
    for (let a = row.indexOf(1); a >= 0; ) {
      const gap = row.indexOf(0, a);
      const b = gap < 0 ? width : gap;
      if (b - a >= thick) {
        for (let i = base + a; i < base + b; i++) {
          runs[i] |= 1;
        }
      }
      a = gap < 0 ? -1 : row.indexOf(1, gap);
    }
    for (let x = row.indexOf(1); x >= 0; x = row.indexOf(1, x + 1)) {
      const top = base + x;
      if (y > 0 && ink[top - width] === 1) {
        continue;
      }
      let end = top;
      while (end < total && ink[end] === 1) {
        end += width;
      }
      if ((end - top) / width >= thick) {
        for (let i = top; i < end; i += width) {
          runs[i] |= 2;
        }
      }
    }
  }
  const on = new Uint8Array(total);
  let thickInk = 0;
  let left = 0;
  for (let i = 0; i < total; i++) {
    if (runs[i] === 3) {
      thickInk++;
      if ((mark[i] & KEPT) === 0) {
        left++;
      }
    }
  }
  if (left < SLANT_MIN_LEFT_PX) {
    return {list: new Int32Array(0), on};
  }
  // The patches, one after another in `list`; a patch that does not qualify is written over by the next.
  const list = new Int32Array(thickInk);
  let kept = 0;
  for (let start = runs.indexOf(3); start >= 0; start = runs.indexOf(3, start + 1)) {
    let end = kept;
    list[end++] = start;
    runs[start] = 0;
    let minX = width;
    let maxX = 0;
    let minY = height;
    let maxY = 0;
    let open = 0;
    for (let at = kept; at < end; at++) {
      const i = list[at];
      const x = i % width;
      const y = (i - x) / width;
      minX = Math.min(minX, x);
      maxX = Math.max(maxX, x);
      minY = Math.min(minY, y);
      maxY = Math.max(maxY, y);
      if ((mark[i] & KEPT) === 0) {
        open++;
      }
      for (let ny = Math.max(0, y - 1); ny <= Math.min(height - 1, y + 1); ny++) {
        for (let nx = Math.max(0, x - 1); nx <= Math.min(width - 1, x + 1); nx++) {
          const n = ny * width + nx;
          if (runs[n] === 3) {
            runs[n] = 0;
            list[end++] = n;
          }
        }
      }
    }
    const dx = maxX - minX + 1;
    const dy = maxY - minY + 1;
    if (open >= SLANT_MIN_LEFT_PX && dx * dx + dy * dy >= long * long) {
      kept = end;
    }
  }
  // Of those patches, only the pixels near ink that is not kept yet: a level border far from any slant is not walked.
  const across = Math.ceil(width / SLANT_BLOCK_PX);
  const down = Math.ceil(height / SLANT_BLOCK_PX);
  const block = (i: number) => Math.floor(Math.floor(i / width) / SLANT_BLOCK_PX) * across + Math.floor((i % width) / SLANT_BLOCK_PX);
  const open = new Int32Array(across * down);
  for (let at = 0; at < kept; at++) {
    if ((mark[list[at]] & KEPT) === 0) {
      open[block(list[at])]++;
    }
  }
  const near = new Uint8Array(across * down);
  for (let b = 0; b < open.length; b++) {
    if (open[b] < SLANT_BLOCK_LEFT_PX) {
      continue;
    }
    const x = b % across;
    const y = (b - x) / across;
    for (let ny = Math.max(0, y - 1); ny <= Math.min(down - 1, y + 1); ny++) {
      near.fill(1, ny * across + Math.max(0, x - 1), ny * across + Math.min(across - 1, x + 1) + 1);
    }
  }
  let used = 0;
  for (let at = 0; at < kept; at++) {
    const i = list[at];
    if (near[block(i)] === 1) {
      on[i] = 1;
      list[used++] = i;
    }
  }
  return {list: list.subarray(0, used), on};
}

/**
 * Adds to `mark` (bit KEPT) the pixels of straight slanted ink: for each angle, 3 degrees apart, the pixel's run of thick
 * ink along that angle is at least SLANT_RUN_PX pixels; across those (upright for an angle near level, level for one near
 * upright) there are at least the pixels that `thick` px of thickness give; and somewhere across, one run is at least
 * `long` pixels. A border of 5 px and more is found whole at every angle; one of 4 px only in places. A slanted ruling of
 * 2 or 3 px, a crossing of two and a curve are not kept.
 */
function markSlants(ink: Uint8Array, width: number, height: number, mark: Uint8Array, thick: number, long: number): void {
  const {list, on} = slantCandidates(ink, width, height, mark, thick, long);
  if (list.length === 0) {
    return;
  }
  // The runs of this angle: of SLANT_RUN_PX and more, and of `long` and more.
  const run = new Uint8Array(width * height);
  const straight = new Uint8Array(width * height);
  let turn = 0;
  for (let steep = 0; steep < 2; steep++) {
    // u counts along the run, v across it: the row and column of a pixel, or the other way round.
    const uCount = steep ? height : width;
    const vCount = steep ? width : height;
    const uStep = steep ? width : 1;
    const vStep = steep ? 1 : width;
    const shift = new Int32Array(uCount);
    for (const tan of SLANT_SLOPES) {
      if (steep && tan === 1024) {
        continue; // 45 degrees was walked near level.
      }
      const square = 1048576 + tan * tan;
      let steps = 1;
      while (steps * steps * square < long * long * 1048576) {
        steps++;
      }
      let few = 1;
      while (few * few * square < SLANT_RUN_PX * SLANT_RUN_PX * 1048576) {
        few++;
      }
      // The whole pixels that `thick` px across give at this angle. At 45 degrees a 3 px line gives as many as a 4 px one
      // (5), so there one more is asked for.
      let across = tan === 1024 ? thick + 2 : thick;
      while ((across + 1) * (across + 1) * 1048576 <= thick * thick * square && tan !== 1024) {
        across++;
      }
      for (const slope of [tan, -tan]) {
        turn++;
        for (let u = 0; u < uCount; u++) {
          shift[u] = (u * slope + 512) >> 10;
        }
        for (let at = 0; at < list.length; at++) {
          const i = list[at];
          const x = i % width;
          const y = (i - x) / width;
          const u = steep ? y : x;
          const v = steep ? x : y;
          if (u > 0) {
            const before = v - (shift[u] - shift[u - 1]);
            if (before >= 0 && before < vCount && on[(u - 1) * uStep + before * vStep] === 1) {
              continue; // Not the start of a run.
            }
          }
          let end = u + 1;
          while (end < uCount) {
            const w = v + shift[end] - shift[u];
            if (w < 0 || w >= vCount || on[end * uStep + w * vStep] !== 1) {
              break;
            }
            end++;
          }
          if (end - u >= few) {
            for (let k = u; k < end; k++) {
              const j = k * uStep + (v + shift[k] - shift[u]) * vStep;
              run[j] = turn;
              if (end - u >= steps) {
                straight[j] = turn;
              }
            }
          }
        }
        for (let at = 0; at < list.length; at++) {
          const i = list[at];
          if (run[i] !== turn) {
            continue;
          }
          const x = i % width;
          const y = (i - x) / width;
          const v = steep ? x : y;
          if (v > 0 && run[i - vStep] === turn) {
            continue;
          }
          let n = 1;
          let seen = straight[i] === turn;
          while (v + n < vCount && run[i + n * vStep] === turn) {
            seen = seen || straight[i + n * vStep] === turn;
            n++;
          }
          if (seen && n >= across) {
            for (let k = 0; k < n; k++) {
              mark[i + k * vStep] |= KEPT;
            }
          }
        }
      }
    }
  }
}

/**
 * The template's ink pixels that are panel borders: `fine` is an ink map of one cell per pixel (`inkMapRows(raw, width,
 * height, 1)`), and the answer is the same kind of map with thin or short ink taken out (`markTemplateWalls`). `fine` is
 * not changed.
 */
export function templateWallPixels(
  fine: CellGrid,
  thick: number = TEMPLATE_WALL_MIN_THICKNESS_PX,
  long: number = TEMPLATE_WALL_MIN_LENGTH_PX,
): CellGrid {
  if (fine.cell !== 1) {
    throw new Error('Thin template lines can only be found in an ink map of 1 px cells.');
  }
  const mark = markTemplateWalls(fine.cells, fine.cols, fine.rows, thick, long);
  const cells = new Uint8Array(mark.length);
  for (let i = 0; i < mark.length; i++) {
    cells[i] = (mark[i] & KEPT) === 0 ? 0 : 1;
  }
  return {cols: fine.cols, rows: fine.rows, cell: 1, cells};
}

/**
 * The walls of the template: the panel-border pixels of `templateWallPixels`, slanted ones too, in cells of `cell` pixels. A cell is a wall
 * when any pixel in it stays, the rule of `inkMapRows`. The native reader gives the same answer (InkCells.kt).
 */
export function templateWalls(
  fine: CellGrid,
  cell: number = CELL,
  thick: number = TEMPLATE_WALL_MIN_THICKNESS_PX,
  long: number = TEMPLATE_WALL_MIN_LENGTH_PX,
): CellGrid {
  if (fine.cell !== 1) {
    throw new Error('Thin template lines can only be found in an ink map of 1 px cells.');
  }
  const width = fine.cols;
  const height = fine.rows;
  const mark = markTemplateWalls(fine.cells, width, height, thick, long);
  const cols = Math.ceil(width / cell);
  const rows = Math.ceil(height / cell);
  const cells = new Uint8Array(cols * rows);
  for (let y = 0; y < height; y++) {
    const base = y * width;
    const row = fine.cells.subarray(base, base + width);
    const rowStart = Math.floor(y / cell) * cols;
    for (let x = row.indexOf(1); x >= 0; x = row.indexOf(1, x + 1)) {
      if ((mark[base + x] & KEPT) !== 0) {
        cells[rowStart + Math.floor(x / cell)] = 1;
      }
    }
  }
  return {cols, rows, cell, cells};
}

// ---- Native decode result -----------------------------------------------------------------------------------

/**
 * Turns the native decoder's answer (TemplateDecoderModule.kt under android/app/src/main/java/) into a cell grid.
 * `bits` is base64: cell i = row * cols + col is bit (i % 8) of byte (i / 8), from the lowest bit.
 */
export function unpackInkBits(bits: string, cols: number, rows: number, cell: number): CellGrid {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const lookup = new Int16Array(128).fill(-1);
  for (let i = 0; i < alphabet.length; i++) {
    lookup[alphabet.charCodeAt(i)] = i;
  }
  const need = Math.ceil((cols * rows) / 8);
  const bytes = new Uint8Array(need);
  let acc = 0;
  let nbits = 0;
  let at = 0;
  for (let i = 0; i < bits.length && at < need; i++) {
    const code = bits.charCodeAt(i);
    const v = code < 128 ? lookup[code] : -1;
    if (v < 0) {
      continue; // padding or a line break
    }
    acc = (acc << 6) | v;
    nbits += 6;
    if (nbits >= 8) {
      nbits -= 8;
      bytes[at++] = (acc >> nbits) & 0xff;
      acc &= (1 << nbits) - 1;
    }
  }
  if (at < need) {
    throw new Error('The native template decode returned fewer cells than its size says.');
  }
  const cells = new Uint8Array(cols * rows);
  for (let i = 0; i < cells.length; i++) {
    cells[i] = (bytes[i >> 3] >> (i & 7)) & 1;
  }
  return {cols, rows, cell, cells};
}

// ---- Regions ---------------------------------------------------------------------------------------------------

/** The cell holding a page point, or null when the point is off the grid. */
export function cellOf(grid: CellGrid, p: Point): {col: number; row: number} | null {
  const col = Math.floor(p.x / grid.cell);
  const row = Math.floor(p.y / grid.cell);
  return col < 0 || row < 0 || col >= grid.cols || row >= grid.rows ? null : {col, row};
}

/** The empty cell nearest the start (ring by ring), the start itself when it is empty; null when none lies within `maxRing`. */
export function nearestEmptyCell(
  grid: CellGrid,
  start: {col: number; row: number},
  maxRing: number = 60,
): {col: number; row: number} | null {
  const empty = (c: number, r: number) => c >= 0 && r >= 0 && c < grid.cols && r < grid.rows && grid.cells[r * grid.cols + c] === 0;
  if (empty(start.col, start.row)) {
    return start;
  }
  for (let ring = 1; ring <= maxRing; ring++) {
    let best: {col: number; row: number} | null = null;
    let bestD = Infinity;
    for (let dr = -ring; dr <= ring; dr++) {
      for (let dc = -ring; dc <= ring; dc++) {
        if (Math.max(Math.abs(dc), Math.abs(dr)) !== ring) {
          continue;
        }
        const c = start.col + dc;
        const r = start.row + dr;
        const dist = dc * dc + dr * dr;
        if (dist < bestD && empty(c, r)) {
          best = {col: c, row: r};
          bestD = dist;
        }
      }
    }
    if (best) {
      return best;
    }
  }
  return null;
}

/**
 * Every empty cell reachable from the start without crossing ink (4-way). The result holds 1 for cells in the region.
 * The fill works a row at a time: it fills the whole run of empty cells around a cell at once, then looks for empty runs
 * in the rows above and below it. Finding a run's ends with the arrays' own `indexOf` is what makes it fast on the
 * tablet, whose JavaScript engine has no JIT: a fill of one cell at a time took 15 times as long.
 */
export function floodFill(grid: CellGrid, start: {col: number; row: number}): CellGrid {
  const {cols, rows} = grid;
  const walls = grid.cells;
  const region = new Uint8Array(walls.length);
  const begin = start.row * cols + start.col;
  if (walls[begin] !== 0) {
    return {...grid, cells: region};
  }
  // A cell is put on the stack only while its run is not yet filled, once for each filled run next to it, so the stack
  // never holds more entries than there are cells.
  const stack = new Int32Array(walls.length + 1);
  let top = 0;
  stack[top++] = begin;
  while (top > 0) {
    const at = stack[--top];
    if (region[at] === 1) {
      continue;
    }
    const c = at % cols;
    const base = at - c;
    const r = base / cols;
    const row = walls.subarray(base, base + cols);
    const left = row.lastIndexOf(1, c) + 1;
    const wall = row.indexOf(1, c);
    const right = wall < 0 ? cols - 1 : wall - 1;
    region.fill(1, base + left, base + right + 1);
    for (let nr = r - 1; nr <= r + 1; nr += 2) {
      if (nr < 0 || nr >= rows) {
        continue;
      }
      const nbase = nr * cols;
      const next = walls.subarray(nbase, nbase + cols);
      let x = next.indexOf(0, left);
      while (x >= 0 && x <= right) {
        if (region[nbase + x] === 0) {
          stack[top++] = nbase + x;
        }
        const w = next.indexOf(1, x);
        if (w < 0) {
          break;
        }
        x = next.indexOf(0, w);
      }
    }
  }
  return {...grid, cells: region};
}

/** True when the region reaches all four edges of the page, as the whole of a blank template does: there is no box. */
export function touchesAllEdges(region: CellGrid): boolean {
  let top = false;
  let bottom = false;
  let left = false;
  let right = false;
  for (let c = 0; c < region.cols; c++) {
    top = top || region.cells[c] === 1;
    bottom = bottom || region.cells[(region.rows - 1) * region.cols + c] === 1;
  }
  for (let r = 0; r < region.rows; r++) {
    left = left || region.cells[r * region.cols] === 1;
    right = right || region.cells[r * region.cols + region.cols - 1] === 1;
  }
  return top && bottom && left && right;
}

/** The first and last column and row that hold a cell of the region; null for an empty region. */
function cellBounds(region: CellGrid): {minC: number; maxC: number; minR: number; maxR: number} | null {
  const {cols, cells} = region;
  const first = cells.indexOf(1);
  if (first < 0) {
    return null;
  }
  const minR = Math.floor(first / cols);
  const maxR = Math.floor(cells.lastIndexOf(1) / cols);
  let minC = cols;
  let maxC = -1;
  for (let r = minR; r <= maxR; r++) {
    const row = cells.subarray(r * cols, r * cols + cols);
    const a = row.indexOf(1);
    if (a < 0) {
      continue;
    }
    minC = Math.min(minC, a);
    maxC = Math.max(maxC, row.lastIndexOf(1));
  }
  return {minC, maxC, minR, maxR};
}

/** The smallest rectangle, in page pixels, that holds every cell of the region; null for an empty region. */
export function regionBounds(region: CellGrid): Rect | null {
  const b = cellBounds(region);
  if (!b) {
    return null;
  }
  return {left: b.minC * region.cell, top: b.minR * region.cell, right: (b.maxC + 1) * region.cell, bottom: (b.maxR + 1) * region.cell};
}

// ---- Obstacles and cutting -------------------------------------------------------------------------------------

/** Marks the cells that polylines pass through (stroke points, joined by straight runs). Returns 1 for a touched cell. */
export function rasterisePolylines(lines: Point[][], cols: number, rows: number, cell: number): Uint8Array {
  const out = new Uint8Array(cols * rows);
  const mark = (p: Point) => {
    const c = Math.floor(p.x / cell);
    const r = Math.floor(p.y / cell);
    if (c >= 0 && r >= 0 && c < cols && r < rows) {
      out[r * cols + c] = 1;
    }
  };
  for (const line of lines) {
    if (line.length === 1) {
      mark(line[0]);
    }
    for (let i = 1; i < line.length; i++) {
      const p = line[i - 1];
      const q = line[i];
      const steps = Math.max(1, Math.ceil(Math.hypot(q.x - p.x, q.y - p.y) / (cell / 2)));
      for (let s = 0; s <= steps; s++) {
        mark({x: p.x + ((q.x - p.x) * s) / steps, y: p.y + ((q.y - p.y) * s) / steps});
      }
    }
  }
  return out;
}

// ---- Strokes on the page: walls added, walls cleared ------------------------------------------------------------

/**
 * One stroke or straight line on the page: its points, whether it is white (colour 254), and its drawing order. `straight` is true for a straight line (a geometry element), false for a freehand stroke.
 * `widthPx` is the stroke's drawn width in page pixels, when known (from the element's `thickness`, see PEN_UNITS_PER_PX).
 */
/** `layer` is the stack position of the stroke's layer, bottom first (0 is the bottom layer); strokes on lower layers are applied first. */
export type PageStroke = {points: Point[]; white: boolean; order: number; straight: boolean; widthPx?: number; layer?: number};

/**
 * An element's `thickness` divided by this gives its drawn width in page pixels. Measured on the device on 2026-12-11:
 * thickness 1200 drew 13 px, 2400 cut a 25 px gap; the template's lines were 8 px.
 */
export const PEN_UNITS_PER_PX = 96;

/** A white stroke of unknown width is widened by this many cells each side. A stroke whose width is known covers half its width each side, rounded to whole cells. */
export const WHITE_GROW_CELLS = 1;
/**
 * A dark stroke is widened by at least this many cells each side, so a divider that stops a cell short of a template line
 * still closes the panel. A wider stroke covers half its width each side, rounded up.
 */
export const DARK_GROW_CELLS = 1;

/** How many cells a stroke covers each side of its centre line. */
export function strokeGrowCells(s: PageStroke, cell: number, grow: {dark: number; white: number}): number {
  if (s.widthPx === undefined || !(s.widthPx > 0)) {
    return s.white ? grow.white : grow.dark;
  }
  const half = s.widthPx / 2 / cell;
  return s.white ? Math.round(half) : Math.max(grow.dark, Math.ceil(half));
}

/** The cells within `n` cells (a square) of any set cell. */
export function growCells(cells: Uint8Array, cols: number, rows: number, n: number): Uint8Array {
  if (n <= 0) {
    return cells;
  }
  const out = new Uint8Array(cells.length);
  for (let i = 0; i < cells.length; i++) {
    if (cells[i] !== 1) {
      continue;
    }
    const c = i % cols;
    const r = (i - c) / cols;
    for (let dr = -n; dr <= n; dr++) {
      for (let dc = -n; dc <= n; dc++) {
        const cc = c + dc;
        const rr = r + dr;
        if (cc >= 0 && rr >= 0 && cc < cols && rr < rows) {
          out[rr * cols + cc] = 1;
        }
      }
    }
  }
  return out;
}

/**
 * The page as it looks, as walls. Starts from the template's ink, then applies the strokes in the order they were drawn
 * (`order`, the element's place in the list getElements returns; ties keep the given order). A dark straight line adds a
 * wall; a dark freehand stroke never does, because panel lines are always straight lines and a drawing inside a panel must
 * not cut it short. A white stroke, freehand or straight, clears every cell it covers, whether template ink or an earlier dark
 * stroke. `walls` is the result. The template grid is not changed.
 */
export function applyPageStrokes(
  template: CellGrid,
  strokes: PageStroke[],
  grow: {dark: number; white: number} = {dark: DARK_GROW_CELLS, white: WHITE_GROW_CELLS},
): {walls: CellGrid} {
  const walls = new Uint8Array(template.cells);
  const {cols, rows, cell} = template;
  // Each stroke paints only the cells near its own path: building a whole-page grid per stroke took 2.4 s on the
  // device for a busy page. `seen` stops a cell on the path being painted twice for one stroke.
  const seen = new Int32Array(cols * rows);
  const ordered = strokes.map((s, i) => ({s, i})).sort((a, b) => (a.s.layer ?? 0) - (b.s.layer ?? 0) || a.s.order - b.s.order || a.i - b.i);
  let stamp = 0;
  for (const {s} of ordered) {
    if (!s.white && !s.straight) {
      continue; // A dark freehand stroke adds nothing.
    }
    stamp++;
    const value = s.white ? 0 : 1;
    const n = Math.max(0, strokeGrowCells(s, cell, grow));
    const paint = (p: Point) => {
      const c = Math.floor(p.x / cell);
      const r = Math.floor(p.y / cell);
      if (c < 0 || r < 0 || c >= cols || r >= rows || seen[r * cols + c] === stamp) {
        return;
      }
      seen[r * cols + c] = stamp;
      const r0 = Math.max(0, r - n);
      const r1 = Math.min(rows - 1, r + n);
      const c0 = Math.max(0, c - n);
      const c1 = Math.min(cols - 1, c + n);
      for (let rr = r0; rr <= r1; rr++) {
        walls.fill(value, rr * cols + c0, rr * cols + c1 + 1);
      }
    };
    const pts = s.points;
    if (pts.length === 1) {
      paint(pts[0]);
    }
    for (let i = 1; i < pts.length; i++) {
      const p = pts[i - 1];
      const q = pts[i];
      const steps = Math.max(1, Math.ceil(Math.hypot(q.x - p.x, q.y - p.y) / (cell / 2)));
      for (let k = 0; k <= steps; k++) {
        paint({x: p.x + ((q.x - p.x) * k) / steps, y: p.y + ((q.y - p.y) * k) / steps});
      }
    }
  }
  return {walls: {...template, cells: walls}};
}

/** True when the page point, or a cell next to it, lies in the region. Used to tell whether a point lies in the panel. */
export function pointInRegion(region: CellGrid, p: Point): boolean {
  const at = cellOf(region, p);
  if (!at) {
    return false;
  }
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      const c = at.col + dc;
      const r = at.row + dr;
      if (c >= 0 && r >= 0 && c < region.cols && r < region.rows && region.cells[r * region.cols + c] === 1) {
        return true;
      }
    }
  }
  return false;
}

/** A cut piece of a curve shorter than this many pixels is dropped. */
export const MIN_PIECE_PX = 20;

/** The length of a polyline in pixels. */
export function polylineLength(pts: Point[]): number {
  let n = 0;
  for (let i = 1; i < pts.length; i++) {
    n += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
  }
  return n;
}

/**
 * Cuts a many-point line (a curve) to the parts inside the region. The line is walked one pair of points at a time, a
 * pixel at a time, with the same free-cell test as `cutSegment`. Where it meets a blocked cell or leaves the region it is
 * split, so a curve can come out as several pieces; each piece keeps the original points that lie inside it. Ends are
 * rounded to whole pixels, and pieces shorter than MIN_PIECE_PX are dropped.
 */
export function cutPolyline(line: Point[], region: CellGrid, blocked: Uint8Array | null): Point[][] {
  const free = (c: number, r: number) =>
    c >= 0 && r >= 0 && c < region.cols && r < region.rows && region.cells[r * region.cols + c] === 1 && !(blocked && blocked[r * region.cols + c] === 1);
  const pieces: Point[][] = [];
  let run: Point[] | null = null;
  let tail: Point | null = null;
  const close = () => {
    if (run && tail) {
      const last = run[run.length - 1];
      if (last.x !== tail.x || last.y !== tail.y) {
        run.push(tail);
      }
      pieces.push(run);
    }
    run = null;
    tail = null;
  };
  let pc = -1;
  let pr = -1;
  for (let i = 0; i + 1 < line.length; i++) {
    const s = line[i];
    const e = line[i + 1];
    const steps = Math.max(1, Math.ceil(Math.hypot(e.x - s.x, e.y - s.y)));
    for (let j = i === 0 ? 0 : 1; j <= steps; j++) {
      const p = {x: s.x + ((e.x - s.x) * j) / steps, y: s.y + ((e.y - s.y) * j) / steps};
      const c = cutColumn(region, p.x);
      const r = cutRow(region, p.y);
      const ok = free(c, r) && (pc < 0 || c === pc || r === pr || (free(c, pr) && free(pc, r)));
      if (ok) {
        if (!run) {
          run = [p];
        } else if (j === steps) {
          run.push(p);
        }
        tail = p;
      } else {
        close();
      }
      pc = c;
      pr = r;
    }
  }
  close();
  const out: Point[][] = [];
  for (const piece of pieces) {
    const rounded: Point[] = [];
    for (const p of piece) {
      const q = {x: Math.round(p.x) + 0, y: Math.round(p.y) + 0};
      const last = rounded[rounded.length - 1];
      if (!last || last.x !== q.x || last.y !== q.y) {
        rounded.push(q);
      }
    }
    if (polylineLength(rounded) >= MIN_PIECE_PX) {
      out.push(rounded);
    }
  }
  return out;
}

/**
 * Cuts one line to the part inside the region. The line is walked from the end nearer to a point in `from` (from end
 * a when `from` is empty): it starts where it first enters the region and stops at the first cell that is outside the region, or that
 * is in `blocked` (a stroke), or at a corner where both cells beside the step are not free. Returns null when it never
 * enters the region. Ends are rounded to whole pixels.
 */
export function cutSegment(seg: Segment, region: CellGrid, blocked: Uint8Array | null, from: Point[]): Segment | null {
  const dist = (p: Point) => Math.min(...from.map(f => Math.hypot(p.x - f.x, p.y - f.y)));
  const [s, e] = from.length > 0 && dist(seg.b) < dist(seg.a) ? [seg.b, seg.a] : [seg.a, seg.b];
  const length = Math.hypot(e.x - s.x, e.y - s.y);
  const steps = Math.max(1, Math.ceil(length));
  const free = (c: number, r: number) =>
    c >= 0 && r >= 0 && c < region.cols && r < region.rows && region.cells[r * region.cols + c] === 1 && !(blocked && blocked[r * region.cols + c] === 1);
  let first: Point | null = null;
  let last: Point | null = null;
  let pc = -1;
  let pr = -1;
  for (let i = 0; i <= steps; i++) {
    const p = {x: s.x + ((e.x - s.x) * i) / steps, y: s.y + ((e.y - s.y) * i) / steps};
    const c = cutColumn(region, p.x);
    const r = cutRow(region, p.y);
    const ok = free(c, r) && (pc < 0 || c === pc || r === pr || (free(c, pr) && free(pc, r)));
    if (ok) {
      first = first ?? p;
      last = p;
    } else if (first) {
      break;
    }
    pc = c;
    pr = r;
  }
  if (!first || !last) {
    return null;
  }
  const round = (p: Point): Point => ({x: Math.round(p.x) + 0, y: Math.round(p.y) + 0});
  const a = round(first);
  const b = round(last);
  return a.x === b.x && a.y === b.y ? null : {a, b};
}

// ---- Cutting at the panel's far edges --------------------------------------------------------------------------------

const lastCellCache = new WeakMap<CellGrid, {col: number; row: number}>();

/**
 * The last cell column and row of a region, from its bounds (cached per region). A region's bounds end on cell lines, so a
 * point on its right or bottom edge is the bounds' own edge, not a cell beyond it.
 */
function lastCell(region: CellGrid): {col: number; row: number} {
  let last = lastCellCache.get(region);
  if (!last) {
    const b = regionBounds(region);
    last = b ? {col: Math.round(b.right / region.cell) - 1, row: Math.round(b.bottom / region.cell) - 1} : {col: -1, row: -1};
    lastCellCache.set(region, last);
  }
  return last;
}

/**
 * The column a point is judged in when a line is cut. It is the cell the point lies in, except that a point exactly on the
 * right edge of the region's last column is judged in that column. Before this, a curve that touched the right edge of the
 * panel was cut there, and the spiral came out in pieces with gaps of 2 or 3 px.
 */
export function cutColumn(region: CellGrid, x: number): number {
  const last = lastCell(region);
  return Math.abs(x - (last.col + 1) * region.cell) < 1e-6 ? last.col : Math.floor(x / region.cell);
}

/** The row a point is judged in when a line is cut; the same rule as `cutColumn`, for the bottom edge. */
export function cutRow(region: CellGrid, y: number): number {
  const last = lastCell(region);
  return Math.abs(y - (last.row + 1) * region.cell) < 1e-6 ? last.row : Math.floor(y / region.cell);
}

// ---- Ink that closes nothing off --------------------------------------------------------------------------------------

/**
 * How many empty cells a patch of ink outside the panel may hold and still be filled into the panel. A thin wedge of empty
 * cells can be cut off next to a crossing at a shallow angle; a closed shape encloses more than this.
 */
export const WEDGE_CELLS = 4;

/**
 * Fills into the panel every patch of cells outside it that holds no more than `wedge` empty cells, touches no edge of the
 * page, and so closes nothing off. Patches are joined across corners (8 ways). A lone line or an X inside the panel is
 * one such patch and stops nothing, so guides run across it. A closed shape encloses empty cells and stays out, and so
 * does a line that touches the panel's edge, because its patch reaches the page's edge through the outside of the panel.
 * Returns a new region; `region` and `walls` are not changed.
 *
 * Only cells inside the region's bounds are walked. A patch that reaches past the bounds reaches the page's edge too,
 * because every cell past the bounds is outside the region and those cells join up with the page's edge; so such a patch
 * is never filled, and the walk stops at the bounds. Before this, the walk went over the whole page outside the panel.
 */
export function fillInkIslands(region: CellGrid, walls: CellGrid, wedge: number = WEDGE_CELLS): CellGrid {
  const {cols, rows} = region;
  const cells = new Uint8Array(region.cells);
  const b = cellBounds(region);
  if (!b) {
    return {...region, cells};
  }
  const {minC, maxC, minR, maxR} = b;
  const total = cols * rows;
  const seen = new Uint8Array(total);
  const stack = new Int32Array(total);
  const members = new Int32Array(total);
  for (let row = minR; row <= maxR; row++) {
    const base = row * cols;
    const line = region.cells.subarray(base, base + cols);
    for (let col = line.indexOf(0, minC); col >= 0 && col <= maxC; col = line.indexOf(0, col + 1)) {
      const start = base + col;
      if (seen[start] === 1) {
        continue;
      }
      let top = 0;
      let count = 0;
      stack[top++] = start;
      seen[start] = 1;
      let empty = 0;
      let edge = false;
      while (top > 0) {
        const at = stack[--top];
        members[count++] = at;
        const c = at % cols;
        const r = (at - c) / cols;
        if (walls.cells[at] === 0) {
          empty++;
        }
        if (c === 0 || r === 0 || c === cols - 1 || r === rows - 1) {
          edge = true;
        }
        for (let rr = r - 1; rr <= r + 1; rr++) {
          for (let cc = c - 1; cc <= c + 1; cc++) {
            if (cc < 0 || rr < 0 || cc >= cols || rr >= rows || (rr === r && cc === c)) {
              continue;
            }
            if (cc < minC || cc > maxC || rr < minR || rr > maxR) {
              edge = true; // Past the bounds: this patch reaches the page's edge.
              continue;
            }
            const n = rr * cols + cc;
            if (region.cells[n] === 1 || seen[n] === 1) {
              continue;
            }
            seen[n] = 1;
            stack[top++] = n;
          }
        }
      }
      if (!edge && empty <= wedge) {
        for (let i = 0; i < count; i++) {
          cells[members[i]] = 1;
        }
      }
    }
  }
  return {...region, cells};
}

/** True when the page point's own cell lies in the region. Unlike `pointInRegion`, the cells beside it do not count. */
export function cellIn(region: CellGrid, p: Point): boolean {
  const at = cellOf(region, p);
  return !!at && region.cells[at.row * region.cols + at.col] === 1;
}

/** An empty grid for a page of this size, with cells of `cell` pixels. */
export function emptyGrid(size: {width: number; height: number}, cell: number = CELL): CellGrid {
  const cols = Math.ceil(size.width / cell);
  const rows = Math.ceil(size.height / cell);
  return {cols, rows, cell, cells: new Uint8Array(cols * rows)};
}

/**
 * The cells of a region as a few rectangles in page pixels, for shading. Each row's runs of cells are found; a run that
 * repeats in the rows below it grows into one rectangle, so a panel with a straight side is a few rectangles, not one per
 * cell row. Only the rows inside the region's bounds are read, and each run's ends are found with `indexOf`.
 */
export function regionRectangles(region: CellGrid): Rect[] {
  const out: Rect[] = [];
  const b = cellBounds(region);
  if (!b) {
    return out;
  }
  const {cols, cell} = region;
  // A run's key is its first and last column, as one number.
  let active = new Map<number, number>();
  for (let r = b.minR; r <= b.maxR + 1; r++) {
    const next = new Map<number, number>();
    if (r <= b.maxR) {
      const row = region.cells.subarray(r * cols, r * cols + cols);
      let c = row.indexOf(1, b.minC);
      while (c >= 0) {
        const gap = row.indexOf(0, c);
        const end = gap < 0 ? cols : gap;
        const key = c * cols + (end - 1);
        next.set(key, active.get(key) ?? r);
        c = gap < 0 ? -1 : row.indexOf(1, gap);
      }
    }
    for (const [key, top] of active) {
      if (!next.has(key)) {
        const c1 = key % cols;
        const c0 = (key - c1) / cols;
        out.push({left: c0 * cell, top: top * cell, right: (c1 + 1) * cell, bottom: r * cell});
      }
    }
    active = next;
  }
  return out;
}
