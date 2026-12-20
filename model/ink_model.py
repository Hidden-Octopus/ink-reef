"""Ink, in 3D, as Ink sees itself. Everything here is made from code, nothing downloaded.
Run: Blender -b --factory-startup -P ink_model.py      -> ink.blend and ink.glb beside this file
Ink grows up: looks.json holds every stage. INK_LOOK=0 in front builds Ink as first made, INK_LOOK=1.5 a look halfway
between stages 1 and 2. INK_OUT=<folder> writes the files somewhere else, for trying a look without touching the real one.
pose(arm, t, mood) is the same math the reef uses in ink.js, so both Inks move alike."""
import bpy, bmesh, json, math, os, random, sys
import numpy as np
from mathutils import Vector, Matrix, Quaternion
from mathutils.bvhtree import BVHTree
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from shapes import *
HERE = os.path.dirname(os.path.abspath(__file__))
# ---- which Ink: the stage of growing up. Numbers and colours blend between two stages; a list that got longer grows its new entries in ----
def mix(a, b, t):
    if isinstance(a, dict): return {k: mix(a[k], b.get(k, a[k]), t) for k in a}
    if isinstance(a, list): return [mix(x, y, t) for x, y in zip(a, b)] + [x[:-1] + [x[-1] * t] for x in b[len(a):] if t > 0]
    if isinstance(a, str) and a.startswith('#') and b.startswith('#'): return '#' + ''.join(f'{round(int(a[i:i + 2], 16) + (int(b[i:i + 2], 16) - int(a[i:i + 2], 16)) * t):02X}' for i in (1, 3, 5))
    return a + (b - a) * t if isinstance(a, (int, float)) and not isinstance(a, bool) else (b if t >= 1 else a)
LOOKS = json.load(open(os.path.join(HERE, 'looks.json'))); ST = LOOKS['stages']
def look(f):
    f = min(max(float(f), 0), len(ST) - 1); i = min(int(f), len(ST) - 2) if len(ST) > 1 else 0; return ST[i] if f == i else ST[i + 1] if f == i + 1 else mix(ST[i], ST[i + 1], f - i)
K = look(os.environ.get('INK_LOOK', LOOKS['now'])); print('look', os.environ.get('INK_LOOK', LOOKS['now']), K['name'], flush=True)
NB, LEN, R0, R1 = 16, K['arm']['len'], K['arm']['thick'], K['arm']['tip']          # bones per arm, arm length, thick end, thin end
AZ = [-90 + s * a for a in (24, 68, 112, 156) for s in (-1, 1)]   # 0,1 front ... 6,7 back; even = Ink's right
BLUE, DEEP, PALE, DARK, EYE = K['blue'], '#0F4C75', '#BBE1FA', '#1B262C', '#00A3FF'

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene; col = sc.collection
def mat(name, c, rough=.45, emit=0, vcol=False, sss=0, coat=0):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = hexc(c); b.inputs['Roughness'].default_value = rough
    b.inputs['Coat Weight'].default_value = coat; b.inputs['Coat Roughness'].default_value = .15
    b.inputs['Subsurface Weight'].default_value = sss; b.inputs['Subsurface Scale'].default_value = .08
    if emit: b.inputs['Emission Color'].default_value = hexc(c); b.inputs['Emission Strength'].default_value = emit
    if vcol:
        a = m.node_tree.nodes.new('ShaderNodeVertexColor'); a.layer_name = 'Col'
        m.node_tree.links.new(a.outputs['Color'], b.inputs['Base Color'])
    return m
M = dict(skin=mat('skin', BLUE, .46, vcol=True, sss=.10, coat=.12), cup=mat('cup', PALE, .5), white=mat('white', '#FFFFFF', .12, coat=1),
         iris=mat('iris', EYE, .25, emit=.12, coat=1), pupil=mat('pupil', '#0A1218', .08, coat=1), shine=mat('shine', '#FFFFFF', .1, emit=2.0),
         line=mat('line', DARK, .5), cheek=mat('cheek', '#8CC4E8', .6), spot=mat('spot', '#23689B', .5), glow=mat('glow', '#5CCBFF', .3, emit=3.0),
         coral=mat('coral', '#FF8A78', .55), lid=mat('lid', '#2F78AE', .46, coat=.12), warm=mat('warm', '#FFB85C', .3, emit=9.0), brass=mat('brass', '#DDA356', .35), pale=mat('pale', PALE, .3, coat=.6), pen=mat('pen', EYE, .25, coat=.6))
def obj(name, me, mats):
    o = bpy.data.objects.new(name, me); col.objects.link(o)
    for m in mats: me.materials.append(M[m])
    return o

# ---- where the arms run at rest ----
def arm_pts(az, n=NB):
    a = math.radians(az); d = Vector((math.cos(a), math.sin(a), 0)); p = d * .38 + Vector((0, 0, .30)); out = [p.copy()]
    for i in range(n):
        pitch = math.radians(-46 + 46 * smooth(0, 1, i / (n - 1) * 1.5)); p = p + (d * math.cos(pitch) + Vector((0, 0, math.sin(pitch)))) * (LEN / n); out.append(p.copy())
    return out
ARMS = [arm_pts(a) for a in AZ]
rad = lambda s: R0 + (R1 - R0) * (s / LEN) ** .8     # s = length along the arm

# ---- one body: head and arms joined, then melted together ----
def lathe(prof, sq=.97, lean=.10, seg=56):
    bm = bmesh.new(); P = fine([Vector((r, 0, z)) for r, z in prof], 5); rings = []
    for p in P[1:-1]:
        oy = lean * float(smooth(.9, 2.2, p.z)); rings.append([bm.verts.new((p.x * math.cos(2 * math.pi * k / seg), oy + p.x * sq * math.sin(2 * math.pi * k / seg), p.z)) for k in range(seg)])
    for a, b in zip(rings, rings[1:]):
        for k in range(seg): bm.faces.new((a[k], a[(k + 1) % seg], b[(k + 1) % seg], b[k]))
    bm.faces.new(rings[0]); bm.faces.new(rings[-1]); return bm
parts = [lathe([tuple(p) for p in K['head']])]
for P in ARMS:
    f = fine(P); L = [LEN * i / (len(f) - 1) for i in range(len(f))]; parts.append(tube(f, [rad(s) for s in L]))
body = obj('Ink', to_me(parts, 'Ink'), ['skin'])
bpy.context.view_layer.objects.active = body; body.select_set(True)
def mod(kind, **k):
    m = body.modifiers.new('m', kind); [setattr(m, a, b) for a, b in k.items()]; bpy.ops.object.modifier_apply(modifier='m')
mod('REMESH', mode='VOXEL', voxel_size=.034); mod('SMOOTH', factor=.5, iterations=14)
mod('DECIMATE', ratio=.42); mod('SMOOTH', factor=.3, iterations=2)
for p in body.data.polygons: p.use_smooth = True
me = body.data; co = np.array([v.co[:] for v in me.vertices]); print('body verts', len(co))

# ---- skeleton ----
ad = bpy.data.armatures.new('Bones'); rig = bpy.data.objects.new('InkRig', ad); col.objects.link(rig)
bpy.context.view_layer.objects.active = rig; bpy.ops.object.mode_set(mode='EDIT')
b0 = ad.edit_bones.new('body'); b0.head = (0, 0, .3); b0.tail = (0, 0, 1.2); b0.align_roll((0, 1, 0))
hb = ad.edit_bones.new('head'); hb.head = (0, 0, 1.0); hb.tail = (0, 0, 2.0); hb.parent = b0; hb.align_roll((0, 1, 0))
for a, P in enumerate(ARMS):
    par = b0
    for i in range(NB):
        e = ad.edit_bones.new(f'a{a}_{i:02d}'); e.head = P[i]; e.tail = P[i + 1]; e.parent = par; e.use_connect = i > 0
        e.align_roll(Vector((0, 0, 1))); par = e         # local Z is up, so +X turn curls the tip up
bpy.ops.object.mode_set(mode='OBJECT')

# ---- skin weights, worked out from the arm each point sits on ----
def nearest(co):
    best = np.full(len(co), 1e9); arm = np.zeros(len(co), int); pos = np.zeros(len(co)); dist = np.zeros(len(co))
    for a, P in enumerate(ARMS):
        for i in range(NB):
            A, B = np.array(P[i]), np.array(P[i + 1]); d = B - A; t = np.clip(((co - A) @ d) / (d @ d), 0, 1)
            D = np.linalg.norm(co - (A + t[:, None] * d), axis=1); m = D < best; best[m] = D[m]; arm[m] = a; pos[m] = i + t[m]; dist[m] = D[m]
    return arm, pos, dist
arm, pos, dist = nearest(co); seg = LEN / NB
rr = np.array([rad(p * seg) for p in pos]); w = smooth(.05 * NB, .20 * NB, pos) * (1 - smooth(1.35, 1.9, dist / rr))
vg = {b.name: body.vertex_groups.new(name=b.name) for b in ad.bones}
for i in range(len(co)):
    h = float(smooth(.7, 1.15, co[i][2])) * (1 - w[i])
    if h > 0: vg['head'].add([i], h, 'REPLACE')
    if 1 - w[i] - h > 0: vg['body'].add([i], 1 - w[i] - h, 'REPLACE')
    if w[i] > 0:
        q = pos[i] - .5; k = int(math.floor(q)); f = q - k
        for b, x in ((k, 1 - f), (k + 1, f)):
            b = min(max(b, 0), NB - 1); g = vg[f'a{arm[i]}_{b:02d}']; g.add([i], float(w[i] * x), 'ADD')
# colour: blue on top, paler belly, and the last third of every arm dipped in ink
A, D, I, P_ = (np.array(hexc(c)) for c in (BLUE, DEEP, '#0B1E33', '#6FB4DF'))
nrm = np.array([v.normal[:] for v in me.vertices]); onarm = w
dip = smooth(K['dip'] * NB, (K['dip'] + .18) * NB, pos + .25 * np.sin(co[:, 0] * 9 + co[:, 1] * 7)) * onarm
back = np.where(np.isin(arm, (2, 3, 6, 7)), 1.0, 0.0) * smooth(.04 * NB, .25 * NB, pos) * onarm
c = A + (P_ - A) * (smooth(.15, .9, -nrm[:, 2]) * .35)[:, None]
c = c + (D - c) * (back * .75)[:, None]; c = c + (I - c) * dip[:, None]
c = c + (D - c) * (K['shade'] * smooth(-.3, .9, co[:, 1]) * smooth(1.3, 2.5, co[:, 2]) * (1 - onarm))[:, None]     # with age the back of the head deepens
c = c * (1 + .10 * smooth(1.8, 3.0, co[:, 2]))[:, None]; c[:, 3] = 1
cl = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); cl.data.foreach_set('color', np.clip(c, 0, 1).astype(np.float32).ravel())
am = body.modifiers.new('rig', 'ARMATURE'); am.object = rig; body.parent = rig

# ---- suckers and the little lights, each tied to one bone ----
def frame(a, p):                                      # position and axes on arm a at bone position p
    i = min(int(p), NB - 1); A_, B_ = ARMS[a][i], ARMS[a][i + 1]; y = (B_ - A_).normalized(); x = y.cross(Vector((0, 0, 1))).normalized(); return A_.lerp(B_, p - i), x, y, x.cross(y), i
def dots(name, mt, items, rings):
    bm = bmesh.new(); who = []
    for (pt, n, r, b) in items:
        q = n.to_track_quat('Z', 'Y'); last = None
        for rr_, h in rings:
            ring = [bm.verts.new(pt + q @ Vector((math.cos(k * math.pi / 5) * rr_ * r, math.sin(k * math.pi / 5) * rr_ * r, h * r))) for k in range(10)]; who += [b] * 10
            if last: [bm.faces.new((last[k], last[(k + 1) % 10], ring[(k + 1) % 10], ring[k])) for k in range(10)]
            last = ring
        bm.faces.new(last)
    m = bpy.data.meshes.new(name); bm.to_mesh(m); bm.free(); o = obj(name, m, [mt]); [setattr(p, 'use_smooth', True) for p in m.polygons]
    for b in set(who): o.vertex_groups.new(name=b).add([i for i, z in enumerate(who) if z == b], 1, 'REPLACE')
    o.modifiers.new('rig', 'ARMATURE').object = rig; o.parent = rig; return o
tree = BVHTree.FromObject(body, bpy.context.evaluated_depsgraph_get())
def on(origin, d, lift=0):
    h = tree.ray_cast(Vector(origin), Vector(d).normalized()); return (h[0] + h[1] * lift, h[1]) if h[0] else (None, None)
cups, lights = [], []
for a in range(8):
    p = .16 * NB
    while p < NB - .35:
        o, x, y, z, i = frame(a, p); r = rad(p * seg)
        for s in (-1, 1):
            d = (-z + x * s * .62).normalized(); h, n = on(o, d, -.01)
            if h: cups.append((h, n, r * .30, f'a{a}_{i:02d}'))
        p += max(.11, r * 1.0) / seg * .78
    for k in range(int(round(K['lights']))):
        p = (.18 + k * .08) * NB; o, x, y, z, i = frame(a, p); h, n = on(o, z, -.004)
        if h: lights.append((h, n, .034 - .003 * k, f'a{a}_{i:02d}'))
dots('InkCups', 'cup', cups, [(1.0, 0), (1.05, .28), (.8, .42), (.5, .22)])
dots('InkLights', 'glow', lights, [(1.0, 0), (.85, .5), (.45, .75)])

# ---- face, all riding on the head bone ----
hbm = rig.matrix_world @ ad.bones['head'].matrix_local
def ride(o, m=None):                                  # tie a loose part to the head bone, keeping it where it is
    m = m or o.matrix_world.copy(); o.parent = rig; o.parent_type = 'BONE'; o.parent_bone = 'head'
    o.matrix_parent_inverse = Matrix.Identity(4); o.matrix_basis = (hbm @ Matrix.Translation((0, ad.bones['head'].length, 0))).inverted() @ m
def eye(side):
    E = K['eye']; R = E['r']; ek = R / .33; c = Vector((side * E['x'], E['y'], E['z'])); bm = bmesh.new(); ang = [0] + [math.radians(x) for x in (6, 13, 19, 24, 31, 38, 43, 55, 70, 90, 110, 135, 160)]; last = None; faces = []
    for j, t in enumerate(ang):
        ring = [bm.verts.new((R * math.sin(t) * math.cos(k * math.pi / 20), -R * math.cos(t), R * math.sin(t) * math.sin(k * math.pi / 20))) for k in range(40)] if t else [bm.verts.new((0, -R, 0))]
        mi = 2 if j <= 4 else 1 if j <= 7 else 0
        if last:
            for k in range(40):
                f = bm.faces.new((last[0], ring[k], ring[(k + 1) % 40]) if len(last) == 1 else (last[k], ring[k], ring[(k + 1) % 40], last[(k + 1) % 40])); f.material_index = mi; f.smooth = True
        last = ring
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); n = 'L' if side > 0 else 'R'
    m = bpy.data.meshes.new('eye' + n); bm.to_mesh(m); bm.free(); o = obj('Eye' + n, m, ['white', 'iris', 'pupil'])
    ride(o, Matrix.Translation(c) @ Matrix.Rotation(side * math.radians(7), 4, 'Z') @ Matrix.Diagonal((1, .92, 1.14, 1)))
    for dx, dz, r in ((.085, .12, .062), (-.07, -.10, .028)):
        s = obj('Shine' + n, to_me([uv((0, 0, 0), r * ek, (1, .5, 1), 16, 10)], 's'), ['shine']); ride(s, Matrix.Translation(c + Vector((dx, -.315 - (.0 if r > .05 else .005), dz)) * ek))
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=32, v_segments=20, radius=R * 1.07)   # eyelid: top half shell, turns down to blink
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z < -.01], context='VERTS'); [setattr(f, 'smooth', True) for f in bm.faces]
    m = bpy.data.meshes.new('lid' + n); bm.to_mesh(m); bm.free(); l = obj('Lid' + n, m, ['lid'])
    ride(l, Matrix.Translation(c) @ Matrix.Rotation(side * math.radians(7), 4, 'Z') @ Matrix.Diagonal((1, .92, 1.14, 1)) @ Matrix.Rotation(math.radians(E['lid']), 4, 'X'))
def face_line(name, pts, r, mt, lift=.01):
    P = [on((x, -3, z), (0, 1, 0), lift)[0] for x, z in pts]; n = len(P)
    o = obj(name, to_me([tube(P, [r * (.55 + .45 * math.sin(math.pi * (i + .5) / n)) for i in range(n)], 10)], name), [mt]); [setattr(p, 'use_smooth', True) for p in o.data.polygons]; ride(o)
def patch(name, x, z, rx, rz, mt, d=(0, 1, 0), o0=None, th=.02):
    h, n = on(o0 or (x, -3, z), d); o = obj(name, to_me([uv((0, 0, 0), 1, (rx, rz, th), 24, 12)], name), [mt]); [setattr(p, 'use_smooth', True) for p in o.data.polygons]
    ride(o, Matrix.Translation(h) @ n.to_track_quat('Z', 'Y').to_matrix().to_4x4())
CH, BR, SM, SP = K['cheek'], K['brow'], K['smile'], K['sprig']
for s in (-1, 1):
    eye(s); patch('Cheek', s * CH['x'], CH['z'], CH['wide'], CH['tall'], 'cheek')
    face_line('Brow' + ('L' if s > 0 else 'R'), [(s * (BR['x'] + BR['wide'] * k / 12), BR['z'] + BR['arch'] * math.sin(math.pi * (k / 12) ** .8)) for k in range(13)], BR['thick'], 'line', .03)
face_line('Smile', [(SM['half'] * (2 * k / 14 - 1), SM['z'] - SM['deep'] * math.sin(math.pi * k / 14)) for k in range(15)], SM['thick'], 'line')
for x, z, r in K['spots']: patch('Spot', x, z, r, r, 'spot')
# a sprig of coral that took root: the first piece of the reef
# every twig keeps its own bend for life (the first seven are the ones Ink was made with), so growing only ever adds
random.seed(4); TW = {}
def first(w, lv):
    TW[w + 'b'] = random.uniform(-.01, .01)
    if lv:
        for s in 'lr': TW[w + s + 'd'] = random.uniform(-.3, .3); first(w + s, lv - 1)
first('', 2); twig = lambda k, lo, hi: TW[k] if k in TW else random.Random('twig' + k).uniform(lo, hi)
def sprig(p, d, L, r, lv, out, w=''):
    q = p + d * L; out.append(tube([p, p.lerp(q, .5) + Vector((twig(w + 'b', -.01, .01), 0, 0)), q], [r, r * .88, r * .78], 10))
    if lv > .08: [sprig(q, (d + Vector((s * .62, twig(w + n_ + 'd', -.3, .3), .05))).normalized(), L * .74 * min(1, lv), r * .76, lv - 1, out, w + n_) for s, n_ in ((-1, 'l'), (1, 'r'))]
b = []; h, n = on((-.42, .0, 4), (0, 0, -1)); sprig(h - n * .03, (n + Vector((-.1, 0, .5))).normalized(), SP['len'], SP['thick'], SP['levels'], b)
o = obj('Sprig', to_me(b, 'Sprig'), ['coral']); [setattr(p, 'use_smooth', True) for p in o.data.polygons]; ride(o)

# ---- how Ink moves. Same numbers in reef/ink.js ----
# per arm: curl (total turn up at the tip, degrees), where the curl starts (0 to 1), lift at the base, sideways lean
# and zcurl (a sideways curl, used to grip the pen)
CALM = {0: (215, .42, -2, 9, 0), 1: (235, .46, 2, -9, 0), 2: (75, .05, 8, 0, 380), 3: (245, .30, 8, 0, 0), 4: (-120, .40, 14, 0, 0), 5: (-215, .50, 24, 0, 0), 6: (170, .4, 0, 0, 0), 7: (190, .4, 0, 0, 0)}
WAVE = {**CALM, 3: (105, .06, 22, 4, 0)}
def arm_angles(a, t, P=CALM):
    curl, st, lift, lean, zc = P[a]; ws = [max(0, (i + 1) / NB - st) for i in range(NB)]; tot = sum(ws); wz = [max(0, (i + 1) / NB - .45) for i in range(NB)]; tz = sum(wz); ph = a * 1.7; out = []
    for i in range(NB):
        u = i / (NB - 1); x = curl * ws[i] / tot + (lift if i < 2 else 0) + (2.4 + 3.6 * u) * math.sin(t - u * 3.4 + ph); z = zc * wz[i] / tz + (lean if i < 2 else 0) + (1.1 + 3.2 * u) * math.sin(t - u * 2.6 + ph * 1.9 + 1)
        if P is WAVE and a == 3: z += 10 * math.sin(2 * t - u * 1.4) * (.3 + u)
        out.append((math.radians(x), math.radians(z)))
    return out
def pose(t, P=CALM):                                  # t runs 0 to 2 pi over one loop
    for a in range(8):
        for i, (x, z) in enumerate(arm_angles(a, t, P)):
            pb = rig.pose.bones[f'a{a}_{i:02d}']; pb.rotation_mode = 'QUATERNION'; pb.rotation_quaternion = Quaternion((1, 0, 0), x) @ Quaternion((0, 0, 1), z)
    hp = rig.pose.bones['head']; hp.rotation_mode = 'XYZ'; hp.rotation_euler = (math.radians(2 * math.sin(t)), 0, math.radians(2.5 * math.sin(t + .7))); s = 1 + .018 * math.sin(2 * t); hp.scale = (s, 1 / s, s)

# ---- what Ink carries: the pen from the first drawing, and a lantern ----
def hold(o, bone, m):                                 # m is where it should be while Ink is in the calm pose
    pb = rig.pose.bones[bone]; o.parent = rig; o.parent_type = 'BONE'; o.parent_bone = bone; o.matrix_parent_inverse = Matrix.Identity(4)
    o.matrix_basis = (pb.matrix @ Matrix.Translation((0, pb.length, 0))).inverted() @ m
def rod(a, b, r0, r1, seg=20): return tube([Vector((0, 0, a)), Vector((0, 0, (a + b) / 2)), Vector((0, 0, b))], [r0, (r0 + r1) / 2, r1], seg)
pose(0); bpy.context.view_layer.update(); PB = rig.pose.bones
loop = [PB[f'a2_{i:02d}'].head.copy() for i in range(9, NB)]; mid = sum(loop, Vector()) / len(loop); nn = sum(((loop[i] - mid).cross(loop[i + 1] - mid) for i in range(len(loop) - 1)), Vector()).normalized(); nn = nn if nn.z > 0 else -nn
pm = Matrix.Translation(mid) @ (nn * .75 + Vector((-.35, -.1, .6))).normalized().to_track_quat('Z', 'Y').to_matrix().to_4x4()
for nm, b, mt in (('PenBody', rod(-.42, .62, .075, .075), 'pale'), ('PenCap', rod(.66, 1.0, .078, .06), 'pen'), ('PenBand', rod(.60, .68, .082, .082), 'line'), ('PenNib', rod(-.66, -.42, .012, .072), 'pen')):
    o = obj(nm, to_me([b], nm), [mt]); [setattr(p, 'use_smooth', len(p.vertices) == 4) for p in o.data.polygons]; hold(o, f'a2_{NB - 5:02d}', pm)
low = min((PB[f'a5_{i:02d}'] for i in range(8, NB)), key=lambda b: -b.head.z if b.name < f'a5_{NB - 4:02d}' else 9)
hook = min((PB[f'a5_{i:02d}'] for i in range(NB - 6, NB)), key=lambda b: b.head.z); lm = Matrix.Translation(hook.head + Vector((0, 0, -.40)))
def ringm(R, r):
    return tube([Vector((R * math.cos(k * math.pi / 12), 0, R * math.sin(k * math.pi / 12))) for k in range(25)], [r] * 25, 8)
def shift(b, z): bmesh.ops.translate(b, vec=(0, 0, z), verts=b.verts); return b
for nm, bs, mt in (('LampLight', [uv((0, 0, 0), .15, (1, 1, 1.1), 24, 16)], 'warm'), ('LampFrame', [rod(.15, .23, .15, .05), rod(-.22, -.16, .13, .14), shift(ringm(.075, .014), .30)] + [tube([Vector((.17 * math.cos(q) * math.sin(h), .17 * math.sin(q) * math.sin(h), .19 * math.cos(h))) for h in [math.radians(20 + 14 * j) for j in range(11)]], [.012] * 11, 6) for q in [k * math.pi / 3 for k in range(6)]], 'brass')):
    o = obj(nm, to_me(bs, nm), [mt]); [setattr(p, 'use_smooth', True) for p in o.data.polygons]; hold(o, hook.name, lm)
for pb in PB: pb.matrix_basis = Matrix.Identity(4)
if __name__ == '__main__':
    bpy.context.view_layer.update(); bpy.ops.object.select_all(action='DESELECT')
    OUT = os.environ.get('INK_OUT', HERE)
    bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, 'ink.glb'), export_format='GLB', export_yup=True, export_animations=False, export_skins=True, export_vertex_color='MATERIAL')
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'ink.blend')); print('SAVED', os.path.getsize(os.path.join(OUT, 'ink.glb')))
