import bpy, sys, os
a = sys.argv[sys.argv.index('--') + 1:]; d, wav, out = a[:3]; br = int(a[3]); sc = bpy.context.scene
F = sorted(f for f in os.listdir(d) if f.endswith('.jpg')); sc.sequence_editor_create(); se = sc.sequence_editor; S = se.strips if hasattr(se, 'strips') else se.sequences
st = S.new_image('p', os.path.join(d, F[0]), 1, 1)
for f in F[1:]: st.elements.append(f)
S.new_sound('s', wav, 2, 1)
sc.frame_start = 1; sc.frame_end = len(F); r = sc.render; r.fps = 30; r.fps_base = 1; r.resolution_x = 1920; r.resolution_y = 1080; r.resolution_percentage = 100; r.use_sequencer = True; r.use_compositing = False
sc.view_settings.view_transform = 'Standard'; sc.sequencer_colorspace_settings.name = 'sRGB'
try: r.image_settings.media_type = 'VIDEO'
except Exception as e: print(e)
r.image_settings.file_format = 'FFMPEG'; f = r.ffmpeg; f.format = 'MPEG4'; f.codec = 'H264'; f.constant_rate_factor = 'NONE'; f.video_bitrate = br; f.maxrate = br * 2; f.minrate = 0; f.buffersize = br * 2; f.gopsize = 60; f.ffmpeg_preset = 'GOOD'; f.audio_codec = 'AAC'; f.audio_bitrate = 160; f.audio_mixrate = 48000; f.audio_channels = 'STEREO'
r.filepath = out; r.use_file_extension = False; bpy.ops.render.render(animation=True); print('FRAMES', len(F))
