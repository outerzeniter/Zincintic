package expo.modules.focusblocker

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.app.usage.UsageEvents
import android.app.usage.UsageStatsManager
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.media.AudioManager
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.os.PowerManager
import android.telecom.TelecomManager
import android.util.Log
import androidx.core.app.NotificationCompat
import androidx.core.app.ServiceCompat
import androidx.core.content.ContextCompat

/**
 * Runs only while a study session is active. Twice a second it checks which app is in front and
 * covers it if the user blocked it. It stops by itself when the session ends, so apps can never
 * stay blocked because the game was closed.
 */
class FocusService : Service() {
  private val handler = Handler(Looper.getMainLooper())
  private lateinit var overlay: BlockOverlay
  private lateinit var power: PowerManager
  private var wakeLock: PowerManager.WakeLock? = null
  private var session: FocusSession? = null
  private var foregroundApp: String? = null
  private var eventsSeenUntil = 0L

  private val poll = object : Runnable {
    override fun run() {
      val current = session ?: return
      if (System.currentTimeMillis() >= current.endsAt) {
        finishSession()
        return
      }
      if (power.isInteractive) updateOverlay(current)
      handler.postDelayed(this, POLL_MS)
    }
  }

  override fun onBind(intent: Intent?): IBinder? = null

  override fun onCreate() {
    super.onCreate()
    overlay = BlockOverlay(this)
    power = getSystemService(Context.POWER_SERVICE) as PowerManager
    createChannels()
  }

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    val loaded = FocusSession.load(this)
    // Android requires a notification soon after every start, even when there is nothing to do.
    ServiceCompat.startForeground(
      this,
      ONGOING_ID,
      ongoingNotification(loaded?.endsAt ?: System.currentTimeMillis()),
      if (Build.VERSION.SDK_INT >= 34) ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE else 0
    )
    if (loaded == null) {
      stopSelf()
      return START_NOT_STICKY
    }

    session = loaded
    foregroundApp = null
    eventsSeenUntil = loaded.startedAt
    holdWakeLock(loaded.endsAt - System.currentTimeMillis())
    handler.removeCallbacks(poll)
    handler.post(poll)
    return START_STICKY
  }

  override fun onDestroy() {
    handler.removeCallbacks(poll)
    overlay.hide()
    wakeLock?.let { if (it.isHeld) it.release() }
    super.onDestroy()
  }

  private fun updateOverlay(current: FocusSession) {
    readForegroundApp()
    val app = foregroundApp
    if (app != null && app in current.blocked && !isPhoneInCall(app)) {
      overlay.show(app, current.startedAt, current.endsAt)
    } else {
      overlay.hide()
    }
  }

  /** A call that rings or is going on is never covered, even when the phone app is blocked. */
  private fun isPhoneInCall(app: String): Boolean {
    val telecom = getSystemService(Context.TELECOM_SERVICE) as? TelecomManager
    if (app != telecom?.defaultDialerPackage) return false
    val audio = getSystemService(Context.AUDIO_SERVICE) as AudioManager
    return audio.mode != AudioManager.MODE_NORMAL
  }

  /** Usage events can arrive a moment late, so always read on from the last event seen. */
  private fun readForegroundApp() {
    val usage = getSystemService(Context.USAGE_STATS_SERVICE) as UsageStatsManager
    val events = usage.queryEvents(eventsSeenUntil, System.currentTimeMillis()) ?: return
    val event = UsageEvents.Event()
    while (events.getNextEvent(event)) {
      if (event.eventType == UsageEvents.Event.MOVE_TO_FOREGROUND) {
        foregroundApp = event.packageName
        eventsSeenUntil = event.timeStamp
      }
    }
  }

  private fun finishSession() {
    Log.i(TAG, "Session finished")
    session = null
    FocusSession.clear(this)
    overlay.hide()
    val notification = NotificationCompat.Builder(this, DONE_CHANNEL)
      .setSmallIcon(applicationInfo.icon)
      .setContentTitle("The door is charged")
      .setContentText("Study session finished. Your next room is open.")
      .setPriority(NotificationCompat.PRIORITY_HIGH)
      .setAutoCancel(true)
      .setContentIntent(openGame())
      .build()
    notifications().notify(DONE_ID, notification)
    ServiceCompat.stopForeground(this, ServiceCompat.STOP_FOREGROUND_REMOVE)
    stopSelf()
  }

  /** Keeps the timer accurate while the phone lies face down with the screen off. */
  private fun holdWakeLock(remainingMs: Long) {
    wakeLock?.let { if (it.isHeld) it.release() }
    if (remainingMs <= 0) return
    wakeLock = power.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "zincintic:study").apply {
      setReferenceCounted(false)
      acquire(remainingMs + 5_000L)
    }
  }

  private fun ongoingNotification(endsAt: Long): Notification =
    NotificationCompat.Builder(this, ONGOING_CHANNEL)
      .setSmallIcon(applicationInfo.icon)
      .setContentTitle("Charging the door")
      .setContentText("Your blocked apps are off until the timer ends.")
      .setWhen(endsAt)
      .setUsesChronometer(true)
      .setChronometerCountDown(true)
      .setOngoing(true)
      .setContentIntent(openGame())
      .build()

  private fun openGame(): PendingIntent = PendingIntent.getActivity(
    this,
    0,
    packageManager.getLaunchIntentForPackage(packageName),
    PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
  )

  private fun notifications() =
    getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager

  private fun createChannels() {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
    notifications().createNotificationChannels(
      listOf(
        NotificationChannel(ONGOING_CHANNEL, "Study timer", NotificationManager.IMPORTANCE_LOW),
        NotificationChannel(DONE_CHANNEL, "Door charged", NotificationManager.IMPORTANCE_HIGH)
      )
    )
  }

  companion object {
    private const val TAG = "FocusBlocker"
    private const val POLL_MS = 500L
    private const val ONGOING_ID = 7001
    private const val DONE_ID = 7002
    private const val ONGOING_CHANNEL = "study_timer"
    private const val DONE_CHANNEL = "door_charged"

    fun start(context: Context) {
      ContextCompat.startForegroundService(context, Intent(context, FocusService::class.java))
    }

    fun stop(context: Context) {
      context.stopService(Intent(context, FocusService::class.java))
    }
  }
}
