package expo.modules.focusblocker

import android.app.AppOpsManager
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.Process
import android.provider.Settings
import android.telecom.TelecomManager
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class FocusBlockerModule : Module() {
  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  override fun definition() = ModuleDefinition {
    Name("FocusBlocker")

    Function("getPermissions") {
      mapOf("overlay" to Settings.canDrawOverlays(context), "usage" to hasUsageAccess())
    }

    Function("openOverlaySettings") {
      openSettings(Settings.ACTION_MANAGE_OVERLAY_PERMISSION)
    }

    Function("openUsageSettings") {
      openSettings(Settings.ACTION_USAGE_ACCESS_SETTINGS)
    }

    AsyncFunction("getBlockableApps") { blockableApps() }

    Function("startSession") { startedAt: Double, endsAt: Double, blocked: List<String> ->
      val allowed = blocked.toSet() - neverBlocked()
      FocusSession.save(context, FocusSession(startedAt.toLong(), endsAt.toLong(), allowed))
      FocusService.start(context)
    }

    Function("stopSession") {
      FocusSession.clear(context)
      FocusService.stop(context)
    }
  }

  private fun hasUsageAccess(): Boolean {
    val ops = context.getSystemService(Context.APP_OPS_SERVICE) as AppOpsManager
    val op = AppOpsManager.OPSTR_GET_USAGE_STATS
    val mode = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
      ops.unsafeCheckOpNoThrow(op, Process.myUid(), context.packageName)
    } else {
      @Suppress("DEPRECATION")
      ops.checkOpNoThrow(op, Process.myUid(), context.packageName)
    }
    return mode == AppOpsManager.MODE_ALLOWED
  }

  private fun openSettings(action: String) {
    val direct = Intent(action, Uri.parse("package:${context.packageName}"))
      .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    try {
      context.startActivity(direct)
    } catch (e: android.content.ActivityNotFoundException) {
      // Some phones only offer the full list instead of a page for one app.
      context.startActivity(Intent(action).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
    }
  }

  private fun blockableApps(): List<Map<String, String>> {
    val packages = context.packageManager
    val hidden = neverBlocked()
    val launchable = Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER)
    return packages.queryIntentActivities(launchable, 0)
      .map { it.activityInfo.applicationInfo }
      .distinctBy { it.packageName }
      .filter { it.packageName !in hidden }
      .map { mapOf("id" to it.packageName, "name" to packages.getApplicationLabel(it).toString()) }
      .sortedBy { it["name"]?.lowercase() }
  }

  /** Calls, settings and the home screen always stay reachable. */
  private fun neverBlocked(): Set<String> {
    val telecom = context.getSystemService(Context.TELECOM_SERVICE) as? TelecomManager
    val home = Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME)
    val homeApps = context.packageManager
      .queryIntentActivities(home, PackageManager.MATCH_DEFAULT_ONLY)
      .map { it.activityInfo.packageName }
    return (homeApps + listOfNotNull(
      context.packageName,
      "com.android.settings",
      telecom?.defaultDialerPackage
    )).toSet()
  }
}
