# create-whenny

CLI for installing Whenny using the shadcn-style approach. Copy code directly into your project for full ownership and customization.

## Usage

### Initialize

Set up Whenny in your project:

```bash
npx create-whenny init
```

This creates:
- `src/lib/whenny/` directory
- `whenny.config.ts` configuration file
- Core utilities and types

### Add Modules

Add specific modules to your project:

```bash
npx create-whenny add relative
npx create-whenny add smart calendar duration
npx create-whenny add all
```

Available modules:
- `relative` - Relative time formatting ("5 minutes ago")
- `smart` - Context-aware formatting
- `compare` - Date comparison utilities
- `duration` - Duration formatting
- `calendar` - Calendar helpers
- `transfer` - Server/browser timezone transfer
- `natural` - Natural language parsing

### List Modules

See all available modules:

```bash
npx create-whenny list
```

### Check for Updates

See what's changed between your local code and the latest version:

```bash
npx create-whenny diff calendar
```

## Why Copy Code?

The shadcn approach has several benefits:

1. **Full Ownership** - The code is yours to modify
2. **AI Friendly** - Your AI assistant can read and edit the code
3. **No Lock-in** - Remove or replace any part freely
4. **Customizable** - Adapt to your exact needs
5. **Visible** - See exactly how dates are formatted

## Project Structure

After running `init --full` in a React project (use `init --minimal` and
`add calendar smart transfer` if you do not use React):

```
whenny.config.ts
src/lib/Whenny-Dates-Agents.md
src/lib/whenny/
  index.ts
  core.ts
  relative.ts
  smart.ts
  compare.ts
  duration.ts
  calendar.ts
  timezone.ts
  transfer.ts
  natural.ts
  constants.ts
  react.ts
```

## Configuration

The CLI creates a `whenny.config.ts` that you can customize:

```typescript
import type { WhennyUserConfig } from './src/lib/whenny/core.js'

const config: WhennyUserConfig = {
  calendar: {
    weekStartsOn: 'monday',
    businessDays: ['tuesday', 'wednesday', 'thursday', 'friday', 'saturday'],
    holidays: ['2027-01-01'],
  },
  relative: {
    justNow: 'just now',
    minutesAgo: (n) => `${n} min ago`,
  },
}

export default config
```

With the calendar module installed, either import a helper by name or use
the namespace. Both read your config. Pass `createConfig(...)` as the final
argument when one calculation needs its own rules.

```typescript
import { calendar, whenny } from './src/lib/whenny/index.js'

const friday = new Date(2026, 1, 6, 12)
whenny(calendar.nextBusinessDay(friday)).xl // Saturday, February 7th, 2026
```

The editable templates are a subset of the npm API. For an older installation,
review `npx create-whenny diff core` before updating. Update the core alongside
calendar, smart, timezone and transfer to keep their imports in sync. Preserve
your customizations and check the default time zone in your configuration:
`'local'` uses the runtime zone; `'UTC'` explicitly uses UTC.

## License

MIT
