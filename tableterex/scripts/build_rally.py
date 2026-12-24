# Build in an isolated Blender process: blender -b --factory-startup --python scripts/build_rally.py
import bpy, math, random
from math import pi, sin, cos
from mathutils import Vector, Euler
from pathlib import Path

base = Path(__file__).resolve().parents[1]
if not bpy.app.background:
    raise RuntimeError("Run in background mode with --factory-startup")
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
sc.render.fps=30
sc.frame_start=1
sc.frame_end=215
random.seed(83)
V=Vector
def xyz(p):
    return V((p[0],-p[2],p[1]))
def mat(name,c,rough=.67,metal=0):
    m=bpy.data.materials.new(name)
    rgb=[((int(c[i:i+2],16)/255+.055)/1.055)**2.4 for i in (0,2,4)]+[1]
    m.diffuse_color=rgb
    m.use_nodes=True
    bs=next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
    bs.inputs['Base Color'].default_value=rgb
    bs.inputs['Roughness'].default_value=rough
    bs.inputs['Metallic'].default_value=metal
    return m
skin=mat('Skin','C67C4C',.58)
shade=mat('WarmShadow','985032')
hair=mat('Ink','191721',.58)
locks=mat('HairSheen','282633',.48)
ink=mat('Lash','21171A')
eye=mat('Eye','FFEFDC')
lip=mat('Lip','893F34')
jersey=mat('Jersey','00756F')
dark=mat('SidePanel','004647')
piping=mat('Piping','FFF4DC')
orange=mat('Citrus','F26D21')
shorts=mat('Shorts','242432')
band=mat('Knit','131421')
gum=mat('Gum','BA7744')
wood=mat('Limba','EBBC81',.54)
ply=mat('Walnut','91502B')
carbon=mat('Carbon','192B3C')
red=mat('Forehand','CC251A',.66)
black=mat('Backhand','211F23',.7)
steel=mat('Steel','28262A',.45,.62)
blue=mat('Surface','185169',.66)
white=mat('Ivory','FFF7EB')
floor=mat('Concrete','79695E')
slat=mat('Slats','302C2B')
oak=mat('Oak','AD6436')
leaf=mat('Fern','546526')
verts=[]; faces=[]; weights=[]; colors=[]
def add(points,polys,m,w=None):
    start=len(verts)
    verts.extend(xyz(p) for p in points)
    faces.extend([start+i for i in f] for f in polys)
    colors.extend([m]*len(polys))
    weights.extend(w if isinstance(w,list) else [w]*len(points))

def emit(name,rig=None,bevel=0):
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(verts,[],faces)
    mats=list(dict.fromkeys(colors))
    for m in mats: mesh.materials.append(m)
    for f,m in zip(mesh.polygons,colors): f.material_index=mats.index(m)
    mesh.update()
    obj=bpy.data.objects.new(name,mesh);sc.collection.objects.link(obj)
    if rig:
        groups={b.name:obj.vertex_groups.new(name=b.name) for b in rig.data.bones}
        for i,w in enumerate(weights):
            for key,value in (w if isinstance(w,dict) else {w:1}).items():
                groups[key].add([i],value,'REPLACE')
        mod=obj.modifiers.new('Skin','ARMATURE');mod.object=rig
        obj.parent=rig
    if bevel:
        mod=obj.modifiers.new('Edge light','BEVEL');mod.width=bevel;mod.segments=2
    verts.clear();weights.clear();colors.clear();faces.clear()
    return obj

# Rings go from bottom to top, with the front at angle zero.
def loft(rows,m,w=None,n=16,ripple=0):
    pts=[];polys=[];ws=[]
    for j,(x,y,z,a,b) in enumerate(rows):
        for i in range(n):
            t=i*2*pi/n
            k=1+ripple*sin(t*6+j*1.7)
            pts.append((x+a*sin(t)*k,y,z+b*cos(t)*k))
            ws.append(w[j] if isinstance(w,list) else w)
            if j:
                u=(j-1)*n
                l=u+i;r=u+(i+1)%n
                polys.append((l,r,r+n,l+n))
    polys+=[list(reversed(range(n))),list(range(len(pts)-n,len(pts)))]
    add(pts,polys,m,ws)
def egg(c,r,m,w=None,n=12):
    loft([(c[0],c[1]+sin(a)*r[1],c[2],cos(a)*r[0],cos(a)*r[2])
          for a in [-1.49,-1.04,-.63,-.24,.22,.65,1.03,1.49]],m,w,n)
def tube(path,radii,m,w=None,n=10):
    path=list(map(V,path));u=None
    points=[];poly=[];ws=[]
    for i,p in enumerate(path):
        t=(path[min(len(path)-1,i+1)]-path[max(i-1,0)]).normalized()
        if u is None:u=t.orthogonal().normalized()
        u=(u-t*u.dot(t)).normalized()
        v=t.cross(u)
        a,b=radii[i] if isinstance(radii[i],tuple) else (radii[i],radii[i])
        for j in range(n):
            h=j*2*pi/n
            points.append(p+u*(a*cos(h))+v*(b*sin(h)))
            ws.append(w[i] if isinstance(w,list) else w)
            if i:
                k=(i-1)*n+j;l=(i-1)*n+(j+1)%n
                poly.append((k,l,l+n,k+n))
    poly+=[list(reversed(range(n))),list(range(len(points)-n,len(points)))]
    add(points,poly,m,ws)
def box(c,d,m):
    x,y,z=c;a,b,h=[i*.5 for i in d]
    add([(x+i*a,y+j*b,z+k*h) for k in [-1,1] for j in [-1,1] for i in [-1,1]],
        [(0,2,3,1),(4,5,7,6),(0,1,5,4),(2,6,7,3),(0,4,6,2),(1,3,7,5)],m)
def panel(points,m,w):
    add(points,[list(range(len(points))),list(reversed(range(len(points))))],m,w)
def mix(a,b,t):return {a:1-t,b:t}

# All joints in table coordinates, neutral stance facing +Z.
bones={'Pelvis':((0,.024,0),(0,.182,.038),None),
       'Chest':((0,.182,.038),(0,.517,.184),'Pelvis'),
       'Head':((0,.517,.184),(0,.757,.26),'Chest')}
for s,side in [(-1,'R'),(1,'L')]:
    hip=(s*.099,.024,0);knee=(s*.314,-.298,.182);ankle=(s*.449,-.668,-.06)
    shoulder=(s*.187,.458,.171)
    elbow=(-.367,.247,.345) if s<0 else (.399,.315,.34)
    wrist=(-.167,.184,.535) if s<0 else (.506,.205,.537)
    bones['Thigh'+side]=(hip,knee,'Pelvis')
    bones['Shin'+side]=(knee,ankle,'Thigh'+side)
    bones['Foot'+side]=(ankle,(s*.48,-.724,.1),'Shin'+side)
    bones['Upper'+side]=(shoulder,elbow,'Chest')
    bones['Fore'+side]=(elbow,wrist,'Upper'+side)
    bones['Hand'+side]=(wrist,(wrist[0]+.09,wrist[1]-.02,wrist[2]+.02),'Fore'+side)
arm=bpy.data.armatures.new('RallySkeleton')
rig=bpy.data.objects.new('RallyRig',arm);sc.collection.objects.link(rig)
bpy.context.view_layer.objects.active=rig
rig.select_set(True);bpy.ops.object.mode_set(mode='EDIT')
for name,(a,b,parent) in bones.items():
    bn=arm.edit_bones.new(name);bn.head=xyz(a);bn.tail=xyz(b)
    if parent:bn.parent=arm.edit_bones[parent]
bpy.ops.object.mode_set(mode='OBJECT')
P='Pelvis';C='Chest';H='Head'
loft([(0,-.075,.018,.166,.129),(0,.02,.008,.183,.141),(0,.116,.018,.149,.113)],shorts,P,20,.03)
loft([(0,.065,.01,.18,.138),(0,.104,.012,.175,.134),(0,.13,.018,.162,.117),
      (0,.152,.033,.17,.126),(0,.167,.044,.153,.117),(0,.225,.07,.147,.113),
      (0,.29,.104,.164,.12),(0,.36,.138,.19,.135),(0,.43,.167,.212,.134),
      (0,.48,.169,.218,.114),(0,.519,.18,.167,.098),(0,.555,.19,.075,.075)],
     jersey,[P,P,P,P,mix(P,C,.37),mix(P,C,.64),C,C,C,C,C,C],24,.029)
loft([(0,.472,.189,.076,.074),(0,.551,.217,.064,.066),(0,.634,.254,.057,.061)],skin,[C,C,H])
# Collar, placket, sleeves, side vents, shoulder tape and shorts.
panel([(-.044,.526,.283),(0,.443,.308),(.041,.526,.296)],dark,C)
for s,side in [(-1,'R'),(1,'L')]:
    panel([(0,.509,.298),(s*.059,.571,.267),(s*.106,.49,.292),(s*.054,.505,.304)],dark,C)
    tube([(s*.06,.544,.23),(s*.139,.524,.23),(s*.202,.495,.23),(s*.254,.444,.267)],
          [.012,.015,.014,.009],piping,C)
    tube([(s*.143,.134,.082),(s*.14,.22,.116),(s*.166,.31,.161),(s*.198,.398,.18)],
          [.015,.015,.016,.021],dark,[P,mix(P,C,.6),C,C])
    A='Upper'+side;B='Fore'+side;D='Hand'+side
    a,b,_=bones[A];c=bones[B][1];a,b,c=map(V,[a,b,c])
    # One continuous forearm loft through the elbow, blended across joint rings.
    tube([a.lerp(b,k) for k in [.19,.4,.54,.72,.88,1]]+[b.lerp(c,k) for k in [.11,.28,.45,.7,.91,1.04]],
         [.063,.061,.066,.057,.045,.043,.045,.052,.049,.038,.03,.031],skin,
         [A]*4+[mix(A,B,.19),mix(A,B,.5),mix(A,B,.81)]+[B]*4+[mix(B,D,.3)],14)
    tube([a.lerp(b,k) for k in [-.15,.025,.18,.36,.49,.57]],[.04,.076,.081,.078,.074,.075],
         jersey,[mix(C,A,.5),mix(C,A,.27),A,A,A,A],16)
    tube([a.lerp(b,k) for k in [.51,.575]],[.076,.076],dark,A,16)
    tube([a.lerp(b,k)+V((s*.033,.055,.042)) for k in [.01,.23,.49]],[.013,.013,.009],piping,A)
    if s<0:
        tube([b.lerp(c,k) for k in [.68,.7,.84,.86]],[.039,.043,.04,.036],band,B,16)
    else:
        egg(c+V((.012,-.018,.029)),(.035,.026,.05),skin,D)
        for j in range(4):
            tip=c+V((.013*j-.009,-.028,.054))
            tube([tip,tip+V((.01,-.023,.023)),tip+V((.004,-.048+.004*j,.026))],[.01,.009,.006],skin,D,7)
        tube([c,c+V((-.029,-.02,.045)),c+V((-.032,-.044,.061))],[.018,.013,.008],skin,D)
    A='Thigh'+side;B='Shin'+side;D='Foot'+side
    a,b=map(V,bones[A][:2]);c=V(bones[B][1])
    tube([a.lerp(b,k) for k in [.21,.58,.77,.96,1]]+[b.lerp(c,k) for k in [.12,.37,.57,.88,1]],
         [.104,.091,.076,.065,.064,.058,.067,.055,.037,.036],skin,[A,A,A,mix(A,B,.34),mix(A,B,.55),B,B,B,B,B],14)
    tube([a.lerp(b,k) for k in [-.04,.14,.34,.52,.61]],[.095,.117,.115,.114,.105],
         shorts,[P,mix(P,A,.74),A,A,A],16)
    tube([a.lerp(b,k) for k in [.57,.62]],[.111,.108],band,A,16)
    tube([b.lerp(c,k) for k in [.62,.69,.94,1.07]],[.054,.05,.041,.05],piping,B,14)
    tube([b.lerp(c,k) for k in [.64,.68]],[.055,.052],dark,B,14)
    x=c.x
    loft([(x,-.759,.012,.069,.144),(x,-.736,.012,.072,.15)],gum,D,20)
    loft([(x,-.738,.012,.073,.15),(x,-.706,.01,.07,.145),(x,-.673,-.036,.061,.096),(x,-.65,-.06,.052,.058)],piping,D)
    for j in range(3):
        tube([(x-.034,-.667-.009*j,.012+j*.021),(x+.034,-.667-.009*j,.012+j*.021)],[.004]*2,dark,D,6)
for i in range(3):
    tube([(.066+i*.011,.42,.299),(.075+i*.011,.44,.297)],[.003]*2,piping,C,5)


# Sculpted planes of chin, jaw, cheekbone and temples.
loft([(0,.566,.303,.031,.038),(0,.584,.287,.055,.066),(0,.614,.267,.076,.086),
      (0,.642,.262,.085,.096),(0,.66,.26,.095,.099),(0,.677,.26,.093,.095),
      (0,.697,.258,.097,.104),(0,.743,.251,.098,.101),(0,.784,.246,.086,.085),
      (0,.81,.248,.052,.049)],skin,H,20)
for s in (-1,1):
    egg((s*.093,.647,.251),(.019,.032,.019),skin,H)
    egg((s*.103,.648,.262),(.008,.02,.009),shade,H)
    # Narrow almond eyes, dark lids and angular brows.
    def face(points,m):
        panel([(s*x,y,z) for x,y,z in points],m,H)
    face([(.015,.666,.361),(.034,.675,.357),(.063,.674,.34),(.048,.662,.35),(.029,.661,.358)],eye)
    egg((s*.036,.668,.356),(.0085,.009,.004),ink,H)
    egg((s*.034,.671,.359),(.002,.002,.0018),white,H,6)
    face([(.012,.668,.364),(.036,.678,.357),(.068,.677,.34),(.048,.673,.351),(.031,.673,.358)],ink)
    face([(.009,.684,.365),(.011,.693,.366),(.052,.706,.351),(.077,.7,.33),(.052,.696,.35)],hair)
    face([(.061,.655,.343),(.048,.655,.348),(.075,.648,.33)],shade)
    tube([(s*.084,.751,.276),(s*.091,.708,.282),(s*.084,.665,.302)],[.024,.018,.006],hair,H,7)
loft([(0,.629,.354,.012,.009),(0,.637,.363,.017,.015),(0,.647,.364,.012,.011),(0,.688,.353,.008,.007)],skin,H,8)
for d in [-1,1]:
    egg((d*.011,.634,.369),(.004,.002,.002),shade,H,6)
tube([(-.029,.611,.351),(-.009,.613,.356),(0,.612,.357),(.01,.613,.356),(.028,.611,.351)],[.001,.003,.003,.003,.001],lip,H,6)
tube([(-.018,.604,.354),(0,.602,.355),(.018,.604,.354)],[.001,.002,.001],shade,H,6)
loft([(0,.623,.199,.075,.056),(0,.682,.221,.107,.094),(0,.744,.245,.118,.125),(0,.8,.248,.111,.116),(0,.84,.25,.063,.072)],hair,H,15)
for j in range(10):
    a=j*.021-.093
    tube([(a*.63,.775,.25),(a,.806-abs(a)*.32,.304),
          (a-.014,.779-abs(a)*.28,.349-abs(a)*.43),
          (a-.044,.707+random.random()*.038,.372-abs(a)*.62)],
         [.035,.04,.031,.001],locks if j%3==1 else hair,H,6)
for i in range(9):
    z=.16+i*.021
    tube([(.058,.765,z),(.022,.82,z),(-.048,.828+random.random()*.019,z),(-.131,.774,z-.023)],
         [.03,.031,.023,.001],hair if i%3 else locks,H,6)
# Narrower skull, slight forward lean and shaped jaw in the ready stance.
for i,(p,w) in enumerate(zip(verts,weights)):
    if w==H:
        p.x*=.926
        p.y-=.054
        p.z=.563+(p.z-.547)*.918
    elif w==C:
        p.y-=max(0,p.z-.355)*.19
emit('Player',rig)

# One reusable racket for the opponent, first person view and parts inspector.
def plate(points,z,depth,m):
    n=len(points)
    add([(x,y,h) for h in (z-depth/2,z+depth/2) for x,y in points],
        [list(reversed(range(n))),list(range(n,2*n))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)],m)
def edge():
    return [(.075*sin(a),.084*cos(a)) for a in [2.54-5.08*i/62 for i in range(63)]]
outline=edge()
for z,d,m in [(0,.0036,wood),(-.00195,.0003,carbon),(.00195,.0003,carbon),(.0026,.001,wood),(-.0026,.001,wood)]:
    plate(outline+[(.02,-.082),(.015,-.099),(.018,-.173),(-.018,-.173),(-.015,-.099),(-.02,-.082)],z,d,m)
for sign in (-1,1):
    handle=[(-.018,-.175),(.018,-.175),(.014,-.121),(.017,-.073),(.014,-.068),(-.014,-.068),(-.017,-.073),(-.014,-.121)]
    plate(handle,.007*sign,.008,wood)
    for w,z,m in [(.013,.011,ply),(.01,.0114,carbon),(.002,.0118,wood)]:
        plate([(-w,-.174),(w,-.174),(.8*w,-.118),(w,-.069),(-w,-.069),(-.8*w,-.118)],z*sign,.0005,m)
    egg((0,-.145,.0122*sign),(.006,.009,.0006),orange)
emit('Blade')
for sign,m,name in [(-1,red,'FH'),(1,black,'BH')]:
    plate(outline,.0042*sign,.002,orange)
    plate(outline,.0061*sign,.0018,m)
    emit(name,bevel=.00024)
# Curled fingers wrap the flared handle. Local wrist is at -.141.
loft([(.014,-.158,0,.022,.024),(.019,-.134,0,.026,.026),(.021,-.106,-.002,.025,.025),(.023,-.085,-.005,.021,.021),(.023,-.078,-.004,.013,.012)],skin)
for j in range(3):
    y=-.103-j*.016
    tube([(.027,y,.014),(.007,y,.022),(-.015,y,.017),(-.021,y,-.001),(-.014,y,-.012)],
         [.011,.0095,.009,.008,.006],skin)
tube([(.032,-.095,.002),(.016,-.079,.014),(-.009,-.071,.016),(-.031,-.065,.013),(-.047,-.056,.011)],
     [.013,.012,.01,.009,.006],skin)
tube([(.031,-.131,-.009),(.016,-.102,-.022),(.002,-.084,-.021),(-.008,-.073,-.015)],[.02,.015,.012,.009],skin)
emit('Grip')
# First-person forearm, modelled wrist cuff and open service palm
tube([(.016,-.135,0),(.029,-.177,.046),(.045,-.24,.118),(.076,-.304,.202),(.095,-.4,.32),(.176,-.69,.72)],
     [.028,.032,.043,.052,.064,.087],skin,n=14)
tube([(.027,-.17,.041),(.032,-.184,.057),(.045,-.236,.113)],[.035,.037,.046],band,n=16)
tube([(.032,-.184,.057),(.034,-.187,.061)],[.038,.038],orange,n=16)
emit('Sleeve')
tube([(-.28,-.25,.46),(-.1,-.065,.146),(-.06,-.037,.06),(-.018,-.021,.014),(.018,-.018,-.005)], [.066,.042,.029,(.027,.042),(.021,.034)],skin,n=12)
for i in range(4):
    j=(i-1.5)*.019
    tube([(.006+j*.5,-.017,j),(.047+j*.4,-.014,j-.016),(.076+j*.5,-.01,j-.031),(.103-abs(j)*.88,-.006+abs(j)*.2,j-.038)],[.012,.01,.009,.004],skin,n=9)
tube([(-.041,-.021,.026),(-.022,-.012,.056),(.007,.003,.066),(.034,.012,.068)],[.019,.016,.013,.009],skin)
emit('Palm')
loft([(0,.02*sin(a*pi/48),0,.02*cos(a*pi/48),.02*cos(a*pi/48)) for a in range(-23,24,2)],white,n=40)
ball=emit('Ball')
for f in ball.data.polygons:f.use_smooth=True

# Court assembly.
box((0,-.041,0),(1.525,.065,2.74),steel)
for d in [-1,1]:
    for s in [-1,1]:
        box((d*.575,-.41,s*1.06),(.055,.689,.055),steel)
        box((d*.575,-.731,s*1.06),(.061,.048,.061),band)
        tube([(d*.575,-.367,s*1.06),(d*.575,-.07,s*.71)],[.015,.015],steel)
    box((0,-.39,d*1.06),(1.15,.034,.045),steel)
    box((.575*d,-.39,0),(.035,.035,2.12),steel)
    box((.899*d,.055,0),(.03,.204,.03),band)
    box((.826*d,-.02,0),(.18,.04,.034),steel)
    tube([(.74*d,-.05,0),(.74*d,-.11,0)],[.008,.008],steel)
    box((.74*d,-.111,0),(.035,.012,.014),band)
emit('Apron',bevel=.0016)
box((0,-.005,0),(1.525,.009,2.74),blue)
for d in [-1,1]:
    box((d*.7525,0,0),(.02,.001,2.74),white)
    box((0,0,d*1.36),(1.485,.001,.02),white)
box((0,0,0),(.003,.001,2.7),white)
box((0,.15,0),(1.805,.006,.006),white)
emit('TableTop')
# Tensioned vertical and horizontal threads.
for i in range(164):box((-.89+i*1.78/163,.074,0),(.0022,.146,.0017),band)
for i in range(14):box((0,.003+i*.0109,0),(1.78,.0021,.0018),band)
emit('Net')
box((0,-.773,0),(14,.026,16),floor)
emit('Floor')
for s in [-1,1]:
    box((s*4.3,1.3,0),(.1,4.2,12),slat)
    box((s*4.22,.63,0),(.09,.13,12),orange)
    for i in range(102):box((s*4.24,1.28,-5.4+i*.106),(.07,4.08,.052),slat)
    for j in [-2.6,2.6]:
        box((s*3.85,-.34,j),(.4,.058,2.56),oak)
        for k in [-.98,.98]:
            box((s*3.85,-.55,j+k),(.31,.42,.045),steel)
    for z in [-4.33,1.06,4.33]:
        loft([(s*3.91,-.76,z,.21,.21),(s*3.91,-.14,z,.275,.275)],slat)
        for j in range(20):
            a=random.random()*pi*2
            end=V((cos(a)*.38,random.random()*.46+.28,sin(a)*.38))
            p=V((s*3.91,-.18,z))
            tube([p,p+end*.55+V((0,.22,0)),p+end*.92+V((0,.15,0)),p+end],
                 [.005,(.047,.009),(.061,.007),.001],leaf,n=5)
# Brushed metal water bottle and bench towel
tube([(3.76,-.31,-2.05),(3.76,-.123,-2.05),(3.76,-.09,-2.05)],[.049,.049,.028],white,n=16)
tube([(3.76,-.09,-2.05),(3.76,-.064,-2.05)],[.03,.03],band)
box((3.853,-.295,-2.42),(.407,.028,.27),piping)
box((3.645,-.395,-2.42),(.022,.214,.27),piping)
emit('Sides')
for s in [-1,1]:
    box((0,1.6,5.51*s),(8.6,4.74,.05),slat)
emit('EndWalls')

# Author a single indexed action so the browser can scrub the original strokes in replays.
pb=rig.pose.bones
for b in pb:b.rotation_mode='QUATERNION'
def pose(frame,rots,shift):
    for name,b in pb.items():
        basis=arm.bones[name].matrix_local.to_quaternion()
        q=Euler(tuple(math.radians(i) for i in rots.get(name,(0,0,0)))).to_quaternion()
        b.rotation_quaternion=basis.inverted()@q@basis
        b.keyframe_insert('rotation_quaternion',frame=frame)
    p=pb['Pelvis']
    p.location=arm.bones['Pelvis'].matrix_local.to_quaternion().inverted()@xyz(shift)
    p.keyframe_insert('location',frame=frame)
for frame,amount in [(1,0),(16,1),(31,0),(46,-1),(61,0)]:
    pose(frame,{'Chest':(1.7*amount,0,2*amount),'Head':(-1.6*amount,0,-1.7*amount),
                'UpperL':(0,2*amount,0),'ForeR':(amount,0,2*amount)},(.014*amount,.008*amount,0))
for start,title,twist,lift in [(61,'Drive',1,1),(92,'Backhand',-.72,.75),(123,'Chop',.87,-1),(154,'Service',.64,.42),(185,'Shuffle',-.48,0)]:
    sc.timeline_markers.new(title,frame=start)
    for k,load,swing in [(0,0,0),(6,1,0),(11,.2,.36),(14,0,1),(19,0,.77),(30,0,0)]:
        wind=twist*(swing-load)
        pose(start+k,{'Pelvis':(0,0,wind*9),'Chest':(-4*load,-4*wind,wind*21),
           'Head':(3*load,5*wind,-wind*24),'UpperL':(7*wind,0,12*wind),'ForeL':(11*swing,-9*load,0),
           'UpperR':(14*lift*swing,-12*wind,8*wind),'ForeR':(8*swing,18*lift*swing,-12*wind),
           'ThighL':(-6*load,2*wind,-7*wind),'ThighR':(-7*load,2*wind,-7*wind),
           'ShinL':(10*load,0,7*wind),'ShinR':(10*load,0,7*wind)},
           (.04*wind,-.036*load+.012*swing,.012*swing))
rig.animation_data.action.name='RallyStrokes'
sc.frame_set(1)
sc.timeline_markers.new('Ready',frame=1)
bpy.ops.export_scene.gltf(filepath=str(base/'public/rally/club.glb'),export_format='GLB',export_apply=True,export_animations=True,export_force_sampling=True,export_frame_range=True,export_frame_step=2)

# The editable scene attaches the playing hand to the keyed skeleton. Runtime
# uses independent nodes so the hand can also follow a live trajectory.
for name in ['Blade','FH','BH','Grip']:
    obj=bpy.data.objects[name]
    obj.location=xyz((-.042,.248,.535))
    obj.rotation_euler.y=1.1
    bpy.context.view_layer.update()
    rest=obj.matrix_world.copy()
    obj.parent=rig
    obj.parent_type='BONE'
    obj.parent_bone='HandR'
    bpy.context.view_layer.update()
    obj.matrix_world=rest
for name in ['Sleeve','Palm']:
    bpy.data.objects[name].hide_viewport=True
    bpy.data.objects[name].hide_render=True
ball.location=xyz((.29,.135,.94))
rig.location=xyz((.29,-.068,-1.95))
# Pack the club mural so the scene remains portable.
mural=mat('Club mural','ffffff')
wall=bpy.data.objects['EndWalls']
wall.data.materials[0]=mural
uv=wall.data.uv_layers.new()
for loop in wall.data.loops:
    x,y,z=wall.data.vertices[loop.vertex_index].co
    uv.data[loop.index].uv=(.5+x*(1 if y>0 else -1)/8.6,.41+(z+.76)*.251)
tree=mural.node_tree
img=tree.nodes.new('ShaderNodeTexImage')
img.image=bpy.data.images.load(str(base/'public/rally/hall.webp'))
img.image.pack()
img.extension='EXTEND'
tree.links.new(img.outputs[0],next(n for n in tree.nodes if n.type=='BSDF_PRINCIPLED').inputs['Base Color'])
for m,scale,strength in [(red,230,.24),(black,230,.22),(wood,64,.13),(jersey,118,.15),(blue,190,.08),(floor,19,.25)]:
    tree=m.node_tree
    n=tree.nodes.new('ShaderNodeTexNoise')
    n.inputs['Scale'].default_value=scale
    n.location=(-650,-280)
    bump=tree.nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value=strength
    bump.inputs['Distance'].default_value=.004
    bump.location=(-295,-300)
    tree.links.new(n.outputs[0],bump.inputs['Height'])
    tree.links.new(bump.outputs[0],next(n for n in tree.nodes if n.type=='BSDF_PRINCIPLED').inputs['Normal'])
world=bpy.data.worlds.new('Club ambient')
world.color=(.27,.246,.24);sc.world=world
def orient(obj,target):
    obj.rotation_euler=(xyz(target)-obj.location).to_track_quat('-Z','Y').to_euler()
for name,pos,power,size,tint in [('Window',(-2.9,2.92,1.8),370,3.3,(1,.79,.58)),('Rim',(1.6,2.72,-3.7),390,2.4,(1,.87,.7)),('Fill',(2,2.9,2.8),150,4,(.7,.8,1))]:
    lamp=bpy.data.lights.new(name,'AREA')
    lamp.color=tint;lamp.energy=power;lamp.size=size
    obj=bpy.data.objects.new(name,lamp);sc.collection.objects.link(obj)
    obj.location=xyz(pos);orient(obj,(0,.1,-.9))
cam=bpy.data.cameras.new('Match view')
cam.lens=32
sc.camera=bpy.data.objects.new('Match camera',cam);sc.collection.objects.link(sc.camera)
sc.camera.location=xyz((0,.72,2.87));orient(sc.camera,(0,.09,0))
for area in bpy.context.screen.areas:
    if area.type=='VIEW_3D':
        area.spaces.active.region_3d.view_distance=4.5
        area.spaces.active.region_3d.view_rotation=Euler((1.32,0,.23)).to_quaternion()
        area.spaces.active.shading.color_type='MATERIAL'
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(base/'RallyLab.blend'),compress=True)
