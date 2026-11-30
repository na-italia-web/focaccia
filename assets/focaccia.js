/*!
 * Focaccia – mobile-first meeting list for BMLT.
 * GPL-2.0-or-later. https://github.com/na-italia-web/focaccia
 *
 * Every visible string comes from PHP (wp_localize_script → focacciaL10n.strings),
 * every site setting from focacciaL10n.settings, every list setting from the
 * container's data-focaccia attribute. Nothing here is specific to one country.
 */
(function () {
	'use strict';

	var L10N = window.focacciaL10n || { strings: {}, settings: {} };
	var T = L10N.strings;
	var S = L10N.settings;

	function norm(s) { return (s || '').toString().normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); }
	function key(s) { return norm(s).replace(/['’\-]/g, ' ').replace(/\s+/g, ' ').trim(); }
	function esc(s) { return (s || '').toString().replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
	function cap(s) { s = s || ''; return s.charAt(0).toLocaleUpperCase() + s.slice(1); }
	function mins(t) { var p = (t || '0:0').split(':').map(Number); return p[0] * 60 + (p[1] || 0); }
	function fill(s, o) { return (s || '').replace(/\{(\w+)\}/g, function (_, k) { return o[k] != null ? o[k] : ''; }); }
	function list(s) { return (s || '').split(',').map(function (x) { return x.trim(); }).filter(Boolean); }

	/* "name = CODE" lines → { normalised name: CODE } */
	function codeMap(text) {
		var m = {};
		(text || '').split(/\r?\n/).forEach(function (line) {
			var i = line.lastIndexOf('=');
			if (i < 1) return;
			var k = key(line.slice(0, i)), v = line.slice(i + 1).trim();
			if (k && v) m[k] = v;
		});
		return m;
	}

	var LOCALE = (S.locale || document.documentElement.lang || 'en').replace('_', '-');
	var TIMEFMT;
	try { TIMEFMT = new Intl.DateTimeFormat(LOCALE, { hour: '2-digit', minute: '2-digit', timeZone: 'UTC' }); } catch (e) { TIMEFMT = null; }
	function fmtTime(m) {
		m = ((m % 1440) + 1440) % 1440;
		if (!TIMEFMT) { return (m < 600 ? '0' : '') + Math.floor(m / 60) + ':' + (m % 60 < 10 ? '0' : '') + (m % 60); }
		return TIMEFMT.format(new Date(Date.UTC(2000, 0, 1, Math.floor(m / 60), m % 60)));
	}

	var PROV = codeMap(S.provinceCodes);
	var CAPO = codeMap(S.capitalTowns);
	var CODES = {};   /* CODE → county name as written in the settings */
	(S.provinceCodes || '').split(/\r?\n/).forEach(function (line) {
		var i = line.lastIndexOf('=');
		if (i < 1) return;
		var n = line.slice(0, i).trim(), c = line.slice(i + 1).trim();
		if (n && c && !CODES[c]) CODES[c] = n;
	});
	function provCode(p) {
		if (!p) return '';
		var t = p.trim();
		if (/^[A-Z]{2,3}$/.test(t) && CODES[t]) return t;   // already a code
		return PROV[key(t)] || '';
	}
	/* County name, whether the server holds the name or the code. */
	function provName(p) {
		if (!p) return '';
		var t = p.trim();
		return (/^[A-Z]{2,3}$/.test(t) && CODES[t]) ? CODES[t] : t;
	}
	/* County code after the town, except in the county's own capital(s). */
	function provLabel(m) {
		var code = provCode(m.location_sub_province);
		if (!code) return '';
		var c = key(m.location_municipality);
		return (PROV[c] === code || CAPO[c] === code) ? '' : code;
	}

	var CLOSED = list(S.closedFormats), OPEN = list(S.openFormats), HIDE = list(S.hiddenFormats), FIRST = list(S.highlightFormats);
	var MIN_CHARS = 3;
	var KIND_ORDER = { region: 0, area: 1, city: 2, group: 3, fmt: 4 };

	function jsonp(url, cbName, done) {
		var s = document.createElement('script'), finished = false;
		window[cbName] = function (data) { finished = true; cleanup(); done(null, data); };
		function cleanup() { try { delete window[cbName]; } catch (e) { window[cbName] = undefined; } if (s.parentNode) s.parentNode.removeChild(s); }
		s.onerror = function () { if (!finished) { finished = true; cleanup(); done(new Error('load')); } };
		setTimeout(function () { if (!finished) { finished = true; window[cbName] = function () {}; if (s.parentNode) s.parentNode.removeChild(s); done(new Error('timeout')); } }, 12000);
		s.src = url + (url.indexOf('?') < 0 ? '?' : '&') + 'callback=' + cbName;
		document.head.appendChild(s);
	}

	var counter = 0;

	function Focaccia(root, cfg) {
		var n = ++counter;
		var P = 'focaccia' + n + '-';
		var server = (cfg.rootServer || '').replace(/\/+$/, '');
		var HYBRID = '#hybrid';   /* pseudo-format: venue_type 3 */
		var MEETINGS = [], FORMATS = {}, INDEX = [], suggItems = [], suggActive = -1;
		var state = { venue: 'all', day: 'now', q: '', picks: [] };
		var kindTxt = { area: T.kArea, region: T.kRegion, city: T.kCity, group: T.kGroup, fmt: T.kFmt };

		function $(name) { return root.querySelector('[data-f="' + name + '"]'); }

		/* ---------- markup ---------- */
		root.innerHTML =
			(cfg.title ? '<h2 class="f-title">' + esc(cfg.title) + '</h2>' : '') +
			'<div class="f-bar">' +
			'<div class="f-seg" role="group" data-f="venue" aria-label="' + esc(T.venueLabel) + '"></div>' +
			'<div class="f-row"><div class="f-combo">' +
			'<input data-f="q" id="' + P + 'q" type="search" autocomplete="off" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="' + P + 'sugg" placeholder="' + esc(T.search) + '" aria-label="' + esc(T.search) + '">' +
			'<ul class="f-sugg" data-f="sugg" id="' + P + 'sugg" role="listbox" hidden></ul>' +
			'</div></div>' +
			'<div class="f-chips" data-f="chips"></div>' +
			'<div class="f-days" role="group" data-f="days" aria-label="' + esc(T.daysLabel) + '"></div>' +
			'</div>' +
			'<div data-f="list" aria-live="polite"><div class="f-empty">' + esc(T.loading) + '</div></div>' +
			'<p class="f-foot" data-f="foot"></p>';

		/* ---------- data ---------- */
		function prep(raw) {
			return raw.filter(function (m) { return String(m.published) !== '0'; }).map(function (m) {
				var f = (m.formats || '').split(',').filter(Boolean);
				var vt = String(m.venue_type);
				var start = mins(m.start_time), dur = mins(m.duration_time || '01:00');
				return Object.assign({}, m, {
					f: f, vt: vt,
					wd: Number(m.weekday_tinyint),
					start: start, end: start + (dur || 60),
					isOnline: vt === '2', isHybrid: vt === '3', isInPerson: vt === '1' || vt === '3',
					hay: norm([m.meeting_name, m.location_municipality, m.location_sub_province, provName(m.location_sub_province), m.location_province, m.location_text, m.location_neighborhood, m.service_body_name]
						.concat(f.map(function (x) { return FORMATS[x] || ''; })).concat(vt === '3' ? [T.hybrid, T.hybridWords] : []).join(' '))
				});
			});
		}
		function todayWd(d) { return d.getDay() + 1; }   // BMLT: 1 = Sunday

		function venueOk(m) {
			if (state.venue === 'inperson' && !m.isInPerson) return false;
			if (state.venue === 'online' && !(m.isOnline || m.isHybrid)) return false;
			return true;
		}
		function pickOk(p, m) {
			if (p.k === 'area') return m.service_body_name === p.v;
			if (p.k === 'region') return m.location_province === p.v;
			if (p.k === 'city') return m.location_municipality === p.v;
			if (p.k === 'group') return m.meeting_name === p.v;
			if (p.k === 'fmt' && p.v === HYBRID) return m.isHybrid;
			if (p.k === 'fmt') return m.f.indexOf(p.v) >= 0;
			return true;
		}
		/* Places: any of them. Formats: all of them. */
		function picksOk(m) {
			var places = state.picks.filter(function (p) { return p.k !== 'fmt'; });
			var fmts = state.picks.filter(function (p) { return p.k === 'fmt'; });
			if (places.length && !places.some(function (p) { return pickOk(p, m); })) return false;
			if (fmts.length && !fmts.every(function (p) { return pickOk(p, m); })) return false;
			return true;
		}
		function filtered() {
			var q = norm(state.q).trim();
			return MEETINGS.filter(function (m) { return venueOk(m) && picksOk(m) && (!q || m.hay.indexOf(q) >= 0); });
		}

		/* ---------- suggestions ---------- */
		function buildIndex() {
			var map = new Map();
			function add(k, v, sub, label, nv) {
				if (!v) return;
				var id = k + '|' + v, e = map.get(id) || { k: k, v: v, label: label || v, sub: sub, n: 0, nv: nv || norm(v) };
				e.n++; map.set(id, e);
			}
			MEETINGS.filter(venueOk).forEach(function (m) {
				add('area', m.service_body_name, '');
				if (!m.isOnline) {
					add('region', m.location_province, '');
					var pn = provName(m.location_sub_province);
					add('city', m.location_municipality, pn && key(pn) !== key(m.location_municipality) ? pn : (m.location_province || ''));
				}
				add('group', m.meeting_name, m.isOnline ? T.onlineWhere : (m.location_municipality || ''));
				m.f.forEach(function (f) { if (FORMATS[f] && HIDE.indexOf(f) < 0) add('fmt', f, '', FORMATS[f], norm(FORMATS[f] + ' ' + f)); });
				if (m.isHybrid) add('fmt', HYBRID, '', T.hybrid, norm(T.hybrid + ' ' + T.hybridWords));
			});
			INDEX = Array.from(map.values());
		}
		function suggest() {
			var ul = $('sugg'), input = $('q'), q = norm(state.q).trim();
			if (q.length < MIN_CHARS) { closeSugg(); return; }
			var chosen = {}; state.picks.forEach(function (p) { chosen[p.k + '|' + p.v] = true; });
			var scored = [];
			INDEX.forEach(function (e) {
				if (chosen[e.k + '|' + e.v]) return;
				var s = -1;
				if (e.nv.indexOf(q) === 0) s = 0;
				else if (e.nv.split(/[\s'’\-]+/).some(function (w) { return w.indexOf(q) === 0; })) s = 1;
				else if (e.nv.indexOf(q) >= 0) s = 2;
				if (s >= 0) scored.push([s, e]);
			});
			scored.sort(function (a, b) { return a[0] - b[0] || KIND_ORDER[a[1].k] - KIND_ORDER[b[1].k] || b[1].n - a[1].n || a[1].label.localeCompare(b[1].label, LOCALE); });
			suggItems = scored.slice(0, 10).map(function (x) { return x[1]; });
			suggActive = suggItems.length ? 0 : -1;
			var html = suggItems.map(function (e, i) {
				var sub = [e.sub, e.n === 1 ? T.nMeet1 : fill(T.nMeetN, { n: e.n })].filter(Boolean).join(' · ');
				return '<li role="option" id="' + P + 's' + i + '" data-i="' + i + '" aria-selected="' + (i === suggActive) + '">' +
					'<span class="f-kind k-' + e.k + '">' + esc(kindTxt[e.k]) + '</span>' +
					'<span><b>' + esc(e.label) + '</b><small>' + esc(sub) + '</small></span></li>';
			}).join('');
			if (!suggItems.length) html = '<li class="f-more">' + esc(T.noHits) + '</li>';
			else if (scored.length > 10) html += '<li class="f-more">' + esc(fill(T.moreHits, { n: scored.length - 10 })) + '</li>';
			ul.innerHTML = html; ul.hidden = false;
			input.setAttribute('aria-expanded', 'true');
			if (suggActive >= 0) input.setAttribute('aria-activedescendant', P + 's' + suggActive); else input.removeAttribute('aria-activedescendant');
		}
		function moveSugg(d) {
			if (!suggItems.length) return;
			suggActive = (suggActive + d + suggItems.length) % suggItems.length;
			$('sugg').querySelectorAll('li[data-i]').forEach(function (li) { li.setAttribute('aria-selected', Number(li.dataset.i) === suggActive); });
			$('q').setAttribute('aria-activedescendant', P + 's' + suggActive);
			var el = document.getElementById(P + 's' + suggActive); if (el) el.scrollIntoView({ block: 'nearest' });
		}
		function closeSugg() {
			var ul = $('sugg'); ul.hidden = true; ul.innerHTML = ''; suggItems = []; suggActive = -1;
			var input = $('q'); input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant');
		}
		function pick(e) {
			if (!e) return;
			state.picks.push({ k: e.k, v: e.v, label: e.label });
			var input = $('q'); input.value = ''; state.q = '';
			closeSugg(); renderChips(); render(); input.focus();
		}
		function unpick(i) { state.picks.splice(i, 1); renderChips(); render(); }
		function renderChips() {
			var box = $('chips');
			box.innerHTML = state.picks.map(function (p, i) {
				return '<span class="f-chip k-' + p.k + '">' + esc(p.label) + '<small>' + esc((kindTxt[p.k] || '').toLocaleLowerCase()) + '</small>' +
					'<button type="button" data-i="' + i + '" aria-label="' + esc(fill(T.removeChip, { x: p.label })) + '">×</button></span>';
			}).join('') + (state.picks.length > 1 ? '<button type="button" class="f-clear">' + esc(T.clearAll) + '</button>' : '');
		}

		/* ---------- list ---------- */
		function render() {
			var now = new Date(), wd = todayWd(now), nowMin = now.getHours() * 60 + now.getMinutes();
			var base = filtered(), html = '', total = 0, shownDays = [];
			function byTime(a, b) { return a.start - b.start || a.meeting_name.localeCompare(b.meeting_name, LOCALE); }
			function ofDay(d) { return base.filter(function (m) { return m.wd === d; }).sort(byTime); }

			if (state.day === 'now') {
				var tomorrow = wd % 7 + 1;
				var today = ofDay(wd).filter(function (m) { return m.end > nowMin; }), tom = ofDay(tomorrow);
				total = today.length + tom.length; shownDays = [wd, tomorrow];
				if (today.length) html += '<div class="f-group">' + esc(T.groupToday + ' · ' + T.days[wd]) + '</div>' + today.map(function (m) { return card(m, nowMin); }).join('');
				if (tom.length) html += '<div class="f-group">' + esc(T.groupTomorrow + ' · ' + T.days[tomorrow]) + '</div>' + tom.map(function (m) { return card(m, null); }).join('');
			} else if (state.day === 'week') {
				for (var i = 0; i < 7; i++) {
					var d = (wd - 1 + i) % 7 + 1, rows = ofDay(d);
					if (!rows.length) continue;
					total += rows.length;
					var label = i === 0 ? T.groupToday + ' · ' + T.days[d] : i === 1 ? T.groupTomorrow + ' · ' + T.days[d] : cap(T.days[d]);
					html += '<div class="f-group">' + esc(label) + ' <span class="f-gn">' + rows.length + '</span></div>' +
						rows.map(function (m) { return card(m, i === 0 ? nowMin : null); }).join('');
				}
				shownDays = [1, 2, 3, 4, 5, 6, 7];
			} else {
				var day = Number(state.day), r = ofDay(day);
				total = r.length; shownDays = [day];
				html = r.map(function (m) { return card(m, day === wd ? nowMin : null); }).join('');
			}

			/* "N more on other days": only while searching, otherwise it would always say "240 more" */
			var more = '';
			if ((state.picks.length || norm(state.q).trim()) && state.day !== 'week') {
				var others = base.filter(function (m) { return shownDays.indexOf(m.wd) < 0; }).length;
				if (others) more = '<div class="f-moredays">' + esc(others === 1 ? T.moreDays1 : fill(T.moreDaysN, { n: others })) +
					' <button type="button" data-act="week">' + esc(T.seeWeek) + '</button></div>';
			}
			$('list').innerHTML = total
				? '<div class="f-count">' + esc(total === 1 ? T.count1 : fill(T.countN, { n: total })) + '</div>' + html + more
				: '<div class="f-empty">' + esc(T.empty) + '</div>' + more;
		}

		function card(m, nowMin) {
			var live = (nowMin != null && m.start <= nowMin && m.end > nowMin) ? '<span class="f-tag live">' + esc(T.live) + '</span>' : '';
			var tags = [];
			if (m.isHybrid) tags.push('<span class="f-tag onl">' + esc(T.hybrid) + '</span>');
			var c = m.f.filter(function (x) { return CLOSED.indexOf(x) >= 0; })[0];
			var o = m.f.filter(function (x) { return OPEN.indexOf(x) >= 0; })[0];
			if (c) tags.push('<span class="f-tag closed">' + esc(FORMATS[c] || T.closed) + '</span>');
			if (o) tags.push('<span class="f-tag open">' + esc(FORMATS[o] || T.open) + '</span>');
			var rest = m.f.filter(function (x) { return CLOSED.indexOf(x) < 0 && OPEN.indexOf(x) < 0 && HIDE.indexOf(x) < 0 && FORMATS[x]; });
			rest.sort(function (a, b) { return (FIRST.indexOf(b) >= 0 ? 1 : 0) - (FIRST.indexOf(a) >= 0 ? 1 : 0); });
			rest.forEach(function (x) { tags.push('<span class="f-tag">' + esc(FORMATS[x]) + '</span>'); });

			var where;
			if (m.isOnline) where = T.onlineWhere;
			else {
				var code = provLabel(m);
				where = [m.location_municipality ? m.location_municipality + (code ? ' (' + code + ')' : '') : '', m.location_province].filter(Boolean).join(' · ') || m.location_text || '';
			}

			var acts = [];
			if (m.isInPerson && m.latitude && m.longitude && Number(m.latitude) !== 0) {
				acts.push('<a class="f-btn dir ghost" href="https://www.google.com/maps/dir/?api=1&amp;destination=' + encodeURIComponent(m.latitude + ',' + m.longitude) + '" target="_blank" rel="noopener">' + esc(T.directions) + '</a>');
			}
			if ((m.isOnline || m.isHybrid) && /^https?:\/\//i.test(m.virtual_meeting_link || '')) {
				acts.push('<a class="f-btn vid ' + (m.isHybrid ? 'ghost' : 'primary') + '" href="' + esc(m.virtual_meeting_link) + '" target="_blank" rel="noopener">' + esc(T.join) + '</a>');
			}

			var id = P + 'd' + esc(m.id_bigint);
			return '<article class="f-card">' +
				'<button type="button" class="f-main" aria-expanded="false" aria-controls="' + id + '">' +
				'<span class="f-time"><b>' + esc(fmtTime(m.start)) + '</b><span>' + esc(fmtTime(m.end)) + '</span></span>' +
				'<span class="f-name">' + esc(m.meeting_name) + '</span>' +
				'<span class="f-morebtn" aria-hidden="true"><span class="f-ico i-chev"></span></span><span class="f-sr">' + esc(T.details) + '</span>' +
				'<span class="f-where' + (m.isOnline ? ' onl' : '') + '">' + esc(where) + '</span>' +
				((live || tags.length) ? '<span class="f-tags">' + live + tags.join('') + '</span>' : '') +
				'</button>' +
				(acts.length ? '<div class="f-actions">' + acts.join('') + '</div>' : '') +
				'<div class="f-details" id="' + id + '">' + details(m) + '</div>' +
				'</article>';
		}

		function details(m) {
			var rows = [];
			function row(ico, label, html, cls) {
				rows.push('<li' + (cls ? ' class="' + cls + '"' : '') + '><span class="f-ico i-' + ico + '" aria-hidden="true"></span><span><span class="f-sr">' + esc(label) + ': </span>' + html + '</span></li>');
			}
			if (m.isInPerson) {
				var county = m.location_sub_province && key(provName(m.location_sub_province)) !== key(m.location_municipality) ? '(' + (provCode(m.location_sub_province) || m.location_sub_province) + ')' : '';
				var addr = [m.location_street, [m.location_postal_code_1, m.location_municipality, county].filter(Boolean).join(' ')].filter(Boolean).join(', ');
				if (addr) row('pin', T.dAddress, esc(addr));
				if (m.location_text) row('home', T.dPlace, esc(m.location_text));
				if (m.location_info) row('info', T.dNotes, esc(m.location_info));
			}
			if ((m.isOnline || m.isHybrid) && /^https?:\/\//i.test(m.virtual_meeting_link || '')) {
				row('vid', T.dOnline, '<a href="' + esc(m.virtual_meeting_link) + '" target="_blank" rel="noopener">' + esc(m.virtual_meeting_link.replace(/^https?:\/\//i, '')) + '</a>' +
					(m.virtual_meeting_additional_info ? ' · ' + esc(m.virtual_meeting_additional_info) : ''));
			}
			if (m.comments) row('info', T.dNotes, esc(m.comments));
			if (m.contact_email_1) row('mail', T.dContact, '<a href="mailto:' + esc(m.contact_email_1) + '">' + esc(m.contact_email_1) + '</a>');
			if (m.service_body_name) row('ppl', T.dArea, esc(m.service_body_name));
			if (S.reportUrl) row('edit', T.report, '<a href="' + esc(S.reportUrl) + '" target="_blank" rel="noopener">' + esc(T.report) + '</a>', 'sep');
			return '<ul>' + rows.join('') + '</ul>';
		}

		/* ---------- controls ---------- */
		function sync() {
			$('venue').querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.k === state.venue); });
			$('days').querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.k === state.day); });
			buildIndex(); render();
		}
		function goWeek() {
			state.day = 'week'; sync();
			var top = root.getBoundingClientRect().top + window.pageYOffset - 10;
			if (top < window.pageYOffset) window.scrollTo({ top: top });
		}
		function buildControls() {
			var v = $('venue');
			[['all', T.all], ['inperson', T.inPerson], ['online', T.online]].forEach(function (x) {
				var b = document.createElement('button'); b.type = 'button'; b.textContent = x[1]; b.dataset.k = x[0];
				b.onclick = function () { state.venue = x[0]; sync(); }; v.appendChild(b);
			});
			var q = $('q');
			q.oninput = function () { state.q = q.value; suggest(); render(); };
			q.onfocus = function () { suggest(); };
			q.onblur = function () { setTimeout(closeSugg, 150); };
			q.onkeydown = function (ev) {
				var open = !$('sugg').hidden;
				if (ev.key === 'ArrowDown' && open) { ev.preventDefault(); moveSugg(1); }
				else if (ev.key === 'ArrowUp' && open) { ev.preventDefault(); moveSugg(-1); }
				else if (ev.key === 'Enter' && open && suggActive >= 0) { ev.preventDefault(); pick(suggItems[suggActive]); }
				else if (ev.key === 'Escape') { closeSugg(); }
				else if (ev.key === 'Backspace' && !q.value && state.picks.length) { unpick(state.picks.length - 1); }
			};
			$('sugg').addEventListener('mousedown', function (ev) {
				var li = ev.target.closest('li[data-i]'); if (!li) return;
				ev.preventDefault(); pick(suggItems[Number(li.dataset.i)]);
			});
			$('chips').addEventListener('click', function (ev) {
				var b = ev.target.closest('button'); if (!b) return;
				if (b.classList.contains('f-clear')) { state.picks = []; renderChips(); render(); }
				else unpick(Number(b.dataset.i));
			});
			$('list').addEventListener('click', function (ev) {
				var w = ev.target.closest('[data-act="week"]'); if (w) { goWeek(); return; }
				var b = ev.target.closest('.f-main'); if (!b) return;
				var c = b.closest('.f-card'), open = !c.classList.contains('open');
				c.classList.toggle('open', open);
				c.querySelectorAll('[aria-expanded]').forEach(function (x) { x.setAttribute('aria-expanded', open); });
			});
			var d = $('days'), wd = todayWd(new Date());
			[['now', T.now], ['week', T.week]].concat([2, 3, 4, 5, 6, 7, 1].map(function (k) { return [String(k), cap(T.daysShort[k])]; })).forEach(function (x) {
				var b = document.createElement('button'); b.type = 'button'; b.dataset.k = x[0];
				b.innerHTML = esc(x[1]) + (Number(x[0]) === wd ? '<small>' + esc(T.today) + '</small>' : '');
				b.onclick = function () { state.day = x[0]; sync(); }; d.appendChild(b);
			});
		}

		function footer() {
			var host = server.replace(/^https?:\/\//i, '').split('/')[0];
			$('foot').innerHTML = esc(fill(T.source, { host: host })) +
				(S.reportUrl ? ' · <a href="' + esc(S.reportUrl) + '" target="_blank" rel="noopener">' + esc(T.report) + '</a>' : '');
		}

		function fail() {
			$('list').innerHTML = '<div class="f-empty">' + esc(T.loadError) + ' <button type="button" class="f-retry">' + esc(T.retry) + '</button></div>';
			$('list').querySelector('.f-retry').onclick = load;
		}

		function load() {
			$('list').innerHTML = '<div class="f-empty">' + esc(T.loading) + '</div>';
			var base = server + '/client_interface/jsonp/?switcher=';
			jsonp(base + 'GetFormats&lang_enum=' + encodeURIComponent(cfg.formatsLang || 'en'), 'focacciaF' + n + '_' + Date.now(), function (err, fmts) {
				FORMATS = {};
				if (!err && Array.isArray(fmts)) fmts.forEach(function (f) { if (f.key_string) FORMATS[f.key_string] = f.name_string || f.key_string; });
				jsonp(base + 'GetSearchResults' + (cfg.query ? '&' + cfg.query : ''), 'focacciaM' + n + '_' + Date.now(), function (err2, data) {
					if (err2 || !Array.isArray(data)) { fail(); return; }
					MEETINGS = prep(data);
					/* Only one kind of meeting in this list (e.g. an online-only page): no switch. */
					var hasIn = MEETINGS.some(function (m) { return m.isInPerson; }), hasOn = MEETINGS.some(function (m) { return m.isOnline || m.isHybrid; });
					$('venue').hidden = !(hasIn && hasOn);
					sync(); footer();
				});
			});
		}

		buildControls();
		if (!server) { $('list').innerHTML = '<div class="f-empty">' + esc(T.noServer) + '</div>'; return; }
		load();
	}

	function boot() {
		document.querySelectorAll('.focaccia[data-focaccia]').forEach(function (el) {
			if (el.dataset.focacciaReady) return;
			el.dataset.focacciaReady = '1';
			var cfg = {};
			try { cfg = JSON.parse(el.getAttribute('data-focaccia')) || {}; } catch (e) { cfg = {}; }
			Focaccia(el, cfg);
		});
	}
	if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
