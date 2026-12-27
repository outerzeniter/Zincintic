package expo.modules.focusblocker

import android.animation.ValueAnimator
import android.content.Context
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Path
import android.graphics.Typeface
import android.os.Build
import android.view.Gravity
import android.view.View
import android.widget.LinearLayout
import android.widget.TextView
import kotlin.random.Random

// The look of the page over blocked apps. The colors match src/ui/theme.ts.

internal val GREEN = Color.parseColor("#2FE044")
internal val YELLOW = Color.parseColor("#C5E02D")
internal val TEXT = Color.parseColor("#DCEBDD")
internal val MUTED = Color.parseColor("#7FC98A")
/** The first two digits are how solid a color is, from 00 to FF. */
internal val PANEL = Color.parseColor("#E6050A06")
internal val BUTTON = Color.parseColor("#F020260B")
/** Laid over the blocked app. Raise the first two digits to hide more of it. */
internal val TINT = Color.parseColor("#40050A06")

internal fun Context.dp(value: Int) = (value * resources.displayMetrics.density).toInt()

internal fun codeText(context: Context, size: Float, color: Int, bold: Boolean = false) =
  TextView(context).apply {
    textSize = size
    gravity = Gravity.CENTER
    typeface = if (bold) Typeface.create(Typeface.MONOSPACE, Typeface.BOLD) else Typeface.MONOSPACE
    setTextColor(color)
  }

/** Whether the phone allows animations. */
private fun canMove() =
  Build.VERSION.SDK_INT < Build.VERSION_CODES.O || ValueAnimator.areAnimatorsEnabled()

/** A box with the game's jagged outline, which glitches for a moment every second or two. */
internal class GlitchPanel(context: Context, private val fill: Int, private val line: Int) :
  LinearLayout(context) {
  private val paint = Paint(Paint.ANTI_ALIAS_FLAG).apply { strokeWidth = context.dp(2).toFloat() }
  private var outline = Path()
  private var ghost: Path? = null
  private var framesLeft = 0

  private val glitch = object : Runnable {
    override fun run() {
      if (framesLeft == 0) framesLeft = GLITCH_FRAMES
      framesLeft--
      val calm = framesLeft == 0
      outline = jagged(if (calm) CALM_JAG else GLITCH_JAG)
      ghost = if (calm) null else jagged(GLITCH_JAG)
      invalidate()
      postDelayed(this, if (calm) Random.nextLong(700, 2_200) else GLITCH_FRAME_MS)
    }
  }

  init {
    setWillNotDraw(false)
  }

  override fun onAttachedToWindow() {
    super.onAttachedToWindow()
    if (canMove()) postDelayed(glitch, Random.nextLong(300, 1_500))
  }

  override fun onDetachedFromWindow() {
    removeCallbacks(glitch)
    super.onDetachedFromWindow()
  }

  override fun onSizeChanged(width: Int, height: Int, oldWidth: Int, oldHeight: Int) {
    super.onSizeChanged(width, height, oldWidth, oldHeight)
    outline = jagged(CALM_JAG)
  }

  override fun onDraw(canvas: Canvas) {
    paint.style = Paint.Style.FILL
    paint.color = fill
    canvas.drawPath(outline, paint)
    paint.style = Paint.Style.STROKE
    ghost?.let {
      paint.color = GREEN
      paint.alpha = 150
      canvas.drawPath(it, paint)
    }
    paint.color = line
    canvas.drawPath(outline, paint)
  }

  /** Walks around the box with small steps in and out, and cuts off two corners. */
  private fun jagged(size: Int): Path {
    val jag = context.dp(size).toFloat()
    val edge = context.dp(GLITCH_JAG).toFloat()
    val cut = context.dp(14).toFloat()
    val right = width - edge
    val bottom = height - edge
    val path = Path()
    path.moveTo(edge + cut, edge)
    side(edge + cut, right, jag) { along, out -> path.lineTo(along, edge + out) }
    path.lineTo(right, edge)
    side(edge, bottom - cut, jag) { along, out -> path.lineTo(right + out, along) }
    path.lineTo(right, bottom - cut)
    path.lineTo(right - cut, bottom)
    side(right - cut, edge, jag) { along, out -> path.lineTo(along, bottom + out) }
    path.lineTo(edge, bottom)
    side(bottom, edge + cut, jag) { along, out -> path.lineTo(edge + out, along) }
    path.lineTo(edge, edge + cut)
    path.close()
    return path
  }

  private fun side(from: Float, to: Float, jag: Float, point: (along: Float, out: Float) -> Unit) {
    var along = from
    val direction = if (to > from) 1 else -1
    while (true) {
      val next = along + direction * context.dp(Random.nextInt(14, 46))
      if ((to - next) * direction <= context.dp(8)) return
      val out = (Random.nextFloat() * 2 - 1) * jag
      point(next, 0f)
      point(next, out)
      val end = next + direction * context.dp(6)
      point(end, out)
      point(end, 0f)
      along = end
    }
  }

  private companion object {
    const val CALM_JAG = 2
    const val GLITCH_JAG = 5
    const val GLITCH_FRAMES = 6
    const val GLITCH_FRAME_MS = 70L
  }
}

/** The time left, with a bar that fills up as the door charges. */
internal class Countdown(context: Context, private val startedAt: Long, private val endsAt: Long) :
  LinearLayout(context) {
  private val clock = codeText(context, 40f, YELLOW, bold = true)
  private val bar = codeText(context, 14f, GREEN)

  private val tick = object : Runnable {
    override fun run() {
      update()
      postDelayed(this, 1_000)
    }
  }

  init {
    orientation = VERTICAL
    gravity = Gravity.CENTER_HORIZONTAL
    addView(clock)
    addView(bar)
    update()
  }

  override fun onAttachedToWindow() {
    super.onAttachedToWindow()
    post(tick)
  }

  override fun onDetachedFromWindow() {
    removeCallbacks(tick)
    super.onDetachedFromWindow()
  }

  private fun update() {
    val now = System.currentTimeMillis()
    val seconds = maxOf(0L, (endsAt - now + 999) / 1_000)
    clock.text = clockText(seconds)
    val share = (now - startedAt).toDouble() / maxOf(1L, endsAt - startedAt)
    val filled = (share.coerceIn(0.0, 1.0) * BAR_LENGTH).toInt()
    bar.text = "[" + "#".repeat(filled) + "-".repeat(BAR_LENGTH - filled) + "]"
  }

  /** The same as the timer in the game: hours are left out in the last one. */
  private fun clockText(seconds: Long): String {
    val hours = seconds / 3_600
    val minutes = seconds / 60 % 60
    return if (hours > 0) "%d:%02d:%02d".format(hours, minutes, seconds % 60) else "%d:%02d".format(minutes, seconds % 60)
  }

  private companion object {
    const val BAR_LENGTH = 20
  }
}

/** Falling 0s and 1s, thin enough to see the app behind. */
internal class CodeRain(context: Context) : View(context) {
  private class Strand(val x: Float, val speed: Float, var y: Float, val digits: String)

  private val row = context.dp(15).toFloat()
  private val paint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
    color = GREEN
    textSize = context.dp(12).toFloat()
    typeface = Typeface.MONOSPACE
  }
  private var strands = emptyList<Strand>()

  private val fall = object : Runnable {
    override fun run() {
      for (strand in strands) {
        strand.y += strand.speed
        if (strand.y - strand.digits.length * row > height) strand.y = 0f
      }
      invalidate()
      postDelayed(this, FRAME_MS)
    }
  }

  override fun onAttachedToWindow() {
    super.onAttachedToWindow()
    if (canMove()) post(fall)
  }

  override fun onDetachedFromWindow() {
    removeCallbacks(fall)
    super.onDetachedFromWindow()
  }

  override fun onSizeChanged(width: Int, height: Int, oldWidth: Int, oldHeight: Int) {
    val column = context.dp(16)
    strands = (0 until width / column).filter { Random.nextFloat() < DENSITY }.map {
      Strand(
        x = (it * column).toFloat(),
        speed = row * (0.15f + Random.nextFloat() * 0.35f),
        y = Random.nextFloat() * height * 1.5f,
        digits = (1..Random.nextInt(8, 22)).map { if (Random.nextBoolean()) '0' else '1' }.joinToString("")
      )
    }
  }

  override fun onDraw(canvas: Canvas) {
    for (strand in strands) {
      strand.digits.forEachIndexed { index, digit ->
        // The lowest digit leads and is the brightest.
        paint.alpha = if (index == 0) 230 else 150 * (strand.digits.length - index) / strand.digits.length
        canvas.drawText(digit.toString(), strand.x, strand.y - index * row, paint)
      }
    }
  }

  private companion object {
    const val DENSITY = 0.45f
    const val FRAME_MS = 60L
  }
}
