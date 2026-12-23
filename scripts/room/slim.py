"""room.glb를 웹용 room.bin(머리말 JSON + 16비트 숫자)으로 줄인다. slim.py 원본 출력"""
import json,struct,sys,array
b=open(sys.argv[1],'rb').read(); n=struct.unpack('<I',b[12:16])[0]; g=json.loads(b[20:20+n]); raw=b[28+n:]

out=bytearray(); meshes=[]
def read(i):
    a=g['accessors'][i]; v=g['bufferViews'][a['bufferView']]; k={'SCALAR':1,'VEC2':2,'VEC3':3}[a['type']]; t={5126:'f',5123:'H',5125:'I'}[a['componentType']]
    o=v.get('byteOffset',0)+a.get('byteOffset',0); r=array.array(t); r.frombytes(raw[o:o+a['count']*k*r.itemsize]); return r
def put(t,data):
    while len(out)%4: out.append(0)
    o=len(out); out.extend(array.array(t,data).tobytes()); return o
for nd in g['nodes']:
    p=g['meshes'][nd['mesh']]['primitives'][0]; pos,uv,ix=read(p['attributes']['POSITION']),read(p['attributes']['TEXCOORD_0']),read(p['indices'])
    s=max(abs(x) for x in pos); n=len(pos)//3; t='I' if n>65535 else 'H'
    # 축끼리 모아 적으면(xxx yyy zzz) 압축이 더 잘된다
    meshes.append({'name':nd['name'],'n':n,'i':len(ix),'wide':t=='I','scale':s,'at':nd.get('translation',[0,0,0]),'turn':nd.get('rotation',[0,0,0,1]),
      'pos':put('h',[round(pos[i*3+k]/s*32767) for k in range(3) for i in range(n)]),'uv':put('H',[min(65535,max(0,round(uv[i*2+k]*65535))) for k in range(2) for i in range(n)]),'idx':put(t,ix)})
    print(nd['name'],n,len(ix)//3)
while len(out)%4: out.append(0)
h=json.dumps(meshes,separators=(',',':')).encode(); h+=b' '*(-len(h)%4)
open(sys.argv[2],'wb').write(struct.pack('<I',len(h))+h+out)
