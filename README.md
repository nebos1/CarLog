<details name="carlog-language" open>
<summary><strong>Български</strong></summary>
<a name="user-content-carlog-bg"></a>
<p align="right">
  <a href="#user-content-carlog-en"><img src="./docs/en.svg" alt="English" width="168" height="46"></a>
</p>

<div align="center">
  <img src="./assets/logo.png" alt="Лого на CarLog" width="160">
  <h1>CarLog</h1>
  <p><strong>Автомобили и сервизна история на едно място.</strong></p>
  <p>Настолно приложение за проследяване на обслужвания, ремонти и предстояща поддръжка.</p>
</div>

---

## Как изглежда CarLog

<p align="center">
  <img src="./docs/img-readme-bg/dashboard.png" alt="Табло на CarLog" width="49%">
  <img src="./docs/img-readme-bg/vehicles.png" alt="Списък с автомобили" width="49%">
  <br>
  <img src="./docs/img-readme-bg/add-vehicle.png" alt="Добавяне на автомобил" width="70%">
</p>

## Възможности

- Съхранявай данните и пробега на всеки автомобил.
- Записвай сервизните посещения, използваните части и разходите за труд.
- Търси в списъка с автомобили и в сервизната история.
- Задавай напомняния за поддръжка по дата или пробег.
- Създавай и възстановявай архиви от настройките.

## Изтегляне

| Платформа | Последна версия |
| --- | --- |
| Windows x64 | [Инсталатор](https://github.com/nebos1/CarLog/releases/latest/download/CarLog-Windows-x64.exe) |
| macOS | [Apple Silicon](https://github.com/nebos1/CarLog/releases/latest/download/CarLog-macOS-arm64.dmg) · [Intel](https://github.com/nebos1/CarLog/releases/latest/download/CarLog-macOS-x64.dmg) |
| Linux x64 | [AppImage](https://github.com/nebos1/CarLog/releases/latest/download/CarLog-Linux-x64.AppImage) · [Debian / Ubuntu](https://github.com/nebos1/CarLog/releases/latest/download/CarLog-Linux-x64.deb) |

[Всички версии](https://github.com/nebos1/CarLog/releases) · Node.js и SQLite са включени в приложението.

### Първо стартиране

Инсталаторите на CarLog нямат цифров подпис. Продължи само ако си изтеглил файла от
[официалната страница на CarLog](https://github.com/nebos1/CarLog/releases) и имаш доверие на източника.

- **[Windows](https://learn.microsoft.com/en-us/windows/apps/package-and-deploy/publish-first-app)** — Ако SmartScreen не разпознава инсталатора, избери **More info → Run anyway**, ако тази опция е налична.
- **[macOS](https://support.apple.com/en-us/102445)** — Премести CarLog в **Applications** и го отвори. Ако macOS не може да потвърди разработчика, избери **System Settings → Privacy & Security → Open Anyway** и потвърди.

Ако системата съобщи за зловреден софтуер или повреден файл, спри инсталацията. Остави защитите включени.

Тестовете под macOS са ограничени. При проблем [изпрати сигнал](https://github.com/nebos1/CarLog/issues/new)
с версията на macOS и модела на процесора.

## Стартиране от изходния код

Инсталирай [Node.js](https://nodejs.org/) 24 и изпълни следните команди в папката на проекта.

```bash
npm ci
npm start
```

Командата `npm test` използва временна база данни. При всеки push към `main`
GitHub Actions тества и компилира приложението за трите платформи.
Нова версия се публикува само при push на таг, който съответства на версията в `package.json` (например `v1.0.0`).

## Къде се съхраняват данните

При първото стартиране CarLog създава локална база данни SQLite.
Местоположението ѝ зависи от операционната система и потребителския профил.

| Операционна система | Път до базата данни |
| --- | --- |
| Windows | `C:\Users\<username>\AppData\Roaming\carlog\carlog.db` |
| macOS | `/Users/<username>/Library/Application Support/carlog/carlog.db` |
| Linux | `/home/<username>/.config/carlog/carlog.db` по подразбиране |

Замени `<username>` с потребителското си име. Ако в Linux е зададена променливата
`XDG_CONFIG_HOME`, пътят е `$XDG_CONFIG_HOME/carlog/carlog.db`.

За да запазиш отделно копие на данните си, избери **Настройки → Запази архив**.

## Технологии

Electron, JavaScript, HTML, CSS и SQLite.

CarLog използва вградения в Node.js модул `node:sqlite` чрез Electron.
Не е нужна отделна инсталация на SQLite.

## Лиценз

CarLog се разпространява под [лиценз MIT](./LICENSE). SQLite е обществено достояние.
За Electron, Lucide и останалите зависимости важат съответните им лицензи.

</details>

<details name="carlog-language">
<summary><strong>English</strong></summary>
<a name="user-content-carlog-en"></a>
<p align="right">
  <a href="#user-content-carlog-bg"><img src="./docs/bg.svg" alt="Български" width="168" height="46"></a>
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
  <img src="./docs/img-readme-en/dashboard.png" alt="CarLog dashboard" width="49%">
  <img src="./docs/img-readme-en/vehicles.png" alt="CarLog vehicle list" width="49%">
  <br>
  <img src="./docs/img-readme-en/add-vehicle.png" alt="Add a vehicle in CarLog" width="70%">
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

</details>
