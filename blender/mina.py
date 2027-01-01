# Makes a downloaded character light enough for the game without touching its look: same textures and shape, fewer triangles, only the motions we use.
# Run: blender -b -P blender/mina.py -- source.glb models/player.glb preview-folder
import bpy, bmesh, sys, os, numpy as np
from mathutils import Vector
src, dst, out, *more = sys.argv[sys.argv.index('--') + 1:]; FACE = 'face' in more; KEEP = ['breathing_idle', 'look_around_idle', 'standard_walk', 'standard_run', 'waving', 'head_nod_yes', 'laughing', 'shrugging', 'thankful']; BODY = 17000; HEAD = 0.40   # triangles for the body, share of the head's own that stays
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=os.path.abspath(src)); sc = bpy.context.scene
o = [q for q in bpy.data.objects if q.type == 'MESH' and len(q.data.polygons) > 5000][0]; arm = [q for q in bpy.data.objects if q.type == 'ARMATURE'][0]
for q in list(bpy.data.objects):
    if q not in (o, arm) and q.type == 'MESH': bpy.data.objects.remove(q)
sc.render.engine = 'BLENDER_WORKBENCH'; sh = sc.display.shading; sh.light = 'STUDIO'; sh.color_type = 'TEXTURE'; sc.view_settings.view_transform = 'Standard'; sh.background_type = 'VIEWPORT'; sh.background_color = (.55, .62, .7); sc.render.resolution_x, sc.render.resolution_y = 420, 620
cam = bpy.data.objects.new('C', bpy.data.cameras.new('C')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.type = 'ORTHO'; ac = bpy.data.actions['standard_walk']; arm.animation_data_create()
def shots(t):
    arm.animation_data.action = ac; arm.animation_data.action_slot = ac.slots[0]
    for k, (az, fr, z, s) in enumerate(((.5, 1, .9, 2.05), (1.2, 8, .9, 2.05), (.4, 1, 1.6, .55), (.25, 1, 1.52, .2))): sc.frame_set(fr); v = Vector((np.sin(az), -np.cos(az), .08)).normalized(); cam.location = Vector((0, 0, z)) + v * 6; cam.rotation_euler = v.to_track_quat('Z', 'Y').to_euler(); cam.data.ortho_scale = s; sc.render.filepath = os.path.join(out, f'{t}{k}.png'); bpy.ops.render.render(write_still=True)
shots('a'); me = o.data; n0 = len(me.vertices); bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
full = o.copy(); full.data = me.copy(); full.modifiers.clear(); sc.collection.objects.link(full); full.hide_render = True   # keeps the first shading
if me.has_custom_normals: bpy.ops.mesh.customdata_custom_splitnormals_clear()
size = max(o.dimensions); loc = max((max(v.co) for v in me.vertices)); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=loc * 2e-5)
seen = set(); twin = []   # the thinner cannot touch an edge that more than two faces share: faces lying on each other go, what is left is cut apart
for f in bm.faces: k = frozenset(v.index for v in f.verts); twin.append(f) if k in seen else seen.add(k)
bmesh.ops.delete(bm, geom=twin, context='FACES_ONLY'); multi = [e for e in bm.edges if len(e.link_faces) > 2]; print('TWINS', len(twin), 'MULTI', len(multi)); key = lambda c: tuple(round(x / loc, 6) for x in c); cut = {key(v.co) for e in multi for v in e.verts}; bmesh.ops.split_edges(bm, edges=multi); bm.to_mesh(me); print('WELD', n0, len(me.vertices), 'open edges', sum(e.is_boundary for e in bm.edges)); bm.free()
hd = {o.vertex_groups[k].index for k in ('mixamorig:Head', 'mixamorig:Neck')}; isH = [sum(g.weight for g in v.groups if g.group in hd) > .35 for v in me.vertices]
face = lambda c: abs(c.x) < .075 and c.z > .05 and .80 < c.y / loc < .925   # with the word "face" at the end of the command the front of the face keeps every triangle
still = {i for i, h in enumerate(isH) if h and (key(me.vertices[i].co) in cut or FACE and face(me.vertices[i].co))}
gb = o.vertex_groups.new(name='body_'); gh = o.vertex_groups.new(name='head_'); gb.add([i for i, h in enumerate(isH) if not h], 1, 'REPLACE'); gh.add([i for i, h in enumerate(isH) if h and i not in still], 1, 'REPLACE')   # the cut places of the face stay where they are, or cracks would show
nh = sum(all(isH[v] for v in p.vertices) for p in me.polygons)
def thin(g, left): m = o.modifiers.new('d', 'DECIMATE'); m.vertex_group = g; m.vertex_group_factor = 1; m.ratio = left / len(me.polygons); bpy.ops.object.modifier_move_to_index(modifier='d', index=0); bpy.ops.object.modifier_apply(modifier='d'); print('LEFT', g, len(me.polygons), 'head', nh)
ns = nh and sum(all(isH[v] for v in p.vertices) and any(v in still for v in p.vertices) for p in me.polygons); print('FACE', ns)
thin('body_', BODY + nh); thin('head_', len(me.polygons) - (nh - ns) * (1 - HEAD))   # counted from what is really left, so the head never pays for the body
for g in ('body_', 'head_'): o.vertex_groups.remove(o.vertex_groups[g])
me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
m = o.modifiers.new('n', 'DATA_TRANSFER'); m.object = full; m.use_loop_data = True; m.data_types_loops = {'CUSTOM_NORMAL'}; m.loop_mapping = 'POLYINTERP_NEAREST'; bpy.ops.object.modifier_move_to_index(modifier='n', index=0); bpy.ops.object.modifier_apply(modifier='n'); bpy.data.objects.remove(full); print('TRIS', len(me.polygons)); shots('b')
for i in bpy.data.images:
    if i.size[0] > 2048: i.scale(2048, 2048); i.pack()
arm.animation_data.action = None
for a in list(bpy.data.actions):
    if a.name not in KEEP: bpy.data.actions.remove(a)
for tr in list(arm.animation_data.nla_tracks): arm.animation_data.nla_tracks.remove(tr)
bpy.data.objects.remove(cam)
bpy.ops.export_scene.gltf(filepath=os.path.abspath(dst), export_format='GLB', export_animations=True, export_animation_mode='ACTIONS', export_image_format='JPEG', export_jpeg_quality=88, export_optimize_animation_size=True, export_yup=True); print('SIZE', os.path.getsize(dst) // 1024, 'KB')
