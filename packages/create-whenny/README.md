# create-whenny

Copy Whenny’s TypeScript date helpers into your project. You can change how your app counts workdays or labels a timestamp by editing the files you ship.

Use the CLI for editable modules. Use the [`whenny` package](https://www.npmjs.com/package/whenny) for the full library. The CLI also runs an optional local Model Context Protocol (MCP) server.

## Copy the modules you need

From the root of a TypeScript project, start with the core and add a calendar:

```sh
npx create-whenny init --minimal
npx create-whenny add calendar
npx create-whenny list --installed
```

By default, the CLI writes modules to `src/lib/whenny/`, a reference to `src/lib/Whenny-Dates-Agents.md`, and settings to `whenny.config.ts`. It adds dependencies between modules automatically. For example, `add transfer` also installs `timezone`.

Run `npx create-whenny list` to see every module. Use `init` without flags to choose a directory and modules interactively. Both `init --full` and `add all` include hooks that need React.

## Whenny 2.0 preview: set your own calendar

The examples below use the upcoming CLI, not the published 1.0.8 templates. The templates cover a subset of Whenny. Request contexts, billing, and appointment slots belong to the 2.0 package’s `whenny/server` entry point.

Suppose your warehouse ships Tuesday through Saturday and closes on New Year’s Day. Set the rules in `whenny.config.ts`:

```ts
import type { WhennyUserConfig } from './src/lib/whenny/core.js'

const config: WhennyUserConfig = {
  defaultTimezone: 'America/New_York',
  calendar: {
    businessDays: ['tuesday', 'wednesday', 'thursday', 'friday', 'saturday'],
    holidays: ['2027-01-01'],
  },
}

export default config
```

In a file at your project root, import the generated modules. The calendar skips the closure, counts Saturday, and leaves the order date unchanged.

```ts
import { calendar, whenny } from './src/lib/whenny/index.js'

const order = whenny('2026-12-31T17:00:00Z')
const shipment = calendar.nextBusinessDay(order)
console.log(whenny(shipment).xl) // Saturday, January 2nd, 2027
console.log(order.sortable)      // 2026-12-31
```

For an exception, pass a separate `createConfig(...)` result as the final argument to `nextBusinessDay`.

## Compare local edits

Compare a module with the template bundled in the CLI you run:

```sh
npx create-whenny diff calendar
```

In the 2.0 preview, `update all` refreshes installed modules. It asks before replacing a file you changed or one without a saved checksum. Save your edits first. Update the core alongside dependent modules so their imports stay in sync.

## Run the local MCP server

In the 2.0 preview, the CLI bundles its own date tools. You can use them without generating project files. Configure your MCP client to launch `npx create-whenny mcp` over standard input and output. The tools use the bundled library, not your edited templates or project calendar.

## License

MIT
