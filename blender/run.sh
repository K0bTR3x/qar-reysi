"/c/Program Files/Blender Foundation/Blender 5.3/blender.exe" -b --python-exit-code 1 -P blender/dog.py 2>&1 | grep -v "^Fra\|Saved\|^$" | grep "MESH\|DONE\|Error\|line"
python -c "
from PIL import Image;import os
d=os.path.join(os.environ['TEMP'],'dogshots');n=['front34','side','front','back34','face'];s=Image.new('RGB',(390*5,480))
[s.paste(Image.open(os.path.join(d,k+'.png')).convert('RGB'),(i*390,0)) for i,k in enumerate(n)]
s.save('blender/preview.png')"
