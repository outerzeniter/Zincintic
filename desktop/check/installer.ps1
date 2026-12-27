# Installs, opens and removes the timer on a real Windows, clicking through it the way a player would.
# Usage: check/installer.ps1 <the installer>
param([string]$Setup)
$ErrorActionPreference = 'Stop'

Add-Type -AssemblyName System.Windows.Forms, System.Drawing
Add-Type 'using System; using System.Runtime.InteropServices; public class Mouse {
  [DllImport("user32.dll")] public static extern bool SetCursorPos(int x, int y);
  [DllImport("user32.dll")] public static extern void mouse_event(uint f, uint x, uint y, uint d, UIntPtr e); }'
$screen = [System.Windows.Forms.Screen]::PrimaryScreen.Bounds
$name = 'Zincintic Timer'

function Save-Screen($file) {
  $picture = New-Object System.Drawing.Bitmap $screen.Width, $screen.Height
  [System.Drawing.Graphics]::FromImage($picture).CopyFromScreen(0, 0, 0, 0, $picture.Size)
  $picture.Save("$PWD/screenshots/$file.png")
}

# The window is in the middle of the screen, and its button is at the same place on every page.
function Click-Button($picture) {
  [Mouse]::SetCursorPos($screen.Width / 2 + 27, $screen.Height / 2 + 105) | Out-Null
  Start-Sleep 1
  Save-Screen $picture
  [Mouse]::mouse_event(2, 0, 0, 0, [UIntPtr]::Zero)
  Start-Sleep -Milliseconds 100
  [Mouse]::mouse_event(4, 0, 0, 0, [UIntPtr]::Zero)
}

function Wait-For($what, $seconds, [scriptblock]$check) {
  $end = (Get-Date).AddSeconds($seconds)
  while (-not (& $check)) {
    if ((Get-Date) -gt $end) { Save-Screen 'installer-failed'; throw "Waited $seconds seconds for: $what" }
    Start-Sleep -Milliseconds 500
  }
}

$find = { Get-ChildItem "$env:LOCALAPPDATA/Programs" -Recurse -Filter "$name.exe" -ErrorAction SilentlyContinue | Select-Object -First 1 }
$isOpen = { Get-Process $name -ErrorAction SilentlyContinue }
$link = { Get-ChildItem "$env:APPDATA/Microsoft/Windows/Start Menu" -Recurse -Filter "$name.lnk" | Select-Object -First 1 }

Start-Process $Setup
Start-Sleep 6
Click-Button 'installer-1-welcome'
Start-Sleep 1
Save-Screen 'installer-2-installing'
Wait-For 'the Start menu link' 90 $link
Start-Sleep 5
Click-Button 'installer-3-done'
Wait-For 'the timer to open' 20 $isOpen
Start-Sleep 5
Save-Screen 'desktop'
$folder = (& $find).DirectoryName
Write-Output "PASS clicking through the installer puts the timer in $folder and opens it"

# Installing a new version while the old one runs has to leave an app that opens.
Start-Process $Setup -ArgumentList '/S' -Wait
Get-Process $name -ErrorAction SilentlyContinue | Stop-Process -Force
Start-Sleep 2
Start-Process (& $link).FullName
Wait-For 'the timer to open from the Start menu' 20 $isOpen
Write-Output 'PASS it opens from the Start menu after installing over a running copy'

Start-Process "$folder/Uninstall $name.exe"
Start-Sleep 6
Click-Button 'installer-4-remove'
Wait-For 'the timer to be removed' 60 { -not (& $find) }
Start-Sleep 3
Click-Button 'installer-5-removed'
Write-Output 'PASS it can be removed while it is open'
