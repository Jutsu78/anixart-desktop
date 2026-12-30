!ifndef BUILD_UNINSTALLER
  !macro customPageAfterChangeDir
    Var DesktopShortcutDialog
    Var DesktopShortcutLabel
    Var DesktopShortcutCheckbox
    Var CreateDesktopShortcutState

    Page custom DesktopShortcutPageCreate DesktopShortcutPageLeave

    Function DesktopShortcutPageCreate
      ${if} ${isUpdated}
        Abort
      ${endIf}

      !insertmacro MUI_HEADER_TEXT "Installation Options" "Choose shortcut preferences for ${PRODUCT_NAME}."

      nsDialogs::Create 1018
      Pop $DesktopShortcutDialog
      ${If} $DesktopShortcutDialog == error
        Abort
      ${EndIf}

      ${NSD_CreateLabel} 0u 0u 100% 20u "Select additional options before installing ${PRODUCT_NAME}:"
      Pop $DesktopShortcutLabel

      ${NSD_CreateCheckbox} 0u 26u 100% 14u "Create a desktop shortcut"
      Pop $DesktopShortcutCheckbox
      ${NSD_SetState} $DesktopShortcutCheckbox $CreateDesktopShortcutState

      nsDialogs::Show
    FunctionEnd

    Function DesktopShortcutPageLeave
      ${NSD_GetState} $DesktopShortcutCheckbox $CreateDesktopShortcutState
    FunctionEnd
  !macroend

  !macro customInit
    StrCpy $CreateDesktopShortcutState ${BST_CHECKED}
    ${if} ${isUpdated}
      ReadRegStr $R0 SHELL_CONTEXT "${INSTALL_REGISTRY_KEY}" DesktopShortcutCreated
      ${if} $R0 == "0"
        StrCpy $CreateDesktopShortcutState ${BST_UNCHECKED}
      ${endIf}
    ${endIf}
  !macroend

  !macro customInstallMode
    StrCpy $isForceCurrentInstall "1"
  !macroend

  !macro customInstall
    ${if} $CreateDesktopShortcutState == ${BST_CHECKED}
      CreateShortCut "$DESKTOP\${SHORTCUT_NAME}.lnk" "$appExe" "" "$appExe" 0 "" "" "${APP_DESCRIPTION}"
      ClearErrors
      WinShell::SetLnkAUMI "$DESKTOP\${SHORTCUT_NAME}.lnk" "${APP_ID}"
      WriteRegStr SHELL_CONTEXT "${INSTALL_REGISTRY_KEY}" DesktopShortcutCreated "1"
      System::Call 'Shell32::SHChangeNotify(i 0x08000000, i 0, i 0, i 0)'
    ${else}
      WriteRegStr SHELL_CONTEXT "${INSTALL_REGISTRY_KEY}" DesktopShortcutCreated "0"
    ${endIf}
  !macroend
!else
  !macro customUnInstall
    ${ifNot} ${isKeepShortcuts}
      WinShell::UninstShortcut "$DESKTOP\${SHORTCUT_NAME}.lnk"
      Delete "$DESKTOP\${SHORTCUT_NAME}.lnk"
      System::Call 'Shell32::SHChangeNotify(i 0x08000000, i 0, i 0, i 0)'
    ${endIf}
  !macroend
!endif
