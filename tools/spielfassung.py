"""Spielfassung der Modelle: dieselben Netze, die Karten als WebP statt PNG.

Aufruf:  python3 tools/spielfassung.py [Kennung ...]      (braucht numpy und Pillow)
Quelle:  build/models/*.glb und models.json   Ziel: build/spiel/*.glb und models.json

Netze, Draco-Daten, Skelette und Bewegungen bleiben Byte für Byte gleich. Farbkarten werden verlustfrei gespeichert, wenn das
kleiner ist, Normalen und Werkstoffkarten mit hoher Güte. Die PNG-Fassung bleibt die Vorlage und speist die Vergleichsseite.
"""
import io, json, os, struct, sys
from multiprocessing import Pool
from PIL import Image

HIER = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'build')
VON, NACH = os.path.join(HIER, 'models'), os.path.join(HIER, 'spiel')
GUETE = {'farbe': 90, 'normal': 92, 'daten': 88}


def lies(pfad):
    b = open(pfad, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); o = 20 + n
    return j, b[o + 8:o + 8 + struct.unpack('<I', b[o:o + 4])[0]]


def webp(bild, **k):
    o = io.BytesIO(); bild.save(o, 'WEBP', method=5, **k); return o.getvalue()


def rolle(j):
    """Wofür dient ein Bild: Farbe, Normalen oder Werkstoffdaten?"""
    aus = {}; q = lambda t: j['textures'][t['index']]['source']
    for m in j.get('materials', []):
        if 'normalTexture' in m: aus[q(m['normalTexture'])] = 'normal'
        if 'occlusionTexture' in m: aus.setdefault(q(m['occlusionTexture']), 'daten')
        p = m.get('pbrMetallicRoughness', {})
        if 'metallicRoughnessTexture' in p: aus.setdefault(q(p['metallicRoughnessTexture']), 'daten')
        if 'baseColorTexture' in p: aus[q(p['baseColorTexture'])] = 'farbe'
    return aus


def wandle(id):
    j, b = lies(os.path.join(VON, id + '.glb')); art = rolle(j); neu = {}
    for i, im in enumerate(j.get('images', [])):
        v = j['bufferViews'][im['bufferView']]; p = Image.open(io.BytesIO(b[v.get('byteOffset', 0):][:v['byteLength']])); p.load()
        p = p.convert('RGBA' if 'A' in p.mode or 'transparency' in p.info else 'RGB'); a = art.get(i, 'daten')
        d = webp(p, quality=GUETE[a])
        if a == 'farbe': d = min(d, webp(p, lossless=True, quality=70), key=len)
        neu[im['bufferView']] = d; im['mimeType'] = 'image/webp'
    aus = bytearray()
    for i, v in enumerate(j['bufferViews']):
        d = neu.get(i) or b[v.get('byteOffset', 0):][:v['byteLength']]; aus += b'\0' * (-len(aus) % 4); v['byteOffset'] = len(aus); v['byteLength'] = len(d); aus += d
    aus += b'\0' * (-len(aus) % 4); j['buffers'][0]['byteLength'] = len(aus)
    for t in j.get('textures', []): t['extensions'] = {**t.get('extensions', {}), 'EXT_texture_webp': {'source': t.pop('source')}}
    for k in ('extensionsUsed', 'extensionsRequired'): j[k] = sorted({*j.get(k, []), 'EXT_texture_webp'})
    s = json.dumps(j, ensure_ascii=False, separators=(',', ':')).encode(); s += b' ' * (-len(s) % 4); ganz = 28 + len(s) + len(aus)
    with open(os.path.join(NACH, id + '.glb'), 'wb') as f: f.write(struct.pack('<4sII', b'glTF', 2, ganz) + struct.pack('<I4s', len(s), b'JSON') + s + struct.pack('<I4s', len(aus), b'BIN\0') + aus)
    return id, round(ganz / 1024)


if __name__ == '__main__':
    os.makedirs(NACH, exist_ok=True); liste = json.load(open(os.path.join(VON, 'models.json'))); ziel = os.path.join(NACH, 'models.json')
    alt = json.load(open(ziel)) if os.path.exists(ziel) else {}; ids = sys.argv[1:] or list(liste)
    with Pool(3) as p: kb = dict(p.imap_unordered(wandle, ids))
    aus = {i: {'datei': e['datei'], 'name': e['name'], 'lod': e['lod'], 'mass': e['mass'], **({'zusatz': e['zusatz']} if 'zusatz' in e else {}), 'kB': kb.get(i, alt.get(i, {}).get('kB', 0))} for i, e in liste.items()}
    with open(ziel, 'w') as f: json.dump(aus, f, ensure_ascii=False, indent=1); f.write('\n')
    print(len(kb), 'Modelle:', sum(liste[i]['kB'] for i in kb), 'kB als PNG,', sum(kb.values()), 'kB fürs Spiel')
