package expo.modules.focusblocker

import android.content.Context
import android.content.Intent
import android.graphics.PixelFormat
import android.os.Build
import android.provider.Settings
import android.util.Log
import android.view.Gravity
import android.view.View
import android.view.WindowManager
import android.widget.FrameLayout
import android.widget.LinearLayout
import java.text.DateFormat
import java.util.Date

/** The full-screen page drawn over a blocked app, which stays visible behind it but can't be used. */
class BlockOverlay(private val context: Context) {
  private val windows = context.getSystemService(Context.WINDOW_SERVICE) as WindowManager
  private var view: View? = null
  private var shownFor: String? = null

  fun show(packageName: String, startedAt: Long, endsAt: Long) {
    if (shownFor == packageName) return
    hide()
    if (!Settings.canDrawOverlays(context)) return

    val content = build(appName(packageName), startedAt, endsAt)
    try {
      windows.addView(content, layoutParams())
      view = content
      shownFor = packageName
      Log.i("FocusBlocker", "Covering $packageName")
    } catch (e: WindowManager.BadTokenException) {
      // The permission was switched off between the check and the call.
      Log.w("FocusBlocker", "Could not cover $packageName", e)
    }
  }

  fun hide() {
    view?.let { windows.removeView(it) }
    view = null
    shownFor = null
  }

  private fun build(appName: String, startedAt: Long, endsAt: Long): View {
    val until = DateFormat.getTimeInstance(DateFormat.SHORT).format(Date(endsAt))
    val panel = GlitchPanel(context, fill = PANEL, line = GREEN).apply {
      orientation = LinearLayout.VERTICAL
      gravity = Gravity.CENTER_HORIZONTAL
      setPadding(dp(22), dp(24), dp(22), dp(24))
      addView(text(LOCK, 13f, YELLOW))
      addView(text("ACCESS DENIED", 24f, GREEN, bold = true).apply {
        setPadding(0, dp(12), 0, dp(4))
        setShadowLayer(dp(8).toFloat(), 0f, 0f, GREEN)
      })
      addView(text("$appName is blocked while the door charges.", 15f, TEXT))
      addView(Countdown(context, startedAt, endsAt).apply { setPadding(0, dp(16), 0, 0) })
      addView(text("Unlocks at $until", 13f, MUTED).apply { setPadding(0, dp(4), 0, dp(18)) })
      addView(backButton())
    }
    return FrameLayout(context).apply {
      setBackgroundColor(TINT)
      addView(CodeRain(context), matchParent())
      addView(panel, FrameLayout.LayoutParams(
        FrameLayout.LayoutParams.MATCH_PARENT,
        FrameLayout.LayoutParams.WRAP_CONTENT,
        Gravity.CENTER
      ).apply { setMargins(dp(24), dp(24), dp(24), dp(24)) })
      // Nothing gets through to the app behind.
      isClickable = true
    }
  }

  private fun backButton() = GlitchPanel(context, fill = BUTTON, line = YELLOW).apply {
    gravity = Gravity.CENTER
    minimumHeight = dp(52)
    setPadding(dp(20), dp(12), dp(20), dp(12))
    addView(text("Back to Zincintic", 16f, YELLOW, bold = true))
    contentDescription = "Back to Zincintic"
    isClickable = true
    setOnClickListener { openGame() }
  }

  private fun text(value: String, size: Float, color: Int, bold: Boolean = false) =
    codeText(context, size, color, bold).apply { text = value }

  private fun matchParent() = FrameLayout.LayoutParams(
    FrameLayout.LayoutParams.MATCH_PARENT,
    FrameLayout.LayoutParams.MATCH_PARENT
  )

  private fun dp(value: Int) = context.dp(value)

  private fun openGame() {
    val intent = context.packageManager.getLaunchIntentForPackage(context.packageName) ?: return
    context.startActivity(intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
  }

  private fun appName(packageName: String): String = try {
    val packages = context.packageManager
    packages.getApplicationLabel(packages.getApplicationInfo(packageName, 0)).toString()
  } catch (e: android.content.pm.PackageManager.NameNotFoundException) {
    "This app"
  }

  @Suppress("DEPRECATION")
  private fun layoutParams() = WindowManager.LayoutParams(
    WindowManager.LayoutParams.MATCH_PARENT,
    WindowManager.LayoutParams.MATCH_PARENT,
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
    } else {
      WindowManager.LayoutParams.TYPE_PHONE
    },
    // Not focusable, so the phone's Back and Home gestures keep working.
    WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or
      WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,
    PixelFormat.TRANSLUCENT
  )

  private companion object {
    val LOCK = listOf(
      "  .---.  ",
      " /     \\ ",
      " |     | ",
      "+-------+",
      "| 0 1 0 |",
      "|  [#]  |",
      "| 1 0 1 |",
      "+-------+"
    ).joinToString("\n")
  }
}
