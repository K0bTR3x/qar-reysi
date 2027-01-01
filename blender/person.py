# People on foot; the first one is the player. Run: blender -b -P blender/person.py
# Skeleton and motions: Mesh2Motion human (CC0), blender/motions/human-*. Built in its T-pose: x sideways, f forward (Blender -y), z up, metres.
# Every garment is its own shell in one colour, so the borders between colours stay clean.
import bpy, bmesh, numpy as np, openvdb, os, json, base64
from mathutils.kdtree import KDTree
HERE = os.path.dirname(os.path.abspath(__file__)); H = 0.0065
lo = np.array([-147 * H, -0.26, -0.03]); hi = np.array([147 * H, 0.27, 1.90]); n = np.ceil((hi - lo) / H).astype(int); n[0] = 295
X, F, Z = np.meshgrid(*[(lo[i] + np.arange(n[i]) * H).astype('f4') for i in range(3)], indexing='ij'); AX = np.abs(X)
def cone(a, b, ra, rb, sf=1.0, sz=1.0):
    a = np.array(a, 'f4'); b = np.array(b, 'f4'); d = b - a; L = float(d @ d); t = np.clip(((AX - a[0]) * d[0] + (F - a[1]) * d[1] + (Z - a[2]) * d[2]) / L, 0, 1)
    return np.sqrt((AX - a[0] - t * d[0]) ** 2 + ((F - a[1] - t * d[1]) / sf) ** 2 + ((Z - a[2] - t * d[2]) / sz) ** 2) - (ra + (rb - ra) * t)
def ell(c, r): return (np.sqrt(((AX - c[0]) / r[0]) ** 2 + ((F - c[1]) / r[1]) ** 2 + ((Z - c[2]) / r[2]) ** 2) - 1) * min(r)
def tube(rows, cap=0.0):                                # rows: z, half width, half depth, middle
    z, rx, rf, fc = np.array(rows, 'f4').T; a, b, c = (np.interp(Z[0, 0], z, k).astype('f4') for k in (rx, rf, fc))
    d = (((AX / a) ** 2.4 + (np.abs(F - c) / b) ** 2.4) ** (1 / 2.4) - 1) * np.minimum(a, b); return np.maximum(d, np.maximum(z[0] - Z, Z - z[-1]) - cap)
def U(a, b, k=0.02): h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h)
def slab(d, a, b): return np.maximum(d, np.maximum(a - Z, Z - b))
def lin(h): c = np.array([(h >> 16) & 255, (h >> 8) & 255, h & 255]) / 255; return np.where(c < 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
COL = dict(coat=0x39566b, rib=0x2a4051, pants=0x3d3833, boot=0x5a3d28, sole=0x1d1a18, skin=0xb98d72, hat=0xa9552c, band=0x8c4322, hair=0x2a1d15, eye=0x120d0b, scarf=0xc9a25a, metal=0x8d9298)

P = {}                                                  # name: field, colour, triangles
d = tube([(0.80, .186, .142, -.028), (0.90, .178, .136, -.032), (1.06, .166, .124, -.030), (1.24, .186, .134, -.028), (1.36, .182, .126, -.036), (1.46, .110, .092, -.046)])
d = U(d, cone((.03, -.050, 1.425), (.185, -.062, 1.438), 0.072, .072), .05); arm = U(cone((.185, -.064, 1.438), (.47, -.072, 1.442), .071, .061), cone((.47, -.072, 1.442), (.715, -.069, 1.439), .061, .052)); P['coat'] = (U(d, arm, .04), 'coat', 760)
P['hem'] = (tube([(0.765, .182, .138, -.029), (0.812, .192, .148, -.029)]), 'rib', 60); P['cuff'] = (np.maximum(np.sqrt((F + .069) ** 2 + (Z - 1.439) ** 2) - .049, np.abs(AX - .728) - .022), 'rib', 56)
leg = U(cone((.086, -.014, .86), (.090, .016, .526), .082, .068), cone((.090, .016, .526), (.089, -.040, .20), .070, .064)); P['pants'] = (U(tube([(0.76, .155, .108, -.030), (0.92, .152, .112, -.032)]), slab(leg, .16, 1), .03), 'pants', 380)
b = cone((.089, -.046, .11), (.089, -.040, .235), .063, .073); b = U(b, cone((.089, -.066, .052), (.091, .118, .046), .054, .053), .035); P['boot'] = (slab(b, .018, .262), 'boot', 210)
h = U(ell((.795, -.066, 1.434), (.050, .040, .021)), cone((.825, -.062, 1.432), (.888, -.060, 1.420), .021, .015, 1.9), .015); h = U(h, cone((.775, -.036, 1.428), (.832, -.004, 1.418), .015, .012), .012); h = U(h, cone((.72, -.069, 1.439), (.78, -.067, 1.436), .032, .030), .02); P['hand'] = (h, 'skin', 150)
f = ell((0, .008, 1.690), (.080, .097, .112)); f = U(f, ell((0, .034, 1.620), (.056, .066, .052)), .045); f = U(f, cone((0, .098, 1.690), (0, .117, 1.652), .010, .0155), .012); f = U(f, ell((.036, .066, 1.655), (.032, .032, .030)), .03); f = U(f, ell((.082, -.004, 1.672), (.012, .021, .031)), .008); f = U(f, ell((0, .078, 1.592), (.020, .018, .015)), .02); f = U(f, cone((0, -.045, 1.45), (0, -.020, 1.60), .062, .056), .03); P['head'] = (f, 'skin', 400)
hr = ell((0, .000, 1.690), (.087, .103, .118)); hr = np.maximum(hr, np.maximum(F - .012 + (Z - 1.70) * .2, 1.615 - Z)); P['hair'] = (hr, 'hair', 130)
hat = ell((0, .002, 1.722), (.093, .110, .128)); P['hat'] = (np.maximum(hat, 1.735 + (F * .12) - Z), 'hat', 150); P['band'] = (np.maximum(ell((0, .002, 1.722), (.099, .117, .140)), np.abs(Z - 1.742 - F * .12) - .021), 'band', 80)
s = tube([(1.440, .108, .098, -.038), (1.475, .102, .098, -.034), (1.520, .080, .084, -.026)]); P['scarf'] = (U(s, cone((.03, .062, 1.45), (.045, .098, 1.36), .030, .027, .6) if 0 else s, .01), 'scarf', 110)

bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
def only(o): bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
def mod(o, k, **a):
    only(o); m = o.modifiers.new('m', k)
    for q, v in a.items(): setattr(m, q, v)
    bpy.ops.object.modifier_apply(modifier='m')
def mesh(name, d, tris, smooth=2):
    g = openvdb.FloatGrid(); g.copyFromArray(d.astype('f4')); p, q = g.convertToQuads(isovalue=0.0); p = np.asarray(p) * H + lo; me = bpy.data.meshes.new(name); me.from_pydata([(a[0], -a[1], a[2]) for a in p], [], [tuple(int(v) for v in k[::-1]) for k in q]); me.update()
    o = bpy.data.objects.new(name, me); sc.collection.objects.link(o)
    if smooth: mod(o, 'SMOOTH', factor=0.5, iterations=smooth)
    mod(o, 'DECIMATE', ratio=min(1, tris / (len(me.polygons) * 2)), use_collapse_triangulate=True, use_symmetry=True, symmetry_axis='X'); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.triangulate(bm, faces=bm.faces); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free(); return o
allf = None
for k, (d, c, t) in P.items():
    allf = d if allf is None else np.minimum(allf, d)
proxy = mesh('proxy', allf, 9000, 6); V = []; C = []; T = []; W_ = []; own = []
def push(o, c, tag):
    me = o.data; k = len(V); V.extend((v.co.x, -v.co.y, v.co.z) for v in me.vertices); own.extend([tag] * len(me.vertices)); T.extend(tuple(k + i for i in p.vertices) for p in me.polygons); C.extend([lin(COL[c])] * len(me.polygons)); bpy.data.objects.remove(o)
for k, (d, c, t) in P.items(): o = mesh(k, d, t, 0 if k in ('hem', 'cuff', 'band', 'scarf') else 1); print('PART', k, len(o.data.polygons)); push(o, c, k)
def sheet(rows, c, tag):                                # rows of equally many points, closed round and at both ends
    k = len(rows[0]); vs = [q for r in rows for q in r]; fs = [(i * k + j, i * k + (j + 1) % k, (i + 1) * k + (j + 1) % k, (i + 1) * k + j) for i in range(len(rows) - 1) for j in range(k)] + [tuple(range(k)), tuple(range(len(vs) - k, len(vs)))]
    me = bpy.data.meshes.new(tag); me.from_pydata([(q[0], -q[1], q[2]) for q in vs], [], fs); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.triangulate(bm, faces=bm.faces); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(tag, me); sc.collection.objects.link(o); push(o, c, tag)
def prim(kind, c, at, size, rot=(0, 0, 0), tag='head', **a):
    getattr(bpy.ops.mesh, 'primitive_' + kind + '_add')(location=(at[0], -at[1], at[2]), rotation=rot, **a); o = bpy.context.object; o.scale = size; only(o); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); mod(o, 'TRIANGULATE'); push(o, c, tag)
for s in (-1, 1): sheet([[(s * (.090 + w * k), y, z) for k, z in ((-1, .002), (1, .002), (1, .032), (-1, .032))] for y, w in ((-.128, .030), (-.112, .050), (-.06, .060), (.03, .057), (.09, .062), (.14, .056), (.166, .040), (.178, .022))], 'sole', 'sole')
sheet([[(x, y + e, z) for x, e in ((-.006, .006), (.006, .006), (.006, -.012), (-.006, -.012))] for z, y in ((.79, .117), (.90, .106), (1.0, .100), (1.12, .098), (1.24, .108), (1.36, .092))], 'metal', 'body')
for s in (-1, 1):
    prim('ico_sphere', 'eye', (s * .0335, .0945, 1.690), (.0118, .0075, .0150), subdivisions=1, radius=1); prim('cube', 'hair', (s * .036, .0975, 1.7185), (.0170, .006, .0034), (0, s * .16, s * .28))
    prim('cube', 'rib', (s * .098, .100, .985), (.040, .010, .008), tag='body')
V = np.array(V); T = np.array(T); C = np.array(C); own = np.array(own); m = np.isin(own, ['head', 'hair', 'hat', 'band']); V[m] = (V[m] - (0, 0, 1.57)) * np.where(V[m][:, 2:] > 1.57, 1.09, 1) + (0, 0, 1.57); print('MESH', len(V), len(T), 'height', V[:, 2].max())

# ---- skeleton and weights: heat weights on one closed skin, handed over to the garments
bpy.ops.import_scene.gltf(filepath=os.path.join(HERE, 'motions', 'human-walk.glb')); src = [o for o in bpy.data.objects if o.type == 'ARMATURE'][0]; act0 = src.animation_data.action
USE = ['pelvis', 'spine_01', 'spine_02', 'spine_03', 'neck_01', 'head'] + [f'{b}_{s}' for s in 'lr' for b in ('clavicle', 'upperarm', 'lowerarm', 'hand', 'thigh', 'calf', 'foot', 'ball')]
PAR = {b: next((p.name for p in src.data.bones[b].parent_recursive if p.name in USE), None) for b in USE}; J = {b.name: np.array([b.head_local.x, -b.head_local.y, b.head_local.z]) for b in src.data.bones}
arm = bpy.data.armatures.new('Rig'); ro = bpy.data.objects.new('Rig', arm); sc.collection.objects.link(ro); only(ro); bpy.ops.object.mode_set(mode='EDIT'); E = {}
TIP = {'head': J['head'] + (0, 0, .2), 'pelvis': J['spine_01'], 'spine_03': J['neck_01']}; NXT = {'clavicle': 'upperarm', 'upperarm': 'lowerarm', 'lowerarm': 'hand', 'thigh': 'calf', 'calf': 'foot', 'foot': 'ball', 'ball': 'ball_leaf', 'spine_01': 'spine_02', 'spine_02': 'spine_03', 'neck_01': 'head'}
for b in USE:
    e = arm.edit_bones.new(b); p = J[b]; st, sd = (b[:-2], b[-2:]) if b[-2:] in ('_l', '_r') else (b, ''); q = TIP[b] if b in TIP else p + (np.sign(p[0]) * .13, 0, -.01) if st == 'hand' else J[NXT[st] + sd]; e.head = (p[0], -p[1], p[2]); e.tail = (q[0], -q[1], q[2]); E[b] = e
    if PAR[b]: e.parent = E[PAR[b]]
bpy.ops.object.mode_set(mode='OBJECT'); bpy.ops.object.select_all(action='DESELECT'); proxy.select_set(True); ro.select_set(True); bpy.context.view_layer.objects.active = ro; bpy.ops.object.parent_set(type='ARMATURE_AUTO')
I = {b: i for i, b in enumerate(USE)}; gi = {g.index: g.name for g in proxy.vertex_groups}; PW = np.zeros((len(proxy.data.vertices), len(USE))); kd = KDTree(len(PW))
for v in proxy.data.vertices:
    kd.insert((v.co.x, -v.co.y, v.co.z), v.index)
    for g in v.groups: PW[v.index, I[gi[g.group]]] = g.weight
kd.balance(); print('UNWEIGHTED', int((PW.sum(1) < 1e-4).sum())); W = np.zeros((len(V), len(USE)))
for i, v in enumerate(V):
    for co, k, dist in kd.find_n(v, 6): W[i] += PW[k] / (dist + .004)
for t, z0, z1 in (('head', 1.52, 1.585), ('hair', 0, 0), ('hat', 0, 0), ('band', 0, 0)):
    m = own == t; k = np.clip((V[:, 2] - z0) / max(z1 - z0, 1e-6), 0, 1) * m; W /= np.maximum(W.sum(1, keepdims=True), 1e-6); W *= (1 - k)[:, None]; W[:, I['head']] += k
for s in 'lr': m = ((own == 'boot') | (own == 'sole')) & ((V[:, 0] > 0) == (s == 'l')); k = np.clip((V[:, 1] - .035) / .06, 0, 1); W[m] = 0; W[m, I['foot_' + s]] = (1 - k)[m]; W[m, I['ball_' + s]] = k[m]; k2 = np.clip((V[:, 2] - .13) / .10, 0, 1) * m; W *= (1 - k2)[:, None]; W[:, I['calf_' + s]] += k2; m = (own == 'hand') & ((V[:, 0] > 0) == (s == 'l')); W[m] = 0; W[m, I['hand_' + s]] = 1; m = (own == 'cuff') & ((V[:, 0] > 0) == (s == 'l')); W[m] = 0; W[m, I['lowerarm_' + s]] = 1
m = own == 'scarf'; W[m] = 0; k = np.clip((V[:, 2] - 1.44) / .09, 0, 1) * .6; W[m, I['neck_01']] = k[m]; W[m, I['spine_03']] = 1 - k[m]
order = np.argsort(-W, 1)[:, :3]; w3 = np.take_along_axis(W, order, 1); w3 /= w3.sum(1, keepdims=True); bpy.data.objects.remove(proxy); bpy.data.objects.remove(ro)

# ---- motions: world turns of every joint against the rest pose, x, y up, z forward
turn = lambda q: (q.x, q.z, -q.y, q.w); b64 = lambda a: base64.b64encode(a.tobytes()).decode()
def qrot(q, v): u = q[:3]; return v + 2 * np.cross(u, np.cross(u, v) + q[3] * v)
def qmul(a, b): return np.array([*(a[3] * b[:3] + b[3] * a[:3] + np.cross(a[:3], b[:3])), a[3] * b[3] - a[:3] @ b[:3]])
A3 = {b: J[b][[0, 2, 1]] for b in list(USE) + ['ball_leaf_l', 'ball_leaf_r']}
def feet(r, h):                                         # where heel, ball and toe of both feet are in one pose
    R = {}; P_ = {}
    for i, b in enumerate(USE):
        p = PAR[b]; R[b] = qmul(R[p], r[i]) if p else r[i]; P_[b] = P_[p] + qrot(R[p], A3[b] - A3[p]) if p else A3[b] + h
    o = []
    for s in 'lr': f = P_['foot_' + s]; b = P_['ball_' + s]; o.append([f + qrot(R['foot_' + s], np.array([0, -.098, -.06])), b + qrot(R['ball_' + s], np.array([0, -.015, 0])), b + qrot(R['ball_' + s], np.array([0, -.015, .05]))])
    return np.array(o)
def calmer(r, hp, amp, bounce):                         # shorter steps out of a sprint: every joint swings less round its mean, then the feet are put back on the ground
    m = len(r) - 1 if np.abs(r[0] - r[-1]).max() < .03 else len(r); hp = hp.copy(); low0 = np.array([feet(r[i], hp[i])[:, :, 1].min() for i in range(len(r))]); floor = low0.min(); out = r.copy()
    for j in range(r.shape[1]):
        q = r[:m, j] * np.sign((r[:m, j] * r[0, j]).sum(1))[:, None]; c = q.mean(0); c /= np.linalg.norm(c); a = amp if USE[j][:4] in ('thig', 'calf', 'foot', 'ball', 'pelv') else .8
        for i in range(len(r)): k = r[i, j] * (np.sign(r[i, j] @ c) or 1); w = np.arccos(np.clip(k @ c, -1, 1)); out[i, j] = (np.sin((1 - a) * w) * c + np.sin(a * w) * k) / np.sin(w) if w > 1e-4 else k
    low = np.array([feet(out[i], hp[i])[:, :, 1].min() for i in range(len(r))]); hp[:, 1] += (low0 - floor) * bounce - low; h = hp[:m, 1]; hp[:m, 1] = (np.roll(h, 1) + 2 * h + np.roll(h, -1)) / 4
    if m < len(r): hp[-1] = hp[0]
    return out, hp
def clip(name, fps, amp=0, bounce=0):
    old = set(bpy.data.objects); acts = set(bpy.data.actions); bpy.ops.import_scene.gltf(filepath=os.path.join(HERE, 'motions', 'human-' + name + '.glb')); a = [o for o in bpy.data.objects if o not in old and o.type == 'ARMATURE'][0]; act = [k for k in bpy.data.actions if k not in acts][0]
    f0, f1 = act.frame_range; n = max(2, round((f1 - f0) / sc.render.fps * fps)); rest = {b: a.data.bones[b].matrix_local.to_quaternion() for b in USE}; rot = []; hip = []; foot = []
    for i in range(n + 1):
        t = f0 + (f1 - f0) * i / n; sc.frame_set(int(t), subframe=t - int(t)); D = {b: a.pose.bones[b].matrix.to_quaternion() @ rest[b].inverted() for b in USE}
        for b in USE: rot.append(turn((D[PAR[b]].inverted() @ D[b]) if PAR[b] else D[b]))
        h = a.pose.bones['pelvis'].matrix.translation - a.data.bones['pelvis'].head_local; hip.append((h.x, h.z, -h.y)); foot.append([(-p.y, p.z) for p in (a.pose.bones[k].matrix.translation for k in ('ball_l', 'ball_r'))])
    r = np.array(rot).reshape(n + 1, len(USE), 4); hp = np.array(hip)
    if amp: r, hp = calmer(r, hp, amp, bounce)
    ft = np.array([feet(r[i], hp[i]) for i in range(n + 1)]); hp[:, 1] -= max(ft[:, :, :, 1].min(), 0) if not amp else 0; bl = ft[:, :, 1]; vel = np.diff(bl[:, :, 2], axis=0) * fps; low = np.maximum(bl[:-1, :, 1], bl[1:, :, 1]) < bl[:, :, 1].min() + .03; sp = float(-np.median(vel[low])); step = [float(np.argmin(ft[:, k, :, 1].min(1) - 1e-3 * ft[:, k, 0, 2])) / n for k in (0, 1)]
    for i in range(1, n + 1): s = np.sign((r[i] * r[i - 1]).sum(1)); s[s == 0] = 1; r[i] *= s[:, None]
    gap = float(np.abs(r[0] - r[-1]).max()); print('CLIP', name, n + 1, 'speed', round(sp, 2), 'hip', hp.min(0).round(2), hp.max(0).round(2), 'low', (ft[:, :, :, 1].min((1, 2)) * 100).round().astype(int), 'steps', np.round(step, 2), 'vel', vel[low].round(1), 'gap', round(gap, 3))
    for o in set(bpy.data.objects) - old: bpy.data.objects.remove(o)
    return {'n': n + 1, 'p': n if gap < .03 else n + 1, 'fps': fps, 'v': round(sp, 3), 'step': [round(k, 3) for k in step], 'rot': b64(np.round(r * 32767).astype('<i2')), 'hip': b64(np.round(hp * 30000).astype('<i2'))}
clips = {k: clip(f, q, *z) for k, f, q, *z in (('idle', 'idle-subtle', 12), ('rest', 'idle-a', 12), ('walk', os.environ.get('WALK', 'walk-relaxed'), 24), ('run', 'sprint', 24, .60, .30))}; Q = T.reshape(-1)
data = {'n': len(Q), 'bones': [(b, PAR[b], [round(float(J[b][k]), 4) for k in (0, 2, 1)]) for b in USE], 'pos': b64(np.round(V[Q][:, [0, 2, 1]] * 17000).astype('<i2')), 'k': 17000, 'col': b64(np.round(np.sqrt(np.clip(np.repeat(C, 3, 0), 0, 1)) * 255).astype('u1')), 'idx': b64(order[Q].astype('u1')), 'wgt': b64(np.round(w3[Q] * 255).astype('u1')), 'clips': clips}
open(os.path.join(HERE, '..', 'js', 'personmesh.js'), 'w', encoding='utf-8', newline='').write('// Generated by blender/person.py. Motions: Mesh2Motion (CC0).\nexport const PERSON = ' + json.dumps(data) + ';\n')

# ---- pictures: rest pose and a stride, on the original skeleton
me = bpy.data.meshes.new('person'); me.from_pydata([(v[0], -v[1], v[2]) for v in V], [], [tuple(int(i) for i in t) for t in T]); at = me.color_attributes.new('Col', 'FLOAT_COLOR', 'CORNER')
for i, p in enumerate(me.polygons):
    for l in p.loop_indices: at.data[l].color = (*C[i], 1)
ob = bpy.data.objects.new('Person', me); sc.collection.objects.link(ob); [ob.vertex_groups.new(name=b) for b in USE]
for i in range(len(V)):
    for k in range(3):
        if w3[i, k] > .003: ob.vertex_groups[int(order[i, k])].add([i], float(w3[i, k]), 'REPLACE')
m = ob.modifiers.new('a', 'ARMATURE'); m.object = src; bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE, 'person.blend'))
cam = bpy.data.objects.new('C', bpy.data.cameras.new('C')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.type = 'ORTHO'; sc.render.engine = 'BLENDER_WORKBENCH'; sh = sc.display.shading; sh.light = 'STUDIO'; sh.color_type = 'VERTEX'; sh.show_cavity = False; sc.view_settings.view_transform = 'Standard'; sh.background_type = 'VIEWPORT'; sh.background_color = (.55, .62, .70); sc.render.resolution_x, sc.render.resolution_y = 420, 640
from mathutils import Vector
OUT = os.path.join(os.environ['TEMP'], 'personshots'); os.makedirs(OUT, exist_ok=True)
def shot(name, az, fr, z=.92, scale=2.0, el=.12):
    sc.frame_set(fr); src.data.pose_position = 'POSE'; v = Vector((np.sin(az), -np.cos(az), el)).normalized(); cam.location = Vector((0, 0, z)) + v * 6; cam.rotation_euler = v.to_track_quat('Z', 'Y').to_euler(); cam.data.ortho_scale = scale; sc.render.filepath = os.path.join(OUT, name + '.png'); bpy.ops.render.render(write_still=True)
for a in [('a', .6, 0), ('b', 1.571, 8), ('c', 3.6, 14), ('d', 0, 22), ('e', .45, 0, 1.62, .62, .05)]: shot(*a)
print('DONE')
