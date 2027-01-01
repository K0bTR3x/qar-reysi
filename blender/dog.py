# German shepherd, sitting. Run: blender -b -P blender/dog.py
# Design space: x sideways, f forward, z up, metres (adult size). Blender: y = -f.
import bpy, numpy as np, openvdb, math, os, sys, json
from mathutils import Vector
HERE = os.path.dirname(os.path.abspath(__file__)); H = 0.0042
lo = np.array([-86 * H, -0.44, -0.02]); hi = np.array([0.36, 0.40, 1.02]); n = np.ceil((hi - lo) / H).astype(int)
X, F, Z = np.meshgrid(*[lo[i] + np.arange(n[i]) * H for i in range(3)], indexing='ij'); X = X.astype('f4'); F = F.astype('f4'); Z = Z.astype('f4'); AX = np.abs(X)

def cone(a, b, ra, rb, sx=1.0, sym=True):            # tapered capsule; sx squeezes it sideways
    x = AX if sym else X; a = np.array(a, 'f4'); b = np.array(b, 'f4'); d = b - a; L = float(d @ d) or 1e-9
    t = np.clip(((x - a[0]) * d[0] + (F - a[1]) * d[1] + (Z - a[2]) * d[2]) / L, 0, 1)
    return np.sqrt(((x - a[0] - t * d[0]) / sx) ** 2 + (F - a[1] - t * d[1]) ** 2 + (Z - a[2] - t * d[2]) ** 2) - (ra + (rb - ra) * t)
def ell(c, r, tilt=0.0, sym=True):                    # ellipsoid, tilt turns it in the side view
    x = AX if sym else X; c0, s0 = math.cos(tilt), math.sin(tilt); f = F - c[1]; z = Z - c[2]; u = f * c0 + z * s0; v = -f * s0 + z * c0
    k = np.sqrt(((x - c[0]) / r[0]) ** 2 + (u / r[1]) ** 2 + (v / r[2]) ** 2); return (k - 1) * min(r)
def U(a, b, k):
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h)
def S(a, b, k): return -U(-a, b, k)                   # carve b out of a

# torso
d = cone((0, -0.215, 0.185), (0, -0.10, 0.36), 0.120, 0.118, 0.92)
d = U(d, cone((0, -0.10, 0.36), (0, 0.035, 0.475), 0.128, 0.122, 0.86), 0.05)
d = U(d, cone((0, 0.085, 0.47), (0, 0.075, 0.36), 0.078, 0.060, 0.95), 0.06)          # breastbone
d = U(d, cone((0, 0.00, 0.545), (0, 0.088, 0.695), 0.110, 0.080, 0.93), 0.06)         # neck
d = U(d, cone((0, 0.085, 0.53), (0, 0.120, 0.655), 0.070, 0.055, 1.0), 0.05)          # throat ruff
d = U(d, ell((0.072, 0.045, 0.45), (0.050, 0.075, 0.110), 0.35), 0.045)               # shoulder blade
# hind legs
d = U(d, cone((0.085, -0.195, 0.185), (0.128, -0.030, 0.205), 0.112, 0.066, 0.72), 0.04)
q = cone((0.130, -0.020, 0.200), (0.128, -0.185, 0.060), 0.056, 0.030, 0.85); q = U(q, cone((0.128, -0.200, 0.045), (0.134, -0.045, 0.030), 0.030, 0.025), 0.02)
def paw(q, x, f, z, s):
    q = U(q, ell((x, f, z), (0.036 * s, 0.050 * s, 0.028 * s)), 0.02)
    for i, (ox, of) in enumerate([(-0.026, 0.026), (-0.009, 0.042), (0.010, 0.042), (0.027, 0.025)]): q = U(q, ell((x + ox * s, f + of * s, z - 0.004 * s), (0.0125 * s, 0.024 * s, 0.019 * s)), 0.006)
    return q
d = U(d, paw(q, 0.136, -0.018, 0.026, 1.05), 0.022)
# front legs
q = cone((0.074, 0.050, 0.415), (0.078, 0.022, 0.285), 0.062, 0.046, 0.85); q = U(q, cone((0.078, 0.028, 0.285), (0.068, 0.082, 0.125), 0.043, 0.0275), 0.03)
q = U(q, ell((0.068, 0.084, 0.118), (0.029, 0.029, 0.030)), 0.015); q = U(q, cone((0.068, 0.084, 0.115), (0.068, 0.100, 0.040), 0.0255, 0.0265), 0.012)
d = U(d, paw(q, 0.069, 0.118, 0.027, 1.0), 0.028)
# head
h = ell((0, 0.118, 0.775), (0.071, 0.082, 0.067), 0.1); h = U(h, ell((0, 0.160, 0.783), (0.050, 0.055, 0.044), -0.25), 0.03)
h = U(h, ell((0.046, 0.112, 0.742), (0.036, 0.055, 0.052)), 0.03)                    # cheeks
m = cone((0, 0.175, 0.766), (0, 0.300, 0.748), 0.0420, 0.0285, 0.94); m = U(m, ell((0.014, 0.288, 0.738), (0.019, 0.028, 0.019)), 0.012); lip = 0.7225 + (F - 0.2) * 0.03; m = np.maximum(m, lip + 0.0015 - Z); h = U(h, m, 0.026)
h = U(h, ell((0.033, 0.183, 0.8035), (0.018, 0.019, 0.0105), -0.3), 0.012)              # brow
h = S(h, ell((0.0385, 0.199, 0.7870), (0.0125, 0.0125, 0.0078)), 0.005)                # eye socket
j = cone((0.0, 0.135, 0.712), (0, 0.270, 0.702), 0.032, 0.0175, 0.98); j = np.maximum(j, Z - lip + 0.0030); h = U(h, S(j, F - 0.150, 0.01), 0.008)
gap = np.maximum(np.maximum(np.abs(Z - (0.7225 + (F - 0.2) * 0.03)) - 0.0030 * np.clip((F - 0.175) / 0.06, 0, 1), 0.186 - F), AX - 0.06); h = S(h, gap, 0.004)
d = U(d, h, 0.034)
# ears: cupped leaves
B = np.array([0.043, 0.098, 0.822]); T = np.array([0.060, 0.106, 0.948]); u = (T - B) / np.linalg.norm(T - B); L = np.linalg.norm(T - B); nn = np.array([0.50, 0.866, 0.0]); nn -= u * (nn @ u); nn /= np.linalg.norm(nn); w = np.cross(u, nn)
px, pf, pz = AX - B[0], F - B[1], Z - B[2]; eh = px * u[0] + pf * u[1] + pz * u[2]; ew = px * w[0] + pf * w[1] + pz * w[2]; en = px * nn[0] + pf * nn[1] + pz * nn[2]
tt = np.clip(eh / L, -0.4, 1); hw = 0.0395 * np.sqrt(np.clip(1 - tt, 0, 1.4)) * np.clip(1.12 - 0.35 * tt, 0, 2) * np.clip(1.0 + 0.0 * tt, 0, 2); hw *= np.where(tt > 0.55, 1 - 0.30 * (tt - 0.55) / 0.45, 1)
cup = 11.0 * ew ** 2 * np.clip(1.1 - tt * 0.6, 0.3, 1.2) - 0.006; hw *= np.sqrt(np.clip((tt + 0.42) / 0.45, 0, 1)); a1 = np.abs(ew) - hw; a2 = np.abs(en - cup) - 0.0058; a3 = np.maximum(eh - L, -eh - 0.02); mm = np.maximum(np.maximum(a1, a2), a3)
e = np.sqrt(np.maximum(a1, 0) ** 2 + np.maximum(a2, 0) ** 2 + np.maximum(a3, 0) ** 2) + np.minimum(mm, 0) - 0.0012; d = U(d, e, 0.012)
# tail lies round the right haunch
TP = [(0, -0.300, 0.085), (-0.035, -0.360, 0.052), (-0.115, -0.375, 0.046), (-0.200, -0.325, 0.044), (-0.248, -0.235, 0.042), (-0.262, -0.140, 0.036)]; R = [0.036, 0.034, 0.041, 0.045, 0.038, 0.016]
t = None
for i in range(5): c = cone(TP[i], TP[i + 1], R[i], R[i + 1], 1, False); t = c if t is None else U(t, c, 0.02)
d = U(d, t, 0.022); d = np.maximum(d, -(Z - 0.002))

g = openvdb.FloatGrid(); g.copyFromArray(d.astype('f4')); P, Q = g.convertToQuads(isovalue=0.0); P = np.asarray(P) * H + lo
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
me = bpy.data.meshes.new('dog'); me.from_pydata([(p[0], -p[1], p[2]) for p in P], [], [tuple(int(v) for v in q[::-1]) for q in Q]); me.validate(); me.update(); ob = bpy.data.objects.new('Dog', me); sc.collection.objects.link(ob)
bpy.context.view_layer.objects.active = ob; ob.select_set(True)
import bmesh
bm = bmesh.new(); bm.from_mesh(me)                       # keep the largest shell only
seen = set(); best = []
for v in bm.verts:
    if v.index in seen: continue
    st = [v]; seen.add(v.index); isl = []
    while st:
        a = st.pop(); isl.append(a)
        for ed in a.link_edges:
            b = ed.other_vert(a)
            if b.index not in seen: seen.add(b.index); st.append(b)
    if len(isl) > len(best): best = isl
keep = set(v.index for v in best); bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.index not in keep], context='VERTS'); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
def mod(kind, **k):
    m = ob.modifiers.new(kind, kind); [setattr(m, a, b) for a, b in k.items()]; bpy.ops.object.modifier_apply(modifier=m.name)
mod('SMOOTH', factor=0.5, iterations=3)
vg = ob.vertex_groups.new(name='thin')                   # the head and the paws keep more detail
for v in me.vertices: vg.add([v.index], 0.62 if v.co.z > 0.66 and -v.co.y > 0.05 else 0.8 if v.co.z < 0.07 and -v.co.y > -0.1 else 1.0, 'REPLACE')
TRI = 1500; mod('DECIMATE', ratio=26000 / (len(me.polygons) * 2), use_collapse_triangulate=True, use_symmetry=True, symmetry_axis='X'); mod('DECIMATE', ratio=TRI / len(me.polygons), vertex_group='thin', vertex_group_factor=0.8, use_collapse_triangulate=True, use_symmetry=True, symmetry_axis='X'); ob.vertex_groups.remove(ob.vertex_groups['thin'])
V = np.array([(v.co.x, -v.co.y, v.co.z) for v in me.vertices]); N = np.array([(v.normal.x, -v.normal.y, v.normal.z) for v in me.vertices])
nv = len(V); V = np.concatenate([V, [(p.center.x, -p.center.y, p.center.z) for p in me.polygons]]); N = np.concatenate([N, [(p.normal.x, -p.normal.y, p.normal.z) for p in me.polygons]])  # points first, then facet centres
x, f, z = V.T; ax = np.abs(x)
print('MESH', nv, 'verts', len(me.polygons), 'tris')

# ---- coat: black saddle, tan legs and chest, dark mask
def st(a, b, v): t = np.clip((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def noise(s, o=0): return (np.sin(x * s + 1.3 + o) * np.sin(f * s * 1.13 + 2.1 + o) * np.sin(z * s * 0.91 + 0.7) + 0.5 * np.sin(x * s * 2.3 + o) * np.sin(f * s * 2.1 + 4) * np.sin(z * s * 2.6))
C = lambda *c: np.array(c, float)
black, tan, red, cream, mask, inner = C(.018, .015, .014), C(.36, .175, .062), C(.25, .095, .028), C(.50, .32, .16), C(.022, .017, .015), C(.42, .25, .19)
mix = lambda a, b, t: a + (b - a) * t[:, None]
col = np.tile(tan, (len(V), 1)); col = mix(col, np.tile(red, (len(V), 1)), 0.5 + 0.5 * np.clip(noise(38), -1, 1))
col = mix(col, cream, st(0.05, 0.13, f) * st(0.30, 0.40, z) * st(0.66, 0.55, z) * st(0.085, 0.03, ax) * 0.75)
col = mix(col, cream, st(0.10, 0.03, z) * st(-0.1, 0.0, f) * 0.45)
back = (z - 0.40) * 0.62 - (f + 0.055) * 0.80                            # distance above a line along the flank
sad = st(-0.030, 0.045, back + noise(26, 2) * 0.016 - np.clip(0.16 - ax, 0, 1) * 0.0) * st(0.10, 0.17, z) * st(0.70, 0.60, z - f * 0.3)
hind = st(-0.10, -0.03, f) * st(0.33, 0.27, z); sad *= 1 - hind; sad = np.maximum(sad, 0)
nape = st(0.055, 0.015, f - (z - 0.55) * 0.45) * st(0.50, 0.56, z) * st(0.86, 0.80, z); col = mix(col, black, np.maximum(sad, nape * 0.92))
isTail = (st(-0.285, -0.31, f) * st(0.14, 0.11, z)); isTail = np.maximum(isTail, st(-0.165, -0.19, x) * st(0.095, 0.085, z) * st(-0.10, -0.13, f)); col = mix(col, tan * 0.8, isTail); col = mix(col, black, isTail * st(0.040, 0.066, z + noise(40) * 0.006)); col = mix(col, black, isTail * st(-0.20, -0.15, f) * (x < -0.2))
hd = st(0.67, 0.71, z) * st(0.04, 0.08, f); muz = hd * st(0.196, 0.236, f + (0.765 - z) * 0.25); col = mix(col, mask, muz * 0.97)
col = mix(col, mask, hd * st(0.030, 0.012, ax) * st(0.782, 0.80, z) * st(0.15, 0.19, f) * 0.8); col = mix(col, mask * 1.6, hd * st(0.80, 0.835, z) * st(0.19, 0.12, f) * st(0.86, 0.845, z) * 0.75)
eyeD = np.sqrt((ax - 0.0375) ** 2 + (f - 0.197) ** 2 + (z - 0.7885) ** 2); col = mix(col, mask, st(0.0165, 0.0100, eyeD)); col = mix(col, cream * 0.95, hd * st(0.0115, 0.005, np.sqrt((ax - 0.029) ** 2 + (z - 0.813) ** 2 + ((f - 0.186) * 0.6) ** 2)) * 0.8)
eh_ = (ax - B[0]) * u[0] + (f - B[1]) * u[1] + (z - B[2]) * u[2]; front = (N * np.stack([np.sign(x) * nn[0], np.full(len(V), nn[1]), np.full(len(V), nn[2])], 1)).sum(1)
ear = st(0.012, 0.03, eh_) * (z > 0.83); col = mix(col, black, ear); ew_ = np.abs((ax - B[0]) * w[0] + (f - B[1]) * w[1] + (z - B[2]) * w[2]); col = mix(col, inner, ear * st(0.45, 0.8, front) * st(0.030, 0.018, ew_ + np.clip(eh_ / L, 0, 1) * 0.016))
lipz = st(0.0075, 0.003, np.abs(z - (0.7225 + (f - 0.2) * 0.03))) * st(0.18, 0.2, f); col = mix(col, C(.05, .02, .02), lipz * hd)
# every facet takes one clean colour, like the car and the houses
PAL = np.array([(.020, .020, .024), (.40, .165, .045), (.27, .095, .026), (.62, .43, .25), (.45, .24, .19)]); KEY = np.array([black, tan, red * 0.85, cream, inner])
dist = ((np.sqrt(np.clip(col[nv:], 0, 1))[:, None] - np.sqrt(KEY)[None]) ** 2).sum(2); dist[:, 4] += np.where(ear[nv:] > 0.3, 0, 9); dist[:, 3] += np.where((z[nv:] > 0.66), 9, 0); fc = PAL[np.argmin(dist, 1)]

# ---- bones and weights
BONES = [('root', None, (0, -0.2, 0.15)), ('chest', 'root', (0, -0.10, 0.34)), ('neck', 'chest', (0, 0.02, 0.56)), ('head', 'neck', (0, 0.095, 0.715)), ('jaw', 'head', (0, 0.140, 0.722)), ('earL', 'head', (0.043, 0.098, 0.825)), ('earR', 'head', (-0.043, 0.098, 0.825)), ('tail1', 'root', (0, -0.30, 0.075)), ('tail2', 'tail1', (-0.115, -0.375, 0.046)), ('tail3', 'tail2', (-0.248, -0.235, 0.042))]
W = np.zeros((len(V), len(BONES))); I = {b[0]: i for i, b in enumerate(BONES)}
up = z + f * 0.25; c1 = st(0.26, 0.42, up) * st(-0.30, 0.02, z - 0.30 + f * 0.0 + 0.0 * ax); legw = st(0.32, 0.24, z); c1 *= 1 - legw
nk = st(0.555, 0.655, z + f * 0.30); hdw = st(0.715, 0.775, z + (f - 0.09) * 0.42)
W[:, I['root']] = 1 - c1; W[:, I['chest']] = c1 * (1 - nk); W[:, I['neck']] = c1 * nk * (1 - hdw); H0 = c1 * nk * hdw; jw = st(0.7245, 0.7200, z - (f - 0.2) * 0.03) * st(0.150, 0.186, f); ew2 = st(0.0, 0.030, eh_) * (z > 0.825)
W[:, I['jaw']] = H0 * jw; W[:, I['earL']] = H0 * ew2 * (x > 0); W[:, I['earR']] = H0 * ew2 * (x < 0); W[:, I['head']] = H0 * (1 - jw) * (1 - ew2)
tl = isTail; s1 = st(-0.06, -0.16, x); s2 = st(-0.22, -0.262, x) * st(-0.30, -0.22, f); W *= (1 - tl)[:, None]; W[:, I['tail1']] = tl * (1 - s1); W[:, I['tail2']] = tl * s1 * (1 - s2); W[:, I['tail3']] = tl * s1 * s2
W = W[:nv]; W /= W.sum(1, keepdims=True)

at = me.color_attributes.new('Coat', 'FLOAT_COLOR', 'CORNER')
for i, p in enumerate(me.polygons):
    for l in p.loop_indices: at.data[l].color = (*fc[i], 1)
arm = bpy.data.armatures.new('Rig'); ro = bpy.data.objects.new('Rig', arm); sc.collection.objects.link(ro); bpy.context.view_layer.objects.active = ro; bpy.ops.object.mode_set(mode='EDIT'); E = {}
tips = {'root': (0, -0.10, 0.34), 'chest': (0, 0.02, 0.56), 'neck': (0, 0.095, 0.715), 'head': (0, 0.31, 0.75), 'jaw': (0, 0.283, 0.70), 'earL': tuple(T), 'earR': (-T[0], T[1], T[2]), 'tail1': TP[2], 'tail2': TP[4], 'tail3': TP[5]}
for nme, par, p in BONES:
    b = arm.edit_bones.new(nme); b.head = (p[0], -p[1], p[2]); q = tips[nme]; b.tail = (q[0], -q[1], q[2]); E[nme] = b
    if par: b.parent = E[par]
bpy.ops.object.mode_set(mode='OBJECT')
for i, (nme, _, _) in enumerate(BONES):
    vgx = ob.vertex_groups.new(name=nme)
    for v in np.nonzero(W[:, i] > 0.004)[0]: vgx.add([int(v)], float(W[v, i]), 'REPLACE')
ob.parent = ro; am = ob.modifiers.new('Rig', 'ARMATURE'); am.object = ro

# eyes, nose and tongue as separate parts for the preview; the game builds the same ones
def mat(name, c, r): m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*c, 1); b.inputs['Roughness'].default_value = r; return m
fm = mat('Fur', (.3, .2, .1), 0.85); a = fm.node_tree.nodes.new('ShaderNodeVertexColor'); a.layer_name = 'Coat'; fm.node_tree.links.new(a.outputs['Color'], fm.node_tree.nodes['Principled BSDF'].inputs['Base Color']); me.materials.append(fm)
def part(name, loc, s, m, rx=0): bpy.ops.mesh.primitive_uv_sphere_add(segments=8, ring_count=6, location=(loc[0], -loc[1], loc[2]), scale=(s[0], s[1], s[2]), rotation=(rx, 0, 0)); o = bpy.context.object; o.name = name; o.data.materials.append(m); return o
ey, iris, ns, tg = mat('Eye', (.006, .004, .003), .06), mat('Iris', (.16, .06, .015), .1), mat('Nose', (.01, .009, .009), .35), mat('Tongue', (.45, .12, .12), .4)
for s in (-1, 1): part('Eye', (s * 0.0365, 0.1905, 0.7872), (.0135, .0135, .0135), iris); part('Pupil', (s * 0.0382, 0.1948, 0.7874), (.0098, .0098, .0098), ey)
part('Nose', (0, 0.3235, 0.7585), (.0175, .0125, .0130), ns, 0.25); part('Tongue', (0, 0.250, 0.7185), (.013, .034, .0035), tg)

# ---- export for the game: x, y up, z forward
order = np.argsort(-W, 1)[:, :3]; w3 = np.take_along_axis(W, order, 1); w3 /= w3.sum(1, keepdims=True); tris = np.array([tuple(p.vertices) for p in me.polygons]); tris = tris if len(tris[0]) == 3 else tris
# (x, z, f) is Blender turned upright, so the winding stays
import base64
b64 = lambda a: base64.b64encode(a.tobytes()).decode(); Q3 = tris.reshape(-1)   # facets own their corners
data = {'n': len(Q3), 'bones': [(b[0], b[1], [round(b[2][0], 4), round(b[2][2], 4), round(b[2][1], 4)]) for b in BONES], 'pos': b64(np.round(V[Q3][:, [0, 2, 1]] * 30000).astype('<i2')), 'col': b64(np.round(np.sqrt(np.clip(np.repeat(fc, 3, 0), 0, 1)) * 255).astype('u1')), 'idx': b64(order[Q3].astype('u1')), 'wgt': b64(np.round(w3[Q3] * 255).astype('u1'))}
open(os.path.join(HERE, '..', 'js', 'dogmesh.js'), 'w', encoding='utf-8', newline='').write('// Generated by blender/dog.py. Adult size in metres, y up, looking along +z.\nexport const DOG = ' + json.dumps(data) + ';\n')
# ---- preview
w0 = bpy.data.worlds.new('W'); sc.world = w0; w0.use_nodes = True; w0.node_tree.nodes['Background'].inputs[0].default_value = (.62, .70, .80, 1); w0.node_tree.nodes['Background'].inputs[1].default_value = 0.7
sun = bpy.data.objects.new('Sun', bpy.data.lights.new('Sun', 'SUN')); sun.data.energy = 3.2; sun.data.angle = 0.1; sun.rotation_euler = (0.8, 0.15, 0.7); sc.collection.objects.link(sun)
bpy.ops.mesh.primitive_plane_add(size=8); bpy.context.object.data.materials.append(mat('Floor', (.55, .58, .62), .9))
cam = bpy.data.objects.new('Cam', bpy.data.cameras.new('Cam')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.lens = 70
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE, 'dog.blend'))
sc.render.engine = 'CYCLES'; sc.cycles.samples = 6; sc.cycles.use_denoising = True; sc.render.resolution_x = 390; sc.render.resolution_y = 480; sc.view_settings.view_transform = 'AgX'
out = os.path.join(os.environ['TEMP'], 'dogshots'); os.makedirs(out, exist_ok=True)
for nme, pos, tgt in [('front34', (1.35, -1.9, .85), (0, 0, .47)), ('side', (2.35, -.02, .55), (0, 0, .47)), ('front', (0, -2.35, .75), (0, 0, .47)), ('back34', (-1.5, 1.8, 1.0), (0, 0, .45)), ('face', (.42, -1.05, .86), (0, -.17, .80))]:
    if nme not in os.environ.get('VIEWS', nme): continue
    cam.location = pos; cam.rotation_euler = (Vector(tgt) - Vector(pos)).to_track_quat('-Z', 'Y').to_euler(); sc.render.filepath = os.path.join(out, nme + '.png'); bpy.ops.render.render(write_still=True)
print('DONE')
