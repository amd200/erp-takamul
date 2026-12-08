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
  Pop $2
  Pop $1
  Pop $0
!macroend
