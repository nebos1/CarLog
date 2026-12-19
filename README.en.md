<p align="right">
  <a href="./README.md"><kbd>🌐 Български</kbd></a>
</p>

<div align="center">
  <img src="./assets/logo.png" alt="CarLog logo" width="160">
  <h1>CarLog</h1>
  <p><strong>Vehicle and service records, all in one place.</strong></p>
  <p>A desktop app for keeping track of vehicles, service history, and reminders.</p>
</div>

---

## CarLog at a glance

<p align="center">
  <img src="./assets/img-readme/dashboard.png" alt="CarLog dashboard" width="49%">
  <img src="./assets/img-readme/vehicles.png" alt="CarLog vehicle list" width="49%">
  <br>
  <img src="./assets/img-readme/add-vehicle.png" alt="Add a vehicle in CarLog" width="70%">
</p>

## What you can do

- Keep vehicle details and mileage together.
- Record and review service visits, parts, and labour.
- Search vehicles and service history.
- Set date or mileage reminders for upcoming maintenance.
- Export and restore backups from Settings.

## Download

| Platform | Latest release |
| --- | --- |
| Windows x64 | [Installer](https://github.com/nebos1/CarLog/releases/latest/download/CarLog-Windows-x64.exe) |
| macOS | [Apple Silicon](https://github.com/nebos1/CarLog/releases/latest/download/CarLog-macOS-arm64.dmg) · [Intel](https://github.com/nebos1/CarLog/releases/latest/download/CarLog-macOS-x64.dmg) |
| Linux x64 | [AppImage](https://github.com/nebos1/CarLog/releases/latest/download/CarLog-Linux-x64.AppImage) · [Debian / Ubuntu](https://github.com/nebos1/CarLog/releases/latest/download/CarLog-Linux-x64.deb) |

[All releases](https://github.com/nebos1/CarLog/releases) · Node.js and SQLite are included.
Download links activate with the first published release.

### First launch

CarLog installers are not digitally signed. Only proceed if you trust the file
and downloaded it from [CarLog Releases](https://github.com/nebos1/CarLog/releases).

- **[Windows](https://learn.microsoft.com/en-us/windows/apps/package-and-deploy/publish-first-app)** — If SmartScreen says it doesn't recognize the installer, select **More info → Run anyway** if available.
- **[macOS](https://support.apple.com/en-us/102445)** — Move CarLog to **Applications** and open it. If macOS can't verify the developer, go to **System Settings → Privacy & Security → Open Anyway** and confirm.

If the system reports malware or a damaged file, stop. Keep security protections enabled.

Our macOS testing is limited. Please [report issues](https://github.com/nebos1/CarLog/issues/new)
with your macOS version and chip model.

## Run from source

Install [Node.js](https://nodejs.org/) 24 and run

```bash
npm ci
npm start
```

`npm test` uses a temporary database. Pushes to `main` build and test each platform.
Only a pushed tag matching the package version (e.g. `v1.0.0`) publishes a release.

## Your data

CarLog creates its SQLite database locally on first launch. The location
depends on the operating system and user account:

| Operating system | Database path |
| --- | --- |
| Windows | `C:\Users\<username>\AppData\Roaming\carlog\carlog.db` |
| macOS | `/Users/<username>/Library/Application Support/carlog/carlog.db` |
| Linux | `/home/<username>/.config/carlog/carlog.db` by default |

On Linux, a custom `XDG_CONFIG_HOME` changes the database path to
`$XDG_CONFIG_HOME/carlog/carlog.db`. Replace `<username>` with the account name.
Use **Settings → Export backup** to save a separate copy of your data.

## Built with

Electron, JavaScript, HTML, CSS, and SQLite.

CarLog uses Node.js's built-in `node:sqlite` module through Electron. SQLite
is public domain, and no separate SQLite installation is needed.

## License

CarLog uses the [MIT License](./LICENSE). SQLite is
public domain. Electron, Lucide, and other dependencies retain their own
licenses.
