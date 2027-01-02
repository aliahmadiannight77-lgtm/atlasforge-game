Unicode true
!include "MUI2.nsh"
!include "LogicLib.nsh"
!include "x64.nsh"
Name "AtlasForge Prism"
OutFile "${SETUP_OUTPUT}"
InstallDir "$LOCALAPPDATA\Programs\AtlasForge Prism"
RequestExecutionLevel user
SetCompressor /SOLID zlib
SetDatablockOptimize on
BrandingText "AtlasForge Prism"
Icon "${PRISM_ICON}"
UninstallIcon "${PRISM_ICON}"
VIProductVersion "1.0.4.0"
VIAddVersionKey /LANG=1033 "ProductName" "AtlasForge Prism"
VIAddVersionKey /LANG=1033 "FileDescription" "AtlasForge Prism Desktop Setup"
VIAddVersionKey /LANG=1033 "FileVersion" "1.0.4"
VIAddVersionKey /LANG=1033 "ProductVersion" "1.0.4"
VIAddVersionKey /LANG=1033 "LegalCopyright" "AtlasForge"

!define MUI_ABORTWARNING
!define MUI_FINISHPAGE_RUN "$INSTDIR\AtlasForge Prism.exe"
!define MUI_FINISHPAGE_RUN_TEXT "Launch AtlasForge Prism"
!define MUI_ICON "${PRISM_ICON}"
!define MUI_UNICON "${PRISM_ICON}"
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "English"
Var StageDir
Var OldDir
Function .onInit
  ${IfNot} ${RunningX64}
    MessageBox MB_ICONSTOP "AtlasForge Prism requires 64-bit Windows."
    Abort
  ${EndIf}
  SetShellVarContext current
FunctionEnd

Section "Install"
  SetShellVarContext current
  CreateDirectory "$LOCALAPPDATA\Programs"
  StrCpy $OldDir "$INSTDIR.previous"
  ; Avoid touching directories not recognized as our own installations.
  IfFileExists "$INSTDIR\*.*" 0 checkBackup
    IfFileExists "$INSTDIR\resources\desktop-version.txt" checkBackup 0
    MessageBox MB_ICONSTOP "An unknown folder occupies the installation path. No existing files were changed."
    Abort
  checkBackup:
  IfFileExists "$OldDir\*.*" 0 makeStage
    IfFileExists "$OldDir\resources\desktop-version.txt" makeStage 0
    MessageBox MB_ICONSTOP "An unknown folder occupies the previous-version path. No existing files were changed."
    Abort
  makeStage:
  GetTempFileName $StageDir "$LOCALAPPDATA\Programs"
  Delete "$StageDir"
  CreateDirectory "$StageDir"
  SetOutPath "$StageDir"
  ClearErrors
  File /r "${APP_DIR}/*.*"
  IfErrors 0 +3
    RMDir /r "$StageDir"
    Abort
  ClearErrors
  WriteUninstaller "$StageDir\Uninstall AtlasForge Prism.exe"
  IfErrors 0 +3
    RMDir /r "$StageDir"
    Abort
  SetOutPath "$LOCALAPPDATA\Programs"
  IfFileExists "$INSTDIR\*.*" 0 promote
    ; Keep the most recent previous installation for recovery.
    RMDir /r "$OldDir"
    ClearErrors
    Rename "$INSTDIR" "$OldDir"
    IfErrors 0 promote
      RMDir /r "$StageDir"
      MessageBox MB_ICONSTOP "Close AtlasForge Prism and retry setup. Your installation was not replaced."
      Abort
  promote:
  ClearErrors
  Rename "$StageDir" "$INSTDIR"
  IfErrors 0 installed
    IfFileExists "$OldDir\resources\desktop-version.txt" 0 +2
      Rename "$OldDir" "$INSTDIR"
    RMDir /r "$StageDir"
    MessageBox MB_ICONSTOP "Installation could not be completed. The prior version was retained."
    Abort
  installed:
  SetOutPath "$INSTDIR"
  CreateShortCut "$SMPROGRAMS\AtlasForge Prism.lnk" "$INSTDIR\AtlasForge Prism.exe" "" "$INSTDIR\resources\prism.ico"
  CreateShortCut "$DESKTOP\AtlasForge Prism.lnk" "$INSTDIR\AtlasForge Prism.exe" "" "$INSTDIR\resources\prism.ico"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\AtlasForgePrism" "DisplayName" "AtlasForge Prism"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\AtlasForgePrism" "DisplayVersion" "1.0.4"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\AtlasForgePrism" "Publisher" "AtlasForge"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\AtlasForgePrism" "InstallLocation" "$INSTDIR"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\AtlasForgePrism" "DisplayIcon" "$INSTDIR\resources\prism.ico"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\AtlasForgePrism" "UninstallString" '"$INSTDIR\Uninstall AtlasForge Prism.exe"'
  WriteRegDWORD HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\AtlasForgePrism" "NoModify" 1
  WriteRegDWORD HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\AtlasForgePrism" "NoRepair" 1
SectionEnd
Section "Uninstall"
  SetShellVarContext current
  IfFileExists "$INSTDIR\resources\desktop-version.txt" +3 0
    MessageBox MB_ICONSTOP "This does not appear to be an AtlasForge Prism installation."
    Abort
  ClearErrors
  Delete "$INSTDIR\AtlasForge Prism.exe"
  IfErrors 0 +3
    MessageBox MB_ICONSTOP "Close AtlasForge Prism before uninstalling."
    Abort
  Delete "$SMPROGRAMS\AtlasForge Prism.lnk"
  Delete "$DESKTOP\AtlasForge Prism.lnk"
  DeleteRegKey HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\AtlasForgePrism"
  RMDir /r "$INSTDIR"
  ; Game saves and old recovery install are deliberately preserved.
SectionEnd
