---
"whenny": major
---

Add `whenny/server` and `whenny.context()` for request-scoped clocks, locales and calendars. Calculate half-open database ranges, open hours, free appointment slots, recurring dates and anchored billing periods. Use `.smartPayload()` or `.smartFeed()` to tell clients when to refresh labels.

On the server, chained `.smart()` now honors the missing-timezone policy just like the standalone function. The default warns and returns ISO. Pass a viewer zone, use a context, or explicitly choose UTC or local time. Built-in labels now use configured language tables when available. See SERVER.md for examples and limits.
