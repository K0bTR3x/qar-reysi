# The standing German shepherd and its motions. Run: blender -b -P blender/dogwalk.py
# Head and coat come from dog.py. Skeleton and motions: Mesh2Motion fox (CC0), blender/motions.
import bpy, numpy as np, openvdb, math, os, json, base64, bmesh
from mathutils import Vector, Quaternion
HERE = os.path.dirname(os.path.abspath(__file__)); SRC = open(os.path.join(HERE, 'dog.py'), encoding='utf-8').read(); K = 0.53   # fox units to metres
part = lambda a, b: SRC[SRC.index(a):SRC.index(b)]
HF, HZ = 0.443, -0.015                                     # where the head of the sitting dog goes
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
# ---- skeleton: joints of the fox, a shorter tail, our own ears
bpy.ops.import_scene.gltf(filepath=os.path.join(HERE, 'motions', 'walk.glb')); fox = [o for o in bpy.data.objects if o.type == 'ARMATURE'][0]
USE = ['hips', 'spine_1', 'spine_2', 'spine_3', 'spine_4', 'spine_5', 'head', 'nose', 'mouth', 'ear_1_l', 'ear_1_r', 'tail_1', 'tail_2', 'tail_3', 'tail_4'] + [f'{a}_{b}_{s}' for s in 'lr' for a, bs in (('back_leg', ('pelvis', 'upper', 'lower', 'ankle', 'foot', 'toe')), ('front_leg', ('shoulder', 'upper', 'lower', 'ankle', 'foot'))) for b in bs]
PAR = {n: next((p.name for p in fox.data.bones[n].parent_recursive if p.name in USE), None) for n in USE}
J = {b.name: np.array([b.head_local.x, -b.head_local.y, b.head_local.z]) * K for b in fox.data.bones}
for i in (2, 3, 4): J[f'tail_{i}'] = J['tail_1'] + (J[f'tail_{i}'] - J['tail_1']) * 0.62
J['tail_tip'] = J['tail_1'] + (J['tail_tip'] - J['tail_1']) * 0.62
for s, k in (('l', 1), ('r', -1)): J['ear_1_' + s] = np.array([k * 0.043, 0.098 + HF, 0.825 + HZ])
J['mouth'] = np.array([0, 0.140 + HF, 0.722 + HZ])
# ---- body
H = 0.0046; lo = np.array([-60 * H, -0.95, -0.02]); hi = np.array([60 * H, 0.84, 0.98]); n = np.ceil((hi - lo) / H).astype(int); n[0] = 121
X, F, Z = np.meshgrid(*[lo[i] + np.arange(n[i]) * H for i in range(3)], indexing='ij'); X = X.astype('f4'); F = F.astype('f4'); Z = Z.astype('f4'); AX = np.abs(X)
exec(part('def cone(', '# torso')); exec(part('def paw(', "d = U(d, paw(q, 0.136"))
F0, Z0 = F, Z; F, Z = F - HF, Z - HZ; d = np.full_like(X, 9.0); exec(part('# head\n', '# tail lies')); hd_ = d; F, Z = F0, Z0
d = cone((0, 0.165, 0.480), (0, -0.03, 0.490), 0.128, 0.116, 0.84); d = U(d, cone((0, -0.03, 0.492), (0, -0.31, 0.512), 0.110, 0.094, 0.84), 0.05)
d = U(d, ell((0, -0.355, 0.500), (0.092, 0.095, 0.095)), 0.04); d = U(d, cone((0, 0.265, 0.485), (0, 0.19, 0.405), 0.082, 0.072, 0.92), 0.05)
d = U(d, cone((0, 0.225, 0.535), (0, 0.515, 0.690), 0.116, 0.084, 0.90), 0.06); d = U(d, cone((0, 0.285, 0.490), (0, 0.505, 0.650), 0.080, 0.054, 1.0), 0.05)
d = U(d, ell((0.075, 0.225, 0.455), (0.052, 0.080, 0.125), -0.35), 0.04)
u_, l_, a_ = J['front_leg_upper_l'], J['front_leg_lower_l'], J['front_leg_ankle_l']; q = cone((0.082, u_[1] - 0.02, 0.420), l_ + (0, 0, 0.01), 0.060, 0.042, 0.85); q = U(q, cone(l_, a_, 0.041, 0.027), 0.03); q = U(q, cone(a_, a_ + (0, 0.012, -0.04), 0.0285, 0.027), 0.012); q = paw(q, a_[0], a_[1] + 0.034, 0.027, 1.0); d = U(d, q, 0.03)
u_, l_, a_, f_ = (J[f'back_leg_{k}_l'] for k in ('upper', 'lower', 'ankle', 'foot')); q = cone((0.078, -0.335, 0.490), l_ + (0, 0, 0.005), 0.100, 0.060, 0.68); q = U(q, cone(l_, a_ + (0, 0.004, 0.012), 0.054, 0.027, 0.85), 0.03); q = U(q, cone(a_, f_, 0.0265, 0.026), 0.014); q = paw(q, f_[0], f_[1] + 0.034, 0.027, 1.0); d = U(d, q, 0.035)
t = None; TJ = [J['tail_1'] + (0, 0.02, -0.01), J['tail_2'], J['tail_3'], J['tail_4'], J['tail_tip']]; R = [0.034, 0.036, 0.046, 0.044, 0.014]
for i in range(4): c = cone(TJ[i], TJ[i + 1], R[i], R[i + 1], 1, False); t = c if t is None else U(t, c, 0.02)
d = U(d, t, 0.02); d = U(d, hd_, 0.034); d = np.maximum(d, -(Z - 0.001))
g = openvdb.FloatGrid(); g.copyFromArray(d.astype('f4')); P, Q = g.convertToQuads(isovalue=0.0); P = np.asarray(P) * H + lo
me = bpy.data.meshes.new('dogwalk'); me.from_pydata([(p[0], -p[1], p[2]) for p in P], [], [tuple(int(v) for v in q[::-1]) for q in Q]); me.update(); ob = bpy.data.objects.new('DogWalk', me); sc.collection.objects.link(ob); bpy.ops.object.select_all(action='DESELECT'); bpy.context.view_layer.objects.active = ob; ob.select_set(True)
exec(part('def mod(', 'mod(\'SMOOTH\'')); mod('SMOOTH', factor=0.5, iterations=3); vg = ob.vertex_groups.new(name='thin')
for v in me.vertices: vg.add([v.index], 0.62 if v.co.z > 0.64 and -v.co.y > 0.46 else 0.8 if v.co.z < 0.3 else 1.0, 'REPLACE')
mod('DECIMATE', ratio=24000 / (len(me.polygons) * 2), use_collapse_triangulate=True, use_symmetry=True, symmetry_axis='X'); mod('DECIMATE', ratio=1600 / len(me.polygons), vertex_group='thin', vertex_group_factor=0.8, use_collapse_triangulate=True, use_symmetry=True, symmetry_axis='X'); ob.vertex_groups.clear()
bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free(); tris = np.array([tuple(p.vertices) for p in me.polygons]); nT = len(tris); print('MESH', len(me.vertices), nT)
# ---- coat: the head as on the sitting dog, a saddle, tan legs, pale chest
Vb = np.array([(v.co.x, -v.co.y, v.co.z) for v in me.vertices]); cen = np.array([(p.center.x, -p.center.y, p.center.z) for p in me.polygons]); cn = np.array([(p.normal.x, -p.normal.y, p.normal.z) for p in me.polygons])
V = np.concatenate([Vb, cen]) - (0, HF, HZ); N = np.concatenate([np.zeros_like(Vb), cn]); nv = len(Vb); x, f, z = V.T; ax = np.abs(x); exec(part('# ---- coat', '# ---- bones'))
x, f, z = cen.T; head = (z > 0.655) & (f > 0.475 + (z - 0.70) * -0.25); black, tan, red, cream = PAL[0], PAL[1], PAL[2], PAL[3]
body = np.tile(tan, (nT, 1)); body[(f > 0.24) & (z < 0.62) & (z > 0.36) & (np.abs(x) < 0.055) & (cn[:, 1] > 0.3)] = cream; body[(z < 0.40) & (np.abs(x) < 0.05) & (cn[:, 2] < -0.5)] = red
body[(z > 0.475 + np.clip(-f - 0.2, 0, 1) * 0.10 - np.clip(f - 0.2, 0, 1) * -0.32) & (cn[:, 2] > -0.35)] = black; tail = f < J['tail_1'][1] - 0.02 - np.clip(0.52 - z, 0, 1) * 9; body[tail] = red; body[tail & (cn[:, 2] > -0.1)] = black
fc = np.where(head[:, None], fc, body)
# ---- weights
arm = bpy.data.armatures.new('Rig'); ro = bpy.data.objects.new('Rig', arm); sc.collection.objects.link(ro); bpy.context.view_layer.objects.active = ro; bpy.ops.object.mode_set(mode='EDIT'); E = {}
TIP = {'mouth': (0, 0.283 + HF, 0.70 + HZ), 'nose': (0, 0.31 + HF, 0.75 + HZ), 'tail_4': J['tail_tip'], 'ear_1_l': (0.06, 0.106 + HF, 0.948 + HZ), 'ear_1_r': (-0.06, 0.106 + HF, 0.948 + HZ), 'back_leg_toe_l': J['back_leg_tip_l'], 'back_leg_toe_r': J['back_leg_tip_r'], 'front_leg_foot_l': J['front_leg_tip_l'], 'front_leg_foot_r': J['front_leg_tip_r'], 'hips': J['spine_1'], 'spine_2': J['spine_3'], 'spine_3': J['spine_4'], 'nose_': 0}
for nme in USE:
    b = arm.edit_bones.new(nme); p = J[nme]; k = [c for c in USE if PAR[c] == nme]; q = TIP.get(nme, J[k[0]] if k else p + (0, 0.03, 0)); b.head = (p[0], -p[1], p[2]); b.tail = (q[0], -q[1], q[2]); E[nme] = b
    if PAR[nme]: b.parent = E[PAR[nme]]
bpy.ops.object.mode_set(mode='OBJECT'); bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True); ro.select_set(True); bpy.context.view_layer.objects.active = ro; bpy.ops.object.parent_set(type='ARMATURE_AUTO')
W = np.zeros((nv, len(USE))); I = {b: i for i, b in enumerate(USE)}; gi = {g.index: g.name for g in ob.vertex_groups}
for v in me.vertices:
    for e in v.groups: W[v.index, I[gi[e.group]]] = e.weight
print('UNWEIGHTED', int((W.sum(1) < 1e-4).sum()))
x, f, z = Vb.T; h = st(0.0, 0.07, (f - 0.475) + (z - 0.69) * 0.35) * (z > 0.60); jaw = h * st(0.7245, 0.7200, (z - HZ) - (f - HF - 0.2) * 0.03) * st(0.150, 0.186, f - HF); er = h * st(0.822, 0.852, z - HZ); W /= np.maximum(W.sum(1, keepdims=True), 1e-6); W *= (1 - h)[:, None]
W[:, I['nose']] += h - np.maximum(jaw, er); W[:, I['mouth']] += jaw; W[:, I['ear_1_l']] += er * (x > 0); W[:, I['ear_1_r']] += er * (x <= 0)
order = np.argsort(-W, 1)[:, :3]; w3 = np.take_along_axis(W, order, 1); w3 /= w3.sum(1, keepdims=True)
# ---- motions: world turns of every joint against the rest pose, x y-up z-forward
def turn(q): return (q.x, q.z, -q.y, q.w)
def clip(name, fps):
    old = set(bpy.data.objects); acts = set(bpy.data.actions); bpy.ops.import_scene.gltf(filepath=os.path.join(HERE, 'motions', name + '.glb')); a = [o for o in bpy.data.objects if o not in old and o.type == 'ARMATURE'][0]; act = [k for k in bpy.data.actions if k not in acts][0]
    f0, f1 = act.frame_range; sf = sc.render.fps; n = max(2, round((f1 - f0) / sf * fps)); rest = {b: a.data.bones[b].matrix_local.to_quaternion() for b in USE}; rot = []; hip = []; foot = []
    for i in range(n + 1):
        t = f0 + (f1 - f0) * i / n; sc.frame_set(int(t), subframe=t - int(t)); D = {b: a.pose.bones[b].matrix.to_quaternion() @ rest[b].inverted() for b in USE}
        for b in USE: q = (D[PAR[b]].inverted() @ D[b]) if PAR[b] else D[b]; rot.append(turn(q))
        h = a.pose.bones['hips'].matrix.translation - a.data.bones['hips'].head_local; hip.append((h.x * K, h.z * K, -h.y * K)); foot.append([(-p.y * K, p.z * K) for p in (a.pose.bones[k].matrix.translation for k in ('front_leg_foot_l', 'front_leg_foot_r', 'back_leg_foot_l', 'back_leg_foot_r'))])
    ft = np.array(foot); vel = np.diff(ft[:, :, 0], axis=0) * fps; low = ft[:-1, :, 1] < ft[:, :, 1].min(0) + 0.012; sp = float(-np.median(vel[low])) if low.any() else 0
    r = np.array(rot).reshape(n + 1, len(USE), 4)
    for i in range(1, n + 1): s = np.sign((r[i] * r[i - 1]).sum(1)); s[s == 0] = 1; r[i] *= s[:, None]
    print('CLIP', name, n + 1, 'speed', round(sp, 2), 'hip', np.round(np.array(hip).min(0), 2), np.round(np.array(hip).max(0), 2), 'loop gap', round(float(np.abs(r[0] - r[-1]).max()), 3))
    gap = float(np.abs(r[0] - r[-1]).max()); return {'n': n + 1, 'p': n if gap < 0.03 else n + 1, 'fps': fps, 'v': round(sp, 3), 'rot': b64(np.round(r * 32767).astype('<i2')), 'hip': b64(np.round(np.array(hip) * 30000).astype('<i2'))}
b64 = lambda a: base64.b64encode(a.tobytes()).decode(); Q3 = tris.reshape(-1)
clips = {k: clip(fn, fps) for k, fn, fps in (('walk', 'walk', 24), ('trot', 'trot', 24), ('run', 'run', 24), ('sit', 'sit', 12), ('idle', 'idle', 12), ('alert', 'idle-alert', 12), ('shake', 'shake-off', 24), ('scratch', 'scratch-ear', 24))}
data = {'n': len(Q3), 'bones': [(b, PAR[b], [round(float(J[b][0]), 4), round(float(J[b][2]), 4), round(float(J[b][1]), 4)]) for b in USE], 'pos': b64(np.round(Vb[Q3][:, [0, 2, 1]] * 30000).astype('<i2')), 'col': b64(np.round(np.sqrt(np.clip(np.repeat(fc, 3, 0), 0, 1)) * 255).astype('u1')), 'idx': b64(order[Q3].astype('u1')), 'wgt': b64(np.round(w3[Q3] * 255).astype('u1')), 'face': [HZ, HF], 'clips': clips}
open(os.path.join(HERE, '..', 'js', 'dogwalkmesh.js'), 'w', encoding='utf-8', newline='').write('// Generated by blender/dogwalk.py. Motions: Mesh2Motion (CC0).\nexport const WALK = ' + json.dumps(data) + ';\n'); print('DONE')
