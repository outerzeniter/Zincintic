package expo.modules.focusblocker

import android.content.Context

/** The running study session, saved so the service can pick it up again if Android restarts it. */
data class FocusSession(val startedAt: Long, val endsAt: Long, val blocked: Set<String>) {
  companion object {
    private const val PREFS = "focus_blocker"
    private const val STARTED_AT = "startedAt"
    private const val ENDS_AT = "endsAt"
    private const val BLOCKED = "blocked"

    fun load(context: Context): FocusSession? {
      val prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
      val endsAt = prefs.getLong(ENDS_AT, 0L)
      if (endsAt == 0L) return null
      return FocusSession(
        prefs.getLong(STARTED_AT, 0L),
        endsAt,
        prefs.getStringSet(BLOCKED, emptySet())?.toSet() ?: emptySet()
      )
    }

    fun save(context: Context, session: FocusSession) {
      context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit()
        .putLong(STARTED_AT, session.startedAt)
        .putLong(ENDS_AT, session.endsAt)
        .putStringSet(BLOCKED, session.blocked)
        .apply()
    }

    fun clear(context: Context) {
      context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().clear().apply()
    }
  }
}
