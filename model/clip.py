"""Ink in the reef, for pictures and the turntable clip.
Blender -b --factory-startup -P clip.py -- still NAME | -- clip FIRST LAST"""
import sys, os, json, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ink_model import *
import reef_model as R
a = sys.argv[sys.argv.index('--') + 1:]; ROOT = os.path.dirname(HERE); FR = 360; FPS = 30
ink_objs = [o for o in bpy.data.objects]
R.build_kit(); LAY = json.load(open(ROOT + '/reef/layout.json')); JR = json.load(open(ROOT + '/reef/journal.json'))
for o in bpy.data.objects:
    if o.type == 'MESH' and o not in ink_objs: o.hide_render = True
tints = {}
def put(kind, x, y, rot=0, s=1, color=None, dz=0):
    root = bpy.data.objects.new(kind + '_i', None); col.objects.link(root); root.location = (x, y, R.H(x, y) + dz); root.rotation_euler[2] = math.radians(rot); root.scale = (s,) * 3
    for src in R.KIT[kind].children:
        o = src.copy(); o.hide_render = False; col.objects.link(o); o.parent = root; o.matrix_parent_inverse = Matrix.Identity(4)
        if color and src.data.materials[0].name == 'tint':
            if color not in tints:
                m = R.RM['tint'].copy(); nt = m.node_tree; b = nt.nodes['Principled BSDF']; mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = 1; mx.inputs[7].default_value = hexc(color)
                nt.links.new(nt.nodes['Color Attribute'].outputs[0], mx.inputs[6]); nt.links.new(mx.outputs[2], b.inputs['Base Color']); b.inputs['Subsurface Weight'].default_value = .1; tints[color] = m
            o.material_slots[0].link = 'OBJECT'; o.material_slots[0].material = tints[color]
    return root
# floor
N = 200; S = 92; me = bpy.data.meshes.new('floor'); vs = [((i / N - .5) * S, (j / N - .5) * S) for j in range(N + 1) for i in range(N + 1)]
rip = lambda x, y: .035 * math.sin(3.1 * x + 1.3 * math.sin(.6 * y) + .5 * math.sin(1.7 * y))
me.from_pydata([(x, y, R.H(x, y) + rip(x, y)) for x, y in vs], [], [(j * (N + 1) + i, j * (N + 1) + i + 1, (j + 1) * (N + 1) + i + 1, (j + 1) * (N + 1) + i) for j in range(N) for i in range(N)])
[setattr(p, 'use_smooth', True) for p in me.polygons]; fl = bpy.data.objects.new('floor', me); col.objects.link(fl)
sm = bpy.data.materials.new('sand'); sm.use_nodes = True; nt = sm.node_tree; b = nt.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = .95; me.materials.append(sm)
def sand_nodes():                                       # sand, plus moving light ripples like the sun makes through water
    tc = nt.nodes.new('ShaderNodeTexCoord'); n1 = nt.nodes.new('ShaderNodeTexNoise'); n1.inputs['Scale'].default_value = .35; r1 = nt.nodes.new('ShaderNodeMix'); r1.data_type = 'RGBA'; r1.inputs[6].default_value = hexc('#C9B68E'); r1.inputs[7].default_value = hexc('#EADBB8')
    nt.links.new(tc.outputs['Object'], n1.inputs['Vector']); nt.links.new(n1.outputs[0], r1.inputs[0]); nt.links.new(r1.outputs[2], b.inputs['Base Color'])
    warp = nt.nodes.new('ShaderNodeTexNoise'); warp.noise_dimensions = '4D'; warp.inputs['Scale'].default_value = .5; nt.links.new(tc.outputs['Object'], warp.inputs['Vector'])
    ad_ = nt.nodes.new('ShaderNodeVectorMath'); ad_.operation = 'MULTIPLY_ADD'; ad_.inputs[1].default_value = (1.4, 1.4, 1.4); nt.links.new(warp.outputs['Color'], ad_.inputs[0]); nt.links.new(tc.outputs['Object'], ad_.inputs[2])
    v = nt.nodes.new('ShaderNodeTexVoronoi'); v.voronoi_dimensions = '4D'; v.feature = 'SMOOTH_F1'; v.inputs['Scale'].default_value = .62; v.inputs['Smoothness'].default_value = .25; nt.links.new(ad_.outputs[0], v.inputs['Vector'])
    p = nt.nodes.new('ShaderNodeMath'); p.operation = 'POWER'; p.inputs[1].default_value = 5.5; nt.links.new(v.outputs['Distance'], p.inputs[0]); m = nt.nodes.new('ShaderNodeMath'); m.operation = 'MULTIPLY'; m.inputs[1].default_value = .9; nt.links.new(p.outputs[0], m.inputs[0])
    b.inputs['Emission Color'].default_value = hexc('#BFF1FF'); nt.links.new(m.outputs[0], b.inputs['Emission Strength']); return warp, v
warp, vor = sand_nodes()
put('house', *LAY['house'][:2], LAY['house'][2]); put('guest', *LAY['guest']); ch = put('chair', *LAY['chair']); put('post', *LAY['post'])
cx, cy, cr = LAY['chair']; put('bottle', cx + .1, cy, cr + 20, .8, dz=.72)
for (x, y), j in zip(LAY['journal'], JR): put(j['kind'], x, y, (x * 37) % 360, .75 + j['words'] / 130, j['color'])
for x, y in LAY['pads']: put('pad', x, y, x * 50)
for k, x, y, r, s, c in LAY['wild']: put(k, x, y, r, s, c, -.1 * s if k.startswith('rock') else 0)
for k, x, y, r, s, c in LAY['growing']: put(k, x, y, r, s, c)
KEL = [put('kelp', x, y, r, s) for x, y, r, s in LAY['kelp']]
watch = put('watch', 8.5, 13.5, 35, 1.15, dz=6.2); random.seed(5); school = []
for i in range(34): school.append((put('fish', 0, 0, 0, random.uniform(.5, .85)), random.uniform(0, 6.28), random.uniform(7.5, 12), random.uniform(2.4, 7.5), random.choice((1, 1, -1))))
JEL = [put('jellyfish', x, y, 0, s, dz=z) for x, y, z, s in ((-11, 16, 8, 1.3), (-6, 20, 10.5, 1), (13, 19, 9.5, 1.4), (4.8, 15, 9.2, .8))]
for i, (r, *_x) in enumerate(school):
    for o in r.children:
        if 'fishm' in o.name: o.color = hexc(('#FFC36B', '#FF8A78', '#8FDBFF')[i % 3])
fm = R.RM['fish']; oi = fm.node_tree.nodes.new('ShaderNodeObjectInfo'); fm.node_tree.links.new(oi.outputs['Color'], fm.node_tree.nodes['Principled BSDF'].inputs['Base Color'])
inkroot = bpy.data.objects.new('InkRoot', None); col.objects.link(inkroot); rig.parent = inkroot
# bubbles and drifting specks
bub = bpy.data.materials.new('bub'); bub.use_nodes = True; q = bub.node_tree.nodes['Principled BSDF']; q.inputs['Base Color'].default_value = hexc('#E8FAFF'); q.inputs['Alpha'].default_value = .35; q.inputs['Roughness'].default_value = .05; q.inputs['Emission Color'].default_value = hexc('#BFEFFF'); q.inputs['Emission Strength'].default_value = .35; bub.surface_render_method = 'BLENDED'
bm_ = to_me([uv((0, 0, 0), 1, seg=20, ring=12)], 'bub'); bm_.materials.append(bub); [setattr(p, 'use_smooth', True) for p in bm_.polygons]; random.seed(9); BUB = []
for i in range(70):
    o = bpy.data.objects.new('b', bm_); col.objects.link(o); sp = i < 30; BUB.append((o, random.uniform(-6, 6) if sp else random.uniform(-9, 9), random.uniform(-5.5, 8), random.uniform(.05, .16) if sp else random.uniform(.012, .028), random.uniform(0, 1), 1 if random.random() < .6 else 2))
# shafts of sun
sh = bpy.data.materials.new('shaft'); sh.use_nodes = True; sn = sh.node_tree; sn.nodes.clear(); out = sn.nodes.new('ShaderNodeOutputMaterial'); em = sn.nodes.new('ShaderNodeEmission'); em.inputs[0].default_value = hexc('#BDF1FF'); tr = sn.nodes.new('ShaderNodeBsdfTransparent'); mxs = sn.nodes.new('ShaderNodeMixShader'); uvn = sn.nodes.new('ShaderNodeVertexColor'); uvn.layer_name = 'Col'
sn.links.new(uvn.outputs['Color'], mxs.inputs[0]); sn.links.new(tr.outputs[0], mxs.inputs[1]); sn.links.new(em.outputs[0], mxs.inputs[2]); sn.links.new(mxs.outputs[0], out.inputs[0]); sh.surface_render_method = 'BLENDED'; SHF = []; random.seed(12)
for i in range(9):
    W, n_ = random.uniform(1.2, 3.2), 8; V, F_, C_ = [], [], []
    for a_ in range(n_ + 1):
        for z_ in (0, 1): V.append(((a_ / n_ - .5) * W * (1.5 - .5 * z_), 0, -2 + 26 * z_)); C_.append(.20 * math.sin(math.pi * a_ / n_) ** 2 * (z_ ** 1.0) )
    F_ = [(2 * k_, 2 * k_ + 2, 2 * k_ + 3, 2 * k_ + 1) for k_ in range(n_)]; ms = bpy.data.meshes.new('sh'); ms.from_pydata(V, [], F_); ms.materials.append(sh); ca = ms.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
    for k_, g_ in enumerate(C_): ca.data[k_].color = (g_, g_, g_, 1)
    o = bpy.data.objects.new('sh', ms); col.objects.link(o); o.visible_shadow = False; o.location = (-15 + i * 3.9, random.uniform(5, 19), 0); o.rotation_euler = (0, math.radians(-20), 0); SHF.append((o, random.uniform(0, 6)))
# light
def lamp(kind, name, loc, to, e, c, size=1, **k):
    l = bpy.data.lights.new(name, kind); l.energy = e; l.color = hexc(c)[:3]; o = bpy.data.objects.new(name, l); col.objects.link(o); o.location = loc; o.rotation_euler = (Vector(to) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    if kind == 'AREA': l.size = size
    [setattr(l, x, y) for x, y in k.items()]; return o
lamp('SUN', 'sun', (-6, -9, 20), (0, 0, 0), 3.6, '#E6FAFF', angle=.12); lamp('AREA', 'key', (-5, -8, 7), (0, 0, 1.6), 620, '#FFF1DC', 4); lamp('AREA', 'rim', (4, 6, 6), (0, 0, 1.6), 900, '#5CCBFF', 3); lamp('AREA', 'rim2', (-6, 4, 3), (0, 0, 1.4), 420, '#8FA8FF', 3)
lamp('POINT', 'home', (0, 9.2, 1.6), (0, 0, 0), 420, '#5CCBFF', shadow_soft_size=.6); lamp('POINT', 'guestl', (12.6, 3, 2.4), (0, 0, 0), 240, '#FFC36B', shadow_soft_size=.3)
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; wt = w.node_tree; bg = wt.nodes['Background']; gr = wt.nodes.new('ShaderNodeTexCoord'); sx = wt.nodes.new('ShaderNodeSeparateXYZ'); rp = wt.nodes.new('ShaderNodeValToRGB'); wt.links.new(gr.outputs['Generated'], sx.inputs[0]); wt.links.new(sx.outputs[2], rp.inputs[0]); wt.links.new(rp.outputs[0], bg.inputs[0]); bg.inputs[1].default_value = .85
el = rp.color_ramp.elements; el[0].position = 0; el[0].color = hexc('#0B4A70'); el[1].position = .75; el[1].color = hexc('#7FD4F2'); e2 = el.new(.22); e2.color = hexc('#1B7CAE')
# water: things far away fade into blue (mixed in after the render with the mist pass)
w.mist_settings.start = 11; w.mist_settings.depth = 44; w.mist_settings.falloff = 'LINEAR'; sc.view_layers[0].use_pass_mist = True
sc.use_nodes = True; ct = sc.node_tree; rl = ct.nodes['Render Layers']; cp = ct.nodes['Composite']; mx = ct.nodes.new('CompositorNodeMixRGB'); mx.inputs[2].default_value = hexc('#1F86B8'); mt = ct.nodes.new('CompositorNodeMath'); mt.operation = 'MULTIPLY'; mt.inputs[1].default_value = .93
gl = ct.nodes.new('CompositorNodeGlare'); gl.glare_type = 'BLOOM'; print('GLARE', [i.name for i in gl.inputs])
for k_, v_ in (('Threshold', 1.0), ('Strength', .35), ('Size', .5)):
    if k_ in gl.inputs: gl.inputs[k_].default_value = v_
ct.links.new(rl.outputs['Mist'], mt.inputs[0]); ct.links.new(mt.outputs[0], mx.inputs[0]); ct.links.new(rl.outputs['Image'], mx.inputs[1]); ct.links.new(mx.outputs[0], gl.inputs[0]); ct.links.new(gl.outputs[0], cp.inputs[0])
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); col.objects.link(cam); sc.camera = cam
def look(loc, to, lens): cam.location = loc; cam.data.lens = lens; cam.rotation_euler = (Vector(to) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
r = sc.render; r.engine = 'BLENDER_EEVEE_NEXT'; r.fps = FPS; sc.view_settings.view_transform = 'Khronos PBR Neutral'; r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGB'
def world(f, spin=True, mood=WAVE):                    # everything that moves, worked out from the frame so the clip loops
    u = f / FR; t = 2 * math.pi * u; P2 = 2 * math.pi
    pose(t * 3, mood); v_ = min(1, max(0, (f - 54) / 246)); e = v_ * v_ * (3 - 2 * v_); inkroot.rotation_euler[2] = P2 * (e if spin else 0); inkroot.location = (0, 0, 1.05 + .13 * math.sin(t * 3 - 1.2) + R.H(0, 0))
    bl = max(math.exp(-((f % 120 - 52) / 2.6) ** 2), math.exp(-((f % 360 - 200) / 2.6) ** 2))
    for n in 'LR': bpy.data.objects['Lid' + n].matrix_basis = LID[n] @ Matrix.Rotation(math.radians(78) * bl, 4, 'X')
    for o, ph, rr_, z, d in school:
        q = ph + d * t; x, y = rr_ * math.cos(q), 5 + rr_ * .8 * math.sin(q); o.location = (x, y, z + .35 * math.sin(3 * t + ph)); o.rotation_euler = (0, 0, math.atan2(d * rr_ * .8 * math.cos(q), -d * rr_ * math.sin(q)) + math.pi / 2 + .12 * math.sin(24 * t + ph))
    for i, o in enumerate(JEL): s = 1 + .08 * math.sin(6 * t + i); o.scale = (o['s0'] * s, o['s0'] * s, o['s0'] / s); o.location.z = o['z0'] + .4 * math.sin(t + i)
    for o, x, y, sz, ph, k in BUB: v = (ph + u * k) % 1; o.location = (x + .18 * math.sin(P2 * (v * 3 + ph)), y, v * 11); o.scale = (sz * min(1, v * 8),) * 3
    for i, o in enumerate(KEL): o.rotation_euler[0] = .07 * math.sin(2 * t + i); o.rotation_euler[1] = .06 * math.sin(t * 2 + i * 1.7)
    for o, ph in SHF: o.scale[0] = 1 + .25 * math.sin(2 * t + ph)
    warp.inputs['W'].default_value = .5 * math.sin(t); vor.inputs['W'].default_value = .9 * math.cos(t); watch.location.z = 6.2 + .3 * math.sin(t); sc.frame_set(f)
LID = {n: bpy.data.objects['Lid' + n].matrix_basis.copy() for n in 'LR'}
for o in JEL: o['s0'] = o.scale[0]; o['z0'] = o.location.z
def size(x, y, samp): r.resolution_x, r.resolution_y, sc.eevee.taa_render_samples = x, y, samp
def night():                                           # the same place after dark: moonlight, the lantern, the house and the guest room lamp
    for n_, e_, c_ in (('sun', .22, '#7FB4FF'), ('key', 70, '#9CC4FF'), ('rim', 520, '#5CCBFF'), ('rim2', 260, '#8FA8FF'), ('home', 900, '#5CCBFF'), ('guestl', 520, '#FFC36B')): l = bpy.data.lights[n_]; l.energy = e_; l.color = hexc(c_)[:3]
    for e_, c_ in zip(el, ('#02101D', '#05233C', '#0C4468')): e_.color = hexc(c_)
    bg.inputs[1].default_value = .5; mx.inputs[2].default_value = hexc('#04233B'); b.inputs['Emission Color'].default_value = hexc('#0D2E44')
    for o, _ in SHF: o.hide_render = True
    lamp('POINT', 'lantern', (1.9, -1.5, 2.1), (0, 0, 0), 120, '#FFB65C', shadow_soft_size=.2); lamp('POINT', 'watchl', (7.6, 12, 7.6), (0, 0, 0), 300, '#FFC36B', shadow_soft_size=.3)
STILLS = {'poster': (1800, 1000, (-5.6, -13.5, 2.9), (-3.4, 3, 2.9), 36, 20), 'wallpaper-day': (1290, 2796, (0.25, -18.6, 3.6), (0.25, 0, 3.7), 50, 20), 'wallpaper-night': (1290, 2796, (0.25, -18.6, 3.6), (0.25, 0, 3.7), 50, 20), 'ink-portrait': (1080, 1350, (0.4, -8.6, 2.1), (0, 0, 2.25), 62, 20), 'ink-at-home': (1920, 1080, (-3.2, -14.5, 3.0), (1.2, 3, 2.7), 36, 20), 'reef-wide': (1920, 1080, (2, -25, 9.5), (0, 4, 2.2), 30, 20), 'guest-room': (1600, 1200, (8.2, -7.5, 3.4), (11.2, 3, 1.7), 40, 60), 'chair': (1600, 1200, (-12.5, -6.5, 2.8), (-7.5, 2.5, 1.7), 38, 100), 'house': (1600, 1200, (-2.8, -1.6, 2.0), (0, 9.5, 2.4), 30, 60)}
if a[0] == 'still':
    for n in sorted(STILLS if a[1] == 'all' else a[1].split(','), key=lambda n: n.endswith('-night')):   # night last: it changes the lights for good
        x, y, loc, to, lens, f = STILLS[n]; k = float(os.environ.get('SCALE', 1)); size(int(x * k), int(y * k), int(os.environ.get('SAMP', 64))); world(f, False)
        if n.endswith('-night'): night()
        if n in ('guest-room', 'chair', 'house'): inkroot.location = {'guest-room': (6.6, 1.2, 1.4), 'chair': (-4.6, 4.5, 1.4), 'house': (0, 40, -50)}[n]; inkroot.rotation_euler[2] = {'guest-room': .5, 'chair': -.6}.get(n, 0)
        look(loc, to, lens); r.filepath = f"{ROOT}/renders/{'public-' if os.environ.get('PUBLIC') else ''}{n}.png"; t0 = time.time(); bpy.ops.render.render(write_still=True); print('TIME', n, round(time.time() - t0, 1), flush=True)
else:
    size(1080, 1920, int(os.environ.get('SAMP', 16))); look((0, -11.2, 2.5), (0, 0, 2.15), 46); os.makedirs(ROOT + '/clips/turntable', exist_ok=True)
    # the clip has 360 frames, so only two lights cast shadows and anything the camera can't see is left out (6 times faster)
    from bpy_extras.object_utils import world_to_camera_view as wv
    world(0)
    for o in bpy.data.objects:
        if o.type == 'LIGHT': o.data.use_shadow = o.name in ('sun', 'key')
        k = o.parent.name.split('_i')[0] if o.parent else ''
        if o.type == 'MESH' and not o.hide_render and k in R.KIT and k not in ('fish', 'jellyfish', 'watch'):
            ps = [wv(sc, cam, o.matrix_world @ Vector(c)) for c in o.bound_box]
            if max(p.z for p in ps) < 0 or max(p.x for p in ps) < -.25 or min(p.x for p in ps) > 1.25: o.hide_render = True
    for f in range(int(a[1]), int(a[2])):
        p = f'{ROOT}/clips/turntable/f_{f:04d}.png'
        if os.path.exists(p): continue
        world(f); r.filepath = p; t0 = time.time(); bpy.ops.render.render(write_still=True); print('TIME', f, round(time.time() - t0, 1), flush=True)
