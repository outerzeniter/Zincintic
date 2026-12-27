; The installer in the style of the game: a window without a title bar, cut into a jagged shape.
; Its pictures and sizes come from installer/draw.ts. electron-builder adds this file to its own script, and
; https://www.electron.build/nsis#custom-nsis-script says when each of these macros is used.

!include "${BUILD_RESOURCES_DIR}\drawn\window.nsh"

; Colors, as red-green-blue in SetCtlColors and as blue-green-red in Windows itself.
!define BACKGROUND 050A06
!define BAR_COLOR 0x2DE0C5
!define BAR_BACKGROUND 0x0D1A0A

!define LETTERS_MS 90
; Of this many steps, the last few glitch.
!define LETTERS_STEPS 26
!define GO_ON 1

AutoCloseWindow true
!ifdef BUILD_UNINSTALLER
  !define UN "un."
  !define MUI_CUSTOMFUNCTION_UNGUIINIT un.styleWindow
!else
  !define UN ""
  !define MUI_CUSTOMFUNCTION_GUIINIT styleWindow
!endif

Var letters
Var lettersStep
Var button
Var buttonOff
Var buttonOn
Var closing
Var closeOff
Var closeOn
Var lit

; Everything that needs macros from files that are added later.
!macro functions
  Function ${UN}styleWindow
    ; No title bar or borders.
    System::Call 'user32::GetWindowLong(p $HWNDPARENT, i -16) i .r0'
    IntOp $0 $0 & 0xFF37FFFF
    System::Call 'user32::SetWindowLong(p $HWNDPARENT, i -16, i r0)'
    System::Call 'user32::GetWindowLong(p $HWNDPARENT, i -20) i .r0'
    IntOp $0 $0 & 0xFFFFFCFE
    System::Call 'user32::SetWindowLong(p $HWNDPARENT, i -20, i r0)'
    ; In the middle of the screen.
    System::Call 'user32::GetSystemMetrics(i 0) i .r0'
    System::Call 'user32::GetSystemMetrics(i 1) i .r1'
    IntOp $0 $0 - ${WIDTH}
    IntOp $0 $0 / 2
    IntOp $1 $1 - ${HEIGHT}
    IntOp $1 $1 / 2
    System::Call 'user32::SetWindowPos(p $HWNDPARENT, p 0, i r0, i r1, i ${WIDTH}, i ${HEIGHT}, i 0x24)'
    !insertmacro cutWindow
    SetCtlColors $HWNDPARENT "" ${BACKGROUND}
    ; Next, Cancel and Back stay outside of the window, for the Enter and Escape keys.
    !insertmacro putAway 1
    !insertmacro putAway 2
    !insertmacro putAway 3
    !insertmacro putAway 1028
    !insertmacro putAway 1256
    !insertmacro putAway 1034
    !insertmacro putAway 1035
    !insertmacro putAway 1036
    !insertmacro putAway 1037
    !insertmacro putAway 1038
    !insertmacro putAway 1039
    !insertmacro putAway 1045
    !insertmacro putAway 1046
    ; Pages fill the whole window.
    GetDlgItem $0 $HWNDPARENT 1018
    System::Call 'user32::SetWindowPos(p r0, p 0, i 0, i 0, i ${WIDTH}, i ${HEIGHT}, i 0x14)'
    InitPluginsDir
  FunctionEnd

  ; Clicking anything that isn't a button moves the window.
  Function ${UN}dragWindow
    Pop $0
    System::Call 'user32::ReleaseCapture()'
    SendMessage $HWNDPARENT 0xA1 2 0
  FunctionEnd

  Function ${UN}goOn
    Pop $0
    SendMessage $HWNDPARENT 0x408 ${GO_ON} 0
  FunctionEnd

  Function ${UN}closeWindow
    Pop $0
    SendMessage $HWNDPARENT ${WM_CLOSE} 0 0
  FunctionEnd

  ; Glitches the letters, and lights up what the mouse points at.
  Function ${UN}animate
    IntOp $lettersStep $lettersStep + 1
    IntOp $lettersStep $lettersStep % ${LETTERS_STEPS}
    IntOp $1 $lettersStep % 4
    ${If} $lettersStep >= 21
      IntOp $1 $1 + 4
    ${EndIf}
    IntOp $1 $1 * -${LETTERS_HEIGHT}
    System::Call 'user32::SetWindowPos(p $letters, p 0, i 0, i r1, i 0, i 0, i 0x15)'

    System::Call 'user32::GetCursorPos(@ r1)'
    System::Call '*$1(i .r2, i .r3)'
    System::Call 'user32::WindowFromPoint(i r2, i r3) p .r0'
    ${If} $0 <> $lit
      StrCpy $lit $0
      ${If} $lit = $button
        SendMessage $button ${STM_SETIMAGE} ${IMAGE_BITMAP} $buttonOn
      ${Else}
        SendMessage $button ${STM_SETIMAGE} ${IMAGE_BITMAP} $buttonOff
      ${EndIf}
      ${If} $lit = $closing
        SendMessage $closing ${STM_SETIMAGE} ${IMAGE_BITMAP} $closeOn
      ${Else}
        SendMessage $closing ${STM_SETIMAGE} ${IMAGE_BITMAP} $closeOff
      ${EndIf}
    ${EndIf}
  FunctionEnd

  Function ${UN}stopAnimation
    ${NSD_KillTimer} ${UN}animate
  FunctionEnd
!macroend

!macro putAway ID
  GetDlgItem $0 $HWNDPARENT ${ID}
  System::Call 'user32::SetWindowPos(p r0, p 0, i -500, i -500, i 80, i 24, i 0x14)'
!macroend

!macro loadPicture NAME VAR
  File "/oname=$PLUGINSDIR\${NAME}.bmp" "${BUILD_RESOURCES_DIR}\drawn\${NAME}.bmp"
  System::Call 'user32::LoadImage(p 0, t "$PLUGINSDIR\${NAME}.bmp", i 0, i 0, i 0, i 0x10) p .s'
  Pop ${VAR}
!macroend

; A page with a picture, the glitching letters, a button and an X. What comes first lies on top.
!macro styledPage NAME LABEL
  nsDialogs::Create 1018
  Pop $0
  SetCtlColors $0 "" ${BACKGROUND}
  !insertmacro loadPicture ${NAME}-button $buttonOff
  !insertmacro loadPicture ${NAME}-button-on $buttonOn
  !insertmacro loadPicture close $closeOff
  !insertmacro loadPicture close-on $closeOn

  ${NSD_CreateBitmap} ${BUTTON_X} ${BUTTON_Y} ${BUTTON_WIDTH} ${BUTTON_HEIGHT} ""
  Pop $button
  SendMessage $button ${STM_SETIMAGE} ${IMAGE_BITMAP} $buttonOff
  ${NSD_OnClick} $button ${UN}goOn

  ${NSD_CreateBitmap} ${CLOSE_X} ${CLOSE_Y} ${CLOSE_WIDTH} ${CLOSE_HEIGHT} ""
  Pop $closing
  SendMessage $closing ${STM_SETIMAGE} ${IMAGE_BITMAP} $closeOff
  ${NSD_OnClick} $closing ${UN}closeWindow

  ; A window of one frame, with all of the frames behind it.
  nsDialogs::CreateControl STATIC ${DEFAULT_STYLES}|${WS_CLIPCHILDREN} 0 ${LETTERS_X} ${LETTERS_Y} ${LETTERS_WIDTH} ${LETTERS_HEIGHT} ""
  Pop $0
  !insertmacro loadPicture letters $1
  System::Call 'user32::CreateWindowEx(i 0, t "STATIC", t "", i 0x5000000E, i 0, i 0, i ${LETTERS_WIDTH}, i ${LETTERS_HEIGHT}, p r0, p 0, p 0, p 0) p .s'
  Pop $letters
  SendMessage $letters ${STM_SETIMAGE} ${IMAGE_BITMAP} $1

  !insertmacro loadPicture ${NAME} $1
  ${NSD_CreateBitmap} 0 0 ${WIDTH} ${HEIGHT} ""
  Pop $0
  SendMessage $0 ${STM_SETIMAGE} ${IMAGE_BITMAP} $1
  ${NSD_OnClick} $0 ${UN}dragWindow

  ; What screen readers say, and what Enter does.
  GetDlgItem $0 $HWNDPARENT 1
  SendMessage $0 ${WM_SETTEXT} 0 "STR:${LABEL}"
  EnableWindow $0 1
  StrCpy $lit 0
  ${NSD_CreateTimer} ${UN}animate ${LETTERS_MS}
  nsDialogs::Show
!macroend

; The page with the bar, which belongs to NSIS itself.
!macro styledProgress NAME
  FindWindow $0 "#32770" "" $HWNDPARENT
  System::Call 'user32::SetWindowPos(p r0, p 0, i 0, i 0, i ${WIDTH}, i ${HEIGHT}, i 0x14)'
  SetCtlColors $0 "" ${BACKGROUND}
  GetDlgItem $1 $0 1006
  ShowWindow $1 ${SW_HIDE}
  GetDlgItem $1 $0 1016
  ShowWindow $1 ${SW_HIDE}
  GetDlgItem $1 $0 1027
  ShowWindow $1 ${SW_HIDE}

  GetDlgItem $1 $0 1004
  ; Windows only lets a bar without its theme have other colors.
  System::Call 'uxtheme::SetWindowTheme(p r1, w " ", w " ")'
  System::Call 'user32::SetWindowLong(p r1, i -20, i 0)'
  System::Call 'user32::GetWindowLong(p r1, i -16) i .r2'
  IntOp $2 $2 & 0xFF7FFFFF
  System::Call 'user32::SetWindowLong(p r1, i -16, i r2)'
  SendMessage $1 0x409 0 ${BAR_COLOR}
  SendMessage $1 0x2001 0 ${BAR_BACKGROUND}
  System::Call 'user32::SetWindowPos(p r1, p 0, i ${BAR_X}, i ${BAR_Y}, i ${BAR_WIDTH}, i ${BAR_HEIGHT}, i 0x24)'

  !insertmacro loadPicture ${NAME} $2
  System::Call 'user32::CreateWindowEx(i 0, t "STATIC", t "", i 0x5400000E, i 0, i 0, i ${WIDTH}, i ${HEIGHT}, p r0, p 0, p 0, p 0) p .r3'
  SendMessage $3 ${STM_SETIMAGE} ${IMAGE_BITMAP} $2
  System::Call 'user32::SetWindowPos(p r3, p 1, i 0, i 0, i 0, i 0, i 0x13)'
!macroend

; Only ever for the person who runs it, so there is no question about that.
!macro customInstallMode
  StrCpy $isForceCurrentInstall "1"
!macroend

; An older copy that is still open closes by itself. It remembers its code and settings.
!macro customCheckAppRunning
  nsExec::Exec '"$SYSDIR\taskkill.exe" /f /im "${APP_EXECUTABLE_FILENAME}"'
  Pop $0
  ${If} $0 == 0
    Sleep 1000
  ${EndIf}
!macroend

!macro customWelcomePage
  !insertmacro functions
  Function welcomePage
    !insertmacro styledPage welcome "Install"
  FunctionEnd
  Function installingPage
    !insertmacro styledProgress installing
  FunctionEnd
  Function donePage
    !insertmacro styledPage done "Open the timer"
  FunctionEnd
  Function openTimer
    Call stopAnimation
    HideWindow
    ${StdUtils.ExecShellAsUser} $0 "$launchLink" "open" ""
  FunctionEnd
  Page custom welcomePage stopAnimation
!macroend

!macro customPageAfterChangeDir
  !define MUI_PAGE_CUSTOMFUNCTION_SHOW installingPage
!macroend

!macro customFinishPage
  Page custom donePage openTimer
!macroend

!macro customUnWelcomePage
  !insertmacro functions
  Function un.removePage
    !insertmacro styledPage remove "Remove"
  FunctionEnd
  Function un.removingPage
    !insertmacro styledProgress removing
  FunctionEnd
  Function un.removedPage
    !insertmacro styledPage removed "Close"
  FunctionEnd
  Function un.skipPage
    Abort
  FunctionEnd
  UninstPage custom un.removePage un.stopAnimation
  !define MUI_PAGE_CUSTOMFUNCTION_SHOW un.removingPage
!macroend

!macro customUninstallPage
  UninstPage custom un.removedPage un.stopAnimation
  ; The one that comes with NSIS doesn't fit in this window.
  !define MUI_PAGE_CUSTOMFUNCTION_PRE un.skipPage
!macroend
