import bpy, bmesh, math
import numpy as np
from mathutils import Vector
"""Small shape helpers shared by Ink and the reef."""
def hexc(h): return tuple((int(h[i:i+2], 16) / 255) ** 2.2 for i in (1, 3, 5)) + (1,)
def smooth(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def uv(center, r, sc3=(1, 1, 1), seg=48, ring=32):
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=ring, radius=r)
    bmesh.ops.scale(bm, vec=sc3, verts=bm.verts); bmesh.ops.translate(bm, vec=center, verts=bm.verts); return bm
def tube(pts, rads, seg=16):
    bm = bmesh.new(); rings = []; up = Vector((0, 0, 1))
    for i, p in enumerate(pts):
        t = ((pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)])).normalized(); x = t.cross(up)
        x = x.normalized() if x.length > 1e-4 else Vector((1, 0, 0)); y = x.cross(t)
        rings.append([bm.verts.new(p + (x * math.cos(2 * math.pi * k / seg) + y * math.sin(2 * math.pi * k / seg)) * rads[i]) for k in range(seg)])
    for a, b in zip(rings, rings[1:]):
        for k in range(seg): bm.faces.new((a[k], a[(k + 1) % seg], b[(k + 1) % seg], b[k]))
    for r, p, f in ((rings[0], pts[0], 1), (rings[-1], pts[-1], 0)):
        c = bm.verts.new(p + (pts[-1] - pts[-2]).normalized() * rads[-1] * .8 * (1 - f))
        for k in range(seg): bm.faces.new((r[(k + 1) % seg], r[k], c) if f else (r[k], r[(k + 1) % seg], c))
    return bm
def to_me(bms, name):
    me = bpy.data.meshes.new(name); big = bmesh.new()
    for b in bms: t = bpy.data.meshes.new('t'); b.to_mesh(t); big.from_mesh(t); b.free(); bpy.data.meshes.remove(t)
    bmesh.ops.recalc_face_normals(big, faces=big.faces); big.to_mesh(me); big.free(); return me
def fine(pts, k=4):
    out = []
    for i in range(len(pts) - 1):
        p0, p1, p2, p3 = pts[max(i - 1, 0)], pts[i], pts[i + 1], pts[min(i + 2, len(pts) - 1)]
        for j in range(k):
            t = j / k; out.append(.5 * ((2 * p1) + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t ** 3))
    return out + [pts[-1]]
