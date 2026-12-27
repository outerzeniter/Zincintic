"""Checks app blocking on a running Android emulator: python3 scripts/check_blocking.py <apk>

Blocks one app, starts a 1-minute session, and checks that the app is covered during the
session and usable again after it, even with the game in the background.
"""

import re
import subprocess
import sys
import time
import xml.etree.ElementTree as ET
from pathlib import Path

GAME = "com.outerzeniter.zincintic"
SHOTS = Path("screenshots")


def adb(*args, check=True):
    result = subprocess.run(["adb", *args], capture_output=True, text=True, timeout=120)
    if check and result.returncode != 0:
        raise RuntimeError(f"adb {' '.join(args)} failed: {result.stdout}{result.stderr}")
    return result.stdout


def shell(command, check=True):
    return adb("shell", command, check=check)


def screenshot(name):
    SHOTS.mkdir(exist_ok=True)
    png = subprocess.run(["adb", "exec-out", "screencap", "-p"], capture_output=True, timeout=60)
    (SHOTS / f"{name}.png").write_bytes(png.stdout)


def fail(message):
    """Prints what is needed to understand a failure from the log alone, then stops."""
    screenshot("failure")
    print("On screen:", shell("dumpsys window displays | grep mCurrentFocus", check=False).strip())
    print("Labels:", [n.get("text") or n.get("content-desc") for n in elements() if
                      n.get("text") or n.get("content-desc")])
    print("Screen reader:", shell("uiautomator dump /sdcard/ui.xml 2>&1", check=False).strip())
    print("Services:", shell(f"dumpsys activity services {GAME}", check=False)[:1500])
    print(adb("logcat", "-d", "-t", "120", "-s", "AndroidRuntime:E", "ReactNativeJS:V",
              "FocusBlocker:V", "ActivityManager:I", "ActivityTaskManager:I", check=False))
    print("Crashes:", crashes())
    raise AssertionError(message)


def crashes():
    """Every crash since the emulator started, in Java, JavaScript or native code, and every time the
    game stopped responding."""
    log = adb("logcat", "-d", "-s", "ActivityManager:E", check=False)
    hangs = [line for line in log.splitlines() if f"ANR in {GAME}" in line]
    return "\n".join([adb("logcat", "-b", "crash", "-d", check=False).strip(), *hangs]).strip()


# In pixels. Less than this in view can't be tapped reliably.
SMALLEST_TARGET = 12


def elements():
    """Every element on screen. Empty when the screen keeps changing and can't be read."""
    shell("rm -f /sdcard/ui.xml; uiautomator dump /sdcard/ui.xml", check=False)
    xml = shell("cat /sdcard/ui.xml", check=False)
    if "<hierarchy" not in xml:
        return []
    return list(ET.fromstring(xml[xml.index("<?xml"):]).iter("node"))


def bounds(text):
    """The visible left, top, right and bottom of the first element with the text, or None."""
    for node in elements():
        if text in node.get("text", "") or text in node.get("content-desc", ""):
            box = tuple(map(int, re.findall(r"-?\d+", node.get("bounds"))))
            # Something just past the edge of a list is listed too, with a height below 0.
            if box[3] - box[1] >= SMALLEST_TARGET:
                return box
    return None


def find(text):
    """The centre of the first element on screen whose label contains the text, or None."""
    box = bounds(text)
    return box and ((box[0] + box[2]) // 2, (box[1] + box[3]) // 2)


def dismiss_launcher_error():
    """Closes the message that the emulator's own home screen is slow. One about the game stays, and fails the check."""
    if find("Pixel Launcher isn't responding"):
        spot = find("Wait")
        if spot:
            shell(f"input tap {spot[0]} {spot[1]}")


def wait_for(text, seconds=30):
    deadline = time.time() + seconds
    while time.time() < deadline:
        spot = find(text)
        if spot:
            return spot
        dismiss_launcher_error()
        time.sleep(1)
    fail(f'"{text}" did not appear within {seconds} seconds')


def wait_for_blocked(expected, seconds=10):
    """Waits until the line with how many apps are blocked says what it should."""
    seen = None
    deadline = time.time() + seconds
    while time.time() < deadline:
        for node in elements():
            seen = re.match(r"(\d+) of (\d+) apps blocked", node.get("text", "")) or seen
        if seen and expected(*map(int, seen.groups())):
            return
        time.sleep(1)
    fail(f"The wrong number of apps is blocked: {seen and seen.group()}")


def tap(text, seconds=30):
    """Taps an element once it has stopped moving: a tap on a gliding list only stops the list."""
    spot = wait_for(text, seconds)
    for _ in range(10):
        time.sleep(0.5)
        latest = wait_for(text, seconds)
        if latest == spot:
            break
        spot = latest
    print(f'Tapping "{text}" at {spot}, bounds {bounds(text)}')
    shell(f"input tap {spot[0]} {spot[1]}")


def scroll_to(text):
    """Scrolls until an element is on screen, and a little further so it isn't cut off at the edge.

    Swipes along the left margin, because a swipe on the time slider moves the slider instead.
    """
    for _ in range(15):
        if find(text):
            shell("input swipe 8 400 8 330 600")
            time.sleep(1)
            if find(text):
                return
        shell("input swipe 8 450 8 250 400")
    fail(f'Could not scroll to "{text}"')


def overlay_visible():
    """Whether the game's overlay window is on screen, whatever app is underneath."""
    windows = shell("dumpsys window windows")
    for block in windows.split("Window #")[1:]:
        if GAME in block and "ty=APPLICATION_OVERLAY" in block:
            return True
    return False


def wait_for_overlay(expected, seconds):
    deadline = time.time() + seconds
    while time.time() < deadline:
        if overlay_visible() == expected:
            return
        time.sleep(0.5)
    fail(f"Overlay visible should be {expected} within {seconds} seconds")


def wait_for_service(expected, seconds):
    deadline = time.time() + seconds
    while time.time() < deadline:
        if ("FocusService" in shell(f"dumpsys activity services {GAME}")) == expected:
            return
        time.sleep(0.5)
    fail(f"Blocker running should be {expected} within {seconds} seconds")


def open_app(package):
    shell(f"monkey -p {package} -c android.intent.category.LAUNCHER 1")


def return_to_game():
    """Opens the game again. Android can drop a launch while another app is still starting, so this
    tries more than once, but a crash is never retried."""
    for attempt in range(1, 4):
        open_app(GAME)
        deadline = time.time() + 15
        while time.time() < deadline:
            if GAME in crashes():
                fail("The game crashed")
            if GAME in shell("dumpsys window displays | grep mCurrentFocus", check=False):
                return
            time.sleep(1)
        print(f"The game did not come to the front on try {attempt}")
    fail("The game could not be opened again")


def main():
    # A slow emulator can show "Pixel Launcher isn't responding" over the game. crashes() still finds
    # it when the game itself hangs.
    shell("settings put global hide_error_dialogs 1")
    adb("install", "-r", sys.argv[1])
    shell(f"appops set {GAME} SYSTEM_ALERT_WINDOW allow")
    shell(f"appops set {GAME} GET_USAGE_STATS allow")
    shell(f"pm grant {GAME} android.permission.POST_NOTIFICATIONS")

    open_app(GAME)
    wait_for("Room 1 is locked", 90)
    screenshot("1-study")

    scroll_to("Choose apps to block")
    tap("Choose apps to block")
    wait_for("Tap apps to select them")
    screenshot("2-apps")
    tap("Block all non-necessary")
    wait_for_blocked(lambda blocked, apps: 0 < blocked < apps)
    screenshot("2-blocked-all")
    tap("Unblock all")
    wait_for_blocked(lambda blocked, apps: blocked == 0)
    # Calendar is on every emulator image and works without an account.
    scroll_to("Calendar, allowed")
    tap("Calendar, allowed")
    tap("Block 1")
    wait_for("Calendar, blocked", 10)
    screenshot("2-choose-apps")
    tap("Done")

    wait_for("Room 1 is locked")
    # From 25 minutes down to 5, the shortest session.
    scroll_to("Study time: less")
    for _ in range(4):
        tap("Study time: less")
    scroll_to("Study for 5 min")
    tap("Study for 5 min")
    # The countdown keeps changing the screen, so look for the running service instead of text.
    wait_for_service(True, 15)
    started = time.time()
    screenshot("3-charging")

    calendar = shell("pm list packages calendar")
    package = next(
        name for name in re.findall(r"package:(\S+)", calendar) if "provider" not in name
    )
    open_app(package)
    wait_for_overlay(True, 10)
    screenshot("4-blocked")
    print("PASS: apps can be selected, and blocked or unblocked together")
    print("PASS: the blocked app is covered during the session")

    shell("input keyevent KEYCODE_HOME")
    wait_for_overlay(False, 10)
    print("PASS: the home screen stays usable")

    open_app(package)
    wait_for_overlay(True, 10)
    wait_for_overlay(False, 5 * 60 + 15 - (time.time() - started))
    print("PASS: the app is free again when the timer ends")
    wait_for_service(False, 5)
    assert "The door is charged" in shell("dumpsys notification --noredact"), "no alert was sent"
    print("PASS: the blocker stopped and sent its alert")

    return_to_game()
    wait_for("Yeah!!", 30)
    screenshot("5-ready")
    tap("Yeah!!")
    wait_for("Scan the enemies")
    screenshot("5-fight")
    print("PASS: the door is open")

    tap("Scan the enemies")
    wait_for("Enemies here")
    screenshot("6-enemies")
    tap("Back to the fight")
    tap("How to play")
    wait_for("The tiles")
    screenshot("6-help")
    tap("Back to the fight")
    # The emulator's screen is short, so the fight has to be scrolled to reach the buttons.
    scroll_to("Step to row")
    # The weapon you start with is a melee one, which gives two free steps.
    for _ in range(2):
        tap("Step to row")
        time.sleep(1)
    wait_for("for 1 charge")
    screenshot("7-stepped")
    print("PASS: you can step across the room")
    scroll_to(", costs ")
    tap(", costs ")
    scroll_to("End turn")
    tap("End turn")
    scroll_to("End turn")
    screenshot("8-next-turn")
    if GAME in crashes():
        fail("The game crashed")
    print("PASS: a card and a turn can be played")

    check_animations()
    if len(sys.argv) > 2:
        check_dev_mode(sys.argv[2])


def check_animations():
    """Everything above ran without animations, so the screen could be read. Now play a turn with them."""
    card = find(", costs ")
    end_turn = find("End turn")
    for scale in ("transition_animation_scale", "animator_duration_scale", "window_animation_scale"):
        shell(f"settings put global {scale} 1")
    time.sleep(3)
    for spot in (card, end_turn):
        if spot:
            shell(f"input tap {spot[0]} {spot[1]}")
        time.sleep(0.3)
        screenshot(f"9-animated-{'card' if spot is card else 'turn'}")
        time.sleep(4)
    for scale in ("transition_animation_scale", "animator_duration_scale", "window_animation_scale"):
        shell(f"settings put global {scale} 0")
    if GAME in crashes():
        fail("The game crashed while animations were playing")
    print("PASS: a turn plays with animations on")


def steps():
    """Where you can step to right now."""
    return sorted(n.get("content-desc") for n in elements() if "Step to row" in n.get("content-desc", ""))


def check_dev_mode(apk):
    adb("install", "-r", apk)
    open_app(f"{GAME}.dev")
    wait_for("Room 1 is locked", 90)
    tap("Dev menu")
    tap("Unlock everything")
    wait_for("99999 cogs")
    screenshot("10-dev-mode")
    # The hardest place to move: big, slick and foggy, so slides end off the screen.
    scroll_to("Coolant Circuit")
    tap("Coolant Circuit")
    scroll_to("Overload")
    tap("Overload")
    scroll_to("Fight here")
    tap("Fight here")
    tap("Yeah!!")
    wait_for("Scan the enemies")
    print("PASS: Dev Mode is a separate app and unlocks everything")

    # The biggest rooms have fog and a view that moves along, so walk a few steps in one.
    scroll_to("Step to row")
    for _ in range(3):
        before = steps()
        tap("Step to row")
        time.sleep(1)
        if steps() == before:
            fail("Tapping a tile did not move you")
    screenshot("11-fog")
    scroll_to("End turn")
    tap("End turn")
    time.sleep(3)
    if GAME in crashes():
        fail("The game crashed in a big room")
    print("PASS: a big room with fog can be played")

    log = adb("logcat", "-d", "-s", "ReactNativeJS:V", check=False)
    if "Could not play a sound" in log or "Could not set up sound" in log:
        fail("A sound could not be played")
    print("PASS: no sound failed")


if __name__ == "__main__":
    main()
