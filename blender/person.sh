"/c/Program Files/Blender Foundation/Blender 5.3/blender.exe" -b --python-exit-code 1 -P blender/person.py 2>&1 | grep "MESH\|PART\|CLIP\|UNW\|DONE\|Error\|line"
python -c "
from PIL import Image;import os
d=os.path.join(os.environ['TEMP'],'personshots');s=Image.new('RGB',(420*5,640))
[s.paste(Image.open(os.path.join(d,k+'.png')).convert('RGB'),(i*420,0)) for i,k in enumerate('abcde')]
s.save('blender/person.png')"
