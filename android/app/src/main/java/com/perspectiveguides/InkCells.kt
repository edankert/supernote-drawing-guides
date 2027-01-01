package com.perspectiveguides

/**
 * The pixel loop of the template decode, with no Android classes in it so a JUnit test can run it on a computer
 * (TASK-0102). The rule is the one in src/pixels.ts: a pixel is ink when its alpha is above 128 and 299r + 587g + 114b
 * is below 128000; a cell of cell x cell pixels is ink when any pixel in it is. Cell index i = row * cols + col is bit
 * (i % 8) of byte (i / 8), counting from the lowest bit. The walls (packWalls) keep only template ink at least
 * TEMPLATE_WALL_MIN_THICKNESS_PX thick and TEMPLATE_WALL_MIN_LENGTH_PX long, level or upright, and straight slanted ink
 * (markSlants), the rule of templateWalls in src/pixels.ts.
 */
object InkCells {

  /** True when the ARGB pixel (the layout of android.graphics.Bitmap.getPixels, not premultiplied) is ink. */
  fun isInk(argb: Int): Boolean {
    val a = argb ushr 24
    if (a <= 128) return false
    val r = (argb shr 16) and 0xFF
    val g = (argb shr 8) and 0xFF
    val b = argb and 0xFF
    return 299 * r + 587 * g + 114 * b < 128000
  }

  /** How many cells of size cell cover length pixels. */
  fun cellsAcross(length: Int, cell: Int): Int = (length + cell - 1) / cell

  /** The size of the answer for a picture: one bit per cell, rounded up to whole bytes. */
  fun byteCount(width: Int, height: Int, cell: Int): Int = (cellsAcross(width, cell) * cellsAcross(height, cell) + 7) / 8

  /**
   * Sets the bits of the cells that hold ink in n rows of the picture, starting at picture row y0. pixels holds those
   * rows one after another, width ints each. The picture can be passed in bands of rows: the cell grid is counted from
   * the top of the picture, not from the band.
   */
  fun packRows(pixels: IntArray, width: Int, y0: Int, n: Int, cell: Int, bytes: ByteArray) {
    val cols = cellsAcross(width, cell)
    for (dy in 0 until n) {
      val rowStart = ((y0 + dy) / cell) * cols
      val base = dy * width
      for (x in 0 until width) {
        if (isInk(pixels[base + x])) {
          val i = rowStart + x / cell
          bytes[i shr 3] = (bytes[i shr 3].toInt() or (1 shl (i and 7))).toByte()
        }
      }
    }
  }

  /** The whole picture at once: width x height ARGB ints, row by row. Returns the packed bits. */
  fun pack(pixels: IntArray, width: Int, height: Int, cell: Int): ByteArray {
    require(cell > 0) { "cell must be positive" }
    val bytes = ByteArray(byteCount(width, height, cell))
    packRows(pixels, width, 0, height, cell, bytes)
    return bytes
  }

  /**
   * Template ink counts as a panel border only where it is at least this many pixels thick and TEMPLATE_WALL_MIN_LENGTH_PX
   * long (rule R1, decided 2026-12-20). The same two numbers, under the same names, are in src/pixels.ts; change both together.
   */
  const val TEMPLATE_WALL_MIN_THICKNESS_PX = 4
  const val TEMPLATE_WALL_MIN_LENGTH_PX = 48

  /** A slanted border counts only where straight ink runs at least this many pixels (src/pixels.ts, the same name). */
  const val TEMPLATE_SLANT_MIN_LENGTH_PX = 144

  private const val SLANT_RUN_PX = 16
  /** The slopes of 3, 6, ... 45 degrees in 1/1024, whole numbers so that both readers walk the same pixels. */
  private val SLANT_SLOPES = intArrayOf(54, 108, 162, 218, 274, 333, 393, 456, 522, 591, 665, 744, 829, 922, 1024)
  private const val SLANT_MIN_LEFT_PX = 256
  private const val SLANT_BLOCK_PX = 32
  private const val SLANT_BLOCK_LEFT_PX = 16
  private const val ONE = 1024L * 1024L

  private const val ALONG_ROW = 1
  private const val ALONG_COLUMN = 2
  private const val KEPT = 4

  /**
   * Sets ink[(y0 + dy) * width + x] to 1 for each ink pixel in n rows of the picture, starting at picture row y0. pixels
   * holds those rows one after another, width ints each, so the picture can be read in bands of rows.
   */
  fun inkRows(pixels: IntArray, width: Int, y0: Int, n: Int, ink: ByteArray) {
    for (dy in 0 until n) {
      val base = dy * width
      val out = (y0 + dy) * width
      for (x in 0 until width) {
        if (isInk(pixels[base + x])) ink[out + x] = 1
      }
    }
  }

  /**
   * Marks the template pixels that stay walls, as markTemplateWalls in src/pixels.ts does. ink holds one byte per pixel,
   * row by row, 1 for ink. A pixel stays when it lies on a straight piece of ink at least thick pixels thick and long pixels
   * long, level or upright. A level piece: the pixel's run of ink along its row is at least long, and the pixels above and
   * below it that also lie on such long runs make a run at least thick high; an upright piece is the same with rows and
   * columns swapped. The thickness is counted among the pixels of long runs only, so a crossing of two 1 px grid lines
   * does not stay as a dot. Returns the marks: bit KEPT for a pixel that stays.
   */
  private fun markWalls(ink: ByteArray, width: Int, height: Int, thick: Int, long: Int): ByteArray {
    val mark = ByteArray(width * height)
    val total = width * height
    fun set(i: Int, bit: Int) {
      mark[i] = (mark[i].toInt() or bit).toByte()
    }
    fun has(i: Int, bit: Int) = (mark[i].toInt() and bit) != 0
    for (y in 0 until height) {
      val base = y * width
      var x = 0
      while (x < width) {
        if (ink[base + x].toInt() == 0) {
          x++
          continue
        }
        val a = x
        while (x < width && ink[base + x].toInt() == 1) x++
        if (x - a >= long) for (i in base + a until base + x) set(i, ALONG_ROW)
      }
      for (cx in 0 until width) {
        val top = base + cx
        if (ink[top].toInt() == 0 || (y > 0 && ink[top - width].toInt() == 1)) continue
        var end = top
        while (end < total && ink[end].toInt() == 1) end += width
        if ((end - top) / width >= long) {
          var i = top
          while (i < end) {
            set(i, ALONG_COLUMN)
            i += width
          }
        }
      }
    }
    for (y in 0 until height) {
      val base = y * width
      for (cx in 0 until width) {
        val top = base + cx
        if (!has(top, ALONG_ROW) || (y > 0 && has(top - width, ALONG_ROW))) continue
        var end = top
        while (end < total && has(end, ALONG_ROW)) end += width
        if ((end - top) / width >= thick) {
          var i = top
          while (i < end) {
            set(i, KEPT)
            i += width
          }
        }
      }
      var x = 0
      while (x < width) {
        if (!has(base + x, ALONG_COLUMN)) {
          x++
          continue
        }
        val a = x
        while (x < width && has(base + x, ALONG_COLUMN)) x++
        if (x - a >= thick) for (i in base + a until base + x) set(i, KEPT)
      }
    }
    markSlants(ink, width, height, mark, thick, TEMPLATE_SLANT_MIN_LENGTH_PX)
    return mark
  }

  /**
   * The thick ink that may be a slanted border, as a list of pixels, each also 1 in on: ink at least thick pixels along its
   * row and its column, in a patch (joined across corners too) at least long across of which at least SLANT_MIN_LEFT_PX
   * pixels are not kept yet, and near such pixels. As slantCandidates in src/pixels.ts.
   */
  private fun slantCandidates(ink: ByteArray, width: Int, height: Int, mark: ByteArray, thick: Int, long: Int, on: ByteArray): IntArray {
    val total = width * height
    // Bit 1: thick enough along the row. Bit 2: along the column.
    val runs = ByteArray(total)
    fun add(i: Int, bit: Int) {
      runs[i] = (runs[i].toInt() or bit).toByte()
    }
    for (y in 0 until height) {
      val base = y * width
      var x = 0
      while (x < width) {
        if (ink[base + x].toInt() == 0) {
          x++
          continue
        }
        val a = x
        while (x < width && ink[base + x].toInt() == 1) x++
        if (x - a >= thick) for (i in base + a until base + x) add(i, 1)
      }
      for (cx in 0 until width) {
        val top = base + cx
        if (ink[top].toInt() == 0 || (y > 0 && ink[top - width].toInt() == 1)) continue
        var end = top
        while (end < total && ink[end].toInt() == 1) end += width
        if ((end - top) / width >= thick) {
          var i = top
          while (i < end) {
            add(i, 2)
            i += width
          }
        }
      }
    }
    fun kept(i: Int) = (mark[i].toInt() and KEPT) != 0
    var thickInk = 0
    var left = 0
    for (i in 0 until total) {
      if (runs[i].toInt() == 3) {
        thickInk++
        if (!kept(i)) left++
      }
    }
    if (left < SLANT_MIN_LEFT_PX) return IntArray(0)
    // The patches, one after another in list; a patch that does not qualify is written over by the next.
    val list = IntArray(thickInk)
    var count = 0
    for (start in 0 until total) {
      if (runs[start].toInt() != 3) continue
      var end = count
      list[end++] = start
      runs[start] = 0
      var minX = width
      var maxX = 0
      var minY = height
      var maxY = 0
      var open = 0
      var at = count
      while (at < end) {
        val i = list[at++]
        val x = i % width
        val y = i / width
        if (x < minX) minX = x
        if (x > maxX) maxX = x
        if (y < minY) minY = y
        if (y > maxY) maxY = y
        if (!kept(i)) open++
        for (ny in maxOf(0, y - 1)..minOf(height - 1, y + 1)) {
          for (nx in maxOf(0, x - 1)..minOf(width - 1, x + 1)) {
            val n = ny * width + nx
            if (runs[n].toInt() == 3) {
              runs[n] = 0
              list[end++] = n
            }
          }
        }
      }
      val dx = (maxX - minX + 1).toLong()
      val dy = (maxY - minY + 1).toLong()
      if (open >= SLANT_MIN_LEFT_PX && dx * dx + dy * dy >= long.toLong() * long) count = end
    }
    // Of those patches, only the pixels near ink that is not kept yet: a level border far from any slant is not walked.
    val across = cellsAcross(width, SLANT_BLOCK_PX)
    val down = cellsAcross(height, SLANT_BLOCK_PX)
    fun block(i: Int) = (i / width) / SLANT_BLOCK_PX * across + (i % width) / SLANT_BLOCK_PX
    val openIn = IntArray(across * down)
    for (at in 0 until count) if (!kept(list[at])) openIn[block(list[at])]++
    val near = BooleanArray(across * down)
    for (b in openIn.indices) {
      if (openIn[b] < SLANT_BLOCK_LEFT_PX) continue
      val x = b % across
      val y = b / across
      for (ny in maxOf(0, y - 1)..minOf(down - 1, y + 1)) {
        for (nx in maxOf(0, x - 1)..minOf(across - 1, x + 1)) near[ny * across + nx] = true
      }
    }
    var used = 0
    for (at in 0 until count) {
      val i = list[at]
      if (near[block(i)]) {
        on[i] = 1
        list[used++] = i
      }
    }
    return list.copyOf(used)
  }

  /**
   * Adds to mark (bit KEPT) the pixels of straight slanted ink, as markSlants in src/pixels.ts does: for each angle, 3
   * degrees apart, the pixel's run of thick ink along that angle is at least SLANT_RUN_PX pixels; across those there are at
   * least the pixels that thick px of thickness give; and somewhere across, one run is at least long pixels.
   */
  private fun markSlants(ink: ByteArray, width: Int, height: Int, mark: ByteArray, thick: Int, long: Int) {
    val total = width * height
    val on = ByteArray(total)
    val list = slantCandidates(ink, width, height, mark, thick, long, on)
    if (list.isEmpty()) return
    // The runs of this angle: of SLANT_RUN_PX and more, and of long and more.
    val run = ByteArray(total)
    val straight = ByteArray(total)
    var turn = 0
    for (steep in 0..1) {
      // u counts along the run, v across it: the row and column of a pixel, or the other way round.
      val uCount = if (steep == 1) height else width
      val vCount = if (steep == 1) width else height
      val uStep = if (steep == 1) width else 1
      val vStep = if (steep == 1) 1 else width
      val shift = IntArray(uCount)
      for (tan in SLANT_SLOPES) {
        if (steep == 1 && tan == 1024) continue // 45 degrees was walked near level.
        val square = ONE + tan.toLong() * tan
        var steps = 1
        while (steps.toLong() * steps * square < long.toLong() * long * ONE) steps++
        var few = 1
        while (few.toLong() * few * square < SLANT_RUN_PX.toLong() * SLANT_RUN_PX * ONE) few++
        // The whole pixels that thick px across give at this angle. At 45 degrees a 3 px line gives as many as a 4 px one
        // (5), so there one more is asked for.
        var across = if (tan == 1024) thick + 2 else thick
        while (tan != 1024 && (across + 1L) * (across + 1L) * ONE <= thick.toLong() * thick * square) across++
        for (slope in intArrayOf(tan, -tan)) {
          turn++
          val now = turn.toByte()
          for (u in 0 until uCount) shift[u] = (u * slope + 512) shr 10
          for (i in list) {
            val u = if (steep == 1) i / width else i % width
            val v = if (steep == 1) i % width else i / width
            if (u > 0) {
              val before = v - (shift[u] - shift[u - 1])
              if (before >= 0 && before < vCount && on[(u - 1) * uStep + before * vStep].toInt() == 1) continue
            }
            var end = u + 1
            while (end < uCount) {
              val w = v + shift[end] - shift[u]
              if (w < 0 || w >= vCount || on[end * uStep + w * vStep].toInt() != 1) break
              end++
            }
            if (end - u >= few) {
              for (k in u until end) {
                val j = k * uStep + (v + shift[k] - shift[u]) * vStep
                run[j] = now
                if (end - u >= steps) straight[j] = now
              }
            }
          }
          for (i in list) {
            if (run[i] != now) continue
            val v = if (steep == 1) i % width else i / width
            if (v > 0 && run[i - vStep] == now) continue
            var n = 1
            var seen = straight[i] == now
            while (v + n < vCount && run[i + n * vStep] == now) {
              seen = seen || straight[i + n * vStep] == now
              n++
            }
            if (seen && n >= across) {
              for (k in 0 until n) {
                val j = i + k * vStep
                mark[j] = (mark[j].toInt() or KEPT).toByte()
              }
            }
          }
        }
      }
    }
  }

  /** The pixels that stay walls, one byte per pixel (1 stays), for the tests. */
  fun wallPixels(
    ink: ByteArray,
    width: Int,
    height: Int,
    thick: Int = TEMPLATE_WALL_MIN_THICKNESS_PX,
    long: Int = TEMPLATE_WALL_MIN_LENGTH_PX,
  ): ByteArray {
    val mark = markWalls(ink, width, height, thick, long)
    return ByteArray(mark.size) { i -> if ((mark[i].toInt() and KEPT) != 0) 1 else 0 }
  }

  /**
   * The walls of the template in cells of cell pixels, packed as pack packs them: a cell is a wall when any pixel in it stays
   * a wall (markWalls). ink is the whole picture, one byte per pixel; the upright runs cross the 64-row bands the decoder
   * reads, so the filter needs every row first.
   */
  fun packWalls(ink: ByteArray, width: Int, height: Int, cell: Int): ByteArray {
    require(cell > 0) { "cell must be positive" }
    val mark = markWalls(ink, width, height, TEMPLATE_WALL_MIN_THICKNESS_PX, TEMPLATE_WALL_MIN_LENGTH_PX)
    val cols = cellsAcross(width, cell)
    val bytes = ByteArray(byteCount(width, height, cell))
    for (y in 0 until height) {
      val rowStart = (y / cell) * cols
      val base = y * width
      for (x in 0 until width) {
        if ((mark[base + x].toInt() and KEPT) != 0) {
          val i = rowStart + x / cell
          bytes[i shr 3] = (bytes[i shr 3].toInt() or (1 shl (i and 7))).toByte()
        }
      }
    }
    return bytes
  }

  /** The walls of a whole picture at once: width x height ARGB ints, row by row. */
  fun packWalls(pixels: IntArray, width: Int, height: Int, cell: Int): ByteArray {
    val ink = ByteArray(width * height)
    inkRows(pixels, width, 0, height, ink)
    return packWalls(ink, width, height, cell)
  }
}
