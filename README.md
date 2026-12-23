<p align="center">
  <img src="catalog/brand/planner.svg" width="92" alt="Barnameh logo">
</p>

<h1 align="center">Barnameh</h1>
<p align="center">An offline personal planner for Windows, designed for Persian workflows.</p>
<p align="center">
  <a href="https://github.com/mobinvahedi/Barnameh/releases/latest">Download for Windows</a> ·
  <a href="https://mobinvahedi.github.io/Barnameh/">Interactive demo</a> ·
  <a href="docs/architecture.md">Architecture</a> ·
  <a href="CONTRIBUTING.md">Contributing</a>
</p>

[![Windows build](https://github.com/mobinvahedi/Barnameh/actions/workflows/windows.yml/badge.svg)](https://github.com/mobinvahedi/Barnameh/actions/workflows/windows.yml)
[![Latest release](https://img.shields.io/github/v/release/mobinvahedi/Barnameh)](https://github.com/mobinvahedi/Barnameh/releases/latest)
[![License](https://img.shields.io/badge/license-MIT-2563eb)](LICENSE)

Barnameh brings tasks, project schedules, focus sessions, and habits into a single desktop application. The interface is **Persian only**, with right-to-left navigation, a Jalali calendar, and weeks that begin on Saturday. Planning data stays on your computer. No account or synchronization service is required.

![Today view with a weekly date strip, scheduled tasks, and a focus timer](docs/today.png)

## A typical workflow

1. **Capture work.** Press **N** to create a task or add an undated item to the inbox. Use **Ctrl+K** to find tasks and projects.
2. **Plan the week.** Assign dates, reserve time on the calendar, and review scheduling conflicts. Display Gregorian dates alongside Jalali dates when needed.
3. **Manage projects.** Organize projects by folder and section. Switch between lists, boards, and Gantt charts. Enable financial tracking separately for each project.
4. **Record focus.** Start a Pomodoro session or stopwatch with or without a task. Pause, discard a session, or include overtime.
5. **Review progress.** Compare focus time across periods, track recurring habits, and review progress toward personal goals.

| Weekly schedule | Focus timer |
| --- | --- |
| ![Weekly time blocks](docs/calendar.png) | ![Focus session in dark mode](docs/focus.png) |

<details>
<summary>Productivity insights</summary>

![Personal productivity dashboard](docs/insights.png)

</details>

## Installation

The supported target is **Windows 11 x64** with Microsoft Edge WebView2 Runtime and .NET Framework 4.8. Choose a package from the [latest release](https://github.com/mobinvahedi/Barnameh/releases/latest).

| Package | Instructions |
| --- | --- |
| MSI installer | Run the installer and open Barnameh from the Start menu. |
| Portable ZIP | Extract all files and launch `Barnameh.exe`. |

The binaries are unsigned. Compare the output of `Get-FileHash .\Barnameh-1.0.0-Setup-x64.msi -Algorithm SHA256` with the published checksum file before installation.

### Data and recovery

Both packages use `%LOCALAPPDATA%\Barnameh` under the current Windows account. The portable package also stores its data there. Use the Local Storage control in the top bar to create, schedule, or restore a backup. Keep an independent copy of the database and any linked files. Attachments are stored as paths. See the [security policy](SECURITY.md) for storage limitations.

Closing the window keeps the application in the system tray. To stop it, use the tray menu. Optional task reminders after a normal exit use Windows Task Scheduler. Delivery depends on Windows permissions, the user session, and the executable remaining at the registered path.

## Development

Use Windows x64, Node.js 24 with npm, PowerShell 7, and Google Chrome. The desktop build uses the .NET Framework C# compiler, Windows Installer automation, and MakeCab. The first build downloads a pinned WebView2 SDK package and verifies its SHA-256 digest.

```powershell
git clone https://github.com/mobinvahedi/Barnameh.git
Set-Location Barnameh
npm ci
npm run build
npm test
npm run release
```

- `npm run build` generates the component catalog and embedded desktop interface.
- `npm test` runs the browser and domain tests using synthetic data.
- `npm run release` builds the executable, MSI, portable ZIP, checksums, and interactive website under `release/`.
- `./desktop/build.ps1 -Smoke` builds a Windows test executable in `.qa/windows100/`. Run it twice with the argument `fresh` to exercise persistence in a separate test profile.

See [release notes](CHANGELOG.md), [development priorities](ROADMAP.md), and the [contribution guide](CONTRIBUTING.md).

## License

Created by [Mobinvahedi](https://github.com/mobinvahedi). Distributed under the [MIT License](LICENSE). Third-party software, including the Vazirmatn typeface, retains its [original licenses](THIRD_PARTY_NOTICES.md).
