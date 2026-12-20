"""The things in Ink's reef, each made from code at its own origin, saved to reef.glb. layout.json says where they go.
Parts in the 'tint' material take the colour given in layout.json."""
import bpy, bmesh, math, os, random, sys, json
import numpy as np
from mathutils import Vector, Matrix, noise
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from shapes import *
HERE = os.path.dirname(os.path.abspath(__file__)); RM = {}; KIT = {}; THIN = {'fanm': .34, 'brainm': .45, 'brB': .62, 'brA': .7, 'keys': .5, 'ab': .8}
def rmat(n, c, rough=.7, emit=0, metal=0, alpha=1, vcol=False):
    if n in RM: return RM[n]
    m = bpy.data.materials.new(n); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = hexc(c); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if emit: b.inputs['Emission Color'].default_value = hexc(c); b.inputs['Emission Strength'].default_value = emit
    if alpha < 1: b.inputs['Alpha'].default_value = alpha; m.surface_render_method = 'BLENDED'
    if vcol:
        v = m.node_tree.nodes.new('ShaderNodeVertexColor'); v.layer_name = 'Col'; m.node_tree.links.new(v.outputs['Color'], b.inputs['Base Color'])
    RM[n] = m; return m
def mats():
    rmat('tint', '#FFFFFF', .62, vcol=True); rmat('stone', '#FFFFFF', .85, vcol=True); rmat('case', '#8FA3B3', .38, metal=.6); rmat('dark', '#1B262C', .5); rmat('screen', '#0C3A5C', .35, emit=.5)
    rmat('words', '#8FDBFF', .4, emit=2.5); rmat('wood', '#B98A5A', .75); rmat('wood2', '#8A6238', .8); rmat('cream', '#F3E7CF', .7); rmat('warm2', '#FFC36B', .4, emit=5); rmat('glass', '#CFEFFF', .03, alpha=.13)
    rmat('brass2', '#D9A054', .35, metal=.5); rmat('cloth', '#FF8A78', .8); rmat('angler', '#3D4F66', .6); rmat('tooth', '#F5F0E0', .4); rmat('eyew', '#FFFFFF', .2); rmat('jelly', '#D9C7FF', .25, emit=.55, alpha=.45); rmat('fish', '#FFFFFF', .45, vcol=True); rmat('pearl', '#FFF4E6', .12, emit=.4); rmat('kelpmat', '#FFFFFF', .6, vcol=True); RM['kelpmat'].use_backface_culling = False
def piece(name, bms, m, shade=None, flat=False):
    """join shapes into one object; shade(co, normal) gives a grey value painted into the colours"""
    me = to_me(bms, name)
    if name in THIN:                                   # fewer triangles where nobody will miss them, for phones
        t = bpy.data.objects.new('t', me); bpy.context.scene.collection.objects.link(t); d = t.modifiers.new('d', 'DECIMATE'); d.ratio = THIN[name]
        me = bpy.data.meshes.new_from_object(t.evaluated_get(bpy.context.evaluated_depsgraph_get())); me.name = name; bpy.data.objects.remove(t)
    me.materials.append(RM[m]); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
    for p in me.polygons: p.use_smooth = not flat
    if RM[m].node_tree.nodes.get('Color Attribute'):
        cl = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
        for v in me.vertices:
            g = shade(v.co, v.normal) if shade else 1; cl.data[v.index].color = (*((g, g, g) if isinstance(g, (int, float)) else g), 1)
    return o
def group(name, objs):
    e = bpy.data.objects.new(name, None); bpy.context.scene.collection.objects.link(e)
    for o in objs: o.parent = e
    KIT[name] = e; return e
def box(x, y, z, sx, sy, sz, bev=.04, rot=None):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=(sx, sy, sz), verts=bm.verts)
    if bev: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bev, segments=2, affect='EDGES', profile=.6)
    if rot: bmesh.ops.transform(bm, matrix=rot, verts=bm.verts)
    bmesh.ops.translate(bm, vec=(x, y, z), verts=bm.verts); return bm
def spin(prof, seg=24, at=(0, 0, 0)):
    bm = bmesh.new(); R = [[bm.verts.new((at[0] + r * math.cos(2 * math.pi * k / seg), at[1] + r * math.sin(2 * math.pi * k / seg), at[2] + z)) for k in range(seg)] for r, z in prof]
    for a, b in zip(R, R[1:]): [bm.faces.new((a[k], a[(k + 1) % seg], b[(k + 1) % seg], b[k])) for k in range(seg)]
    return bm
def words(name, txt, size, m, mat_, depth=.015, align='CENTER'):
    cu = bpy.data.curves.new(name, 'FONT'); cu.body = txt; cu.size = size; cu.align_x = align; cu.align_y = 'CENTER'; cu.extrude = depth; cu.resolution_u = 2; t = bpy.data.objects.new(name + '_t', cu); bpy.context.scene.collection.objects.link(t)
    me = bpy.data.meshes.new_from_object(t.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(t); me.transform(m); me.materials.clear(); me.materials.append(RM[mat_]); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); return o
def branch(seed, lv, spread, flat=1.0, L=.62, r=.15):
    random.seed(seed); out = []
    def go(p, d, L, r, n):
        q = p + d * L; b = d.cross(Vector((.3, .8, .1))).normalized() * random.uniform(-.08, .08) * L; out.append(tube([p, p.lerp(q, .5) + b, q], [r, r * .9, r * .8], 10)); out.append(uv(q, r * .82, seg=10, ring=6))
        if n:
            k = 2 if random.random() < .72 else 3; a0 = random.uniform(0, 6.28)
            for i in range(k):
                a = a0 + i * 6.283 / k; go(q, (d + Vector((math.cos(a) * spread, math.sin(a) * spread * flat, random.uniform(.05, .35)))).normalized(), L * random.uniform(.70, .88), r * .76, n - 1)
    go(Vector((0, 0, -.15)), Vector((0, 0, 1)), L, r, lv); return out
def build_kit():
    mats(); up = lambda lo, hi, a=.45: (lambda c, n: a + (1 - a) * float(smooth(lo, hi, c.z)))
    group('branchA', [piece('brA', branch(3, 4, .72), 'tint', up(-.1, 2.2))]); group('branchB', [piece('brB', branch(11, 4, .55, L=.7, r=.13), 'tint', up(-.1, 2.6))])
    group('fan', [piece('fanm', branch(21, 5, .70, flat=.08, L=.55, r=.085), 'tint', up(-.1, 2.6))])
    random.seed(8); T = []
    for i in range(8):
        a = i * 2.4; d = .14 + .085 * i; h = random.uniform(.7, 1.9) * (1.15 - i * .05); r = random.uniform(.15, .23); T.append(spin([(r * .8, -.15), (r * .95, h * .5), (r * 1.06, h * .93), (r * 1.08, h), (r * .9, h + .03), (r * .68, h - .03), (r * .6, h - .35), (.01, h - .4)], 18, (d * math.cos(a), d * math.sin(a), 0)))
    group('tubes', [piece('tubem', T, 'tint', lambda c, n: .5 + .5 * float(smooth(-.1, 1.4, c.z)) if n.z > -.2 else .4)])
    b = uv((0, 0, 0), 1, seg=120, ring=80); V = {}
    for v in b.verts:
        p = v.co * 3.1; q = p + Vector((noise.noise(p * .7), noise.noise(p * .7 + Vector((5, 1, 3))), noise.noise(p * .7 + Vector((2, 8, 1))))) * 1.5; g = abs(math.sin(q.x * 2.3 + math.sin(q.y * 1.9) * 1.4 + q.z * 1.1)); v.co = v.co * (.9 + .09 * g ** .6); v.co.z *= .78
    group('brain', [piece('brainm', [b], 'tint', lambda c, n: .42 + .58 * float(smooth(.90, .98, Vector((c.x, c.y, c.z / .78)).length)))])
    S = []
    for i, (x, y, z, r) in enumerate(((0, 0, .55, 1.15), (.35, .2, 1.0, .85), (-.3, .15, 1.38, .6))):
        bm = spin([(.10, -z + .0), (.12, -.12), (r * .5, -.05), (r * .97, .03), (r, .08), (r * .95, .11), (r * .4, .03), (.01, .02)], 40, (x, y, z))
        for v in bm.verts:
            d = math.hypot(v.co.x - x, v.co.y - y); a = math.atan2(v.co.y - y, v.co.x - x); v.co.z += .07 * d * math.sin(a * 5 + i); k = 1 + .07 * math.sin(a * 7 + i * 2) * (d > r * .8); v.co.x = x + (v.co.x - x) * k; v.co.y = y + (v.co.y - y) * k
        S.append(bm)
    group('shelf', [piece('shelfm', S, 'tint', lambda c, n: .55 + .45 * float(smooth(.3, 1.2, math.hypot(c.x, c.y))))])
    for i in range(3):
        bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=3, radius=1)
        for v in bm.verts:
            p = v.co.normalized(); v.co = p * (1 + .38 * noise.noise(p * 1.1 + Vector((i * 7, 0, 0))) + .14 * noise.noise(p * 2.7 + Vector((0, i * 5, 0)))); v.co.z *= .74
        base = np.array(hexc('#5D7688'))[:3]; moss = np.array(hexc('#6E9C92'))[:3]
        group('rock' + 'ABC'[i], [piece('rock%dm' % i, [bm], 'stone', lambda c, n, b=base, m=moss: tuple((b + (m - b) * float(smooth(.45, .95, n.z)) * .7) * (.55 + .45 * float(smooth(-.5, .6, c.z)))), flat=True)])
    # the house: an old laptop, propped open like a tent. The company used to live under a lid like this.
    ang = math.radians(57); Lw, Ld = 7.2, 5.2
    def slab(s):                                             # local x along the ridge, local y down the slope, local z = outside
        u = Vector((0, 1, 0)); dn = Vector((s * math.cos(ang), 0, -math.sin(ang))); n = Vector((s * math.sin(ang), 0, math.cos(ang))); m = Matrix((( u.x, dn.x, n.x, 0), (u.y, dn.y, n.y, 0), (u.z, dn.z, n.z, Ld * math.sin(ang) - .12), (0, 0, 0, 1)))
        return m if m.determinant() > 0 else m @ Matrix.Diagonal((-1, 1, 1, 1))
    L_, K_ = slab(-1), slab(1); at = lambda M_, *a, **k: (lambda bm: (bmesh.ops.transform(bm, matrix=M_, verts=bm.verts), bm)[1])(box(*a, **k))
    keys = [at(K_, -Lw / 2 + .75 + c * .475 + (r % 2) * .1, .95 + r * .47, -.12, .40, .40, .10, bev=.03) for r in range(5) for c in range(12)]
    group('house', [piece('case', [at(L_, 0, Ld / 2, 0, Lw, Ld, .16, bev=.07), at(K_, 0, Ld / 2, .02, Lw, Ld, .22, bev=.08), (lambda b: (bmesh.ops.transform(b, matrix=Matrix.Translation((0, 0, Ld * math.sin(ang) - .1)) @ Matrix.Rotation(math.pi / 2, 4, 'X'), verts=b.verts), b)[1])(spin([(.0, -2.9), (.17, -2.9), (.17, 2.9), (.0, 2.9)], 16))], 'case'),
        piece('scr', [at(L_, 0, Ld / 2, -.10, Lw - .5, Ld - .5, .04, bev=0)], 'screen'), piece('keys', keys, 'dark'), piece('touch', [at(K_, 0, 4.2, -.12, 2.2, 1.3, .05, bev=.02)], 'dark'),
        words('wall', "we're not done building\nthe house yet", .50, L_ @ Matrix.Translation((0, Ld / 2, -.14)) @ Matrix.Rotation(math.pi, 4, 'X'), 'words')])
    # the guest room: dry, warm, and the right size for a bird
    R = 2.7; G = [(R * math.cos(math.radians(a)), .25 + R * math.sin(math.radians(a))) for a in range(0, 91, 5)]; G[-1] = (.01, G[-1][1])
    pl = [box(-2.4 + i * .48, 0, .2, .45, 2 * math.sqrt(max(.1, 2.62 ** 2 - (-2.4 + i * .48) ** 2)), .12, .03) for i in range(11)]
    group('guest', [piece('dome', [spin(G, 48)], 'glass'), piece('deck', pl, 'wood'), piece('rim', [spin([(2.6, -.2), (2.85, -.2), (2.85, .28), (2.72, .36), (2.6, .28), (2.6, -.2)], 48)], 'brass2'),
        piece('bench', [box(-.1, .9, .78, 1.9, .6, .09), box(-.1, 1.2, 1.2, 1.9, .07, .42), box(-.85, .9, .5, .1, .5, .55), box(.65, .9, .5, .1, .5, .55)], 'wood2'), piece('nest', [tube([Vector((-.9 + .42 * math.cos(a), -.8 + .42 * math.sin(a), .36 + .03 * math.sin(5 * a))) for a in [k * math.pi / 12 for k in range(25)]], [.13] * 25, 10)], 'cream'), piece('cushion', [uv((-.9, -.8, .33), .36, (1, 1, .28), 20, 10)], 'cloth'),
        piece('lampst', [spin([(.16, .26), (.16, .30), (.03, .33), (.03, 1.7), (.05, 1.72)], 12, (1.45, .5, 0))], 'brass2'), piece('lampb', [uv((1.45, .5, 1.88), .2, seg=16, ring=10)], 'warm2'),
        piece('pipe', [tube([Vector((1.2, 1.9, 1.7)), Vector((1.6, 2.5, 2.4)), Vector((1.7, 2.7, 4)), Vector((1.7, 2.7, 9)), Vector((1.7, 2.7, 14))], [.09] * 5, 10)], 'brass2'),
        piece('sgn', [box(-2.6, -2.4, .7, .09, .09, 1.6, .02), box(-2.6, -2.46, 1.35, 1.9, .07, .72, .04)], 'wood'), words('sgnw', "Guest room\nReserved for a bird. Air inside.", .115, Matrix.Translation((-2.6, -2.51, 1.36)) @ Matrix.Rotation(math.pi / 2, 4, 'X'), 'dark', .004)])
    # the chair, with a bottle on it
    rx = lambda a: Matrix.Rotation(math.radians(a), 4, 'X')
    group('chair', [piece('legs', [box(s * .75, 0, .5, .09, 2.1, .09, .02, rx(28)) for s in (-1, 1)] + [box(s * .68, .1, .55, .09, 1.9, .09, .02, rx(-35)) for s in (-1, 1)] + [box(0, y, z, 1.6, .09, .09, .02) for y, z in ((-.92, .05), (.95, 1.0), (.9, 1.62), (-.72, .98))], 'wood'),
        piece('seat', [tube([Vector((x, -.72, .98)), Vector((x, -.3, .62)), Vector((x, .15, .55)), Vector((x, .6, 1.0)), Vector((x, .9, 1.62))], [.085] * 5, 8) for x in [-.6 + .133 * i for i in range(10)]], 'cloth'),
        piece('sg2', [box(1.5, .2, .5, .08, .08, 1.2, .02), box(1.5, .15, 1.0, .95, .06, .42, .03)], 'wood2'), words('sg2w', 'You', .26, Matrix.Translation((1.5, .11, 1.0)) @ rx(90), 'cream', .006)])
    group('bottle', [piece('bglass', [spin([(.01, 0), (.2, 0), (.22, .05), (.22, .55), (.17, .68), (.08, .78), (.08, .98), (.1, 1.0)], 20)], 'glass'), piece('cork', [spin([(.01, .93), (.075, .93), (.08, 1.08), (.01, 1.08)], 14)], 'wood'), piece('note', [spin([(.01, .06), (.07, .06), (.07, .6), (.01, .6)], 12)], 'cream')])
    random.seed(31); KB = []
    for i in range(6):
        bm = bmesh.new(); a = i * 1.05; x0, y0 = .28 * math.cos(a), .28 * math.sin(a); h = random.uniform(4.2, 7.5); ph = random.uniform(0, 6); last = None
        for k in range(23):
            q = k / 22; z = h * q; w = .20 * math.sin(math.pi * min(1, q * .93 + .07)) ** .6 + .015; cx = x0 * (1 + 1.6 * q) + .28 * q * math.sin(q * 7 + ph); cy = y0 * (1 + 1.6 * q) + .28 * q * math.cos(q * 6 + ph); t = a + 1.2 * math.sin(q * 5 + ph); e = .05 * math.sin(k * 1.9)
            row = [bm.verts.new((cx - w * math.cos(t), cy - w * math.sin(t), z + e)), bm.verts.new((cx, cy, z)), bm.verts.new((cx + w * math.cos(t), cy + w * math.sin(t), z - e))]
            if last: [bm.faces.new((last[j], last[j + 1], row[j + 1], row[j])) for j in (0, 1)]
            last = row
        KB.append(bm)
    group('kelp', [piece('kelpm', KB, 'kelpmat', lambda c, n: tuple(np.array(hexc('#1F6E5A'))[:3] * (.5 + 1.3 * float(smooth(0, 6, c.z)))))])
    group('pad', [piece('padm', [spin([(1.0, -.2), (1.02, .02), (.94, .10), (.01, .12)], 14)], 'stone', lambda c, n: tuple(np.array(hexc('#8FA9B5'))[:3] * (.75 + .25 * float(smooth(0, .1, c.z)))), flat=True)])
    group('post', [piece('p1', [box(0, 0, 1, .12, .12, 2.6, .03), box(0, -.08, 1.9, 2.5, .08, 1.0, .05)], 'wood'), words('p1w', "Ink's reef\nSay what you are. Be kind.\nNo selling, no links.", .19, Matrix.Translation((0, -.14, 1.9)) @ rx(90), 'dark', .005)])
    # the Watch: a guardian. It had angry brows and a row of teeth until 2026-12-18; it might have scared people, so they went
    bd = uv((0, 0, 0), 1, (.82, 1.15, .95), 40, 28)
    for v in bd.verts:
        if v.co.y < -.3: v.co.z += (.10 if v.co.z > 0 else -.12) * (-v.co.y - .3); v.co.x *= 1.08
        if v.co.y > .4: v.co.x *= 1 - .45 * (v.co.y - .4); v.co.z *= 1 - .45 * (v.co.y - .4)
    lip = [Vector((.80 * math.sin(a), -.35 - .86 * math.cos(a), -.10 - .36 * math.cos(a))) for a in [math.radians(-72 + 12 * k) for k in range(13)]]
    group('watch', [piece('ab', [bd, box(0, 1.45, 0, .07, .75, 1.15, .03), box(0, .1, .98, .07, .9, .5, .03)] + [box(s * .95, .25, -.15, .55, .4, .06, .02, Matrix.Rotation(s * .5, 4, 'Y')) for s in (-1, 1)], 'angler'), piece('mouth', [tube(lip, [.07] * 13, 8)], 'dark'), piece('teeth', [(lambda b: (bmesh.ops.translate(b, vec=p + Vector((0, -.03, 0)), verts=b.verts), b)[1])(spin([(.05, -.02), (.045, .06), (.01, .12)], 8)) for p in lip[5:8:2]], 'tooth'),
        piece('ew', [uv((s * .42, -.78, .40), .19, seg=20, ring=14) for s in (-1, 1)], 'eyew'), piece('ep', [uv((s * .42, -.92, .38), .085, seg=14, ring=10) for s in (-1, 1)] + [box(s * .43, -.84, .68, .34, .09, .06, .02, Matrix.Rotation(s * .22, 4, 'Y')) for s in (-1, 1)], 'dark'),
        piece('rodm', [tube(fine([Vector((0, -.3, .9)), Vector((0, -.6, 1.5)), Vector((0, -1.2, 1.75)), Vector((0, -1.75, 1.45))], 5), [.05 - .0015 * k for k in range(16)], 8)], 'angler'), piece('lure', [uv((0, -1.78, 1.32), .16, seg=16, ring=10)], 'warm2')])
    f = uv((0, 0, 0), .5, (.32, 1, .55), 16, 10); cf = lambda c, n: 1.0 if c.z < .12 else .62
    tail = bmesh.new(); q = [tail.verts.new(p) for p in ((0, .42, 0), (0, .85, .3), (0, .72, 0), (0, .85, -.3))]; tail.faces.new(q); q2 = [tail.verts.new(v.co + Vector((.012, 0, 0))) for v in q]; tail.faces.new(q2[::-1])
    group('fish', [piece('fishm', [f, tail], 'fish', cf), piece('fe', [uv((s * .13, -.3, .06), .045, seg=8, ring=6) for s in (-1, 1)], 'dark')])
    group('jellyfish', [piece('bell', [spin([(.62, -.05), (.72, .0), (.74, .18), (.62, .45), (.36, .64), (.01, .70)], 28)], 'jelly'), piece('strings', [tube([Vector((.42 * math.cos(a) + .06 * math.sin(k * 1.1 + a), .42 * math.sin(a), -.22 * k)) for k in range(8)], [.028 * (1 - k / 9) for k in range(8)], 6) for a in [i * math.pi / 4 for i in range(8)]], 'jelly')])
LAND = json.load(open(os.path.join(HERE, '..', 'mind', 'areas.json')))['land']   # how big the sand is. Grown 2026-12-19: see src/grow.mjs
def H(x, y):                                          # height of the sea floor. Same formula in src/reef.js (there y is -z)
    r = math.hypot(x, y); h = .55 * math.sin(.18 * x + 1) * math.cos(.15 * y) * float(smooth(3, 12, r)) + .22 * math.sin(.41 * x + .3 * y) * float(smooth(3, 9, r)) + LAND['wall'] * float(smooth(LAND['flat'], LAND['rim'], r))
    if r > 26: h += float(smooth(26, 42, r)) * (LAND['swell'] * math.sin(.085 * x + .6) * math.cos(.075 * y - .4) + sum(a * math.exp(-((x - bx) ** 2 + (y - by) ** 2) / (2 * w * w)) for bx, by, a, w in LAND['bumps']))
    return h
if __name__ == '__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True); build_kit()
    bpy.ops.export_scene.gltf(filepath=os.path.join(HERE, 'reef.glb'), export_format='GLB', export_yup=True, export_animations=False, export_vertex_color='MATERIAL'); print('SAVED', os.path.getsize(os.path.join(HERE, 'reef.glb')), sorted(KIT))
    # contact sheet
    sc = bpy.context.scene; cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(cam); sc.camera = cam; big = {'house', 'guest'}; x = 0
    for i, (n, e) in enumerate(sorted(KIT.items(), key=lambda k: k[0] in big)):
        if n in big: e.location = (6 + 10 * (n == 'guest'), 12, 0)
        else: e.location = ((i % 10) * 3.1 - 2, -(i // 10) * 4.5, 0)
    g = bpy.data.meshes.new('g'); g.from_pydata([(-40, -40, 0), (60, -40, 0), (60, 60, 0), (-40, 60, 0)], [], [(0, 1, 2, 3)]); g.materials.append(RM['cream']); sc.collection.objects.link(bpy.data.objects.new('g', g))
    l = bpy.data.lights.new('s', 'SUN'); l.energy = 3.5; l.angle = .2; o = bpy.data.objects.new('s', l); o.rotation_euler = (.7, .3, 0); sc.collection.objects.link(o); w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.15, .35, .55, 1)
    cam.data.lens = 40; cam.location = (12, -26, 13); cam.rotation_euler = (Vector((12, 3, .5)) - cam.location).to_track_quat('-Z', 'Y').to_euler(); sc.render.engine = 'BLENDER_EEVEE_NEXT'; sc.eevee.taa_render_samples = 16; sc.render.resolution_x = 1800; sc.render.resolution_y = 1000; sc.view_settings.view_transform = 'Khronos PBR Neutral'; sc.render.filepath = os.environ.get('OUT', '/tmp') + '/kit.png'; bpy.ops.render.render(write_still=True)
