<?php
/**
 * Default settings. Generic defaults, plus country presets picked from the site locale
 * the first time (they are ordinary settings afterwards: Settings → Focaccia).
 *
 * @package Focaccia
 */

defined( 'ABSPATH' ) || exit;

/**
 * Defaults for every option.
 *
 * @return array
 */
function focaccia_default_options() {
	$d = array(
		'root_server'       => '',
		'services'          => '',
		'recursive'         => 1,
		'formats_lang'      => '',
		'report_url'        => '',
		'closed_formats'    => 'C',
		'open_formats'      => 'O',
		'hidden_formats'    => '',
		'highlight_formats' => '',
		'province_codes'    => '',
		'capital_towns'     => '',
		'theme'             => 'light',
		'takeover'          => 0,
	);
	$preset = focaccia_country_preset( substr( get_locale(), 0, 2 ) );
	return array_merge( $d, $preset );
}

/**
 * Country presets. Add a country by adding a case.
 *
 * @param string $lang Two-letter language of the site.
 * @return array
 */
function focaccia_country_preset( $lang ) {
	if ( 'it' === $lang ) {
		return array(
			'open_formats'      => 'A,O',
			'hidden_formats'    => 'IT,V,Ibr.',
			'highlight_formats' => 'D,G,LGBTQ+,AR,ENG,BL,AD,NC,Est.',
			'province_codes'    => focaccia_italian_provinces(),
			'capital_towns'     => "Pesaro = PU\nUrbino = PU\nForlì = FC\nCesena = FC\nMonza = MB\nBarletta = BT\nAndria = BT\nTrani = BT\nMassa = MS\nCarrara = MS\nVerbania = VB\nCarbonia = SU\nOlbia = OT\nTempio Pausania = OT",
		);
	}
	return array();
}

/**
 * Italian provinces and metropolitan cities with their codes, one per line.
 *
 * @return string
 */
function focaccia_italian_provinces() {
	$p = array(
		'Agrigento' => 'AG', 'Alessandria' => 'AL', 'Ancona' => 'AN', 'Aosta' => 'AO', 'Arezzo' => 'AR', 'Ascoli Piceno' => 'AP',
		'Asti' => 'AT', 'Avellino' => 'AV', 'Bari' => 'BA', 'Barletta-Andria-Trani' => 'BT', 'Belluno' => 'BL', 'Benevento' => 'BN',
		'Bergamo' => 'BG', 'Biella' => 'BI', 'Bologna' => 'BO', 'Bolzano' => 'BZ', 'Brescia' => 'BS', 'Brindisi' => 'BR',
		'Cagliari' => 'CA', 'Caltanissetta' => 'CL', 'Campobasso' => 'CB', 'Caserta' => 'CE', 'Catania' => 'CT', 'Catanzaro' => 'CZ',
		'Chieti' => 'CH', 'Como' => 'CO', 'Cosenza' => 'CS', 'Cremona' => 'CR', 'Crotone' => 'KR', 'Cuneo' => 'CN', 'Enna' => 'EN',
		'Fermo' => 'FM', 'Ferrara' => 'FE', 'Firenze' => 'FI', 'Foggia' => 'FG', 'Forlì-Cesena' => 'FC', 'Frosinone' => 'FR',
		'Gallura Nord-Est Sardegna' => 'OT', 'Genova' => 'GE', 'Gorizia' => 'GO', 'Grosseto' => 'GR', 'Imperia' => 'IM',
		'Isernia' => 'IS', "L'Aquila" => 'AQ', 'La Spezia' => 'SP', 'Latina' => 'LT', 'Lecce' => 'LE', 'Lecco' => 'LC',
		'Livorno' => 'LI', 'Lodi' => 'LO', 'Lucca' => 'LU', 'Macerata' => 'MC', 'Mantova' => 'MN', 'Massa-Carrara' => 'MS',
		'Matera' => 'MT', 'Messina' => 'ME', 'Milano' => 'MI', 'Modena' => 'MO', 'Monza e Brianza' => 'MB', 'Napoli' => 'NA',
		'Novara' => 'NO', 'Nuoro' => 'NU', 'Oristano' => 'OR', 'Padova' => 'PD', 'Palermo' => 'PA', 'Parma' => 'PR',
		'Pavia' => 'PV', 'Perugia' => 'PG', 'Pesaro e Urbino' => 'PU', 'Pescara' => 'PE', 'Piacenza' => 'PC', 'Pisa' => 'PI',
		'Pistoia' => 'PT', 'Pordenone' => 'PN', 'Potenza' => 'PZ', 'Prato' => 'PO', 'Ragusa' => 'RG', 'Ravenna' => 'RA',
		'Reggio Calabria' => 'RC', 'Reggio Emilia' => 'RE', 'Rieti' => 'RI', 'Rimini' => 'RN', 'Roma' => 'RM', 'Rovigo' => 'RO',
		'Salerno' => 'SA', 'Sassari' => 'SS', 'Savona' => 'SV', 'Siena' => 'SI', 'Siracusa' => 'SR', 'Sondrio' => 'SO',
		'Sud Sardegna' => 'SU', 'Taranto' => 'TA', 'Teramo' => 'TE', 'Terni' => 'TR', 'Torino' => 'TO', 'Trapani' => 'TP',
		'Trento' => 'TN', 'Treviso' => 'TV', 'Trieste' => 'TS', 'Udine' => 'UD', 'Varese' => 'VA', 'Venezia' => 'VE',
		'Verbano-Cusio-Ossola' => 'VB', 'Vercelli' => 'VC', 'Verona' => 'VR', 'Vibo Valentia' => 'VV', 'Vicenza' => 'VI',
		'Viterbo' => 'VT',
	);
	$lines = array();
	foreach ( $p as $name => $code ) {
		$lines[] = $name . ' = ' . $code;
	}
	return implode( "\n", $lines );
}
