package expo.modules.focusblocker

import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.graphics.PixelFormat
import android.os.Build
import android.provider.Settings
import android.util.Log
import android.view.Gravity
import android.view.View
import android.view.WindowManager
import android.widget.Button
import android.widget.LinearLayout
import android.widget.TextView
import java.text.DateFormat
import java.util.Date

/** The full-screen page drawn over a blocked app. */
class BlockOverlay(private val context: Context) {
  private val windows = context.getSystemService(Context.WINDOW_SERVICE) as WindowManager
  private var view: View? = null
  private var shownFor: String? = null

  fun show(packageName: String, endsAt: Long) {
    if (shownFor == packageName) return
    hide()
    if (!Settings.canDrawOverlays(context)) return

    val content = build(appName(packageName), endsAt)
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

  private fun build(appName: String, endsAt: Long): View {
    val until = DateFormat.getTimeInstance(DateFormat.SHORT).format(Date(endsAt))
    val padding = (32 * context.resources.displayMetrics.density).toInt()
    return LinearLayout(context).apply {
      orientation = LinearLayout.VERTICAL
      gravity = Gravity.CENTER
      setBackgroundColor(Color.parseColor("#050A06"))
      setPadding(padding, padding, padding, padding)
      addView(text("The door is still charging", 24f, "#2FE044"))
      addView(text("$appName is blocked until $until.", 16f, "#DCEBDD").apply {
        setPadding(0, padding / 2, 0, padding)
      })
      addView(Button(context).apply {
        text = "Back to Zincintic"
        setOnClickListener { openGame() }
      })
    }
  }

  private fun text(value: String, size: Float, color: String) = TextView(context).apply {
    text = value
    textSize = size
    gravity = Gravity.CENTER
    setTextColor(Color.parseColor(color))
  }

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
    PixelFormat.OPAQUE
  )
}
