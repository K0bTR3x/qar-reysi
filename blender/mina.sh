S="C:/Users/User/AppData/Local/Temp/claude/s/701978307869/scratchpad/mina"
"/c/Program Files/Blender Foundation/Blender 5.3/blender.exe" -b --python-exit-code 1 -P blender/mina.py -- "C:/Users/User/Downloads/mina-alder-animated.glb" models/player.glb "$S" 2>&1 | grep "WELD\|LEFT\|TRIS\|SIZE\|Error\|line"
python -c "
from PIL import Image;import sys
d=sys.argv[1];s=Image.new('RGB',(2520,620))
[s.paste(Image.open(d+'/'+k+'.png').convert('RGB'),(i*420,0)) for i,k in enumerate(['a0','b0','a1','b1','a2','b2'])]
s.save(d+'/cmp.png')" "$S"
