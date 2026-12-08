=== Focaccia ===
Contributors: gerardofallani
Tags: bmlt, meetings, narcotics anonymous, meeting list, twelve step
Requires at least: 6.0
Tested up to: 6.8
Requires PHP: 7.4
Stable tag: 0.1.5
License: GPLv2 or later
License URI: https://www.gnu.org/licenses/gpl-2.0.html

Mobile-first meeting list for BMLT servers: cards, one search box with suggestions, a "Now" view.

== Description ==

Focaccia shows the meetings of a BMLT server as cards that read well on a phone.

* One search box with suggestions: region, area, town, group, format. Choices can be combined.
* "Now" view (in progress or starting soon, today and tomorrow), "Week", single days.
* Formats written out in full; Directions and Join buttons; in-person, online and hybrid at a glance.
* Data read live from the server (JSONP), no other dependencies.
* Optional: take over Crouton's [bmlt_tabs] shortcode, so a site can switch and switch back without editing its pages.

Shortcode: `[focaccia]`. Attributes, all optional:

* `services="1,2"` service body IDs (default: Settings → Focaccia)
* `recursive="1"` include child service bodies
* `venue_types="-2"` BMLT venue types (e.g. -2 = not virtual)
* `query="meeting_key=location_province&meeting_key_value=Toscana"` any other GetSearchResults parameters
* `root_server="https://example.org/main_server"`
* `title="…"`, `theme="light|auto"`

== Installation ==

1. Upload the `focaccia` folder to `/wp-content/plugins/` and activate it.
2. Settings → Focaccia: set the BMLT server and, if you like, the report form and the format keys.
3. Put `[focaccia]` on a page.

== Changelog ==

= 0.1.5 =
* The "Hybrid" tag gets its own colour (teal), so it no longer looks like the purple used for online meetings.

= 0.1.4 =
* Meeting details: the venue's own hints (e.g. "second floor") and the meeting notes get two different icons, a door and a speech bubble, so they no longer look like a duplicate.

= 0.1.3 =
* Works the same whether the server holds county names or county codes: searching a county name still finds the meetings in its towns, and suggestions show the name.
* Address: no comma before the county code ("Empoli (FI)").

= 0.1.2 =
* Taking over [bmlt_tabs]: more of Crouton's display-only attributes are ignored (grouping_buttons and others), and venue_types and recurse_service_bodies are read, so fewer pages fall back to Crouton.

= 0.1.1 =
* Hybrid meetings can be found from the search box (suggestion "Hybrid").

= 0.1.0 =
* First version, from the NA Italia prototype.
