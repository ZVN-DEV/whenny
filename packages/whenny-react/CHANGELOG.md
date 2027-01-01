# whenny-react

## 2.0.0

### Major Changes

- f98b4ca: Add scoped calendars, holidays, signed differences, quarter and interval operations, and smart formatting callbacks. Resolve date arithmetic, natural phrases, business dates and transfer boundaries in the selected zone. Generate editable calendar templates with the same rules and bundle the CLI's MCP implementation. The React hooks use the updated core.

  Check migration behavior before upgrading: impossible ISO dates, non-finite offsets and transfer payloads without an explicit instant now throw. The default timezone setting is `local`; explicit zones now apply to calendar operations. Technical timestamps use numeric offsets, including `+00:00` instead of `Z`. Day counts use calendar dates and precise comparisons use the selected unit's boundaries. Escape literal Q, X and x with square brackets in format strings. Review generated files before updating a customized CLI installation.

### Patch Changes

- Updated dependencies [3d14595]
- Updated dependencies [f98b4ca]
  - whenny@2.0.0
