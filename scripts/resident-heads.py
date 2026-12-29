"""Bake two shared, indexed head meshes. Python 3, standard library only.

    python3 scripts/resident-heads.py [optional directory of cached MPFB files]

Source and credits in art/residents.md. No network access at game runtime.
"""
from base64 import b64encode
import gzip
from pathlib import Path
from struct import pack
import sys
from urllib.request import urlopen

revision = "30c159e4632ce72a6c0c6ec9650987cf432608cc"
source = f"https://raw.githubusercontent.com/makehumancommunity/mpfb2/{revision}/src/mpfb/data/"
cache = Path(sys.argv[1]) if len(sys.argv) > 1 else None


def read(path):
    if cache:
        return (cache / Path(path).name).read_bytes()
    with urlopen(source + path, timeout=60) as response:
        return response.read()


vertices, groups = [], {}
for line in read("3dobjs/base.obj").decode().splitlines():
    if line.startswith("v "):
        vertices.append(tuple(map(float, line.split()[1:4])))
    if line.startswith("g "):
        faces = groups.setdefault(line[2:], [])
    if line.startswith("f "):
        faces.append([int(v.split("/")[0])-1 for v in line.split()[1:]])


def head(target):
    # Normalize to a common eye line and chin so all hats and scarves fit.
    v = vertices.copy()
    data = read(f"targets/macrodetails/{target}.target.gz")
    for row in gzip.decompress(data).decode().splitlines():
        i, *shift = row.split()
        i = int(i)
        v[i] = tuple(x+float(dx) for x, dx in zip(v[i], shift))
    eyes = set(i for f in groups["helper-l-eye"] for i in f)
    ex, ey, ez = [(max(a)+min(a))/2 for a in zip(*(v[i] for i in eyes))]
    scale = .121 / (ey-v[747][1])
    return [(x*.032/ex, (y-ey)*scale, (z-ez)*scale) for x, y, z in v]


shapes = [head(f"{base}-{sex}-{age}") for base in ("caucasian", "asian", "african")
          for sex in ("male", "female") for age in ("young", "old")]


def encode(values):
    return b64encode(values).decode("ascii")


# Collapse along mesh edges only. Preserve connected eyelids, lip contours,
# ears and the nose by minimizing distance to the incident face planes.
def reduce_head(count):
    from heapq import heappush, heappop
    from math import hypot
    ref = shapes[0]
    faces = {}
    attached = {}
    metrics = {}

    def normal(tri):
        a, b, c = [ref[i] for i in tri]
        x, y, z = [b[i]-a[i] for i in range(3)]
        u, v, w = [c[i]-a[i] for i in range(3)]
        return y*w-z*v, z*u-x*w, x*v-y*u

    for face in groups["body"]:
        if any(ref[i][1] < -.154 or abs(ref[i][0]) > .106 for i in face):
            continue
        for i in range(2, len(face)):
            tri = (face[0], face[i-1], face[i])
            n = normal(tri)
            area = hypot(*n)
            if area < 1e-12:
                continue
            x, y, z = ref[tri[0]]
            plane = [d/area for d in n] + [-sum(a*b for a, b in zip(n, ref[tri[0]]))/area]
            weight = area*(6 if z > .009 and -.105 < y < .044 else 1)
            metric = [a*b*weight for a in plane for b in plane]
            for j in tri:
                attached.setdefault(j, set()).add(len(faces))
                q = metrics.setdefault(j, [0.]*16)
                for k in range(16):
                    q[k] += metric[k]
            faces[len(faces)] = tri

    queue = []
    generation = [0]*len(ref)

    def neighbors(i):
        return {k for f in attached[i] for k in faces[f] if k != i}

    def rank(i, j):
        q = [a+b for a,b in zip(metrics[i], metrics[j])]
        def error(k):
            x, y, z = ref[k]
            return (x*(x*q[0]+2*y*q[1]+2*z*q[2]+2*q[3]) +
                    y*(y*q[5]+2*z*q[6]+2*q[7])+z*(z*q[10]+2*q[11])+q[15])
        a, b = error(i), error(j)
        if a < b:
            i, j = j, i
        heappush(queue, (min(a,b), i, j, generation[i], generation[j]))

    for i in attached:
        for j in neighbors(i):
            if i < j:
                rank(i, j)
    while len(attached) > count and queue:
        _, i, j, a, b = heappop(queue)
        if generation[i] != a or generation[j] != b:
            continue
        if len(neighbors(i) & neighbors(j)) != len(attached[i] & attached[j]):
            continue
        keep = attached[i]-attached[j]
        update = {f: tuple(j if k == i else k for k in faces[f]) for f in keep}
        if any(sum(u*v for u, v in zip(normal(faces[f]), normal(tri))) <= 0 for f, tri in update.items()):
            continue
        for f in attached[i] & attached[j]:
            for k in faces.pop(f):
                attached[k].remove(f)
        faces.update(update)
        attached[j].update(keep)
        del attached[i]
        generation[j] += 1
        generation[i] += 1
        metrics[j] = [u+v for u,v in zip(metrics[i], metrics[j])]
        for k in neighbors(j):
            rank(j,k)
    lookup = {v:i for i,v in enumerate(sorted(attached))}
    return list(lookup), [lookup[v] for f in faces.values() for v in f]


def bake(far):
    vertices, triangles = reduce_head(172 if far else 1720)
    positions = bytearray()
    for shape in shapes:
        for i in vertices:
            for c in shape[i]:
                positions.extend(pack("<h", round(c*4000)))
    indices = pack(f"<{len(triangles)}H", *triangles)
    print(f"{len(vertices)} vertices, {len(triangles)//3} triangles")
    return f"{{count:{len(vertices)},index:'{encode(indices)}',coords:'{encode(positions)}'}}"


out = Path(__file__).resolve().parents[1] / "site/lib/resident-heads.js"
out.write_text("// Generated by scripts/resident-heads.py from CC0 MakeHuman data. See art/residents.md.\n"
               + "export const portrait=" + bake(False) + ";\nexport const street=" + bake(True) + ";\n")
