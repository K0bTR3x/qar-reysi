# The cow of the farm, standing. Run: blender -b -P blender/cow.py -- preview-folder
# Space: x sideways, f forward, z up, metres. Blender: y = -f. Colours of the coat are chosen in the game (js/cow.js), here only what each facet is.
import bpy, bmesh, numpy as np, openvdb, math, os, sys, json, base64
from mathutils import Vector
HERE = os.path.dirname(os.path.abspath(__file__)); H = 0.011; OUT = sys.argv[sys.argv.index('--') + 1]
lo = np.array([-0.62, -1.32, -0.03]); hi = np.array([0.62, 1.62, 1.72]); n = np.ceil((hi - lo) / H).astype(int)
def grid(P=None):
    global X, F, Z, AX
    if P is None: X, F, Z = np.meshgrid(*[(lo[i] + np.arange(n[i]) * H).astype('f4') for i in range(3)], indexing='ij')
    else: X, F, Z = P.T.astype('f4')
    AX = np.abs(X)
def cone(a, b, ra, rb, sx=1.0):
    a = np.array(a, 'f4'); b = np.array(b, 'f4'); d = b - a; L = float(d @ d) or 1e-9; t = np.clip(((AX - a[0]) * d[0] + (F - a[1]) * d[1] + (Z - a[2]) * d[2]) / L, 0, 1)
    return np.sqrt(((AX - a[0] - t * d[0]) / sx) ** 2 + (F - a[1] - t * d[1]) ** 2 + (Z - a[2] - t * d[2]) ** 2) - (ra + (rb - ra) * t)
def ell(c, r, tilt=0.0):
    c0, s0 = math.cos(tilt), math.sin(tilt); f = F - c[1]; z = Z - c[2]; u = f * c0 + z * s0; v = -f * s0 + z * c0; return (np.sqrt(((AX - c[0]) / r[0]) ** 2 + (u / r[1]) ** 2 + (v / r[2]) ** 2) - 1) * min(r)
def U(a, b, k): h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h)
def parts():
    d = ell((0, -0.10, 0.90), (0.37, 0.80, 0.36)); d = U(d, ell((0.10, -0.68, 1.00), (0.24, 0.32, 0.27)), 0.10); d = U(d, ell((0.08, 0.50, 0.95), (0.25, 0.32, 0.34)), 0.12)
    d = U(d, cone((0, -0.75, 1.20), (0, 0.45, 1.20), 0.09, 0.10), 0.12)                                                             # straight back
    d = U(d, cone((0, 0.62, 1.02), (0, 1.00, 1.27), 0.225, 0.150, 0.82), 0.12); d = U(d, cone((0, 0.66, 0.74), (0, 0.98, 1.10), 0.10, 0.06, 0.7), 0.10)   # neck, dewlap
    d = U(d, cone((0.205, 0.50, 0.72), (0.205, 0.52, 0.40), 0.125, 0.078), 0.08); d = U(d, cone((0.205, 0.52, 0.40), (0.205, 0.52, 0.08), 0.072, 0.066), 0.03)
    d = U(d, cone((0.205, -0.66, 0.78), (0.215, -0.76, 0.46), 0.165, 0.082), 0.09); d = U(d, cone((0.215, -0.76, 0.46), (0.215, -0.70, 0.08), 0.074, 0.066), 0.03)
    tail = U(cone((0, -0.93, 1.16), (0, -1.06, 0.98), 0.045, 0.030), cone((0, -1.06, 0.98), (0, -1.07, 0.52), 0.030, 0.026), 0.03); tuft = ell((0, -1.07, 0.42), (0.055, 0.055, 0.13))
    head = cone((0, 1.05, 1.32), (0, 1.34, 1.10), 0.168, 0.118, 0.90); head = U(head, ell((0, 1.06, 1.42), (0.12, 0.11, 0.09)), 0.06)    # skull, poll
    ear = ell((0.265, 1.00, 1.36), (0.135, 0.030, 0.062)); ear = U(ear, cone((0.13, 1.02, 1.36), (0.22, 1.00, 1.36), 0.035, 0.035), 0.02)
    return {'coat': U(d, U(head, ear, 0.03), 0.07), 'tail': tail, 'tuft': tuft, 'muzzle': ell((0, 1.385, 1.075), (0.135, 0.105, 0.105), -0.5), 'horn': U(cone((0.095, 1.03, 1.46), (0.165, 1.03, 1.52), 0.036, 0.028), cone((0.165, 1.03, 1.52), (0.185, 1.06, 1.61), 0.028, 0.010), 0.02),
      'hoof': np.minimum(cone((0.205, 0.545, 0.045), (0.205, 0.53, 0.11), 0.085, 0.070), cone((0.215, -0.675, 0.045), (0.215, -0.69, 0.11), 0.085, 0.070)), 'udder': U(ell((0, -0.46, 0.56), (0.18, 0.20, 0.14)), cone((0.075, -0.42, 0.47), (0.075, -0.42, 0.39), 0.026, 0.020), 0.03),
      'eye': ell((0.140, 1.165, 1.315), (0.030, 0.036, 0.040)), 'nose': ell((0.060, 1.475, 1.115), (0.022, 0.016, 0.018))}
KEYS = ['coat', 'muzzle', 'horn', 'hoof', 'eye', 'nose', 'udder', 'tail', 'tuft']; grid(); D = parts(); d = D['coat']
for k, s in [('tail', .03), ('tuft', .02), ('muzzle', .025), ('horn', .008), ('hoof', .012), ('udder', .03), ('eye', .004), ('nose', .004)]: d = U(d, D[k], s)
g = openvdb.FloatGrid(1.0); g.copyFromArray(np.clip(d, -0.05, 0.05).astype('f4')); pts, tr, qu = g.convertToPolygons(0.0, 0.0); pts = pts * H + lo
me = bpy.data.meshes.new('Cow'); bpy.ops.wm.read_factory_settings(use_empty=True); me = bpy.data.meshes.new('Cow'); me.from_pydata([(p[0], -p[1], p[2]) for p in pts], [], [tuple(int(i) for i in q) for q in list(tr) + list(qu)]); ob = bpy.data.objects.new('Cow', me); sc = bpy.context.scene; sc.collection.objects.link(ob); bpy.context.view_layer.objects.active = ob; ob.select_set(True)
bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
def mod(kind, **k):
    m = ob.modifiers.new(kind, kind); [setattr(m, a, b) for a, b in k.items()]; bpy.ops.object.modifier_apply(modifier=m.name)
mod('SMOOTH', factor=0.5, iterations=2); vg = ob.vertex_groups.new(name='thin')
for v in me.vertices: vg.add([v.index], 0.35 if v.co.z > 1.0 and -v.co.y > 0.98 else 0.8 if v.co.z < 0.15 else 1.0, 'REPLACE')
mod('DECIMATE', ratio=2100 / (len(me.polygons) * 2), vertex_group='thin', vertex_group_factor=1.0, use_collapse_triangulate=True, use_symmetry=True, symmetry_axis='X')
V = np.array([(v.co.x, -v.co.y, v.co.z) for v in me.vertices]); T = np.array([tuple(p.vertices) for p in me.polygons]); C = V[T].mean(1); grid(C); D = parts(); B = np.stack([D[k] + (0.012 if k == 'coat' else 0) for k in KEYS], 1); kind = B.argmin(1)
def st(a, b, v): t = np.clip((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
x, f, z = V.T; hw = st(0.58, 1.02, f) * st(0.60, 0.95, z); tw = st(-0.93, -1.06, f) * st(1.25, 1.0, z); Q = T.reshape(-1)
kind = np.where(kind == 4, 0, kind)   # the eyes are round parts made in the game
dat = np.stack([np.repeat(kind, 3), np.round(hw[Q] * 255), np.round(tw[Q] * 255), np.zeros(len(Q))], 1).astype('u1'); b64 = lambda a: base64.b64encode(a.tobytes()).decode()
open(os.path.join(HERE, '..', 'js', 'cowmesh.js'), 'w', encoding='utf-8', newline='').write('// Generated by blender/cow.py. Metres * 12000, y up, looking along +z. dat: what the facet is, weight of the head, weight of the tail.\nexport const COW = ' + json.dumps({'n': len(Q), 'pos': b64(np.round(V[Q][:, [0, 2, 1]] * 12000).astype('<i2')), 'dat': b64(dat)}) + ';\n')
print('MESH', len(V), len(T), 'kinds', np.bincount(kind, minlength=9).tolist())
PAL = [(.80, .74, .64), (.80, .45, .38), (.72, .62, .42), (.09, .07, .06), (.01, .01, .01), (.16, .07, .06), (.82, .50, .43), (.80, .74, .64), (.12, .08, .06)]; at = me.color_attributes.new('C', 'FLOAT_COLOR', 'CORNER')
for i, p in enumerate(me.polygons):
    c = PAL[kind[i]]; q = C[i]; s = math.sin(q[0] * 5 + 1) + math.sin(q[1] * 4.2) + math.sin(q[2] * 5.5 + 2)
    if kind[i] == 0 and s > .55: c = (.17, .08, .04)
    for l in p.loop_indices: at.data[l].color = (*c, 1)
sc.render.engine = 'BLENDER_WORKBENCH'; sh = sc.display.shading; sh.light = 'STUDIO'; sh.color_type = 'VERTEX'; sc.view_settings.view_transform = 'Standard'; sc.render.resolution_x, sc.render.resolution_y = 520, 440; cam = bpy.data.objects.new('C', bpy.data.cameras.new('C')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.lens = 60
for k, (p, t) in enumerate([((3.6, -3.6, 1.7), (0, -.2, .8)), ((5, -.2, 1), (0, -.2, .8)), ((.9, -3.1, 1.5), (0, -1.1, 1.2))]): cam.location = p; cam.rotation_euler = (Vector(t) - Vector(p)).to_track_quat('-Z', 'Y').to_euler(); sc.render.filepath = os.path.join(OUT, f'cow{k}.png'); bpy.ops.render.render(write_still=True)
