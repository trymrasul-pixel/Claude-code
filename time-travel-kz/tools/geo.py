# Clip Natural Earth 50m layers to the Eurasian window used by the film's maps -> data/geo.json
import json, sys
src = sys.argv[1]
BOX = (15, 22, 130, 62)  # lon0, lat0, lon1, lat1
def inbox(c): return BOX[0]-15 <= c[0] <= BOX[2]+15 and BOX[1]-12 <= c[1] <= BOX[3]+12
def rings(geom):
    t = geom['type']; cs = geom['coordinates']
    if t == 'Polygon': return cs
    if t == 'MultiPolygon': return [r for p in cs for r in p]
    if t == 'LineString': return [cs]
    if t == 'MultiLineString': return cs
    return []
def simplify(r, step):
    out = []; last = None
    for c in r:
        if last is None or abs(c[0]-last[0]) + abs(c[1]-last[1]) > step:
            out.append([round(c[0], 2), round(c[1], 2)]); last = c
    return out
def layer(name, step, minpts=3, filt=None):
    d = json.load(open(f'{src}/{name}.geojson')); res = []
    for f in d['features']:
        if filt and not filt(f['properties']): continue
        for r in rings(f['geometry']):
            if not any(inbox(c) for c in r): continue
            s = simplify(r, step)
            if len(s) >= minpts: res.append(s)
    return res
geo = {
  'land': layer('ne_50m_land', 0.12),
  'lakes': layer('ne_50m_lakes', 0.08, filt=lambda p: (p.get('scalerank') or 9) <= 6 and 'Aral' not in (p.get('name') or '')) + layer('ne_50m_lakes_historic', 0.08, filt=lambda p: p.get('name') == 'Aral Sea'),
  'rivers': layer('ne_50m_rivers_lake_centerlines', 0.1, 2, filt=lambda p: (p.get('scalerank') or 9) <= 6),
  'kz': layer('ne_50m_admin_0_countries', 0.08, filt=lambda p: p.get('ADM0_A3') == 'KAZ'),
}
json.dump(geo, open('data/geo.json', 'w'), separators=(',', ':'))
print({k: sum(len(r) for r in v) for k, v in geo.items()})
