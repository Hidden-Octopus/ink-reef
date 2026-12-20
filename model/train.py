"""A small train for the guest room, because a certain bird is said to love trains, and the public copy of the reef.
  Blender -b --factory-startup -P train.py                 -> train.glb, and a picture in $OUT
  Blender -b --factory-startup -P train.py -- public       -> reef-public.glb: the same reef, but the sign by the chair says "You"
The train faces -y here, which is the way things travel in the web page."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import reef_model as R
from reef_model import *
rx = lambda a: Matrix.Rotation(math.radians(a), 4, 'X')
def lay(bm, x, y, z, along='y'):            # a shape spun around z, laid down along y (or x, for wheels)
    bmesh.ops.transform(bm, matrix=Matrix.Translation((x, y, z)) @ (Matrix.Rotation(math.pi / 2, 4, 'X') if along == 'y' else Matrix.Rotation(math.pi / 2, 4, 'Y')), verts=bm.verts); return bm
def wheels(ys, r=.13, x=.235): return [lay(spin([(.01, -.03), (r * .55, -.035), (r, -.03), (r, .03), (r * .55, .035), (.01, .03)], 20), s * x, y, r, 'x') for y in ys for s in (-1, 1)]
def train():
    rmat('engine', '#1E6FA8', .35); rmat('wagonA', '#FF8A78', .5); rmat('wagonB', '#FFC36B', .5)
    group('loco', [
        piece('lbody', [lay(spin([(.01, -.5), (.2, -.5), (.215, -.47), (.215, .42), (.2, .46), (.01, .47)], 28), 0, -.12, .47), box(0, .34, .56, .46, .40, .56, .035)], 'engine'),
        piece('lbase', [box(0, 0, .21, .40, 1.16, .10, .025), box(0, .34, .88, .58, .52, .06, .025), lay(spin([(.01, -.02), (.17, -.02), (.17, .02), (.01, .02)], 24), 0, -.60, .47), box(0, -.585, .14, .42, .12, .14, .04, rx(-20))] + wheels((-.36, -.04, .34), .15), 'dark'),
        piece('lbrass', [spin([(.055, .62), (.06, .80), (.10, .90), (.105, .95), (.06, .95), (.05, .70)], 18, (0, -.42, 0)), spin([(.10, .63), (.10, .70), (.07, .76), (.01, .78)], 18, (0, -.08, 0)), lay(spin([(.219, -.015), (.226, -.015), (.226, .015), (.219, .015)], 28), 0, -.30, .47), lay(spin([(.219, -.015), (.226, -.015), (.226, .015), (.219, .015)], 28), 0, .05, .47), box(.238, -.2, .16, .02, .46, .03, .006), box(-.238, -.2, .16, .02, .46, .03, .006)], 'brass2'),
        piece('lwin', [box(s * .232, .34, .68, .012, .22, .18, .004) for s in (-1, 1)] + [box(0, .135, .72, .30, .012, .14, .004)], 'warm2'), piece('llamp', [uv((0, -.655, .60), .062, seg=14, ring=10)], 'warm2')])
    tub = [box(0, 0, .20, .38, .86, .08, .02), box(0, .52, .2, .07, .2, .05, .01)] + wheels((-.27, .27))
    group('coralcar', [piece('ccb', tub, 'dark'), piece('cct', [box(s * .2, 0, .38, .05, .84, .30, .02) for s in (-1, 1)] + [box(0, s * .40, .38, .42, .05, .30, .02) for s in (-1, 1)] + [box(0, 0, .27, .38, .80, .05, .01)], 'wagonA'),
        piece('ccg', [(lambda b: (bmesh.ops.transform(b, matrix=Matrix.Translation((0, y, .36)) @ Matrix.Scale(.25, 4), verts=b.verts), b)[1])(b) for y in (-.2, .18) for b in branch(int(40 + y * 10), 2, .7)], 'cream')])
    group('birdcar', [piece('bcb', tub2(), 'dark'), piece('bct', [box(0, 0, .30, .42, .86, .12, .03), box(0, 0, .80, .50, .94, .05, .02)] + [box(sx * .18, sy * .38, .56, .035, .035, .46, .008) for sx in (-1, 1) for sy in (-1, 1)], 'wagonB'),
        piece('bcc', [uv((0, 0, .39), .2, (1, 1, .3), 18, 10)], 'cloth'), piece('bcs', [box(s * .222, 0, .44, .012, .52, .13, .004) for s in (-1, 1)], 'cream'),
        words('bcw1', 'Bird class', .095, Matrix.Translation((.230, 0, .44)) @ Matrix.Rotation(math.pi / 2, 4, 'Z') @ rx(90), 'dark', .002), words('bcw2', 'Bird class', .095, Matrix.Translation((-.230, 0, .44)) @ Matrix.Rotation(-math.pi / 2, 4, 'Z') @ rx(90), 'dark', .002)])
    group('mug', [piece('mgb', [spin([(.01, 0), (.10, 0), (.115, .02), (.12, .20), (.11, .205), (.10, .19), (.095, .04), (.01, .035)], 24), tube([Vector((.11, 0, .16)), Vector((.18, 0, .15)), Vector((.19, 0, .10)), Vector((.17, 0, .055)), Vector((.11, 0, .045))], [.018] * 5, 8)], 'engine'), piece('mgt', [spin([(.01, .165), (.10, .165)], 20)], 'wood2')])
    group('sleeper', [piece('slp', [box(0, 0, 0, .72, .13, .07, .015)], 'wood2')])
def tub2(): return [box(0, 0, .20, .38, .86, .08, .02)] + wheels((-.27, .27))
def save(name): bpy.ops.export_scene.gltf(filepath=os.path.join(HERE, name), export_format='GLB', export_yup=True, export_animations=False, export_vertex_color='MATERIAL'); print('SAVED', name, os.path.getsize(os.path.join(HERE, name)), sorted(KIT))
bpy.ops.wm.read_factory_settings(use_empty=True)
if 'public' in sys.argv:
    W = R.words; n = []; R.words = lambda name, txt, *a, **k: W(name, 'You' if name == 'sg2w' and not n.append(1) else txt, *a, **k); R.build_kit(); assert n, 'the sign by the chair was not found'; save('reef-public.glb')
else:
    mats(); train(); save('train.glb'); sc = bpy.context.scene
    for k, y in (('loco', 0), ('coralcar', 1.22), ('birdcar', 2.34)): KIT[k].location.y = y
    KIT['sleeper'].location = (1.4, 1, .05); g = bpy.data.meshes.new('g'); g.from_pydata([(-40, -40, 0), (60, -40, 0), (60, 60, 0), (-40, 60, 0)], [], [(0, 1, 2, 3)]); g.materials.append(RM['cream']); sc.collection.objects.link(bpy.data.objects.new('g', g))
    l = bpy.data.lights.new('s', 'SUN'); l.energy = 3.5; l.angle = .2; o = bpy.data.objects.new('s', l); o.rotation_euler = (.7, -.5, 0); sc.collection.objects.link(o); w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.15, .35, .55, 1)
    cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.lens = 50; cam.location = (-4.2, -2.6, 2.1); cam.rotation_euler = (Vector((0, 1.0, .4)) - cam.location).to_track_quat('-Z', 'Y').to_euler(); sc.render.engine = 'BLENDER_EEVEE_NEXT'; sc.eevee.taa_render_samples = 16; sc.render.resolution_x = 1200; sc.render.resolution_y = 700; sc.view_settings.view_transform = 'Khronos PBR Neutral'; sc.render.filepath = os.environ.get('OUT', '/tmp') + '/train.png'; bpy.ops.render.render(write_still=True)
