<?php
/**
 * Settings → Focaccia.
 *
 * @package Focaccia
 */

defined( 'ABSPATH' ) || exit;

add_action(
	'admin_menu',
	function () {
		add_options_page( __( 'Focaccia', 'focaccia' ), __( 'Focaccia', 'focaccia' ), 'manage_options', 'focaccia', 'focaccia_settings_page' );
	}
);

add_filter(
	'plugin_action_links_' . plugin_basename( FOCACCIA_FILE ),
	function ( $links ) {
		array_unshift( $links, '<a href="' . esc_url( admin_url( 'options-general.php?page=focaccia' ) ) . '">' . esc_html__( 'Settings', 'focaccia' ) . '</a>' );
		return $links;
	}
);

/**
 * Fields: key => [label, type, help].
 *
 * @return array
 */
function focaccia_fields() {
	return array(
		'root_server'       => array( __( 'BMLT server', 'focaccia' ), 'url', __( 'Root URL, e.g. https://example.org/main_server', 'focaccia' ) ),
		'services'          => array( __( 'Service bodies', 'focaccia' ), 'text', __( 'Default IDs, comma separated. Each shortcode can set its own.', 'focaccia' ) ),
		'recursive'         => array( __( 'Include child service bodies', 'focaccia' ), 'checkbox', '' ),
		'formats_lang'      => array( __( 'Language of format names', 'focaccia' ), 'text', __( 'BMLT language code (en, it, es…). Empty: the site language.', 'focaccia' ) ),
		'report_url'        => array( __( 'Report form', 'focaccia' ), 'url', __( 'Page where people report changes to a meeting. Empty: no link.', 'focaccia' ) ),
		'closed_formats'    => array( __( 'Closed meeting formats', 'focaccia' ), 'text', __( 'Format keys, comma separated.', 'focaccia' ) ),
		'open_formats'      => array( __( 'Open meeting formats', 'focaccia' ), 'text', __( 'Format keys, comma separated.', 'focaccia' ) ),
		'hidden_formats'    => array( __( 'Formats not shown', 'focaccia' ), 'text', __( 'Keys already said in another way, e.g. the default language or "virtual".', 'focaccia' ) ),
		'highlight_formats' => array( __( 'Formats shown first', 'focaccia' ), 'text', '' ),
		'province_codes'    => array( __( 'County codes', 'focaccia' ), 'textarea', __( 'One per line, "Name = CODE". The code is shown after the town, e.g. "Prato (PO)". Empty: no codes.', 'focaccia' ) ),
		'capital_towns'     => array( __( 'Towns without code', 'focaccia' ), 'textarea', __( 'County seats whose name differs from the county, one per line, "Town = CODE".', 'focaccia' ) ),
		'theme'             => array( __( 'Colours', 'focaccia' ), 'theme', '' ),
		'takeover'          => array( __( 'Replace Crouton\'s [bmlt_tabs]', 'focaccia' ), 'checkbox', __( 'Pages with [bmlt_tabs] show this list instead of Crouton, for the attributes Focaccia understands; the others stay with Crouton. Turn it off to go back.', 'focaccia' ) ),
	);
}

add_action(
	'admin_init',
	function () {
		register_setting(
			'focaccia',
			'focaccia_options',
			array(
				'type'              => 'array',
				'sanitize_callback' => 'focaccia_sanitize',
				'default'           => focaccia_default_options(),
			)
		);
		add_settings_section( 'focaccia_main', '', '__return_false', 'focaccia' );
		foreach ( focaccia_fields() as $key => $f ) {
			add_settings_field(
				$key,
				esc_html( $f[0] ),
				'focaccia_field',
				'focaccia',
				'focaccia_main',
				array( 'key' => $key, 'type' => $f[1], 'help' => $f[2], 'label_for' => 'focaccia_' . $key )
			);
		}
	}
);

/**
 * Sanitizes the option array.
 *
 * @param mixed $in Raw input.
 * @return array
 */
function focaccia_sanitize( $in ) {
	$in  = is_array( $in ) ? $in : array();
	$out = array();
	foreach ( focaccia_fields() as $key => $f ) {
		$v = isset( $in[ $key ] ) ? $in[ $key ] : '';
		switch ( $f[1] ) {
			case 'checkbox':
				$out[ $key ] = empty( $v ) ? 0 : 1;
				break;
			case 'url':
				$out[ $key ] = esc_url_raw( trim( (string) $v ) );
				break;
			case 'textarea':
				$out[ $key ] = sanitize_textarea_field( (string) $v );
				break;
			case 'theme':
				$out[ $key ] = 'auto' === $v ? 'auto' : 'light';
				break;
			default:
				$out[ $key ] = sanitize_text_field( (string) $v );
		}
	}
	return $out;
}

/**
 * Prints one field.
 *
 * @param array $args Field arguments.
 */
function focaccia_field( $args ) {
	$opt  = focaccia_options();
	$key  = $args['key'];
	$id   = 'focaccia_' . $key;
	$name = 'focaccia_options[' . $key . ']';
	$val  = isset( $opt[ $key ] ) ? $opt[ $key ] : '';
	switch ( $args['type'] ) {
		case 'checkbox':
			printf( '<input type="checkbox" id="%1$s" name="%2$s" value="1" %3$s>', esc_attr( $id ), esc_attr( $name ), checked( 1, (int) $val, false ) );
			break;
		case 'textarea':
			printf( '<textarea id="%1$s" name="%2$s" rows="8" class="large-text code">%3$s</textarea>', esc_attr( $id ), esc_attr( $name ), esc_textarea( $val ) );
			break;
		case 'theme':
			printf(
				'<select id="%1$s" name="%2$s"><option value="light" %3$s>%4$s</option><option value="auto" %5$s>%6$s</option></select>',
				esc_attr( $id ),
				esc_attr( $name ),
				selected( 'light', $val, false ),
				esc_html__( 'Light', 'focaccia' ),
				selected( 'auto', $val, false ),
				esc_html__( 'Follow the device (light or dark)', 'focaccia' )
			);
			break;
		default:
			printf( '<input type="%1$s" id="%2$s" name="%3$s" value="%4$s" class="regular-text">', 'url' === $args['type'] ? 'url' : 'text', esc_attr( $id ), esc_attr( $name ), esc_attr( $val ) );
	}
	if ( $args['help'] ) {
		printf( '<p class="description">%s</p>', esc_html( $args['help'] ) );
	}
}

/**
 * The settings page.
 */
function focaccia_settings_page() {
	if ( ! current_user_can( 'manage_options' ) ) {
		return;
	}
	echo '<div class="wrap"><h1>' . esc_html__( 'Focaccia', 'focaccia' ) . '</h1>';
	echo '<p>' . esc_html__( 'Shortcode: [focaccia]. Optional attributes: services="1,2" recursive="1" venue_types="-2" query="meeting_key=location_province&meeting_key_value=…" root_server="…" title="…" theme="light|auto".', 'focaccia' ) . '</p>';
	echo '<form method="post" action="options.php">';
	settings_fields( 'focaccia' );
	do_settings_sections( 'focaccia' );
	submit_button();
	echo '</form></div>';
}
