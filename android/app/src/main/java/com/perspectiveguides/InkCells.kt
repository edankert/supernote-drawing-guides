package com.perspectiveguides

/**
 * The pixel loop of the template decode, with no Android classes in it so a JUnit test can run it on a computer
 * (TASK-0102). The rule is the one in src/pixels.ts: a pixel is ink when its alpha is above 128 and 299r + 587g + 114b
 * is below 128000; a cell of cell x cell pixels is ink when any pixel in it is. Cell index i = row * cols + col is bit
 * (i % 8) of byte (i / 8), counting from the lowest bit. The walls (packWalls) keep only template ink at least
 * TEMPLATE_WALL_MIN_THICKNESS_PX thick and TEMPLATE_WALL_MIN_LENGTH_PX long, the rule of templateWalls in src/pixels.ts.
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
   * long (rule R1, Edwin 2026-12-20). The same two numbers, under the same names, are in src/pixels.ts; change both together.
   */
  const val TEMPLATE_WALL_MIN_THICKNESS_PX = 4
  const val TEMPLATE_WALL_MIN_LENGTH_PX = 48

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
    return mark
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
