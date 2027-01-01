# Packs the CC0 furniture of Quaternius (OBJ folder of the Ultimate House Interior Pack) into js/furnmesh.js.
# python -I tools/furniture.py <OBJ folder> js/furnmesh.js
import sys,os,glob,struct,base64,json,collections
SKIP=('Bathroom_Shower','Bathroom_Bathtub','Column_','Door_','Window_','Fork','Knife','Spoon','Light_Icosahedron2','Trashcan_Green','Bathroom_Toilet','Bathroom_WashingMachine')
out={}; blob=b''; mats=collections.Counter(); tot=0
for f in sorted(glob.glob(os.path.join(sys.argv[1],'*.obj'))):
    n=os.path.basename(f)[:-4]
    if n.startswith(SKIP): continue
    kd={}; cur=None
    for l in open(f[:-4]+'.mtl'):
        p=l.split()
        if p[:1]==['newmtl']: cur=p[1]
        elif p[:1]==['Kd']: kd[cur]=[round(float(v),3) for v in p[1:4]]
    V=[]; G=collections.OrderedDict(); m=None
    for l in open(f):
        p=l.split()
        if not p: continue
        if p[0]=='v': V.append([round(float(v)*2000) for v in p[1:4]])
        elif p[0]=='usemtl': m=p[1]
        elif p[0]=='f':
            i=[int(q.split('/')[0])-1 for q in p[1:]]
            for k in range(1,len(i)-1): G.setdefault(m,[]).extend((i[0],i[k],i[k+1]))
    assert max(abs(c) for v in V for c in v)<32768
    o=len(blob); blob+=b''.join(struct.pack('<3h',*v) for v in V); g=[]
    for m,I in G.items(): g.append([m,kd[m],len(I)]); blob+=struct.pack('<%dH'%len(I),*I); mats[m]+=len(I)//3; tot+=len(I)//3
    out[n]=[o,len(V),g]
open(sys.argv[2],'w',encoding='utf-8',newline='\n').write('// Furniture by Quaternius (Ultimate House Interior Pack), CC0. Made by tools/furniture.py, do not edit.\nexport const MODELS = '+json.dumps(out,separators=(',',':'))+';\nexport const DATA = "'+base64.b64encode(blob).decode()+'";\n')
print(len(out),tot,'tris',mats)
