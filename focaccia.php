<?php
/**
 * Plugin Name:       Focaccia
 * Plugin URI:        https://github.com/na-italia-web/focaccia
 * Description:       Mobile-first meeting list for BMLT servers: cards, one search box with suggestions, a "Now" view. Shortcode [focaccia].
 * Version:           0.1.4
 * Requires at least: 6.0
 * Requires PHP:      7.4
 * Author:            NA Italia – Web subcommittee
 * Author URI:        https://www.na-italia.org
 * License:           GPL-2.0-or-later
 * License URI:       https://www.gnu.org/licenses/gpl-2.0.html
 * Text Domain:       focaccia
 * Domain Path:       /languages
 */

defined( 'ABSPATH' ) || exit;

define( 'FOCACCIA_VERSION', '0.1.4' );
define( 'FOCACCIA_FILE', __FILE__ );
define( 'FOCACCIA_DIR', plugin_dir_path( __FILE__ ) );
define( 'FOCACCIA_URL', plugin_dir_url( __FILE__ ) );

require_once FOCACCIA_DIR . 'includes/presets.php';
require_once FOCACCIA_DIR . 'includes/settings.php';

add_action(
	'init',
	function () {
		load_plugin_textdomain( 'focaccia', false, dirname( plugin_basename( FOCACCIA_FILE ) ) . '/languages' );
	}
);

/**
 * Plugin options merged with defaults.
 *
 * @return array
 */
function focaccia_options() {
	$saved = get_option( 'focaccia_options', array() );
	return wp_parse_args( is_array( $saved ) ? $saved : array(), focaccia_default_options() );
}

/**
 * BMLT language code for format names, from the site locale (it_IT → it).
 *
 * @return string
 */
function focaccia_formats_lang() {
	$opt = focaccia_options();
	if ( ! empty( $opt['formats_lang'] ) ) {
		return $opt['formats_lang'];
	}
	$lang = strtolower( substr( determine_locale(), 0, 2 ) );
	return $lang ? $lang : 'en';
}

/**
 * Turns shortcode attributes into the query string appended to GetSearchResults.
 *
 * @param array $a Normalised attributes: services, recursive, venue_types, query.
 * @return string
 */
function focaccia_build_query( $a ) {
	$params = array();
	if ( '' !== trim( (string) $a['query'] ) ) {
		parse_str( ltrim( html_entity_decode( (string) $a['query'] ), '&?' ), $params );
	}
	$services = array_filter( array_map( 'intval', explode( ',', (string) $a['services'] ) ) );
	if ( $services ) {
		$params['services'] = array_values( $services );
	}
	if ( '' !== (string) $a['recursive'] ) {
		$params['recursive'] = in_array( strtolower( (string) $a['recursive'] ), array( '1', 'true', 'yes' ), true ) ? '1' : '0';
	}
	$venue = array_filter( array_map( 'intval', explode( ',', (string) $a['venue_types'] ) ) );
	if ( $venue ) {
		$params['venue_types'] = array_values( $venue );
	}
	// The list builds these itself.
	unset( $params['switcher'], $params['callback'], $params['data_field_key'] );
	return http_build_query( $params, '', '&', PHP_QUERY_RFC3986 );
}

/**
 * Registers assets; they are enqueued only where a list is printed.
 */
add_action(
	'wp_enqueue_scripts',
	function () {
		wp_register_style( 'focaccia', FOCACCIA_URL . 'assets/focaccia.css', array(), FOCACCIA_VERSION );
		wp_register_script( 'focaccia', FOCACCIA_URL . 'assets/focaccia.js', array(), FOCACCIA_VERSION, true );
	}
);

/**
 * Visible strings for the script, all translatable.
 *
 * @return array
 */
function focaccia_strings() {
	global $wp_locale;
	$days  = array( '' );
	$short = array( '' );
	for ( $i = 0; $i < 7; $i++ ) {
		$name    = $wp_locale ? $wp_locale->get_weekday( $i ) : gmdate( 'l', strtotime( "Sunday +$i days" ) );
		$days[]  = $name;
		$short[] = $wp_locale ? $wp_locale->get_weekday_abbrev( $name ) : substr( $name, 0, 3 );
	}
	return array(
		/* translators: label of the in-person / online switch */
		'venueLabel'    => __( 'Type of meeting', 'focaccia' ),
		'daysLabel'     => __( 'Day', 'focaccia' ),
		'all'           => __( 'All', 'focaccia' ),
		'inPerson'      => __( 'In person', 'focaccia' ),
		'online'        => __( 'Online', 'focaccia' ),
		'search'        => __( 'Group, town, format (e.g. hybrid)…', 'focaccia' ),
		'kArea'         => __( 'Area', 'focaccia' ),
		'kRegion'       => __( 'Region', 'focaccia' ),
		'kCity'         => __( 'Town', 'focaccia' ),
		'kGroup'        => __( 'Group', 'focaccia' ),
		'kFmt'          => __( 'Format', 'focaccia' ),
		'nMeet1'        => __( '1 meeting', 'focaccia' ),
		/* translators: {n} is a number, keep the braces */
		'nMeetN'        => __( '{n} meetings', 'focaccia' ),
		/* translators: {n} is a number, keep the braces */
		'moreHits'      => __( 'and {n} more: keep typing', 'focaccia' ),
		'noHits'        => __( 'No results', 'focaccia' ),
		/* translators: {x} is what was chosen, keep the braces */
		'removeChip'    => __( 'Remove {x}', 'focaccia' ),
		'clearAll'      => __( 'Remove all', 'focaccia' ),
		'now'           => __( 'Now', 'focaccia' ),
		'week'          => __( 'Week', 'focaccia' ),
		'today'         => __( 'today', 'focaccia' ),
		'moreDays1'     => __( 'One more meeting with these filters on other days.', 'focaccia' ),
		/* translators: {n} is a number, keep the braces */
		'moreDaysN'     => __( '{n} more meetings with these filters on other days.', 'focaccia' ),
		'seeWeek'       => __( 'See the week', 'focaccia' ),
		'days'          => $days,
		'daysShort'     => $short,
		'groupToday'    => __( 'Today', 'focaccia' ),
		'groupTomorrow' => __( 'Tomorrow', 'focaccia' ),
		'count1'        => __( '1 meeting', 'focaccia' ),
		/* translators: {n} is a number, keep the braces */
		'countN'        => __( '{n} meetings', 'focaccia' ),
		'empty'         => __( 'No meetings with these filters.', 'focaccia' ),
		'live'          => __( 'in progress', 'focaccia' ),
		'directions'    => __( 'Directions', 'focaccia' ),
		'join'          => __( 'Join', 'focaccia' ),
		'details'       => __( 'Details', 'focaccia' ),
		'hybrid'        => __( 'Hybrid', 'focaccia' ),
		/* translators: words that find hybrid meetings in the search box, space separated. */
		'hybridWords'   => __( 'hybrid hybrids', 'focaccia' ),
		'onlineWhere'   => __( 'Online', 'focaccia' ),
		'closed'        => __( 'Closed', 'focaccia' ),
		'open'          => __( 'Open', 'focaccia' ),
		'dAddress'      => __( 'Address', 'focaccia' ),
		'dPlace'        => __( 'Location', 'focaccia' ),
		/* translators: screen-reader label of the venue's own hints, e.g. "second floor" */
		'dRoom'         => __( 'Finding the room', 'focaccia' ),
		'dNotes'        => __( 'Notes', 'focaccia' ),
		'dOnline'       => __( 'Link', 'focaccia' ),
		'dContact'      => __( 'Contact', 'focaccia' ),
		'dArea'         => __( 'Service body', 'focaccia' ),
		'report'        => __( 'Report an update', 'focaccia' ),
		/* translators: {host} is the BMLT server name, keep the braces */
		'source'        => __( 'Data: BMLT server {host}', 'focaccia' ),
		'loading'       => __( 'Loading meetings…', 'focaccia' ),
		'loadError'     => __( 'The meeting list could not be loaded.', 'focaccia' ),
		'retry'         => __( 'Try again', 'focaccia' ),
		'noServer'      => __( 'No BMLT server set: see Settings → Focaccia.', 'focaccia' ),
	);
}

/**
 * Prints one list. Shared by [focaccia] and, when enabled, [bmlt_tabs].
 *
 * @param array $a Normalised attributes.
 * @return string
 */
function focaccia_render( $a ) {
	$opt = focaccia_options();

	wp_enqueue_style( 'focaccia' );
	wp_enqueue_script( 'focaccia' );
	static $localized = false;
	if ( ! $localized ) {
		wp_localize_script(
			'focaccia',
			'focacciaL10n',
			array(
				'strings'  => focaccia_strings(),
				'settings' => array(
					'locale'          => str_replace( '_', '-', determine_locale() ),
					'reportUrl'       => esc_url_raw( $opt['report_url'] ),
					'closedFormats'   => $opt['closed_formats'],
					'openFormats'     => $opt['open_formats'],
					'hiddenFormats'   => $opt['hidden_formats'],
					'highlightFormats' => $opt['highlight_formats'],
					'provinceCodes'   => $opt['province_codes'],
					'capitalTowns'    => $opt['capital_towns'],
				),
			)
		);
		$localized = true;
	}

	$root = '' !== trim( (string) $a['root_server'] ) ? $a['root_server'] : $opt['root_server'];
	$cfg  = array(
		'rootServer'  => esc_url_raw( untrailingslashit( (string) $root ) ),
		'query'       => focaccia_build_query( $a ),
		'formatsLang' => focaccia_formats_lang(),
		'title'       => sanitize_text_field( (string) $a['title'] ),
	);
	$theme = in_array( $a['theme'], array( 'light', 'auto' ), true ) ? $a['theme'] : $opt['theme'];

	return sprintf(
		'<div class="focaccia" data-theme="%1$s" data-focaccia="%2$s"><noscript>%3$s</noscript></div>',
		esc_attr( $theme ),
		esc_attr( wp_json_encode( $cfg ) ),
		esc_html__( 'The meeting list needs JavaScript.', 'focaccia' )
	);
}

/**
 * [focaccia services="1" recursive="1" venue_types="-2" query="meeting_key=location_province&meeting_key_value=Toscana" root_server="" title="" theme=""]
 */
add_shortcode(
	'focaccia',
	function ( $atts ) {
		$opt = focaccia_options();
		$a   = shortcode_atts(
			array(
				'root_server' => '',
				'services'    => $opt['services'],
				'recursive'   => $opt['recursive'] ? '1' : '0',
				'venue_types' => '',
				'query'       => '',
				'title'       => '',
				'theme'       => '',
			),
			$atts,
			'focaccia'
		);
		return focaccia_render( $a );
	}
);

/**
 * Optional takeover of Crouton's [bmlt_tabs] (Settings → Focaccia, off by default).
 * Handled: service_body, service_body_parent, recursive (or recurse_service_bodies),
 * custom_query, root_server, venue_types,
 * plus attributes that only change Crouton's look. Anything else goes back to Crouton,
 * and so does every [bmlt_tabs] when the option is off or the plugin is deactivated.
 */
add_action(
	'init',
	function () {
		$opt = focaccia_options();
		if ( empty( $opt['takeover'] ) ) {
			return;
		}
		global $shortcode_tags;
		$crouton = isset( $shortcode_tags['bmlt_tabs'] ) ? $shortcode_tags['bmlt_tabs'] : null;
		add_shortcode(
			'bmlt_tabs',
			function ( $atts, $content = '', $tag = 'bmlt_tabs' ) use ( $crouton ) {
				$atts    = is_array( $atts ) ? array_change_key_case( $atts, CASE_LOWER ) : array();
				$handled = array( 'service_body', 'service_body_parent', 'recursive', 'recurse_service_bodies', 'custom_query', 'root_server', 'venue_types' );
				$ignored = array(
					'theme', 'time_format', 'show_map', 'language', 'has_tabs', 'header', 'view_by', 'format_list_style',
					'include_weekday_button', 'include_city_button', 'show_distance', 'filter_tabs', 'sort_keys', 'base_tz',
					'auto_tz_adjust', 'show_qrcode', 'has_cities', 'has_groups', 'has_areas', 'has_locations', 'has_sub_province',
					'has_states', 'has_zip_codes', 'has_formats', 'has_languages', 'has_venues', 'has_regions',
					'has_neighborhoods', 'has_meeting_count', 'has_days', 'has_common_needs', 'report_update_url',
					'grouping_buttons', 'formattype_grouping_buttons', 'has_favorites', 'has_geolocation', 'include_distance_button',
					'distance_units', 'dropdown_width', 'default_filter_dropdown', 'filter_visible', 'int_start_day_id', 'custom_css',
					'google_api_key', 'native_lang',
				);
				foreach ( array_keys( $atts ) as $k ) {
					if ( ! in_array( $k, $handled, true ) && ! in_array( $k, $ignored, true ) ) {
						return is_callable( $crouton ) ? call_user_func( $crouton, $atts, $content, $tag ) : '';
					}
				}
				$services = '';
				if ( ! empty( $atts['service_body'] ) ) {
					$services = $atts['service_body'];
				} elseif ( ! empty( $atts['service_body_parent'] ) ) {
					$services = $atts['service_body_parent'];
				}
				if ( isset( $atts['recursive'] ) ) {
					$recursive = $atts['recursive'];
				} elseif ( isset( $atts['recurse_service_bodies'] ) ) {
					$recursive = $atts['recurse_service_bodies'];
				} else {
					$recursive = ! empty( $atts['service_body_parent'] ) ? '1' : '';
				}
				return focaccia_render(
					array(
						'root_server' => isset( $atts['root_server'] ) ? $atts['root_server'] : '',
						'services'    => $services,
						'recursive'   => $recursive,
						'venue_types' => isset( $atts['venue_types'] ) ? $atts['venue_types'] : '',
						'query'       => isset( $atts['custom_query'] ) ? $atts['custom_query'] : '',
						'title'       => '',
						'theme'       => '',
					)
				);
			}
		);
	},
	99
);
