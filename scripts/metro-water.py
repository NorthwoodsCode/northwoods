"""Reduce Marathon County TIGER water into rings for the streamed game terrain."""
import json
from pathlib import Path
import sys

import shapefile
from shapely.affinity import affine_transform
from shapely.geometry import shape, LineString, Polygon, box
from shapely.ops import unary_union

def features(path):
    with shapefile.Reader(path) as data:
        for row in data.iterShapeRecords():
            name = row.record.FULLNAME
            if name in ('Wisconsin Riv', 'Lk Wausau', 'Eau Claire Riv', 'Eau Claire Flowage'):
                yield name, affine_transform(shape(row.shape.__geo_interface__),
                    [19700, 0, 0, -27800, 176+89.6274*19700, -336+44.96037*27800])

def channel(width, *points):
    return LineString(points).buffer(width, join_style='round')

def shoreline(area, lines):
    # Retain the original playable northern bay, den, ski hill and sled loops.
    # The outlet bends past the farm and the rail yard to join the survey.
    south = Polygon([(-560,430),(-280,345),(-170,321),(40,326),(400,395),
                     (400,270),(1990,270),(1990,1990),(-560,1990)])
    parts = [s.buffer(0).intersection(south) for _,s in features(area) if s.intersects(south)]
    parts += [s.buffer(8).intersection(south) for name,s in features(lines)
              if name.startswith('Eau Claire') and s.intersects(south)]
    # TIGER switches between disconnected area and line features. Interpolate
    # the gaps through the flowage and at the head of the Schofield dam.
    parts += [
        channel(15,(110,-91),(142,-48),(176,11),(186,67),(186,110),
                (180,144)),
        channel(8,(180,144),(163,175),(154,213),(149,254)),
        channel(15,(149,254),(113,297),(39,343),(-84,379)),
        channel(11,(480,903),(501,893),(533,830)),
        channel(13,(565,603),(606,540),(655,529),(705,542),(761,580),
                (805,581),(847,600),(893,580)),
        channel(8,(953,612),(950,652),(966,674)),
        channel(9,(1461,572),(1463,628)),
    ]
    water = unary_union(parts).buffer(3).buffer(-3)
    # Keep two wooded islands in the compressed outlet.
    for island in [channel(5,(99,304),(83,315)),channel(4,(181,36),(184,56))]:
        water = water.difference(island)
    return water.simplify(2.4, preserve_topology=True)

if __name__ == '__main__':
    water = shoreline(*sys.argv[1:])
    path = Path(__file__).resolve().parents[1]/'site/lib/metro-banks.js'
    with path.open('w') as out:
        out.write('// Census TIGER/Line 2025, simplified and joined by scripts/metro-water.py.\n'
                  'export const banks=[\n')
        for polygon in water.geoms:
            if polygon.area < 180:
                continue
            for ring in [polygon.exterior, *polygon.interiors]:
                if Polygon(ring).area < 100:
                    continue
                points = [round(n) for p in list(ring.coords)[:-1] for n in p]
                out.write('  '+json.dumps(points,separators=(',',':'))+',\n')
        out.write('];\n')
