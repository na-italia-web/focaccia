# Focaccia

A mobile-first meeting list for [BMLT](https://bmlt.app) servers – work in progress, to become a WordPress plugin.

Made by the web subcommittee of NA Italia. The name keeps to the bread family of BMLT plugins (Bread, Crouton).

## What it does

- Meeting cards instead of a table, readable on a phone without zooming.
- One search box with suggestions (region, area, town, group, format); several choices can be combined.
- "Now" view: meetings in progress or starting soon, today and tomorrow; then "Week" and single days.
- Formats written out in full; Directions and Join buttons; in-person / online / hybrid at a glance.
- Data read from the server's `GetSearchResults` via JSONP, no other dependencies.

## Status

Prototype only: a single HTML page (`prototype/sorgente.html`). `prototype/build.py` fills it with a snapshot from a BMLT server, used as a fallback when the live request fails. Interface strings are still in Italian, collected in one object (`T`).

Next steps:

- WordPress plugin with English base strings and an Italian translation;
- settings for server, service bodies, province codes, report form URL, highlighted formats;
- an optional, off by default, takeover of the `[bmlt_tabs]` shortcode, so a site can switch from Crouton and back without editing its pages.

## License

GPL-2.0-or-later. See `LICENSE`.
