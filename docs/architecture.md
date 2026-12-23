# Architecture

## Application boundary

The Windows Forms host in `desktop/` loads an embedded HTML document into WebView2. The React interface is bundled by esbuild with Kashi UI components, local fonts, icons, and styles. No local HTTP server is required.

The desktop and browser builds share the same interface. The browser catalog uses sample records. The website injects a temporary demo bridge into a sandboxed preview. Native functionality such as system notifications and durable storage requires the Windows host.

## Persistence

The interface serializes a versioned state snapshot through `desktop/storage.js`. The bridge queues changes, waits for a save acknowledgement, and requests a flush during normal exit. `Host.cs` routes messages to the desktop services. `Database.cs` writes to Windows SQLite and retains the preceding snapshot inside a transaction.

The snapshot schema version is independent of the public release number. Validate incoming records and test backup restoration whenever changing the schema. Project references use array positions. Removing a project requires remapping task, focus, and saved-view references together. See `catalog/recycle.js` and `desktop/test-recycle.mjs`.

## Domain modules

| Module | Responsibility |
| --- | --- |
| `catalog/calendar.js` | Time blocks, calendar dates, and reminders |
| `catalog/planning.js` | Dependencies and scheduling constraints |
| `catalog/cycles.js` | Focus timers and session transitions |
| `catalog/habits.js` | Daily records and goal progress |
| `catalog/analytics.js` | Reporting windows and comparisons |
| `desktop/Reminder.cs` | Optional scheduling after normal exit |

## Verification

Run the browser suite against the generated HTML, then run the native smoke build with an isolated profile. Regenerate documentation screenshots with `node scripts/screenshots.cjs` after building the interface. The script uses a fixed date and synthetic records.
