# Installer assets (not in git)

Put Microsoft's **SQL Server 2022 Express LocalDB** setup here as `SqlLocalDB.msi` before `npm run desktop:dist`.
The installer (`../installer.nsh`) installs it silently, with one admin (UAC) prompt, only when LocalDB 2022 is not
already installed. Without the file the app is still built and installed, just without LocalDB.

Getting the file: run Microsoft's SQL Server 2022 Express installer (SQL2022-SSEI-Expr.exe), choose "Download Media",
then "LocalDB"; it saves `SqlLocalDB.msi`. Check it is signed by Microsoft before using it:

```powershell
Get-AuthenticodeSignature .\SqlLocalDB.msi | Format-List Status, SignerCertificate
```
