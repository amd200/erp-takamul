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
npm run desktop:dist   # Windows installer (NSIS) -> release/ (max compression: the one to publish)
npm run desktop:dist:fast   # same installer, lighter compression (larger file) -> release/fast/, for local tries
npm run desktop:dist:beta   # installer for the beta channel -> release/beta/ (see Updates and releases)
npm run desktop:dist:nobackend        # installer without the local backend -> release/nobackend/ (see Local backend folder)
npm run desktop:dist:nobackend:fast   # the same, lighter compression -> release/nobackend/fast/
npm run desktop:dist:nobackend:beta   # the same, beta channel -> release/nobackend/beta/
npm run desktop:dir    # no installer, only release/win-unpacked (run "Takamul ERP.exe" from it)
```

## Updates and releases
The installed app updates itself from the GitHub Releases of the public repo `amd200/takamul-erp-releases`. The channel is fixed
when the installer is built, not a user setting:

| Channel | Build | Version | GitHub release | Update file |
| --- | --- | --- | --- | --- |
| `latest` (everyone) | `npm run desktop:dist` | `1.0.5` | normal | `latest.yml` |
| `beta` (chosen customers) | `npm run desktop:dist:beta` | `1.1.0-beta.1` | **Set as a pre-release** | `beta.yml` |

### Release to `latest`
1. Set `version` in `desktop/package.json` (higher than the last normal release).
2. `npm run desktop:dist`.
3. Create a release tagged `v<version>` and upload from `release/`: `Takamul-ERP-Setup-<version>.exe`, its `.exe.blockmap`, and
   `latest.yml`. Publish it as a normal release.

### Release to `beta`
1. Set `version` to `X.Y.Z-beta.N` (with the dot; the build refuses anything else). Keep it ahead of the normal line (see below).
2. `npm run desktop:dist:beta`.
3. Create a release tagged `v<version>` and upload from `release/beta/`: the `.exe`, its `.exe.blockmap`, and `beta.yml`.
   Tick **Set as a pre-release** before publishing. Without the tick, normal users still do not get the beta (the release has
   no `latest.yml`), but their update check fails until it is fixed.

A customer joins the beta by running the beta installer once, over the installed app.

### How the two lines meet
- Normal users never get a pre-release.
- A beta user gets **the first beta or normal release in GitHub's list** (the newest published), and only if its version is
  higher than the installed one. It never downgrades.
- When that is a normal release, the beta user installs the normal build and **leaves the beta channel**: later betas do not reach
  them until the beta installer is run again.
- So keep betas on the next version (`1.1.0-beta.N` while hotfixes are `1.0.x`): a hotfix is lower than the beta and is ignored,
  and beta users move to normal only when `1.1.0` itself is released.
- If a hotfix was published after a beta, beta users who had not taken that beta yet will not see it: publish a new beta.

### Rolling back a bad release
- Publish a **higher** version with the fix (or with the old code). Nobody is downgraded automatically.
- Set the bad release back to draft, so that computers which have not downloaded it yet do not. A computer that already
  downloaded it still installs it when the app closes; only the higher version fixes it.
- To put one computer back, run the older installer by hand (back up first: an older app may not match a newer local database).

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
folder chosen before. On closing, the app asks whether to back up the local database to `Backups` in the parent of its install
folder (`<Takamul>\Backups`), keeping the last `backupKeep` (10) files; "restart and update" backs up without asking.
Turn it off (no question, no backup) with `"backupOnClose": false` in
`%APPDATA%\Takamul ERP\config.json`. `TAKAMUL_ROOT` (env var) sets the Takamul folder by hand; a development run
(`npm run desktop`) without it uses `%APPDATA%\Takamul ERP\Backups`.

## Local backend folder (`local-api`)
Put the published local backend files in `desktop/local-api/` before building the installer. They are installed as they are to
**`<install dir>\resources\local-api`** (by default `<drive>:\Takamul\app\resources\local-api`). Git ignores everything in the
folder except `.gitkeep`; when it is empty or missing the installer is built without it (or build without it on purpose, below).
**The app does not start, stop or
manage the backend**: whoever runs it does that. Only the installer stops and starts it (below).

**The release repo is public.** Anyone can download the installer and read these files, so the folder must contain **no secrets,
keys, connection strings with passwords, licenses or customer data** (use a clean publish output, not a copy of a configured
installation). Every release then carries these files, and the build you publish is the one built with the folder as it is.

As a safety net the build always leaves out `appsettings.Local.json*`, `license.jwt`, `logs/`, `uploads/` and
`api-directory.txt` (`electron-builder.yml`). Anything else in the folder is shipped, so check it before publishing.

### Building without the backend
`npm run desktop:dist:nobackend` builds the installer without `local-api`, whatever is in `desktop/local-api` (nothing to move or
delete). It is `electron-builder.yml` minus that one entry (`electron-builder.nobackend.cjs`), with the same app id, version, file
names and update channel, so it is released the same way, from `release/nobackend/` (`latest.yml` or `beta.yml` included).
**Upload the `.exe`, `.blockmap` and `.yml` from one folder only**: both builds use the same file names.

On a computer that has the backend, updating to this build keeps the whole `resources\local-api` folder, `ERP.PL.exe` and the
scripts included: the backend is stopped, the folder is copied aside and back, and it is started again with the installed
`Start-LocalApi.bat`. It cannot keep running during the update, because the install folder is removed. A computer without the
backend does not get one.

**Do not publish it as the same version as a with-backend build**, and remember that customers who should receive a newer backend
do not get it from this build. Installers built before this change do not keep `ERP.PL.exe` and the scripts: publish only builds
made with the current `installer.nsh`.

### Stop and start around an update
The installer runs two scripts from the backend folder, `local-api\امر التشغيل\`:

| When | Script |
| --- | --- |
| Installing over an existing copy (update or reinstall), before any file is replaced | the **installed** `Stop-LocalApi.bat` |
| After such an install, when the installed copy had a `Start-LocalApi.bat` | the **new** `Start-LocalApi.bat` |
| Uninstalling by hand | `Stop-LocalApi.bat` |

- A first install does **not** start the backend (it may still need to be set up). The same goes for the first update that
  brings the backend to a computer that did not have it.
- A missing script is skipped. A script that fails does not fail the installer.
- Both run hidden, from their own folder, with no input (`pause` returns at once). Stop is waited for, up to 60 seconds; its
  output is discarded. Start is not waited for.
- The installer is not elevated: a script that needs admin rights (stopping a Windows service, for example) will not work as it is.
- After Stop the installer waits for the installed `ERP.PL.exe` and its `Start-LocalApi.ps1` PowerShell to end; after 10 seconds it
  ends them by force, and it gives up after 30. A backend that runs from another folder is not touched.
- Anything still running from the install folder is then force-closed by the installer (electron-builder's own behaviour).
- If the update is given up by the installer's own checks (below), it starts the backend again. If it is cancelled or fails any
  other way, run `Start-LocalApi.bat` by hand.

### A file that is still open
The old version's uninstaller moves every installed file away and gives up with *"Failed to uninstall old application files: 2"*
when one is held open (a log held by a backend that was not stopped is enough). The installer therefore looks for such a file
before anything is removed:

- If an `ERP.PL.exe` that it cannot end is running (started as administrator), it asks to close it with one admin (UAC) prompt.
- Otherwise, or if that is refused, it names the file and offers Retry or Cancel. Cancel changes nothing and starts the backend
  again.
- A silent update (auto-update) gives up without a message and is tried again later.

This works for the first update from an older build too, because the new installer runs these steps before the old uninstaller.

### The backend's files are kept across an update
An update removes the whole install folder, so the installer copies the installed `resources\local-api` aside after Stop and
before anything is removed, and copies it back after the new files are in place, before Start.

**Only `ERP.PL.exe` and the `امر التشغيل` scripts come from the new build** (when it ships them). Every other file that the computer already has is put
back as it was (settings, license, attachments, and also any DLL, `wwwroot` file or `appsettings.json`). Files that exist only in
the new build are added.

- So **the backend must be published as a single-file `ERP.PL.exe`**. In a normal publish the code is in `ERP.PL.dll` and the
  other DLLs, and an update would keep the old ones: the backend would not be updated at all.
- A new setting in `appsettings.json` does not reach existing computers: the backend needs a default for it.
- The copy is in `%LOCALAPPDATA%\Takamul ERP update backup` (usually on `C:`, which needs room for it) and is deleted after it
  was copied back. If an update fails midway it stays there, and the next install uses it. Do not delete it before that.
- If the files cannot all be copied (one is locked, or the disk is full), **the update is cancelled and nothing changes**. A
  silent update shows no message; it is tried again later.
- **Not kept:** on uninstall, and with "install for all users" (the installer skips the copy there: keep the default per-user
  install).
- A build with an empty or missing `desktop/local-api` behaves like `desktop:dist:nobackend`: the installed backend is kept as it is.
