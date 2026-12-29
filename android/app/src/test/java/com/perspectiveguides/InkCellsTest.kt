package com.perspectiveguides

import java.util.Base64
import org.junit.Assert.assertArrayEquals
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

/** Runs on a computer: cd android && ./gradlew :app:testDebugUnitTest (TASK-0102); the shared fixture is checked on the JavaScript side by __tests__/ink-fixture.test.ts. Only BitmapFactory stays tablet-only. */
class InkCellsTest {

  private fun argb(a: Int, r: Int, g: Int, b: Int) = (a shl 24) or (r shl 16) or (g shl 8) or b

  private val paper = argb(255, 255, 255, 255)

  /** A width x height picture of paper with the given pixels (x, y to colour) replaced. */
  private fun picture(width: Int, height: Int, vararg set: Triple<Int, Int, Int>): IntArray {
    val p = IntArray(width * height) { paper }
    for ((x, y, c) in set) p[y * width + x] = c
    return p
  }

  @Test
  fun inkRuleAtAlphaEdge() {
    assertFalse(InkCells.isInk(argb(128, 0, 0, 0)))
    assertTrue(InkCells.isInk(argb(129, 0, 0, 0)))
    assertFalse(InkCells.isInk(argb(0, 0, 0, 0)))
  }

  @Test
  fun inkRuleAtGreyEdge() {
    // 299 + 587 + 114 = 1000 per grey level, so grey 127 weighs 127000 and grey 128 weighs 128000.
    assertTrue(InkCells.isInk(argb(255, 127, 127, 127)))
    assertFalse(InkCells.isInk(argb(255, 128, 128, 128)))
    assertFalse(InkCells.isInk(paper))
    assertTrue(InkCells.isInk(argb(255, 0, 0, 0)))
  }

  @Test
  fun inkRuleWeighsGreenMoreThanBlue() {
    // 299*0 + 587*218 + 114*0 = 127966 is ink; 587*219 = 128553 is not. Blue 1122 gives 127908, 1123 gives 128022.
    assertTrue(InkCells.isInk(argb(255, 0, 218, 0)))
    assertFalse(InkCells.isInk(argb(255, 0, 219, 0)))
    assertTrue(InkCells.isInk(argb(255, 0, 0, 255)))
  }

  @Test
  fun aCellIsInkWhenAnyOnePixelIs() {
    val ink = argb(255, 0, 0, 0)
    // Cell 0 gets its ink in the bottom right pixel; cell 1 (columns 4 to 7) has none.
    val bytes = InkCells.pack(picture(8, 4, Triple(3, 3, ink)), 8, 4, 4)
    assertArrayEquals(byteArrayOf(0b01), bytes)
  }

  @Test
  fun anAlmostInkPixelMakesNoCell() {
    val bytes = InkCells.pack(picture(8, 4, Triple(1, 1, argb(128, 0, 0, 0)), Triple(5, 1, argb(255, 128, 128, 128))), 8, 4, 4)
    assertArrayEquals(byteArrayOf(0), bytes)
  }

  @Test
  fun thePartialLastRowAndColumnOfCellsCount() {
    val ink = argb(255, 0, 0, 0)
    // 10 x 6 with cell 4 is 3 columns x 2 rows. The last pixel (9, 5) lies in the partial cell (col 2, row 1) = index 5.
    val bytes = InkCells.pack(picture(10, 6, Triple(9, 5, ink)), 10, 6, 4)
    assertArrayEquals(byteArrayOf((1 shl 5).toByte()), bytes)
  }

  @Test
  fun bitOrderIsLowestBitFirstAndByteByByte() {
    val ink = argb(255, 0, 0, 0)
    // 40 x 4 with cell 4 is 10 cells in one row. Cells 0, 7, 8 and 9 hold ink: byte 0 = bits 0 and 7, byte 1 = bits 0 and 1.
    val bytes = InkCells.pack(picture(40, 4, Triple(0, 0, ink), Triple(28, 0, ink), Triple(32, 0, ink), Triple(36, 3, ink)), 40, 4, 4)
    assertEquals(2, bytes.size)
    assertEquals(0x81, bytes[0].toInt() and 0xFF)
    assertEquals(0x03, bytes[1].toInt() and 0xFF)
  }

  @Test
  fun bandsGiveTheSameAnswerAsTheWholePicture() {
    val ink = argb(255, 0, 0, 0)
    val width = 9
    val height = 11
    val whole = picture(width, height, Triple(0, 0, ink), Triple(8, 4, ink), Triple(3, 9, ink), Triple(8, 10, ink))
    val bands = ByteArray(InkCells.byteCount(width, height, 4))
    var y0 = 0
    while (y0 < height) {
      val n = minOf(3, height - y0)
      InkCells.packRows(whole.copyOfRange(y0 * width, (y0 + n) * width), width, y0, n, 4, bands)
      y0 += n
    }
    assertArrayEquals(InkCells.pack(whole, width, height, 4), bands)
  }

  @Test
  fun sameAnswerAsTheJavaScriptOnTheSharedFixture() {
    val lines = javaClass.classLoader!!.getResourceAsStream("ink-fixture.txt")!!.bufferedReader().readLines()
    val (width, height, cell) = lines[0].split(" ").map { it.toInt() }
    val hex = lines[1]
    assertEquals(width * height * 8, hex.length)
    val pixels = IntArray(width * height) { i ->
      val r = hex.substring(i * 8, i * 8 + 2).toInt(16)
      val g = hex.substring(i * 8 + 2, i * 8 + 4).toInt(16)
      val b = hex.substring(i * 8 + 4, i * 8 + 6).toInt(16)
      val a = hex.substring(i * 8 + 6, i * 8 + 8).toInt(16)
      argb(a, r, g, b)
    }
    val expected = Base64.getDecoder().decode(lines[2])
    assertArrayEquals(expected, InkCells.pack(pixels, width, height, cell))
    // The walls: thin and short template ink left out (TASK-0032), as templateWalls in src/pixels.ts gives them.
    val walls = Base64.getDecoder().decode(lines[3])
    assertArrayEquals(walls, InkCells.packWalls(pixels, width, height, cell))
  }

  @Test
  fun slantedBordersAsTheJavaScriptReadsThemOnTheSlantFixture() {
    val lines = javaClass.classLoader!!.getResourceAsStream("ink-slant-fixture.txt")!!.bufferedReader().readLines()
    val (width, height, cell) = lines[0].split(" ").map { it.toInt() }
    val bits = Base64.getDecoder().decode(lines[1])
    val ink = ByteArray(width * height) { i -> ((bits[i shr 3].toInt() shr (i and 7)) and 1).toByte() }
    assertArrayEquals(Base64.getDecoder().decode(lines[2]), InkCells.packWalls(ink, width, height, cell))
  }

  /** A slanted line [width] px wide from (20, 20), its middle pixels kept or not. */
  private fun slantKept(degrees: Double, width: Double, length: Int): Boolean {
    val size = length + 60
    val t = Math.toRadians(degrees)
    val ink = ByteArray(size * size) { i ->
      val x = i % size + 0.5 - 20
      val y = i / size + 0.5 - 20
      val along = x * Math.cos(t) + y * Math.sin(t)
      val off = Math.abs(y * Math.cos(t) - x * Math.sin(t))
      if (along >= 0 && along <= length && off <= width / 2) 1 else 0
    }
    val x = (20 + length / 2 * Math.cos(t)).toInt()
    val y = (20 + length / 2 * Math.sin(t)).toInt()
    return InkCells.wallPixels(ink, size, size)[y * size + x].toInt() == 1
  }

  @Test
  fun aStraightSlantedBorderStaysAtEveryAngle() {
    assertEquals(144, InkCells.TEMPLATE_SLANT_MIN_LENGTH_PX)
    for (degrees in listOf(13.0, 30.0, 45.0, 60.0, 70.0)) {
      assertTrue("$degrees", slantKept(degrees, 8.0, 300))
      assertFalse("thin $degrees", slantKept(degrees, 2.0, 300))
      assertFalse("short $degrees", slantKept(degrees, 8.0, 100))
    }
  }

  // ---- Template walls (TASK-0032): thin or short template ink is no wall ----

  /** One byte per pixel, 1 for ink, from rectangles x0 until x1, y0 until y1. */
  private fun ink(width: Int, height: Int, vararg rects: IntArray): ByteArray {
    val out = ByteArray(width * height)
    for (r in rects) for (y in r[1] until r[3]) for (x in r[0] until r[2]) out[y * width + x] = 1
    return out
  }

  private fun kept(ink: ByteArray, width: Int, height: Int, x: Int, y: Int) = InkCells.wallPixels(ink, width, height)[y * width + x].toInt() == 1

  @Test
  fun theTwoLimitsAreTheOnesInPixelsTs() {
    assertEquals(4, InkCells.TEMPLATE_WALL_MIN_THICKNESS_PX)
    assertEquals(48, InkCells.TEMPLATE_WALL_MIN_LENGTH_PX)
  }

  @Test
  fun aRunOf47PxGoesAnd48PxStays() {
    val w = 60
    val h = 60
    assertFalse(kept(ink(w, h, intArrayOf(5, 5, 52, 9)), w, h, 20, 6))
    assertTrue(kept(ink(w, h, intArrayOf(5, 5, 53, 9)), w, h, 20, 6))
    assertFalse(kept(ink(w, h, intArrayOf(5, 5, 9, 52)), w, h, 6, 20))
    assertTrue(kept(ink(w, h, intArrayOf(5, 5, 9, 53)), w, h, 6, 20))
  }

  @Test
  fun aLine3PxThickGoesAnd4PxStays() {
    val w = 80
    val h = 20
    assertFalse(kept(ink(w, h, intArrayOf(5, 5, 75, 8)), w, h, 40, 6))
    assertTrue(kept(ink(w, h, intArrayOf(5, 5, 75, 9)), w, h, 40, 6))
  }

  @Test
  fun aDotGoesAndA9PxBorderStays() {
    val w = 200
    val h = 200
    val page = ink(w, h, intArrayOf(20, 20, 26, 26), intArrayOf(100, 0, 109, 200), intArrayOf(0, 150, 200, 159))
    assertFalse(kept(page, w, h, 22, 22))
    assertTrue(kept(page, w, h, 104, 50))
    assertTrue(kept(page, w, h, 50, 154))
    assertTrue(kept(page, w, h, 104, 154))
  }

  @Test
  fun crossing1PxGridLinesLeaveNoDot() {
    val w = 100
    val h = 100
    val grid = ink(w, h, intArrayOf(0, 30, 100, 31), intArrayOf(0, 60, 100, 61), intArrayOf(30, 0, 31, 100), intArrayOf(60, 0, 61, 100))
    assertTrue(InkCells.wallPixels(grid, w, h).all { it.toInt() == 0 })
  }

  @Test
  fun theWallsAreReadFromBandsOfRowsAsFromTheWholePicture() {
    val black = argb(255, 0, 0, 0)
    val width = 20
    val height = 130
    // An upright bar 4 px wide from row 40 to row 100 crosses the band edge at row 64.
    val pixels = IntArray(width * height) { i -> if (i % width in 5..8 && i / width in 40 until 100) black else paper }
    val bandInk = ByteArray(width * height)
    var y0 = 0
    while (y0 < height) {
      val n = minOf(64, height - y0)
      InkCells.inkRows(pixels.copyOfRange(y0 * width, (y0 + n) * width), width, y0, n, bandInk)
      y0 += n
    }
    val bytes = InkCells.packWalls(bandInk, width, height, 4)
    assertArrayEquals(InkCells.packWalls(pixels, width, height, 4), bytes)
    assertTrue(bytes.any { it.toInt() != 0 })
  }
}
