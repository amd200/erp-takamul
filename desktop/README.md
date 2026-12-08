# Takamul ERP — Desktop (Electron, offline)

The web build is bundled inside the app (no remote URL). The app runs a small local server
(`server.cjs`, `http://127.0.0.1:5301`) that only serves the build. The web app calls the backend (REST + SignalR) directly at `serverUrl`
(`config.json`), so the backend must allow that origin in its CORS rules with credentials (the server's `AllowAll` policy does),
and its refresh-token cookie is `SameSite=None; Secure`, so `serverUrl` should be `https`. A self-signed certificate is accepted for localhost only.
Keep `appPort` fixed: it is the origin the backend sees.

## Run / build (on Windows)
```
npm install
npm run desktop        # build web (mode "desktop") + open in Electron
npm run desktop:dist   # Windows installer (NSIS) -> release/
```

## Server address
Default: `https://localhost:5002` (`desktop/config.json`). After the first launch an editable copy is at
`%APPDATA%\Takamul ERP\config.json` (`serverUrl`, `appPort`); edit it and restart the app.
`TAKAMUL_SERVER_URL` env var overrides both.

## Printing
Same as the web build: QZ Tray. Roll receipts go to the printer chosen in print settings as raw ESC/POS through QZ Tray (installed
and running on the computer, not part of this installer); when QZ Tray is closed or refuses, the normal print dialog opens.
QZ is given the public certificate `qz-production/certificate.pem` (in the web build) and a signature from `POST /api/qz/sign`
on the configured server, so it does not ask "Allow" for each job.

## SQL Server LocalDB in the installer
The installer also installs **SQL Server 2022 Express LocalDB** when it is not installed yet (`installer.nsh`, checked by the
registry key `HKLM\SOFTWARE\Microsoft\Microsoft SQL Server Local DB\Installed Versions\16.0`). It runs
`msiexec /i SqlLocalDB.msi /qn IACCEPTSQLLOCALDBLICENSETERMS=YES /L*v <log>` with one admin (UAC) prompt; the app itself stays a
per-user install. If it fails (or the prompt is refused) a warning is shown and the app is installed anyway; the log is
`resources\localdb\install-localdb.log` in the install folder. It does not create a LocalDB instance or a database, and uninstalling the
app leaves LocalDB and its data alone.
The MSI is not in git: put it in `desktop/installer-assets/SqlLocalDB.msi` before `npm run desktop:dist` (see the README there).
Without it the installer is built without LocalDB.

## Install folder and backups
The installer's default folder is `<drive>:\Takamul\app` on the first local hard drive other than the Windows drive that the
user can write to (usually `D:`), else `%LOCALAPPDATA%\Takamul\app`. It can be changed on the folder page; an update keeps the
folder chosen before. On closing, the app backs up the local database to `Backups` in the parent of its install folder
(`<Takamul>\Backups`), keeping the last `backupKeep` (10) files. Turn it off with `"backupOnClose": false` in
`%APPDATA%\Takamul ERP\config.json`. `TAKAMUL_ROOT` (env var) sets the Takamul folder by hand; a development run
(`npm run desktop`) without it uses `%APPDATA%\Takamul ERP\Backups`.
