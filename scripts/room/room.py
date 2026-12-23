"""홈의 3D 방 모형. 저장소 맨 위에서 돌린다.

blender -b -P scripts/room/room.py -- preview <폴더>   미리보기 그림 두 장
blender -b -P scripts/room/room.py -- still <폴더>     다른 페이지에 놓을 투명 그림(여우, 책, 차)
blender -b -P scripts/room/room.py -- bake <폴더>      빛 굽기(약 5분): 그림 .exr와 room.glb
scripts/room/pack.sh <폴더>                            구운 것을 public/room에 넣기
"""
import bpy, bmesh, math, sys, os
from mathutils import Vector, Matrix
MODE, OUT = sys.argv[sys.argv.index('--')+1:][:2]
bpy.ops.wm.read_factory_settings(use_empty=True)
C = bpy.context; D = bpy.data; sc = C.scene

def lin(h):
    h=h.lstrip('#'); v=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    return [c/12.92 if c<=.04045 else ((c+.055)/1.055)**2.4 for c in v]+[1]
MATS={}
def mat(h, rough=.75, emit=0):
    k=(h,rough,emit)
    if k in MATS: return MATS[k]
    m=D.materials.new(h); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value=lin(h); b.inputs['Roughness'].default_value=rough
    b.inputs['Specular IOR Level'].default_value=.25
    if emit: b.inputs['Emission Color'].default_value=lin(h); b.inputs['Emission Strength'].default_value=emit
    MATS[k]=m; return m

group='room'; GROUPS={}
def reg(o, color, smooth=True, **k):
    if color: o.data.materials.append(mat(color,**k))
    if smooth:
        for p in o.data.polygons: p.use_smooth=True
    GROUPS.setdefault(group,[]).append(o); return o
def new(name,bm):
    me=D.meshes.new(name); bm.to_mesh(me); bm.free(); o=D.objects.new(name,me); C.collection.objects.link(o); return o
def mod(o,t,**k):
    m=o.modifiers.new(t,t)
    for a,b in k.items(): setattr(m,a,b)
    return m
def box(size,loc,color,r=.04,rot=(0,0,0),seg=3,**k):
    seg=min(seg,1 if r<.013 else 2 if r<.045 else 3)
    bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1); bmesh.ops.scale(bm,vec=size,verts=bm.verts)
    o=new('box',bm); o.location=loc; o.rotation_euler=rot
    if r: mod(o,'BEVEL',width=min(r,min(size)*.49),segments=seg,limit_method='NONE')
    reg(o,color,**k); mod(o,'WEIGHTED_NORMAL'); return o
def cyl(r1,r2,h,loc,color,rot=(0,0,0),bev=.015,n=40,**k):
    n=min(n,40 if max(r1,r2)>.12 else 24 if max(r1,r2)>.05 else 14)
    bm=bmesh.new(); bmesh.ops.create_cone(bm,cap_ends=True,segments=n,radius1=r1,radius2=r2,depth=h)
    o=new('cyl',bm); o.location=loc; o.rotation_euler=rot
    if bev: mod(o,'BEVEL',width=bev,segments=2,limit_method='ANGLE')
    reg(o,color,**k); mod(o,'WEIGHTED_NORMAL'); return o
def ball(s,loc,color,rot=(0,0,0),n=32,**k):
    big=max(s) if hasattr(s,'__len__') else s; n=min(n,32 if big>.15 else 24 if big>.08 else 14 if big>.03 else 8)
    bm=bmesh.new(); bmesh.ops.create_uvsphere(bm,u_segments=n,v_segments=n//2,radius=1); bmesh.ops.scale(bm,vec=s if hasattr(s,'__len__') else (s,)*3,verts=bm.verts)
    o=new('ball',bm); o.location=loc; o.rotation_euler=rot; return reg(o,color,**k)
def tube(pts,radii,color,n=20,**k):
    """점들을 잇는 굵기 있는 곡선(팔다리, 꼬리, 전선)"""
    cu=D.curves.new('tube','CURVE'); cu.dimensions='3D'; cu.bevel_depth=1; cu.bevel_resolution=5 if max(radii)>.08 else 2; cu.use_fill_caps=True; cu.resolution_u=9
    sp=cu.splines.new('BEZIER'); sp.bezier_points.add(len(pts)-1)
    for p,q,r in zip(sp.bezier_points,pts,radii): p.co=q; p.radius=r; p.handle_left_type=p.handle_right_type='AUTO'
    o=D.objects.new('tube',cu); C.collection.objects.link(o)
    me=D.meshes.new_from_object(o.evaluated_get(C.evaluated_depsgraph_get())); D.objects.remove(o)
    o=D.objects.new('tube',me); C.collection.objects.link(o); me.materials.clear()
    a=ball(radii[0]*1.0,pts[0],color); b=ball(radii[-1]*1.0,pts[-1],color); return reg(o,color,**k)
def flat(poly,z,h,color,**k):
    bm=bmesh.new(); f=bm.faces.new([bm.verts.new((x,y,0)) for x,y in poly]); r=bmesh.ops.extrude_face_region(bm,geom=[f]); bmesh.ops.translate(bm,vec=(0,0,h),verts=[v for v in r['geom'] if isinstance(v,bmesh.types.BMVert)])
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces); o=new('flat',bm); o.location=(0,0,z); return reg(o,color,smooth=False,**k)

# ---------- 색 ----------
WALL,WALL2,FLOOR='#f2c9a5','#eebd94','#c98f5f'
WOOD,WOOD2='#a9683f','#8a5231'
INK,CREAM,RED,GREEN,ROAD,TEAL,GOLD='#2a2d33','#fff6e8','#d8342c','#4fb868','#3d4046','#1f6f78','#e6a72e'
FOX,FOXD='#ee7d2b','#5a2f1f'

# ---------- 방 ----------
box((6.3,6.3,.3),(0,0,-.15),FLOOR,.08)
for i in range(1,9): box((6.2,.018,.006),(0,-3.1+i*.69,.001),'#ad774b',0)
box((6.3,.22,3.7),(0,3.05,1.85),WALL,.07); box((.22,6.3,3.7),(-3.05,0,1.85),WALL2,.07)
box((6.0,.05,.16),(.05,2.92,.08),CREAM,.02); box((.05,6.0,.16),(-2.92,0,.08),CREAM,.02)

box((.25,.25,3.72),(-3.05,3.05,1.855),WALL,.07)   # 두 벽이 겹치는 모서리에 생기던 검은 점을 덮는 기둥

# ---------- 트랙 깔개: 대회 트랙처럼 둥근 길, 흰 선, 횡단보도, 빨간 컵 ----------
TC=(.35,-1.15)
def loop(a,b,n=96,e=2.7):
    out=[]
    for i in range(n):
        t=2*math.pi*i/n; c,s=math.cos(t),math.sin(t)
        out.append((TC[0]+a*math.copysign(abs(c)**(2/e),c),TC[1]+b*math.copysign(abs(s)**(2/e),s)))
    return out
flat(loop(2.55,1.75),.0,.035,GREEN); flat(loop(2.38,1.58),.035,.004,CREAM); flat(loop(2.33,1.53),.039,.004,ROAD)
flat(loop(1.62,.82),.043,.004,CREAM); flat(loop(1.57,.77),.047,.004,'#aaa3b6')
for i in range(5): box((.70/5*.6,.34,.004),(TC[0]+1.66+.07+i*.135,TC[1]+.05,.045),'#f4d21f',0)
for i in range(2):
    for j in range(6): box((.09,.115,.004),(TC[0]-.5+i*.09,TC[1]-1.475+j*.115,.0455),(CREAM if (i+j)%2 else INK),0)
def cup(x,y):
    cyl(.058,.075,.13,(x,y,.047+.065),RED,bev=.008,n=24); 
for i in range(9):
    t=i/8; x=TC[0]-1.0+t*1.9; y=TC[1]+.28*math.sin(t*math.pi*2)
    cup(x,y+.2); cup(x,y-.2)

# ---------- 책상과 모니터 ----------
DX,DY,DZ=1.05,2.33,1.22
box((3.3,1.1,.1),(DX,DY,DZ),CREAM,.045)
for x in (-1.5,1.5):
    for y in (-.4,.4): cyl(.05,.075,DZ-.05,(DX+x,DY+y,(DZ-.05)/2),WOOD)
SCREENS=[]
def monitor(x,rz,name,w=1.36,h=.80):
    y=DY+.18; z=DZ+.05
    box((.5,.3,.035),(x,y,z+.018),INK,.015); box((.09,.07,.36),(x,y+.06,z+.18),INK,.02)
    R=Matrix.Rotation(rz,4,'Z'); box((w+.09,.075,h+.09),(x,y,z+.34+h/2),INK,.035,rot=(0,0,rz))
    p=Vector((x,y,z+.34+h/2))+R@Vector((0,-.0405,0)); SCREENS.append((name,p,rz,w,h))
monitor(DX-.62,.14,'screen_six'); monitor(DX+.86,-.14,'screen_contalk')
box((.86,.29,.035),(DX+.05,DY-.3,DZ+.068),'#e9e4dc',.015)
for r in range(3):
    for c in range(11): box((.058,.06,.02),(DX+.05-.36+c*.072,DY-.38+r*.075,DZ+.093),[CREAM,CREAM,FOX][(r*11+c)%7==3 and 2 or 0],.008,seg=2)
ball((.055,.08,.035),(DX+.68,DY-.3,DZ+.075),INK)
# 계약서와 도장
for i in range(3): box((.36,.48,.006),(DX+1.25,DY-.22,DZ+.055+i*.007),['#f3ede2','#faf5ec','#ffffff'][i],0,rot=(0,0,-.25+i*.09))
for i in range(5): box((.24 if i else .15,.016,.003),(DX+1.25,DY-.06-i*.07,DZ+.074),'#8b8f97' if i!=2 else RED,0,rot=(0,0,-.07))
cyl(.04,.04,.16,(DX+1.5,DY-.38,DZ+.13),RED)
# 컵, iPod
cyl(.075,.085,.19,(DX-1.4,DY-.22,DZ+.145),TEAL); 
box((.17,.27,.03),(DX-1.12,DY-.34,DZ+.066),'#f7f7f5',.014,rot=(0,0,.3))
R=Matrix.Rotation(.3,3,'Z')
p=Vector((DX-1.12,DY-.34,0))+R@Vector((0,.06,0)); box((.12,.085,.004),(p.x,p.y,DZ+.083),'#8fb3a4',0,rot=(0,0,.3))
p=Vector((DX-1.12,DY-.34,0))+R@Vector((0,-.055,0)); cyl(.052,.052,.004,(p.x,p.y,DZ+.083),'#cfd2d4',bev=0); cyl(.018,.018,.006,(p.x,p.y,DZ+.084),'#f7f7f5',bev=0)

# ---------- 뒷벽 선반: 상패와 전투기 ----------
box((2.5,.42,.07),(DX+.1,2.73,2.92),WOOD,.025)
for x in (-.9,.9): box((.05,.3,.2),(DX+.1+x,2.8,2.79),WOOD2,.02)
def trophy(x,s=1):
    z=2.955; box((.22*s,.2*s,.09*s),(x,2.7,z+.045*s),INK,.015); cyl(.025*s,.025*s,.12*s,(x,2.7,z+.15*s),GOLD,rough=.4); cyl(.05*s,.115*s,.2*s,(x,2.7,z+.3*s),GOLD,rough=.4)
    for d in (-1,1): 
        bpy.ops.mesh.primitive_torus_add(major_radius=.055*s,minor_radius=.013*s,location=(x+d*.115*s,2.7,z+.31*s),rotation=(math.pi/2,0,0)); reg(C.object,GOLD,rough=.4)
trophy(DX-.85,1.25); trophy(DX-.45,.95)
for i,(w,h,c) in enumerate([(.09,.36,TEAL),(.07,.42,RED),(.1,.33,CREAM),(.08,.39,INK)]): box((w,.28,h),(DX+.95+i*.098,2.72,2.955+h/2),c,.012)
# 전투기 모형
JX,JZ=DX+.33,3.33
cyl(.13,.15,.04,(JX,2.68,2.975),INK); cyl(.012,.012,.32,(JX,2.68,3.13),INK,bev=0)
JR=Matrix.Translation((JX,2.66,JZ))@Matrix.Rotation(.5,4,'Z')@Matrix.Rotation(-.22,4,'X')@Matrix.Rotation(.12,4,'Y')
def jet(o): o.matrix_world=JR@o.matrix_basis; return o
jet(ball((.42,.068,.07),(0,0,0),'#9aa7b4')); jet(ball((.13,.042,.055),(.14,0,.05),'#21394d'))
def wing(pts,h=.016,c='#8b99a7',m=None):
    o=flat(pts,0,h,c); 
    if m: o.matrix_basis=m
    return jet(o)
for s in (-1,1):
    wing([(.12,.03*s),(-.12,.42*s),(-.22,.42*s),(-.2,.03*s)]); wing([(-.26,.03*s),(-.36,.2*s),(-.43,.2*s),(-.41,.02*s)])
    wing([(-.2,0),(-.34,.2),(-.42,.2),(-.4,0)],.014,'#d8342c',Matrix.Translation((0,.04*s,.03))@Matrix.Rotation(math.pi/2,4,'X'))
jet(cyl(.045,.055,.08,(-.42,0,0),INK,rot=(0,math.pi/2,0)))

# ---------- 왼쪽 벽: 청년주택 지도판, 상장 ----------
box((.07,2.1,1.62),(-2.9,-.35,2.12),WOOD,.03); box((.03,1.94,1.46),(-2.86,-.35,2.12),'#a9d8e6',.01)
SCREENS.append(('board',Vector((-2.843,-.35,2.12)),math.pi/2,1.94,1.46))
for y,z in ((1.55,2.62),(1.55,1.9),(2.2,2.26)):
    box((.05,.5,.62),(-2.91,y,z),WOOD2,.02); box((.02,.42,.54),(-2.885,y,z),'#fffdf6',.004)
    box((.01,.2,.03),(-2.873,y,z+.17),INK,0)
    for i in range(3): box((.01,.28-.05*i,.012),(-2.873,y,z+.06-i*.05),'#9b958c',0)
    cyl(.045,.045,.012,(-2.872,y+.11,z-.17),RED,rot=(0,math.pi/2,0),bev=.003)

# ---------- 바둑판, 화분, 책 더미 ----------
BX,BY=-2.2,2.2
box((.78,.78,.2),(BX,BY,.27),'#e0ad5e',.03)
for x in (-.28,.28):
    for y in (-.28,.28): cyl(.06,.05,.17,(BX+x,BY+y,.085),WOOD2)
for i in range(9):
    d=-.32+i*.08; box((.645,.005,.003),(BX,BY+d,.371),'#5b3c1c',0); box((.005,.645,.003),(BX+d,BY,.371),'#5b3c1c',0)
for i,(a,b) in enumerate([(3,4),(4,4),(4,5),(5,4),(3,5),(5,5),(6,3),(2,3),(4,6),(6,6),(2,6)]): ball((.034,.034,.018),(BX-.32+a*.08,BY-.32+b*.08,.385),INK if i%2 else '#ffffff',n=20)
cyl(.2,.27,.4,(-2.45,-2.45,.2),CREAM); cyl(.235,.235,.02,(-2.45,-2.45,.4),FOXD)
for i in range(9):
    a=i*2.4; r=.32+.1*(i%3); h=.75+.28*((i*7)%4)/3
    tube([(-2.45,-2.45,.4),(-2.45+math.cos(a)*r*.45,-2.45+math.sin(a)*r*.45,.4+h*.62),(-2.45+math.cos(a)*r,-2.45+math.sin(a)*r,.4+h*.86)],[.03,.085,.012],['#2f8f58','#3fa869','#257a49'][i%3])
for i,(w,c) in enumerate([(.62,TEAL),(.56,CREAM),(.5,RED)]): box((w,.44,.1),(2.62,1.05,.05+i*.1),c,.02,rot=(0,0,.12*(i-1)+1.5))

# ---------- 의자 ----------
FX,FY=.12,1.12; TH=.5   # 여우는 카메라 쪽을 본다
FR=Matrix.Translation((FX,FY,0))@Matrix.Rotation(TH,4,'Z')
def put(o): o.matrix_world=FR@o.matrix_basis; return o
for i in range(5):
    a=i*2*math.pi/5+.3; put(box((.36,.06,.05),(math.cos(a)*.17,math.sin(a)*.17,.1),INK,.02,rot=(0,0,a))); put(ball(.045,(math.cos(a)*.34,math.sin(a)*.34,.05),INK,n=16))
put(cyl(.035,.035,.4,(0,0,.3),INK)); put(box((.72,.68,.12),(0,0,.54),TEAL,.055)); put(box((.68,.11,.78),(0,.38,1.02),TEAL,.05,rot=(-.1,0,0))); put(box((.09,.05,.4),(0,.4,.65),INK,.02))

# ---------- 여우 몸(움직이지 않는 부분) ----------
group='body'
def many(l): return [put(o) for o in l]
n0=len(GROUPS.get('body',[]))
ball((.255,.215,.33),(0,.04,.90),'#f7f1e6')                       # 후드티
ball((.285,.24,.2),(0,.04,.74),'#f7f1e6'); 
tube([(-.12,-.02,.66),(-.155,-.34,.66),(-.165,-.40,.38),(-.165,-.42,.2)],[.125,.12,.1,.085],'#33507a')
tube([(.12,-.02,.66),(.155,-.34,.66),(.165,-.40,.38),(.165,-.42,.2)],[.125,.12,.1,.085],'#33507a')
for s in (-1,1): ball((.095,.15,.075),(.165*s,-.47,.13),FOXD); 
tube([(-.24,.03,1.05),(-.34,-.12,.88),(-.2,-.3,.80)],[.09,.085,.075],'#f7f1e6'); ball((.075,.08,.07),(-.15,-.34,.80),FOXD)
tube([(.24,.03,1.05),(.35,-.10,.90),(.27,-.29,.80)],[.09,.085,.075],'#f7f1e6'); ball((.075,.08,.07),(.22,-.34,.80),FOXD)
ball((.19,.16,.07),(0,.02,1.17),'#e8dfce')                          # 모자 둘레
tube([(.05,.27,.68),(.42,.34,.62),(.66,.12,.80),(.60,.02,1.06)],[.07,.15,.185,.12],FOX); ball((.135,.13,.17),(.585,.0,1.12),'#fff6ea')
many(GROUPS['body'][n0:])

# ---------- 여우 머리(커서를 따라 돈다) ----------
group='head'; HEAD=FR@Vector((0,-.02,1.2)); HM=Matrix.Translation(HEAD)@Matrix.Rotation(TH,4,'Z')
ball((.36,.31,.30),(0,0,.25),FOX)
for s in (-1,1):
    ball((.185,.17,.15),(.175*s,-.135,.17),'#fff6ea',rot=(0,0,.35*s))
    for r1,r2,h,z,c in ((.165,.075,.20,.10,FOX),(.0765,.016,.125,.2625,FOXD)):   # 귀와 짙은 귀 끝
        e=cyl(r1,r2,h,(0,0,0),c,bev=.012 if c==FOXD else 0,n=32); e.matrix_basis=Matrix.Translation((.2*s,.03,.40))@Matrix.Rotation(.27*s,4,'Y')@Matrix.Diagonal((1,.5,1,1))@Matrix.Translation((0,0,z))
    e=cyl(.1,.012,.2,(0,0,0),'#f7c9a4',bev=0,n=28); e.matrix_basis=Matrix.Translation((.2*s,-.034,.40))@Matrix.Rotation(.27*s,4,'Y')@Matrix.Diagonal((1,.32,1,1))@Matrix.Translation((0,0,.1))
    ball((.046,.024,.064),(.14*s,-.288,.27),'#1c1413',rough=.3); ball((.015,.009,.018),(.153*s,-.311,.296),'#ffffff',emit=.6,n=12)
    ball((.045,.012,.026),(.235*s,-.262,.175),'#f59d80',rot=(0,0,.5*s))
ball((.125,.15,.092),(0,-.27,.145),'#fff6ea'); ball((.045,.034,.034),(0,-.415,.185),'#1c1413',rough=.3)
tube([(-.048,-.395,.112),(0,-.414,.09),(.048,-.395,.112)],[.0075]*3,FOXD)
for o in GROUPS['head']: o.matrix_world=HM@o.matrix_basis

# ---------- 자이카(트랙을 돈다) ----------
group='car'
box((.40,.2,.05),(0,0,.085),INK,.02); box((.24,.17,.05),(-.03,0,.135),'#1d6b43',.012); box((.15,.12,.045),(-.06,0,.18),'#dfe3e8',.012)
box((.05,.23,.035),(.215,0,.085),'#e8c58a',.012); cyl(.018,.018,.13,(.09,0,.2),INK,bev=0); box((.05,.085,.05),(.1,0,.275),INK,.014); cyl(.018,.018,.02,(.13,0,.275),'#7fb8ff',rot=(0,math.pi/2,0),bev=.004)
cyl(.045,.045,.035,(-.1,0,.22),'#3b61c9')
for x in (.13,-.13):
    for y in (.125,-.125): cyl(.065,.065,.06,(x,y,.065),'#17181b',rot=(math.pi/2,0,0),bev=.014); cyl(.032,.032,.064,(x,y,.065),'#c9ccd1',rot=(math.pi/2,0,0),bev=.004)
CARP=Vector((TC[0]+.2,TC[1]-1.17,.047))

# ---------- 빛 ----------
w=D.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=lin('#dfe9ff'); w.node_tree.nodes['Background'].inputs[1].default_value=.75
def area(loc,to,size,e,c):
    l=D.lights.new('a','AREA'); l.size=size; l.energy=e; l.color=lin(c)[:3]; o=D.objects.new('a',l); C.collection.objects.link(o); o.location=loc; o.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
area((5.5,-4.5,7.5),(0,.3,.6),2.2,820,'#ffe6c4'); area((-1,-7,4),(0,0,1),5,130,'#cfe0ff')

# ---------- 화면(그림·영상이 들어갈 자리) ----------
IMG=os.path.abspath('public/home')+'/'
SRC={'screen_six':'shot-six.webp','screen_contalk':'shot-contalk.webp','board':'shot-house.webp'}
PL=[]
for name,p,rz,wd,h in SCREENS:
    bm=bmesh.new(); v=[bm.verts.new((x*wd/2,0,z*h/2)) for x,z in ((-1,-1),(1,-1),(1,1),(-1,1))]; f=bm.faces.new(v); uv=bm.loops.layers.uv.new('UVMap')
    for l,q in zip(f.loops,((0,0),(1,0),(1,1),(0,1))): l[uv].uv=q
    o=new(name,bm); o.location=p; o.rotation_euler=(0,0,rz)
    m=D.materials.new(name); m.use_nodes=True; nt=m.node_tree; t=nt.nodes.new('ShaderNodeTexImage'); t.image=D.images.load(IMG+SRC[name]); e=nt.nodes.new('ShaderNodeEmission'); nt.links.new(t.outputs[0],e.inputs[0]); nt.links.new(e.outputs[0],nt.nodes['Material Output'].inputs[0]); o.data.materials.append(m); PL.append(o)

sc.render.engine='CYCLES'; cy=sc.cycles
try:
    pr=C.preferences.addons['cycles'].preferences; pr.compute_device_type='METAL'; pr.get_devices()
    for d in pr.devices: d.use=True
    cy.device='GPU'
except Exception as ex: print('GPU 없음',ex)
sc.view_settings.view_transform='Standard'

if MODE=='preview':
    for o in GROUPS['car']: o.matrix_world=Matrix.Translation(CARP)@Matrix.Rotation(.0,4,'Z')@o.matrix_basis
    cam=D.cameras.new('c'); cam.type='PERSP'; cam.lens=62; co=D.objects.new('c',cam); C.collection.objects.link(co)
    for i,(loc,to) in enumerate([((9.3,-10.2,7.4),(0,0,1.25)),((2.6,-3.4,2.3),(.15,1.0,1.05))]):
        co.location=loc; co.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); sc.camera=co
        sc.render.resolution_x=1000; sc.render.resolution_y=900; cy.samples=48; cy.use_denoising=True; sc.render.film_transparent=False
        sc.render.filepath=f'{OUT}/preview{i}.png'; bpy.ops.render.render(write_still=True)
    print('면 수',{g:sum(len(o.data.polygons) for o in l) for g,l in GROUPS.items()})

if MODE=='still':   # 다른 페이지에 놓을 투명 배경 그림: still 폴더
    allo=[o for l in GROUPS.values() for o in l]
    def near(o,x,y,r): 
        c=sum((o.matrix_world@Vector(v) for v in o.bound_box),Vector())/8; return abs(c.x-x)<r and abs(c.y-y)<r and c.z<1.75
    C.view_layer.update()
    floor=[o for o in allo if max(o.dimensions)>2.5]
    chair=[o for o in GROUPS['room'] if o not in floor and near(o,FX,FY,.62) and o.dimensions.x<1]
    books=[o for o in GROUPS['room'] if o not in floor and near(o,2.62,1.05,.3) and max(o.dimensions)<.9]
    cam=D.cameras.new('c'); cam.lens=70; co=D.objects.new('c',cam); C.collection.objects.link(co); sc.camera=co
    sc.render.film_transparent=True; sc.render.image_settings.color_mode='RGBA'; cy.samples=96; cy.use_denoising=True; sc.render.resolution_x=sc.render.resolution_y=900
    for o in PL: o.hide_render=True
    for name,objs,loc,to in (('fox',chair+GROUPS['body']+GROUPS['head'],(3.2,-4.2,2.3),(.2,1.0,.98)),('books',books,(5.0,-1.6,1.7),(2.62,1.05,.16)),('car',GROUPS['car'],(1.1,-1.3,.75),(0,0,.13))):
        for o in allo: o.hide_render=o not in objs
        cam.lens={'fox':78,'books':150,'car':110}[name]
        co.location=loc; co.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); sc.render.filepath=f'{OUT}/{name}.png'; bpy.ops.render.render(write_still=True); print('그림',name,len(objs),flush=True)

if MODE=='bake':
    SIZE={'room':4096,'body':1024,'head':1024,'car':512}
    dg=C.evaluated_depsgraph_get(); J={}
    for g,objs in GROUPS.items():
        bm=bmesh.new(); mats=[]
        me=D.meshes.new(g)
        for o in objs:
            ev=o.evaluated_get(dg); m=D.meshes.new_from_object(ev); m.transform(o.matrix_world if g!='car' else Matrix.Translation(CARP)@o.matrix_basis)
            idx=len(mats); mats+=list(o.data.materials)
            for p in m.polygons: p.material_index+=idx
            bm.from_mesh(m)
        if g=='room':   # 카메라가 절대 보지 않는 면은 버려서 그림을 아낀다
            bad=[f for f in bm.faces if (f.normal.z<-.9 and f.calc_center_median().z<.5) or (f.calc_center_median().y>3.12) or (f.calc_center_median().x<-3.12)]
            bmesh.ops.delete(bm,geom=bad,context='FACES')
        bm.to_mesh(me); bm.free()
        for m in mats: me.materials.append(m)
        n=D.objects.new(g,me); C.collection.objects.link(n); J[g]=n
        for o in objs: D.objects.remove(o)
    for o in PL: o.hide_render=True
    cy.samples=256; cy.use_denoising=False; sc.render.bake.use_pass_glossy=False; sc.render.bake.use_pass_transmission=False; sc.render.bake.margin=6
    for g,o in J.items():
        bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); C.view_layer.objects.active=o
        o.data.uv_layers.new(name='UVMap'); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
        bpy.ops.uv.smart_project(angle_limit=math.radians(60),island_margin=.0012 if g=='room' else .004); bpy.ops.object.mode_set(mode='OBJECT')
        img=D.images.new(g,SIZE[g],SIZE[g],float_buffer=True); img.colorspace_settings.name='Linear Rec.709'
        for s in o.material_slots:
            nt=s.material.node_tree; t=nt.nodes.get('bake') or nt.nodes.new('ShaderNodeTexImage'); t.name='bake'; t.image=img; nt.nodes.active=t
        J['car'].hide_render=(g!='car')
        bpy.ops.object.bake(type='COMBINED'); img.filepath_raw=f'{OUT}/{g}.exr'; img.file_format='OPEN_EXR'; img.save(); print('구움',g,len(o.data.polygons),flush=True)
    # 재질은 웹에서 붙이므로 모양과 좌표만 내보낸다
    J['head'].data.transform(HM.inverted()); J['head'].matrix_world=HM
    J['car'].data.transform(Matrix.Translation(-CARP)); J['car'].location=CARP
    keep=list(J.values())+PL
    for o in keep:
        o.data.materials.clear(); o.hide_render=False
        for p in o.data.polygons: p.material_index=0
    bpy.ops.object.select_all(action='DESELECT')
    for o in keep: o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=f'{OUT}/room.glb',use_selection=True,export_materials='NONE',export_yup=True,export_normals=False)
