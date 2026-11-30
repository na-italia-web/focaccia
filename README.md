# Focaccia

A mobile-first meeting list for [BMLT](https://bmlt.app) servers, as a WordPress plugin.

Made by the web subcommittee of NA Italia. The name keeps to the bread family of BMLT plugins (Bread, Crouton).

## What it does

- Meeting cards instead of a table, readable on a phone without zooming.
- One search box with suggestions (region, area, town, group, format); several choices can be combined.
- "Now" view: meetings in progress or starting soon, today and tomorrow; then "Week" and single days.
- Formats written out in full; Directions and Join buttons; in-person / online / hybrid at a glance.
- Data read from the server's `GetSearchResults` via JSONP, no other dependencies.

## Install

WordPress plugin. Download the repository as a zip (or `git archive`), upload it in Plugins → Add New → Upload, activate, then set the BMLT server in Settings → Focaccia and put `[focaccia]` on a page. Attributes and settings are described in `readme.txt`.

Strings are in English with an Italian translation (`languages/`). Settings start from country presets picked from the site language (for Italian: county codes, format keys); they are ordinary settings afterwards.

The optional takeover of Crouton's `[bmlt_tabs]` (off by default) handles `service_body`, `service_body_parent`, `recursive`, `custom_query` and `root_server`, ignores attributes that only change Crouton's look, and hands any other `[bmlt_tabs]` back to Crouton.

## Status

0.1.2 (0.1.0 was the first version). `prototype/` keeps the single-page prototype it came from (not part of the plugin).

Not there yet: map, distance search, a snapshot used when the server does not answer.

## License

GPL-2.0-or-later. See `LICENSE`.
