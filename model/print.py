"""A printable Ink: one solid piece, flat underneath, thick arms, made to need no supports.
Blender -b --factory-startup --python-exit-code 1 -P print.py -- [height in mm, default 75]
-> ../print/ink-one-colour.stl, ink-one-colour.3mf (one solid) and ink-four-colours.3mf (the same Ink as four fitted parts)"""
import bpy, bmesh, math, os, sys, zipfile, random
import numpy as np
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H)
from shapes import *
a = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []; TALL = float(a[0]) if a else 75.0
OUT = os.path.join(H, '..', 'print'); bpy.ops.wm.read_factory_settings(use_empty=True); col = bpy.context.scene.collection
LEN, N = 2.75, 44; AZ = [-90 + s * x for x in (24, 68, 112, 156) for s in (-1, 1)]
rad = lambda u: .33 + (.12 - .33) * u ** .8      # never thinner than this: the tip is over 5 mm across on a 75 mm Ink
def obj(name, bms):
    o = bpy.data.objects.new(name, to_me(bms if isinstance(bms, list) else [bms], name)); col.objects.link(o)
    b = bmesh.new(); b.from_mesh(o.data); bmesh.ops.remove_doubles(b, verts=b.verts, dist=1e-5); bmesh.ops.recalc_face_normals(b, faces=b.faces); b.to_mesh(o.data); b.free(); return o
def mod(o, kind, **k):
    bpy.context.view_layer.objects.active = o; m = o.modifiers.new('m', kind); [setattr(m, x, y) for x, y in k.items()]; bpy.ops.object.modifier_apply(modifier='m'); return o
def bo(o, other, op): return mod(o, 'BOOLEAN', object=other, operation=op, solver='MANIFOLD')
def copy(o, name): c = o.copy(); c.data = o.data.copy(); c.name = name; col.objects.link(c); return c
def melt(o, v, n): mod(o, 'REMESH', mode='VOXEL', voxel_size=v); return mod(o, 'SMOOTH', factor=.5, iterations=n)
def cyl(p, d, r, h, seg=48):                      # a round plug centred on p, pointing along d
    b = bmesh.new(); bmesh.ops.create_cone(b, cap_ends=True, segments=seg, radius1=r, radius2=r, depth=h); bmesh.ops.transform(b, matrix=Matrix.Translation(p) @ d.to_track_quat('Z', 'Y').to_matrix().to_4x4(), verts=b.verts); return b

# the head, a little wider where it meets the arms
P = fine([Vector((r, 0, z)) for r, z in [(0, 2.98), (.48, 2.87), (.83, 2.56), (.985, 2.08), (.93, 1.62), (.83, 1.22), (.76, .90), (.74, .62), (.80, .36), (.92, .10), (.92, -.25), (0, -.3)]], 5); hb = bmesh.new(); R = []
for p in P[1:-1]:
    oy = .10 * float(smooth(.9, 2.2, p.z)); R.append([hb.verts.new((p.x * math.cos(k * math.pi / 32), oy + p.x * .97 * math.sin(k * math.pi / 32), p.z)) for k in range(64)])
for x, y in zip(R, R[1:]): [hb.faces.new((x[k], x[(k + 1) % 64], y[(k + 1) % 64], y[k])) for k in range(64)]
hb.faces.new(R[0]); hb.faces.new(R[-1])
# the arms lie on the table and curl sideways; one waves; one holds the pen upright
CURL = {0: -250, 1: 250, 2: 330, 4: 235, 5: -235, 6: -240, 7: 240}; arms = []; tops = []
for i, az in enumerate(AZ):
    t = math.radians(az); p = Vector((math.cos(t), math.sin(t), 0)) * .35; pts, rs = [p.copy()], [rad(0)]
    for k in range(N):
        u = (k + 1) / N
        if i == 3:                                # the wave: along the table, then up, never leaning out more than 40 degrees
            el = math.radians(80 * float(smooth(.10, .42, u)) - 26 * float(smooth(.55, .8, u)) + 30 * float(smooth(.85, 1, u))); d = Vector((math.cos(t) * math.cos(el), math.sin(t) * math.cos(el), math.sin(el))); r = max(.155, rad(u))
        else:
            w = max(0, u - .40); t += math.radians(CURL[i]) * w * 2 / (.60 ** 2) / N; d = Vector((math.cos(t), math.sin(t), 0)); r = rad(u)
        p = p + d * (LEN * (.86 if i == 3 else 1) / N); pts.append(p.copy()); rs.append(r)
    z0 = pts[0].z; pts = [Vector((q.x, q.y, q.z + r * .62)) for q, r in zip(pts, rs)]; arms.append(tube(pts, rs, 20)); tops.append((pts, rs))
body = melt(obj('body', [hb] + arms), .03, 12)
tree = BVHTree.FromObject(body, bpy.context.evaluated_depsgraph_get())
def on(o, d, lift=0): h = tree.ray_cast(Vector(o), Vector(d).normalized()); assert h[0], (o, d); return h[0] + h[1] * lift, h[1]
# the pen, held upright by the curled arm
pts = tops[2][0][26:]; c = sum(pts, Vector()) / len(pts); up = Vector((0, 0, 1)); PEN = .15
pen = obj('pen', cyl(Vector((c.x, c.y, .55)), up, PEN, 1.5)); band = obj('band', cyl(Vector((c.x, c.y, 1.36)), up, PEN + .012, .14)); cb = bmesh.new(); bmesh.ops.create_cone(cb, cap_ends=True, segments=48, radius1=PEN, radius2=.10, depth=.36); bmesh.ops.translate(cb, vec=(c.x, c.y, 1.59), verts=cb.verts); cap = obj('cap', cb)
# face: raised eyes with the pupil sunk in, so it reads in one colour too
eyes, iris, pupil, shine = [], [], [], []
for s in (-1, 1):
    m = Matrix.Translation((s * .385, -.60, 1.40)) @ Matrix.Rotation(s * math.radians(7), 4, 'Z'); e = uv((0, 0, 0), .33, (1, .92, 1.14), 64, 40); bmesh.ops.transform(e, matrix=m, verts=e.verts); eyes.append(e); d = (m.to_3x3() @ Vector((0, -1, 0))).normalized(); f = m.translation + d * .30
    iris.append(cyl(f, d, .222, .12)); pupil.append(cyl(f, d, .135, .16)); shine.append(cyl(f + Vector((s * 0 + .055, 0, .06)), d, .05, .2, 24))
eyes, iris, pupil, shine = obj('eyes', eyes), obj('iris', iris), obj('pupil', pupil), obj('shine', shine)
def line(pts, r): return tube([on((x, -3, z), (0, 1, 0), .012)[0] for x, z in pts], [r * (.7 + .3 * math.sin(math.pi * (i + .5) / len(pts))) for i in range(len(pts))], 14)
lines = [line([(-.20 + .40 * k / 14, .90 - .115 * math.sin(math.pi * k / 14)) for k in range(15)], .046)] + [line([(s * (.22 + .40 * k / 12), 1.88 + .07 * math.sin(math.pi * (k / 12) ** .8)) for k in range(13)], .05) for s in (-1, 1)]
lines = obj('lines', lines)
def bump(p, n, r, h): b = uv((0, 0, 0), 1, (r, r, h), 20, 12); bmesh.ops.transform(b, matrix=Matrix.Translation(p) @ n.to_track_quat('Z', 'Y').to_matrix().to_4x4(), verts=b.verts); return b
cups = []
for i, (pts, rs) in enumerate(tops):              # suckers on the inside of every curl, where they show
    k = 11
    while k < N - 1:
        y = (pts[k + 1] - pts[k - 1]).normalized(); side = y.cross(up) if i == 3 else (y.cross(up) * (-1 if CURL[i] > 0 else 1)); o = (Vector((0, 0, 1)) * .42 + side).normalized() if i != 3 else Vector((math.cos(math.radians(AZ[3])) * -1, math.sin(math.radians(AZ[3])) * -1, .0)).normalized()
        h = tree.ray_cast(pts[k] + o * rs[k] * 2.2, -o, 3)
        if h[0] and (h[0] - pts[k]).length < rs[k] * 1.35 and h[0].z > .07: cups.append(bump(h[0], h[1], rs[k] * .36, .05))
        k += 3 if rs[k] > .2 else 2
cups = obj('cups', cups)
spots = obj('spots', [bump(*on((x, -3, z), (0, 1, 0)), r, .04) for x, z, r in ((.42, 2.42, .10), (.62, 2.20, .07), (.27, 2.64, .065))])
cheeks = obj('cheeks', [bump(*on((s * .50, -3, .95), (0, 1, 0)), .11, .035) for s in (-1, 1)])
h, n = on((-.42, 0, 4), (0, 0, -1)); n = (n + Vector((-.05, 0, .8))).normalized(); b0 = h - n * .12; b1 = h + n * .17; tw = [tube([b0, b0.lerp(b1, .5), b1], [.125, .115, .105], 16)] + [tube([b1 - n * .03, b1 + q * .12, b1 + q * .25], [.10, .095, .088], 16) for q in ((n + Vector((s * .62, s * .1, 0))).normalized() for s in (-1, 1))]
coral = melt(obj('coral', tw), .018, 4)
box = bmesh.new(); bmesh.ops.create_cube(box, size=20); bmesh.ops.translate(box, vec=(0, 0, 10), verts=box.verts); table = obj('table', box)

# four parts that fit together with no overlap, then one solid
def U(name, *os_):
    r = copy(os_[0], name); [bo(r, o, 'UNION') for o in os_[1:]]; return r
def S(a_, *os_): [bo(a_, o, 'DIFFERENCE') for o in os_]; return a_
def X(name, a_, b_): return bo(copy(a_, name), b_, 'INTERSECT')
for o in (eyes, iris, pupil, shine, lines, cups, spots, cheeks): mod(o, 'WELD', merge_threshold=1e-5)
pup = S(X('pup', eyes, pupil), shine); iri = S(X('iri', eyes, iris), pupil)
BLACK = U('black', lines, band, pup); CORAL = U('coral_', coral, cheeks)
WHITE = S(U('white', eyes, cups, pen), iris, pupil); WHITE = bo(WHITE, X('sh', eyes, bo(copy(shine, 'q'), pupil, 'INTERSECT')), 'UNION')
WHITE = S(WHITE, BLACK, cap); BLUE = S(U('blue', body, spots, cap, iri), WHITE, BLACK, CORAL); CORAL = S(CORAL, WHITE, BLACK)
[bo(o, table, 'INTERSECT') for o in (BLUE, WHITE, BLACK, CORAL)]
sink = [cyl(Matrix.Translation((s * .385, -.60, 1.40)) @ Vector((0, 0, 0)) + (Matrix.Rotation(s * math.radians(7), 3, 'Z') @ Vector((0, -1, 0))) * .33, (Matrix.Rotation(s * math.radians(7), 3, 'Z') @ Vector((0, -1, 0))), .135, .19) for s in (-1, 1)]
sink = S(obj('sink', sink), shine); groove = S(obj('gr', [cyl(Vector((s * .385, -.60, 1.40)) + (Matrix.Rotation(s * math.radians(7), 3, 'Z') @ Vector((0, -1, 0))) * .33, (Matrix.Rotation(s * math.radians(7), 3, 'Z') @ Vector((0, -1, 0))), .262, .15) for s in (-1, 1)]), iris)
ONE = U('one', body, eyes, lines, cups, spots, cheeks, coral, pen, band, cap); S(ONE, sink, groove)

# size in millimetres, standing on the table, then look for anything a printer would choke on
melt(ONE, .0125, 1); mod(ONE, 'DECIMATE', ratio=.42); bo(ONE, table, 'INTERSECT')   # fused into one skin, then cut flat underneath
top = max(v.co.z for v in ONE.data.vertices); K = TALL / top; parts = {'blue': BLUE, 'white': WHITE, 'black': BLACK, 'coral': CORAL}
for o in [ONE, *parts.values()]:
    o.data.transform(Matrix.Scale(K, 4)); b = bmesh.new(); b.from_mesh(o.data); bmesh.ops.triangulate(b, faces=b.faces); o.data.clear_geometry(); b.to_mesh(o.data); b.free()
def unpinch(o):                                   # where two bits of one part touch along a line, part them by a hair so every edge has two faces
    for _ in range(6):
        V = [tuple(v.co) for v in o.data.vertices]; F = [tuple(p.vertices) for p in o.data.polygons]; E = {}
        for i, f in enumerate(F): [E.setdefault(tuple(sorted((f[k], f[(k + 1) % 3]))), []).append(i) for k in range(3)]
        bad = {e: l for e, l in E.items() if len(l) == 4}; used = set(); dead = set()
        if not bad: return
        for (a, b), l in bad.items():
            if used & set(l): continue                # next round
            used |= set(l); A, B = Vector(V[a]), Vector(V[b]); ax = (B - A).normalized(); ref = ax.orthogonal().normalized(); q = []
            for i in l:
                c = next(x for x in F[i] if x not in (a, b)); d = Vector(V[c]) - A; d = (d - ax * d.dot(ax)).normalized(); P = [Vector(V[x]) for x in F[i]]; n = (P[1] - P[0]).cross(P[2] - P[0]); q.append((math.atan2(d.dot(ax.cross(ref)), d.dot(ref)), i, c, d, n.dot(ax.cross(d)) < 0))
            q.sort(); st = next(k for k in range(4) if q[k][4])
            for k in (st, st + 2):
                x, y = q[k % 4], q[(k + 1) % 4]; g = x[3] + y[3]; g = g.normalized() if g.length > 1e-3 else ax.cross(x[3]); V.append(tuple((A + B) / 2 + g * .003)); m = len(V) - 1
                for w in (x, y):
                    f = F[w[1]]; dead.add(w[1]); j = next(j for j in range(3) if {f[j], f[(j + 1) % 3]} == {a, b}); F += [(f[j], m, f[(j + 2) % 3]), (m, f[(j + 1) % 3], f[(j + 2) % 3])]
        me = o.data; me.clear_geometry(); me.from_pydata(V, [], [f for i, f in enumerate(F) if i not in dead]); me.update()
def check(o, full=False):
    b = bmesh.new(); b.from_mesh(o.data); b.normal_update(); bad = [e for e in b.edges if len(e.link_faces) != 2]; [print('   edge', len(e.link_faces), [round(x, 2) for x in e.verts[0].co], round(e.calc_length(), 4)) for e in bad[:6]]; left = set(b.verts); n = 0; sizes = []
    while left:
        st = [left.pop()]; g = 1; n += 1
        while st:
            for e in st.pop().link_edges:
                for v in e.verts:
                    if v in left: left.remove(v); st.append(v); g += 1
        sizes.append(g)
    c = np.array([v.co[:] for v in b.verts]); print(f'{o.name}: {len(b.faces)} faces, open or doubled edges {len(bad)}, pieces {n}, volume {b.calc_volume() / 1000:.2f} cm3, size', (c.max(0) - c.min(0)).round(1), 'from z', c[:, 2].min().round(3))
    if full:
        T = BVHTree.FromBMesh(b); thin = []; steep = 0; flat = 0
        for f in b.faces:
            m = f.calc_center_median(); ar = f.calc_area()
            if m.z < .02: flat += ar; continue
            if f.normal.z < -math.sin(math.radians(50)): steep += ar
            if ar > .004:
                q = T.ray_cast(m - f.normal * .01, -f.normal)
                if m.z > 1.5 and q[0] and q[3] < 1.6 and T.ray_cast(q[0] - f.normal * .02, -f.normal, 1.2)[0] is None: thin.append((round(q[3], 2), tuple(round(x, 1) for x in m)))
        lows = [v for v in b.verts if v.co.z > .3 and all(e.other_vert(v).co.z > v.co.z + 1e-4 for e in v.link_edges)]
        print(f'  touching the table {flat:.0f} mm2; hanging steeper than 50 degrees {steep:.0f} mm2; spots thinner than 1.6 mm {len(thin)}', sorted(thin)[:4], '; starts in mid-air', [tuple(round(x, 1) for x in v.co) for v in lows][:12], len(lows))
    b.free(); return len(bad), n
[unpinch(o) for o in parts.values()]; res = check(ONE, True); pr = [check(o) for o in parts.values()]

def mesh_xml(o): return '<mesh><vertices>' + ''.join('<vertex x="%.4f" y="%.4f" z="%.4f"/>' % v.co[:] for v in o.data.vertices) + '</vertices><triangles>' + ''.join('<triangle v1="%d" v2="%d" v3="%d"/>' % tuple(p.vertices) for p in o.data.polygons) + '</triangles></mesh>'
def save3mf(path, items, title):                 # plain standard 3MF, millimetres, with a name and a colour for each part
    bm = ''.join(f'<base name="{n}" displaycolor="{c}"/>' for n, c, _ in items); ob = ''.join(f'<object id="{i + 2}" type="model" name="{n}" pid="1" pindex="{i}">{mesh_xml(o)}</object>' for i, (n, c, o) in enumerate(items)); t = len(items) + 2
    ob += f'<object id="{t}" type="model" name="{title}"><components>' + ''.join(f'<component objectid="{i + 2}"/>' for i in range(len(items))) + '</components></object>'
    x = f'<?xml version="1.0" encoding="UTF-8"?>\n<model unit="millimeter" xml:lang="en-US" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02"><metadata name="Title">{title}</metadata><resources><basematerials id="1">{bm}</basematerials>{ob}</resources><build><item objectid="{t}" transform="1 0 0 0 1 0 0 0 1 90 90 0"/></build></model>'
    with zipfile.ZipFile(path, 'w', zipfile.ZIP_DEFLATED) as z:
        z.writestr('[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8"?>\n<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/></Types>')
        z.writestr('_rels/.rels', '<?xml version="1.0" encoding="UTF-8"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Target="/3D/3dmodel.model" Id="rel0" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/></Relationships>'); z.writestr('3D/3dmodel.model', x)
C = {'blue': '#2C82C0FF', 'white': '#FFFFFFFF', 'black': '#0A1218FF', 'coral': '#FF8A78FF'}
save3mf(OUT + '/ink-one-colour.3mf', [('Ink', C['blue'], ONE)], 'Tiny Ink'); save3mf(OUT + '/ink-four-colours.3mf', [(k, C[k], o) for k, o in parts.items()], 'Tiny Ink in four colours')
for o in bpy.data.objects: o.select_set(o is ONE)
bpy.context.view_layer.objects.active = ONE; bpy.ops.wm.stl_export(filepath=OUT + '/ink-one-colour.stl', export_selected_objects=True, forward_axis='Y', up_axis='Z'); print('FILES', [(f, os.path.getsize(OUT + '/' + f) // 1024) for f in sorted(os.listdir(OUT)) if f.endswith(('stl', '3mf'))])

# pictures to look at
assert res == (0, 1) and all(x[0] == 0 for x in pr), 'not a clean solid'
if 'pics' not in a: sys.exit(0)
sc = bpy.context.scene; W = bpy.data.worlds.new('w'); sc.world = W; W.use_nodes = True; W.node_tree.nodes['Background'].inputs[0].default_value = (.8, .88, .95, 1); W.node_tree.nodes['Background'].inputs[1].default_value = .55
def mat(h, r=.5): m = bpy.data.materials.new(h); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = hexc(h); b.inputs['Roughness'].default_value = r; return m
fl = bmesh.new(); bmesh.ops.create_grid(fl, size=900); fl = obj('floor', fl); fl.data.materials.append(mat('#DCE6EC', .8)); keep = {fl, ONE, *parts.values()}
for o in list(bpy.data.objects):
    if o not in keep: o.hide_render = True
for k, o in parts.items(): o.data.materials.clear(); o.data.materials.append(mat(C[k][:7], .42))
ONE.data.materials.clear(); ONE.data.materials.append(mat('#5CA7DC', .45))
for p, e, s in (((-120, -170, 220), 900000, 90), ((190, -90, 120), 260000, 120)):
    l = bpy.data.lights.new('l', 'AREA'); l.energy = e; l.size = s; q = bpy.data.objects.new('l', l); col.objects.link(q); q.location = p; q.rotation_euler = (Vector((0, 0, 30)) - Vector(p)).to_track_quat('-Z', 'Y').to_euler()
cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); col.objects.link(cam); sc.camera = cam; cam.data.lens = 60; cam.data.clip_end = 3000; sc.render.engine = 'BLENDER_EEVEE_NEXT'; sc.render.resolution_x, sc.render.resolution_y = 900, 760; sc.view_settings.view_transform = 'AgX'
for nm, show, p, tgt in (('one-front', [ONE], (-70, -235, 120), (0, -4, 27)), ('four-front', list(parts.values()), (-70, -235, 120), (0, -4, 27)), ('one-top', [ONE], (0, -60, 300), (0, 0, 0)), ('one-back', [ONE], (170, 190, 110), (0, 0, 27))):
    for o in [ONE, *parts.values()]: o.hide_render = o not in show
    cam.location = p; cam.rotation_euler = (Vector(tgt) - Vector(p)).to_track_quat('-Z', 'Y').to_euler(); sc.render.filepath = f'{OUT}/{nm}.png'; bpy.ops.render.render(write_still=True)
