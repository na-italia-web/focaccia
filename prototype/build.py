"""Rigenera prototipo-lista-riunioni.html da sorgente.html con una copia fresca dei dati di na-italia.info.
Uso: python3 build.py   (scarica i dati; niente telefoni né nomi di contatto)"""
import json, urllib.request, datetime, pathlib
here = pathlib.Path(__file__).parent
B = 'https://na-italia.info/main_server/client_interface/json/?switcher='
get = lambda q: json.load(urllib.request.urlopen(B + q, timeout=30))
# Copia locale dei dati: se il BMLT non risponde (es. BitNinja mette l'indirizzo in verifica anti-robot) si usa l'ultima scaricata.
cache = here / 'dati-cache.json'
try:
    meetings = get('GetSearchResults&services%5B%5D=1&recursive=1')
    formats = get('GetFormats&lang_enum=it')
    cache.write_text(json.dumps({'meetings': meetings, 'formats': formats, 'date': datetime.date.today().isoformat()}, ensure_ascii=False), encoding='utf-8')
except Exception as e:
    print('BMLT non raggiungibile (%s): uso la copia locale' % e)
    c = json.loads(cache.read_text(encoding='utf-8'))
    meetings, formats = c['meetings'], c['formats']
KEEP = ['id_bigint','meeting_name','weekday_tinyint','start_time','duration_time','venue_type','formats',
        'location_text','location_street','location_municipality','location_sub_province','location_province',
        'location_postal_code_1','location_neighborhood','location_info','comments','latitude','longitude',
        'virtual_meeting_link','virtual_meeting_additional_info','contact_email_1','service_body_name','published']
slim = [{k: m[k] for k in KEEP if m.get(k)} for m in meetings]
fmap = {f['key_string']: f['name_string'] for f in formats}
src = (here / 'sorgente.html').read_text(encoding='utf-8')
out = (src.replace('/*DATA*/[]', json.dumps(slim, ensure_ascii=False, separators=(',', ':')))
          .replace('/*FORMATS*/{}', json.dumps(fmap, ensure_ascii=False))
          .replace('/*SNAPDATE*/', datetime.date.fromisoformat(json.loads(cache.read_text(encoding='utf-8'))['date']).strftime('%d/%m/%Y')))
(here / 'prototipo-lista-riunioni.html').write_text(out, encoding='utf-8')
print(len(slim), 'riunioni,', len(fmap), 'formati,', len(out)//1024, 'KB')
