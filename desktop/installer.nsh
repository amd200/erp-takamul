; Installs SQL Server 2022 Express LocalDB with the app when it is missing (the Takamul local API needs it).
; The MSI is bundled by electron-builder (extraResources: desktop/installer-assets/SqlLocalDB.msi -> resources\localdb).
; Only the msiexec step asks for admin rights (UAC); the app itself stays a per-user install (perMachine: false).
; It does not create a LocalDB instance or a database (the local API's own setup does), and nothing is removed on uninstall.
; Saved as UTF-8 with a BOM so that NSIS reads the Arabic text.

; Default install folder: <drive>:\Takamul\app on the first local hard drive other than the Windows drive (usually D:)
; whose Takamul folder this user can write to; without one, %LOCALAPPDATA%\Takamul\app. The backups then land in
; <Takamul>\Backups (main.cjs uses the parent of the install folder). The user can still change it on the
; folder page. electron-builder takes the default from InstallLocation, so it is written only when this app has never been
; installed: an update keeps the folder chosen before.
!ifndef BUILD_UNINSTALLER
!include "FileFunc.nsh"
Var TakamulDrive

; ${GetDrives} callback: $9 is the drive ("D:\"). Keeps the first one that is not the Windows drive and is writable.
Function TakamulPickDrive
  Push $R0
  Push $R1
  Push $R2
  StrCpy $R0 $WINDIR 3
  StrCmp $9 $R0 takamul_next
  StrCpy $R1 ""
  IfFileExists "$9Takamul\*.*" takamul_test
    ClearErrors
    CreateDirectory "$9Takamul"
    IfErrors takamul_next
    StrCpy $R1 "created"
  takamul_test:
  ClearErrors
  FileOpen $R2 "$9Takamul\takamul-write-test.tmp" w
  IfErrors takamul_cleanup
  FileClose $R2
  Delete "$9Takamul\takamul-write-test.tmp"
  StrCpy $TakamulDrive $9
  takamul_cleanup:
  ; A folder made only for this test is removed again (the installer makes the real one).
  StrCmp $R1 "created" 0 +2
    RMDir "$9Takamul"
  takamul_next:
  Pop $R2
  Pop $R1
  Pop $R0
  StrCmp $TakamulDrive "" 0 +3
    Push "next"
    Return
  Push "StopGetDrives"
FunctionEnd
!endif

!macro preInit
  !ifndef BUILD_UNINSTALLER
  Push $0
  ReadRegStr $0 HKCU "${INSTALL_REGISTRY_KEY}" InstallLocation
  StrCmp $0 "" 0 takamul_preinit_done
    StrCpy $TakamulDrive ""
    ${GetDrives} "HDD" "TakamulPickDrive"
    StrCmp $TakamulDrive "" 0 takamul_preinit_drive
      WriteRegExpandStr HKCU "${INSTALL_REGISTRY_KEY}" InstallLocation "$LOCALAPPDATA\Takamul\app"
      Goto takamul_preinit_done
    takamul_preinit_drive:
      WriteRegStr HKCU "${INSTALL_REGISTRY_KEY}" InstallLocation "$TakamulDriveTakamul\app"
  takamul_preinit_done:
  Pop $0
  !endif
!macroend

; ---- Local backend (resources\local-api): stopped before files are replaced or removed, started again after an update. ----
; The two scripts come with the backend files and may be missing (empty folder): then nothing happens. A script that fails never
; fails the installer. The app itself still does not manage the backend.
!define TAKAMUL_API_CMDS "resources\local-api\امر التشغيل"

; Defining customCheckAppRunning makes electron-builder skip these two lines of its own, so they are repeated here.
!include "getProcessInfo.nsh"
Var pid
!ifndef BUILD_UNINSTALLER
Var TakamulStartApi
!endif

!ifndef BUILD_UNINSTALLER
; In: a folder. Out: the first file under it that something holds open in a way that stops it from being moved, or "".
; The old version's uninstaller moves every installed file away and gives up with "error 2" on the first such file, so it
; is looked for before. It asks for the same access a move needs (DELETE); only a sharing violation (32) counts.
Function TakamulFindLocked
  Exch $R0
  Push $R1
  Push $R2
  Push $R3
  Push $R4
  Push $R5
  Push $R6
  StrCpy $R3 ""
  FindFirst $R1 $R2 "$R0\*.*"
  takamul_find_loop:
    StrCmp $R2 "" takamul_find_done
    StrCmp $R2 "." takamul_find_next
    StrCmp $R2 ".." takamul_find_next
    StrCpy $R6 "$R0\$R2"
    IfFileExists "$R6\*.*" 0 takamul_find_file
      Push $R6
      Call TakamulFindLocked
      Pop $R3
      StrCmp $R3 "" takamul_find_next takamul_find_done
    takamul_find_file:
    System::Call 'kernel32::CreateFileW(w R6, i 0x10000, i 7, p 0, i 3, i 0, p 0) p.R4 ?e'
    Pop $R5
    StrCmp $R4 "-1" takamul_find_failed
      System::Call 'kernel32::CloseHandle(p R4)'
      Goto takamul_find_next
    takamul_find_failed:
    IntCmp $R5 32 0 takamul_find_next takamul_find_next
      StrCpy $R3 $R6
      Goto takamul_find_done
  takamul_find_next:
    FindNext $R1 $R2
    Goto takamul_find_loop
  takamul_find_done:
  FindClose $R1
  StrCpy $R0 $R3
  Pop $R6
  Pop $R5
  Pop $R4
  Pop $R3
  Pop $R2
  Pop $R1
  Exch $R0
FunctionEnd
!endif

; Runs before electron-builder closes whatever still runs from the install folder (the backend would be killed there).
!macro customCheckAppRunning
  !ifdef BUILD_UNINSTALLER
    ; During an update the new installer has already stopped it.
    ${ifNot} ${isUpdated}
      !insertmacro takamulStopApi
    ${endIf}
  !else
    !insertmacro takamulStopApi
  !endif
  !insertmacro IS_POWERSHELL_AVAILABLE
  !insertmacro _CHECK_APP_RUNNING
  ; The backend is stopped and nothing is removed yet: make sure that nothing holds a file, then copy its files aside.
  !ifndef BUILD_UNINSTALLER
    !insertmacro takamulCheckLocks
    !insertmacro takamulBackupApi
  !endif
!macroend

!macro takamulStopApi
  Push $0
  StrCpy $0 ""
  !ifndef BUILD_UNINSTALLER
    ; The installed copy: its folder can differ from the one chosen now.
    ReadRegStr $0 SHELL_CONTEXT "${INSTALL_REGISTRY_KEY}" InstallLocation
  !endif
  StrCmp $0 "" 0 +2
    StrCpy $0 $INSTDIR
  !ifndef BUILD_UNINSTALLER
    ; A start script already installed means this is an update of a backend: start it again at the end.
    IfFileExists "$0\${TAKAMUL_API_CMDS}\Start-LocalApi.bat" 0 +2
      StrCpy $TakamulStartApi "1"
  !endif
  IfFileExists "$0\${TAKAMUL_API_CMDS}\Stop-LocalApi.bat" 0 takamul_stop_done
    DetailPrint "Stopping the local backend..."
    ; Hidden; no input and no output, so a "pause" does not hang and the 60 seconds are a real limit.
    nsExec::Exec /TIMEOUT=60000 `"$SYSDIR\cmd.exe" /c "cd /d "$0\${TAKAMUL_API_CMDS}" && .\Stop-LocalApi.bat <nul >nul 2>&1"`
    Pop $0
    DetailPrint "Stop-LocalApi.bat: $0"
  takamul_stop_done:
  Pop $0
  !insertmacro takamulWaitApi
!macroend

!define TAKAMUL_POWERSHELL "$SYSDIR\WindowsPowerShell\v1.0\powershell.exe"

; $1 = the installed resources\local-api\ ; handed to the PowerShell commands as an environment variable, so that no
; character of the path has to be quoted.
!macro takamulSetApiDir
  StrCpy $1 ""
  !ifndef BUILD_UNINSTALLER
    ReadRegStr $1 SHELL_CONTEXT "${INSTALL_REGISTRY_KEY}" InstallLocation
  !endif
  StrCmp $1 "" 0 +2
    StrCpy $1 $INSTDIR
  StrCpy $1 "$1\resources\local-api\"
  System::Call 'kernel32::SetEnvironmentVariableW(w "TAKAMUL_DIR", w r1)'
!macroend

; The script returns before the process is gone, and may not stop it at all. Wait for the installed ERP.PL.exe (and the
; PowerShell that runs its Start-LocalApi.ps1) to end; after 10 seconds end them by force, and give up after 30.
; Only processes of the installed folder: a backend that runs from another folder is not touched.
!macro takamulWaitApi
  Push $0
  Push $1
  !insertmacro takamulSetApiDir
  IfFileExists "$1ERP.PL.exe" 0 +3
    nsExec::Exec /TIMEOUT=60000 `"${TAKAMUL_POWERSHELL}" -NoProfile -NonInteractive -Command "$$d = $$env:TAKAMUL_DIR; for ($$i = 0; $$i -lt 30; $$i++) { $$p = @(Get-CimInstance Win32_Process | Where-Object { ($$_.Name -eq 'ERP.PL.exe' -and $$_.ExecutablePath -and $$_.ExecutablePath.StartsWith($$d, 5)) -or ($$_.Name -eq 'powershell.exe' -and $$_.ProcessId -ne $$PID -and $$_.CommandLine -like '*Start-LocalApi.ps1*' -and $$_.CommandLine.IndexOf($$d, 5) -ge 0) }); if ($$p.Count -eq 0) { exit 0 }; if ($$i -ge 10) { $$p | Sort-Object Name -Descending | ForEach-Object { taskkill.exe /f /t /pid $$_.ProcessId | Out-Null } }; Start-Sleep -Seconds 1 }; exit 1"`
    Pop $0
  Pop $1
  Pop $0
!macroend

!ifndef BUILD_UNINSTALLER
; Start the installed backend again when the update is given up after it was stopped.
!macro takamulRestartApi
  StrCmp $TakamulStartApi "1" 0 +5
    Push $0
    ReadRegStr $0 SHELL_CONTEXT "${INSTALL_REGISTRY_KEY}" InstallLocation
    ExecShell "open" "$SYSDIR\cmd.exe" `/c "cd /d "$0\${TAKAMUL_API_CMDS}" && .\Start-LocalApi.bat <nul"` SW_HIDE
    Pop $0
!macroend

; Nothing was removed yet: when a file of the installed copy is held open, say which and stop here, instead of letting the
; old uninstaller fail halfway with "error 2". A silent update (on quit) gives up without a message and is tried again later.
!macro takamulCheckLocks
  Push $0
  Push $1
  Push $2
  takamul_lock_check:
  ReadRegStr $0 SHELL_CONTEXT "${INSTALL_REGISTRY_KEY}" InstallLocation
  StrCmp $0 "" takamul_lock_ok
  Push $0
  Call TakamulFindLocked
  Pop $2
  StrCmp $2 "" takamul_lock_ok
  DetailPrint "File is open: $2"

  ; An ERP.PL.exe that was started as administrator cannot be seen or ended without that right.
  !insertmacro takamulSetApiDir
  nsExec::Exec /TIMEOUT=30000 `"${TAKAMUL_POWERSHELL}" -NoProfile -NonInteractive -Command "if (Get-CimInstance Win32_Process | Where-Object { $$_.Name -eq 'ERP.PL.exe' -and (-not $$_.ExecutablePath -or $$_.ExecutablePath.StartsWith($$env:TAKAMUL_DIR, 5)) }) { exit 3 }"`
  Pop $0
  StrCmp $0 "3" 0 takamul_lock_ask
  MessageBox MB_YESNO|MB_ICONEXCLAMATION "الخادم المحلي (ERP.PL.exe) ما زال يعمل، غالبًا بصلاحية المدير. هل تريد إغلاقه؟ سيطلب Windows الإذن.$\r$\nThe local backend (ERP.PL.exe) is still running, probably as administrator. Close it? Windows will ask for permission." /SD IDNO IDNO takamul_lock_ask
  nsExec::Exec /TIMEOUT=120000 `"${TAKAMUL_POWERSHELL}" -NoProfile -NonInteractive -Command "$$a = @('/f', '/t'); Get-CimInstance Win32_Process | Where-Object { $$_.Name -eq 'ERP.PL.exe' -and (-not $$_.ExecutablePath -or $$_.ExecutablePath.StartsWith($$env:TAKAMUL_DIR, 5)) } | ForEach-Object { $$a += '/pid'; $$a += $$_.ProcessId }; Start-Process taskkill.exe -ArgumentList $$a -Verb RunAs -WindowStyle Hidden -Wait"`
  Pop $0
  Sleep 2000
  ReadRegStr $0 SHELL_CONTEXT "${INSTALL_REGISTRY_KEY}" InstallLocation
  Push $0
  Call TakamulFindLocked
  Pop $2
  StrCmp $2 "" takamul_lock_ok

  takamul_lock_ask:
  MessageBox MB_RETRYCANCEL|MB_ICONEXCLAMATION "لا يمكن التحديث لأن ملفًا من النسخة الحالية ما زال مفتوحًا:$\r$\n$2$\r$\n$\r$\nأغلق البرنامج الذي يستخدمه (أو ERP.PL.exe من Task Manager) ثم أعد المحاولة. لم يتغيّر شيء.$\r$\nA file of the installed version is still open. Close the program that uses it (or ERP.PL.exe in Task Manager), then retry. Nothing was changed." /SD IDCANCEL IDRETRY takamul_lock_retry
  !insertmacro takamulRestartApi
  SetErrorLevel 2
  Quit

  takamul_lock_retry:
  !insertmacro takamulWaitApi
  Goto takamul_lock_check

  takamul_lock_ok:
  Pop $2
  Pop $1
  Pop $0
!macroend

; The old uninstaller failed anyway (replaces electron-builder's own check): the same message, and the backend runs again.
!macro customUnInstallCheck
  IfErrors takamul_uninstall_checked
  IntCmp $R0 0 takamul_uninstall_checked
    !insertmacro takamulRestartApi
    MessageBox MB_OK|MB_ICONEXCLAMATION "$(uninstallFailed): $R0" /SD IDOK
    SetErrorLevel 2
    Quit
  takamul_uninstall_checked:
!macroend
!endif

; ---- The backend's files are kept across an update ----
; The update removes the whole install folder. So the whole installed resources\local-api is copied aside before that, and copied back
; afterwards. ERP.PL.exe and the scripts folder are not copied back when the new build ships its own; a build without the backend
; ships neither, and everything comes back. The copy is outside both the install folder and %TEMP%, and is deleted only after it
; was copied back; one left by a failed install is used by the next.
!define TAKAMUL_API_BACKUP "$LOCALAPPDATA\${PRODUCT_NAME} update backup"
; Put in the installed folder once it is copied: while it is there, that folder is still the original (not replaced).
!define TAKAMUL_API_COPIED "takamul-backed-up.txt"

!macro takamulBackupApi
  Push $0
  Push $1
  Push $2
  ReadRegStr $0 SHELL_CONTEXT "${INSTALL_REGISTRY_KEY}" InstallLocation
  StrCmp $0 "" 0 +2
    StrCpy $0 $INSTDIR
  StrCpy $1 "$0\resources\local-api"
  IfFileExists "$1\*.*" 0 takamul_backup_done
  IfFileExists "${TAKAMUL_API_BACKUP}\complete" 0 takamul_backup_take
  IfFileExists "$1\${TAKAMUL_API_COPIED}" takamul_backup_take
  ; A copy kept from a failed install, and the folder was replaced since: the kept files win, and only the files it does not
  ; have are added (/XC /XN /XO), so that nothing in the folder is lost either.
  nsExec::Exec `"$SYSDIR\robocopy.exe" "$1" "${TAKAMUL_API_BACKUP}\local-api" /E /XC /XN /XO /R:5 /W:2`
  Pop $2
  StrCmp $2 "error" takamul_backup_abort
  IntCmp $2 8 takamul_backup_abort 0 takamul_backup_abort
  ; The program files are the exception: the ones installed now replace the kept ones.
  IfFileExists "$1\ERP.PL.exe" 0 takamul_backup_scripts
  nsExec::Exec `"$SYSDIR\robocopy.exe" "$1" "${TAKAMUL_API_BACKUP}\local-api" ERP.PL.exe /IS /IT /R:5 /W:2`
  Pop $2
  StrCmp $2 "error" takamul_backup_abort
  IntCmp $2 8 takamul_backup_abort 0 takamul_backup_abort
  takamul_backup_scripts:
  IfFileExists "$1\امر التشغيل\*.*" 0 takamul_backup_done
  nsExec::Exec `"$SYSDIR\robocopy.exe" "$1\امر التشغيل" "${TAKAMUL_API_BACKUP}\local-api\امر التشغيل" /E /IS /IT /R:5 /W:2`
  Pop $2
  StrCmp $2 "error" takamul_backup_abort
  IntCmp $2 8 takamul_backup_abort takamul_backup_done takamul_backup_abort

  takamul_backup_take:
  RMDir /r "${TAKAMUL_API_BACKUP}"
  DetailPrint "Backing up the local backend files..."
  nsExec::Exec `"$SYSDIR\robocopy.exe" "$1" "${TAKAMUL_API_BACKUP}\local-api" /E /R:5 /W:2 /XF "$1\${TAKAMUL_API_COPIED}"`
  Pop $2
  ; robocopy: 0-7 is success, 8 and above means something was not copied.
  StrCmp $2 "error" takamul_backup_failed
  IntCmp $2 8 takamul_backup_failed 0 takamul_backup_failed
  ClearErrors
  FileOpen $2 "${TAKAMUL_API_BACKUP}\complete" w
  IfErrors takamul_backup_failed
  FileClose $2
  ClearErrors
  FileOpen $2 "$1\${TAKAMUL_API_COPIED}" w
  IfErrors +2
    FileClose $2
  Goto takamul_backup_done

  ; Going on would delete the only copy: stop here, with nothing removed.
  takamul_backup_failed:
  RMDir /r "${TAKAMUL_API_BACKUP}"
  takamul_backup_abort:
  StrCmp $TakamulStartApi "1" 0 +2
    ExecShell "open" "$SYSDIR\cmd.exe" `/c "cd /d "$0\${TAKAMUL_API_CMDS}" && .\Start-LocalApi.bat <nul"` SW_HIDE
  MessageBox MB_OK|MB_ICONSTOP "تعذّر أخذ نسخة من ملفات الخادم المحلي، فأُلغي التحديث ولم يتغيّر شيء.$\r$\nThe local backend files could not be backed up, so the update was cancelled. Nothing was changed.$\r$\n$\r$\n$1" /SD IDOK
  SetErrorLevel 2
  Quit

  takamul_backup_done:
  Pop $2
  Pop $1
  Pop $0
!macroend

!macro takamulRestoreApi
  Push $0
  Push $1
  IfFileExists "${TAKAMUL_API_BACKUP}\complete" 0 takamul_restore_done
  DetailPrint "Restoring the local backend files..."
  ; What the new build ships stays as shipped (nothing, in a build without the backend).
  StrCpy $1 ""
  IfFileExists "$INSTDIR\resources\local-api\ERP.PL.exe" 0 +2
    StrCpy $1 `/XF "${TAKAMUL_API_BACKUP}\local-api\ERP.PL.exe"`
  IfFileExists "$INSTDIR\${TAKAMUL_API_CMDS}\*.*" 0 +2
    StrCpy $1 `$1 /XD "${TAKAMUL_API_BACKUP}\local-api\امر التشغيل"`
  ; /IS /IT: also overwrite a new file that looks the same (same size and time).
  nsExec::Exec `"$SYSDIR\robocopy.exe" "${TAKAMUL_API_BACKUP}\local-api" "$INSTDIR\resources\local-api" /E /IS /IT /R:5 /W:2 $1`
  Pop $0
  StrCmp $0 "error" takamul_restore_failed
  IntCmp $0 8 takamul_restore_failed 0 takamul_restore_failed
  RMDir /r "${TAKAMUL_API_BACKUP}"
  Goto takamul_restore_done

  takamul_restore_failed:
  ; The copy stays for the next install; the backend is not started on files that are not the customer's.
  StrCpy $TakamulStartApi "0"
  MessageBox MB_OK|MB_ICONEXCLAMATION "تعذّر استرجاع ملفات الخادم المحلي. النسخة محفوظة هنا:$\r$\nThe local backend files could not be restored. They are kept here:$\r$\n$\r$\n${TAKAMUL_API_BACKUP}" /SD IDOK
  takamul_restore_done:
  Pop $1
  Pop $0
!macroend

; ---- "Restart and update" runs this installer with its window (--updated, not silent): only the progress bar is shown. ----
; The install-mode page is answered from the installed copy (the folder page is skipped by electron-builder itself), and the
; finish page is skipped too: the window closes by itself and the app starts again. A normal setup is not changed.
!macro customInstallMode
  ${if} ${isUpdated}
    ${if} $hasPerMachineInstallation == "1"
    ${andIf} $hasPerUserInstallation != "1"
      StrCpy $isForceMachineInstall "1"
    ${else}
      StrCpy $isForceCurrentInstall "1"
    ${endIf}
  ${endIf}
!macroend

; An update installs into the folder it is already in. electron-builder's instFilesPre (not run by a silent setup) would add a
; sub-folder with the app's name to a folder such as <Takamul>\app, so it is kept for a normal setup only.
!macro customPageAfterChangeDir
  !ifdef MUI_PAGE_CUSTOMFUNCTION_PRE
    !undef MUI_PAGE_CUSTOMFUNCTION_PRE
    Function TakamulInstFilesPre
      ${ifNot} ${isUpdated}
        Call instFilesPre
      ${endIf}
    FunctionEnd
    !define MUI_PAGE_CUSTOMFUNCTION_PRE TakamulInstFilesPre
  !endif
!macroend

; Replaces electron-builder's finish page with the same one, plus the skip for updates.
!macro customFinishPage
  Function TakamulRunApp
    StrCpy $1 ""
    ${if} ${isUpdated}
      StrCpy $1 "--updated"
    ${endIf}
    ${StdUtils.ExecShellAsUser} $0 "$launchLink" "open" "$1"
  FunctionEnd

  Function TakamulFinishPre
    ${if} ${isUpdated}
      HideWindow
      ${if} ${isForceRun}
        Call TakamulRunApp
      ${endIf}
      Abort
    ${endIf}
  FunctionEnd

  !define MUI_PAGE_CUSTOMFUNCTION_PRE TakamulFinishPre
  !define MUI_FINISHPAGE_RUN
  !define MUI_FINISHPAGE_RUN_FUNCTION TakamulRunApp
  !insertmacro MUI_PAGE_FINISH
!macroend

!macro customInstall
  Push $0
  Push $1
  Push $2

  ; SQL Server 2022 LocalDB registers itself under "Installed Versions\16.0" (64-bit registry).
  SetRegView 64
  ReadRegStr $0 HKLM "SOFTWARE\Microsoft\Microsoft SQL Server Local DB\Installed Versions\16.0" "InstanceAPIPath"
  SetRegView default
  StrCmp $0 "" 0 takamul_localdb_done

  StrCpy $1 "$INSTDIR\resources\localdb\SqlLocalDB.msi"
  IfFileExists "$1" +3 0
    DetailPrint "SqlLocalDB.msi is not part of this installer: LocalDB was not installed."
    Goto takamul_localdb_done

  StrCpy $2 "$INSTDIR\resources\localdb\install-localdb.log"
  DetailPrint "Installing SQL Server 2022 Express LocalDB (accepting the Microsoft SQL Server LocalDB license terms)..."
  ; msiexec runs elevated (one UAC prompt) and the installer waits for it; its exit code comes back through PowerShell.
  nsExec::ExecToLog `powershell.exe -NoProfile -ExecutionPolicy Bypass -Command "$$p = Start-Process -FilePath msiexec.exe -ArgumentList '/i \"$1\" /qn IACCEPTSQLLOCALDBLICENSETERMS=YES /L*v \"$2\"' -Verb RunAs -Wait -PassThru; exit $$p.ExitCode"`
  Pop $0
  ; 0 = installed, 3010 = installed (restart needed); anything else (including a refused UAC prompt) = not installed.
  StrCmp $0 "0" takamul_localdb_done
  StrCmp $0 "3010" takamul_localdb_done
  DetailPrint "LocalDB was not installed (exit code $0). Log: $2"
  MessageBox MB_OK|MB_ICONEXCLAMATION "تعذّر تثبيت SQL Server LocalDB (الرمز $0). سيكتمل تثبيت البرنامج، ويمكن تثبيت LocalDB لاحقًا.$\r$\nSQL Server LocalDB could not be installed (code $0). The app will still be installed.$\r$\n$\r$\n$2" /SD IDOK

  takamul_localdb_done:

  !insertmacro takamulRestoreApi

  ; Start the backend again after an update only (not on a first install: it may still need to be set up).
  ; Not waited for: the script may keep running with the backend.
  StrCmp $TakamulStartApi "1" 0 takamul_start_done
  IfFileExists "$INSTDIR\${TAKAMUL_API_CMDS}\Start-LocalApi.bat" 0 takamul_start_done
    ExecShell "open" "$SYSDIR\cmd.exe" `/c "cd /d "$INSTDIR\${TAKAMUL_API_CMDS}" && .\Start-LocalApi.bat <nul"` SW_HIDE
  takamul_start_done:
  Pop $2
  Pop $1
  Pop $0
!macroend
