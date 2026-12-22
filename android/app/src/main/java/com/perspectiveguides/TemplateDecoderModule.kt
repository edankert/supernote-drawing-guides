package com.perspectiveguides

import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.util.Base64
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod

/**
 * Decodes the template picture natively. Android's own PNG decoder replaces the JavaScript unpack and row unfilter,
 * which took about 26 s on the tablet (FEAT-0016). The ink rule is the one in src/pixels.ts: a pixel is ink when its
 * alpha is above 128 and 299r + 587g + 114b is below 128000; a cell of cell x cell pixels is ink when any pixel in it is.
 */
class TemplateDecoderModule(context: ReactApplicationContext) : ReactContextBaseJavaModule(context) {

  override fun getName(): String = "PerspectiveTemplateDecoder"

  /**
   * Resolves { width, height, cols, rows, cell, bits, ms }. "bits" is a base64 string: cell index i = row * cols + col
   * is bit (i % 8) of byte (i / 8), counting from the lowest bit (src/pixels.ts, unpackInkBits, reads it back).
   * With cell 1 the answer is every ink pixel. With a larger cell it is the walls: template ink thinner than
   * TEMPLATE_WALL_MIN_THICKNESS_PX or shorter than TEMPLATE_WALL_MIN_LENGTH_PX is left out (InkCells.packWalls), and
   * "wallMs" says how long that took.
   */
  @ReactMethod
  fun inkMapFromPng(path: String, cell: Int, promise: Promise) {
    // Off the JS thread: the decode takes a moment and the screen must keep redrawing.
    Thread {
      try {
        promise.resolve(decode(path, cell))
      } catch (t: Throwable) {
        promise.reject("E_TEMPLATE_DECODE", t.message ?: t.toString(), t)
      }
    }.start()
  }

  private fun decode(path: String, cell: Int) = run {
    require(cell > 0) { "cell must be positive" }
    val started = System.nanoTime()
    val options = BitmapFactory.Options().apply {
      inPreferredConfig = Bitmap.Config.ARGB_8888
      inPremultiplied = false
    }
    val bitmap = BitmapFactory.decodeFile(path, options) ?: throw IllegalStateException("BitmapFactory could not decode " + path)
    try {
      val width = bitmap.width
      val height = bitmap.height
      val cols = InkCells.cellsAcross(width, cell)
      val rows = InkCells.cellsAcross(height, cell)
      val band = 64
      val pixels = IntArray(width * band)
      var wallMs = -1.0
      val bytes: ByteArray
      if (cell == 1) {
        bytes = ByteArray(InkCells.byteCount(width, height, cell))
        var y0 = 0
        while (y0 < height) {
          val n = minOf(band, height - y0)
          bitmap.getPixels(pixels, 0, width, 0, y0, width, n)
          InkCells.packRows(pixels, width, y0, n, cell, bytes)
          y0 += n
        }
      } else {
        // An upright run of 48 px crosses the bands, so the whole picture's ink is kept (one byte per pixel) first.
        val ink = ByteArray(width * height)
        var y0 = 0
        while (y0 < height) {
          val n = minOf(band, height - y0)
          bitmap.getPixels(pixels, 0, width, 0, y0, width, n)
          InkCells.inkRows(pixels, width, y0, n, ink)
          y0 += n
        }
        val wallStarted = System.nanoTime()
        bytes = InkCells.packWalls(ink, width, height, cell)
        wallMs = (System.nanoTime() - wallStarted) / 1_000_000.0
      }
      Arguments.createMap().apply {
        putInt("width", width)
        putInt("height", height)
        putInt("cols", cols)
        putInt("rows", rows)
        putInt("cell", cell)
        putString("bits", Base64.encodeToString(bytes, Base64.NO_WRAP))
        putDouble("ms", (System.nanoTime() - started) / 1_000_000.0)
        if (wallMs >= 0) putDouble("wallMs", wallMs)
      }
    } finally {
      bitmap.recycle()
    }
  }
}
