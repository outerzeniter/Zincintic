package expo.modules.focusblocker

import android.app.AppOpsManager
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.Process
import android.provider.Settings
import android.provider.AlarmClock
import android.provider.Telephony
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

  private fun blockableApps(): List<Map<String, Any>> {
    val packages = context.packageManager
    val hidden = neverBlocked()
    val necessary = necessaryApps()
    val launchable = Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER)
    return packages.queryIntentActivities(launchable, 0)
      .map { it.activityInfo.applicationInfo }
      .distinctBy { it.packageName }
      .filter { it.packageName !in hidden }
      .map {
        mapOf(
          "id" to it.packageName,
          "name" to packages.getApplicationLabel(it).toString(),
          "necessary" to (it.packageName in necessary)
        )
      }
      .sortedBy { (it["name"] as String).lowercase() }
  }

  /** Apps that blocking everything at once leaves alone. Someone can still block them one by one. */
  private fun necessaryApps(): Set<String> {
    val telecom = context.getSystemService(Context.TELECOM_SERVICE) as? TelecomManager
    val byCategory = listOf(
      Intent.CATEGORY_APP_MESSAGING,
      Intent.CATEGORY_APP_CONTACTS,
      Intent.CATEGORY_APP_CALENDAR,
      Intent.CATEGORY_APP_CALCULATOR,
      Intent.CATEGORY_APP_MAPS
    ).map { Intent(Intent.ACTION_MAIN).addCategory(it) }
    val found = (byCategory + Intent(AlarmClock.ACTION_SHOW_ALARMS))
      .flatMap { context.packageManager.queryIntentActivities(it, 0) }
      .map { it.activityInfo.packageName }
    return (found + listOfNotNull(
      telecom?.defaultDialerPackage,
      Telephony.Sms.getDefaultSmsPackage(context)
    )).toSet()
  }

  /** Settings and the home screen always stay reachable. */
  private fun neverBlocked(): Set<String> {
    val home = Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME)
    val homeApps = context.packageManager
      .queryIntentActivities(home, PackageManager.MATCH_DEFAULT_ONLY)
      .map { it.activityInfo.packageName }
    val settings = context.packageManager
      .queryIntentActivities(Intent(Settings.ACTION_SETTINGS), 0)
      .map { it.activityInfo.packageName }
    return (homeApps + settings + listOf(context.packageName, "com.android.settings")).toSet()
  }
}
