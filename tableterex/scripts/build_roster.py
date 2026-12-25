# Blender 5. Run from tableterex with the original Kai-v2/Kai.blend and Downloads sheets:
# blender -b --factory-startup -P scripts/build_roster.py -- Mira export sheet
# Also accepts Kai, Yuna, Ezra, Vikram or Rex. Run build_rally.py first.
import bpy, bmesh, sys, math, shutil
import numpy as np
from math import pi,sin,cos
from mathutils import Vector,Quaternion,Matrix
from pathlib import Path

assert bpy.app.background
root=Path(__file__).resolve().parents[1]
out=root/'Rally-Roster'/'Refined'
out.mkdir(exist_ok=True,parents=True)
web=root/'public/rally/players'
name=sys.argv[sys.argv.index('--')+1]
yuna,mira,ezra,rex=[name==n for n in ('Yuna','Mira','Ezra','Rex')]
vik=name=='Vikram'
orange=name=='MiraClub'
mira=mira or orange
files={

 'Yuna':('Yuna*low-poly sports model sheet.png',271,1091,680,1505,870),
 'Mira':('Stylized athletic woman turnaround sheet.png',263,1086,665,1515,872),
 'Ezra':('Ezra*Four-View Table Tennis Character Sheet.png',265,1087,668,1514,874),
 'Rex':('Rex T-Rex costume character sheet.png',263,1108,652,1549,866)}
sc=bpy.context.scene
for obj in list(sc.objects):bpy.data.objects.remove(obj,do_unlink=True)
sc.name=name+' • Rally Lab'
sc.render.fps=30
sc.frame_start=1;sc.frame_end=91
with bpy.data.libraries.load(str(root/'Kai-v2/Kai.blend')) as (a,b):
    b.objects=['Kai Rig'] if name!='Kai' else ['Kai Rig','Kai']
for obj in b.objects:sc.collection.objects.link(obj)
rig=b.objects[0]
rig.name=name+' Rig'
rig.animation_data.action.name=name+' • Drive'
for label,f in [('Reference',1),('Ready',21),('Load',44),('Contact',52),('Finish',58),('Recovery',72)]:
    sc.timeline_markers.new(label,frame=f)
sc.frame_set(1)
V=Vector
S=1.8/852
H='Head'; C='Chest'; P='Hips'; B='Spine'; N='Neck'
def xyz(x,y,z):return V((x,-z,ground-y))*S
pts=[];faces=[];weights=[];maps=[]
def mix(a,b,k):return {a:1-k,b:k}
def skin(y):
    if y<252:return C
    if y<300:return mix(C,B,(y-252)/48)
    if y<331:return B
    return mix(B,P,min(1,(y-331)/48))
def shell(rings,bones,proj='wrap',cap=True):
    n=len(rings[0]);idx=len(pts)
    def face(indices,kind):
        faces.append([idx+i for i in indices]);maps.append(kind)
    for j,ring in enumerate(rings):
        for x,y,z in ring:
            pts.append((x,y,z))
            weights.append(bones(j,x,y,z) if callable(bones) else bones)
        if not j:continue
        for i in range(n):
            a=(j-1)*n+i;b=(j-1)*n+(i+1)%n
            face([a,b,b+n,a+n],proj)
    if cap:
        face(list(range(n))[::-1],proj)
        face(list(range(n*(len(rings)-1),n*len(rings))),proj)
def loft(rows,bone,proj='wrap',n=16,shape=None):
    rings=[]
    for j,(y,x,r,z,d) in enumerate(rows):
        ring=[]
        for i in range(n):
            a=2*pi*i/n
            pt=x+r*sin(a),y,z+d*cos(a)
            ring.append(shape(j,a,*pt) if shape else pt)
        rings.append(ring)
    shell(rings,bone,proj)
def core(rows,bone,proj='wrap',n=20,shape=None):
    loft([(y,0,r,(f+b)/2,(f-b)/2) for y,r,f,b in rows],bone,proj,n,shape)
def attach(x,y,z,w,h,d,bone,proj,n=10):
    loft([(y+h*sin(a),x,w*cos(a),z,d*cos(a)) for a in (-1.45,-.82,0,.82,1.45)],bone,proj,n)
def tube(path,bone,proj,n=10):
    rings=[]
    for i,(x,y,z,r,d) in enumerate(path):
        ax=V(path[min(i+1,len(path)-1)][:3])-V(path[max(i-1,0)][:3])
        ax.normalize()
        cross=ax.cross(V((0,0,1))).normalized()
        if cross.length<.5:cross=ax.cross(V((0,1,0))).normalized()
        second=cross.cross(ax).normalized()
        rings.append([V((x,y,z))+cross*r*sin(2*pi*j/n)+second*d*cos(2*pi*j/n) for j in range(n)])
    shell(rings,bone,proj)
def build():
    if vik:
        core([(19,9,19,-20),(25,23,37,-35),(38,34,51,-46),(55,43,57,-56),
              (68,43,60,-56),(76,42,55,-55),(87,43,57,-50),(97,43,58,-43),
              (109,42,59,-34),(122,40,56,-23),(137,27,53,2),(144,14,45,26)],H,'face',24,
              lambda j,t,x,y,z:(x,y,z+max(0,cos(t))*(.135*x*x/6 if abs(x)<14 else 4)+
                  max(0,1-abs(x)/14)*max(0,1-abs(y-96)/23)*13))
        core([(106,34,38,-26),(146,40,32,-35),(185,37,28,-27)],N,(268,151))
        for s in [-1,1]:
            attach(46*s,95,2,9,18,12,H,(226,91))
            attach(36*s,61,-12,13,25,31,H,(1102,74))
            tube([(s*x,y,z,w,w) for x,y,z,w in [(0,104,63,5),(12,104,66,9),(25,112,59,7),(38,113,45,4),(44,105,38,1)]],H,(263,105),8)
            tube([(s*x,y,z,4,7) for x,y,z in [(9,192,65),(29,167,61),(54,180,51),(49,149,21),(33,134,-10)]],C,(226,172))
        core([(132,42,35,-44),(151,63,52,-55),(176,114,62,-64),(209,110,79,-67),
              (232,104,87,-69),(255,101,90,-70),(268,99,91,-70),(293,96,94,-70),
              (311,95,98,-70),(354,104,112,-72),(380,98,103,-74),(398,105,99,-75),
              (409,107,98,-75)],lambda j,x,y,z:skin(y),'body',26)
        # Raised placket and the two turned-down points of the polo.
        loft([(184,0,9,67,4),(208,0,9,79,4),(226,0,9,85,3)],C,(271,216),8)
        for s in [-1,1]:
            loft([(142,41*s,4,18,4),(156,41*s,15,45,8),(171,38*s,19,55,9),
                  (185,56*s,2,59,2)],C,(224,164),8)
    else:
        head_and_shirt()
    limbs()

def head_and_shirt():
    # Character-specific face sections, including projected brow, cheek and nasal planes.
    rows=[
      [(19,17,32,-29),(34,35,51,-46),(62,37,53,-47),(72,35,51,-48),(80,34,49,-44),(90,33,52,-39),(99,31,53,-36),(106,29,51,-31),(113,26,53,-24),(122,19,51,-9),(130,8,48,22),(131,4,42,32)],
      [(40,16,34,-37),(64,38,51,-46),(86,41,49,-44),(96,39,51,-42),(105,38,47,-40),(114,37,50,-34),(122,36,49,-29),(130,34,51,-22),(138,31,49,-16),(146,22,44,0),(154,9,42,23),(155,4,38,29)],
      [(38,23,34,-32),(58,33,43,-36),(74,31,45,-33),(83,29,40,-30),(92,29,41,-25),(101,26,44,-23),(108,24,47,-16),(115,22,46,-10),(125,19,44,3),(136,12,43,26),(139,6,39,29)],
      [(49,22,28,-38),(68,48,54,-47),(86,51,60,-45),(98,53,61,-45),(108,54,59,-41),(117,55,66,-38),(126,55,68,-30),(138,56,69,-26),(152,56,68,-17),(163,56,69,-10),(178,48,76,4),(191,29,70,24),(199,10,58,37)]
    ][idx]
    tip=[100,119,101,124][idx]
    def sculpt(j,t,x,y,z):
        # Keep the orbital plane wide like the front sheet, then turn into the
        # temples. Shape bridge and alar planes independently of cheek width.
        if ezra and y<74:
            # Recess the cranium beneath the raised, continuous sweatband.
            x*=.83
            z*=.85
        if cos(t)>0:
            depth=(rows[j][2]-rows[j][3])/2
            z+=depth*(cos(t)**.68-cos(t))
            bridge=max(0,1-abs(y-tip)/(25 if y<tip else 9))
            z+=bridge*max(0,1-abs(x)/[9,10,9,17][idx])*[8,9,12,6][idx]
            if mira and y>120:x*=1-.062*min(1,(y-120)/20)
            if ezra and y>111:x*=1-.08*min(1,(y-111)/21)
            if ezra and y<106:z+=1.25*max(0,1-abs(y-92)/15)*sin(t)**2
            if mira and y>128:z+=max(0,1-abs(y-142)/16)*2*cos(t)
        return x,y,z
    core(rows,H,'face',32,sculpt)
    for s in [-1,1]:
        if not yuna and not vik and not orange:
            attach(s*[0,38,30,50][idx],[0,112,91,127][idx],0,7,14,8,H,'head',10)
            if mira or ezra:
                attach(s*(39 if mira else 31),111 if mira else 91,6,3.6,8,3,H,(255,153) if mira else (259,139),8)
    neck=[21,21,19,34][idx]
    core([(110,neck,16,-20),(142,neck,19,-21),(169,neck+1,20,-23),(195,neck+5,21,-28)],lambda j,*_: [N,N,mix(N,C,.65),C][j],'neck' if not rex else 'body')
    if yuna:
        core([(12,6,8,-17),(16,22,29,-33),(29,36,45,-43),(45,45,56,-52),(62,49,62,-56),(65,49,63,-57)],H,'bob',24,
             lambda j,t,x,y,z:(x,y-(1.2 if j==5 and cos(t)>.75 else 0),z))
        # A short centre fringe, two pointed locks and the bevel along the bob.
        for sign in [-1,1]:
            for a,b,c in [(6,8,65),(20,6,64)]:
                loft([(32,a*sign,b,43,4),(51,a*sign,b+1,56-a*.29,6),
                      (c,(a-1)*sign,b,61-a*.28,3)],H,(273,51),6)
        # Flared bob cut with open face and swept nape.
        rings=[]
        for y,w,d,k in [(48,45,49,1.1),(64,49,55,.79),(86,54,59,.68),(108,58,64,.58),(130,49,55,.67)]:
            outer=[];inner=[]
            for i in range(25):
                t=k+(2*pi-2*k)*i/24
                yy=y if y!=130 else 133+5*max(0,cos(t))**2-24*sin(t)**6
                outer.append((w*sin(t),yy,-4+d*cos(t)))
                inner.append(((w-8)*sin(t),yy-1,-4+(d-9)*cos(t)))
            rings.append(outer+inner[::-1])
        shell(rings,H,'bob')
    if mira:
        # Dark, swept forelock with an asymmetric part, wrapped over the forehead.
        loft([(46,0,9,29,8),(52,0,24,35,13),(61,-5,32,41,15),
              (71,-9,31,46,14),(77,-16,21,49,10),(81,-29,7,46,6)],
             H,'lock',14,lambda j,a,x,y,z:(x,y-(x+13)*.43,z-abs(x)*.22))
        core([(34,8,8,-15),(40,26,28,-31),(51,37,41,-39),(64,45,53,-43),(71,46,51,-42),(96,42,43,-37)],H,'fringe',24,
             lambda j,a,x,y,z:(x,y-(max(0,cos(a))**2*(21+13*sin(a)) if j==5 else 6*sin(a)*max(0,cos(a)) if j==4 else 0),z+max(0,cos(a))*(3 if j==4 else 0)))
        # Shape the crown and the tapered end independently.
        loft([(11,0,4,-48,4),(15,0,17,-49,15),(28,0,29,-52,24),(48,0,34,-61,27),
              (70,0,33,-71,26),(91,1,29,-76,20),(115,2,21,-69,17),
              (135,4,12,-62,11),(156,8,1,-70,1)],H,'pony',14)
        loft([(31,0,12,-25,10),(34,0,17,-25,15),(43,0,18,-25,16)],H,(263,35))
        for sign in [-1,1]:
            tube([(sign*34,77,20,6,9),(sign*38,94,14,6,7),(sign*36,112,12,3,4),
                  (sign*36,128,10,1,1)],H,(250,53),7)
    if ezra:
        core([(14,16,16,-23),(20,34,32,-31),(37,41,41,-41),(53,35,40,-40),(70,31,36,-36)],H,'coil')
        for j in range(12):
            a=j*pi/6
            attach(28*sin(a),26+3*cos(3*a),29*cos(a),14,15,14,H,'coil',9)
        for j in range(5):attach((j-2)*10,17+abs(j-2)*2,4,12,10,14,H,'coil',8)
        core([(43,36,47,-43),(45,37,48,-45),(59,35,47,-43),(63,34,46,-42)],H,'band',20,lambda j,t,x,y,z:(x,y+6*(1-cos(t))+sin(t)**2,z))
        # Continuous hairline under the band and a tapered chin.
        core([(49,34,40,-38),(66,32,36,-38),(81,30,18,-34),(96,25,5,-29),(113,20,-4,-24)],H,'coil',16)
        loft([(121,0,7,39,4),(130,0,13,37,7),(137,0,11,35,8),(141,0,5,35,4)],H,(265,135),12)
    if rex:
        # Hollow hood, raised muzzle, eyes, teeth and spine.
        rings=[]
        for y,w,f,b,opening in [(21,14,31,-34,.4),(32,56,66,-54,.78),(56,69,81,-70,.92),(78,74,86,-79,.97),(101,80,72,-80,.86),(127,77,64,-76,.85),(148,81,68,-72,.87),(173,70,62,-67,.75),(194,59,63,-58,.55),(218,23,55,-43,.22)]:
            outer=[];inner=[]
            for i in range(27):
                t=opening+(2*pi-2*opening)*i/26
                x=w*sin(t);z=(f+b)/2+(f-b)/2*cos(t)
                outer.append((x,y,z));inner.append((x*.89,y+1,z*.87))
            rings.append(outer+inner[::-1])
        shell(rings,H,'hood')
        core([(26,17,61,-9),(37,39,85,-12),(53,53,103,2),(63,62,107,19),(78,66,104,28),(87,49,96,44)],H,'snout',24,
            lambda j,t,x,y,z:(x,y-(max(0,j-2)*5*cos(t)**2),z))
        for s in (-1,1):
            attach(62*s,53,40,12,16,17,H,(262,12))
            attach(66*s,53,55,3,11,4,H,(656,48),8)
            attach(23*s,34,80,7,4,6,H,(286,34))
        for x in range(-3,4):
            w=11-abs(x);y=61+1.7*x*x;z=101-3*x*x
            loft([(y,x*17,w,z,6),(y+6,x*17,w*.8,z,6),(y+24-abs(x)*2,x*17,1,z-4,1)],H,(262,68),6)
        # Thick folded binding around the open hood.
        for sign in [-1,1]:
            tube([(sign*x,y,z,r,r) for x,y,z,r in [(50,77,52,8),(57,103,46,8),(56,126,44,8),
                  (60,147,45,9),(48,172,45,8),(31,194,51,6),(6,216,53,3)]],H,(194,118),7)
        for i,(y,z,r) in enumerate([(3,-10,14),(47,-70,22),(104,-78,26),(155,-65,18),(218,-76,24),(282,-67,23),(342,-66,20),(404,-108,18),(446,-128,17),(484,-151,14),(515,-168,11)]):
            bone=H if i<4 else skin(y)
            tube([(0,y+19,z+14,r*.92,r),(0,y+10,z-7,r,r),(0,y+(0 if i==0 else -4),z-(12 if i==0 else r*1.28),2,2)],bone,(262,12),7)
        tube([(0,408,-36,67,51),(0,437,-72,63,46),(0,478,-98,51,40),(0,518,-133,38,32),(0,540,-159,24,19),(0,548,-177,8,7),(0,547,-182,2,2)],P,'tail',12)

    torso=[
     [(138,24,24,-22),(155,28,30,-29),(174,68,39,-38),(190,70,46,-42),(217,62,66,-42),(235,58,65,-40),(257,52,60,-36),(300,43,56,-30),(315,45,56,-31),(349,61,61,-37),(367,65,63,-40)],
     [(169,27,20,-28),(185,56,34,-34),(205,66,49,-40),(231,68,77,-42),(250,69,85,-43),(264,65,84,-43),(285,54,69,-38),(316,46,63,-38),(329,48,62,-38),(375,70,66,-44)],
     [(152,25,14,-25),(164,48,19,-34),(177,66,26,-40),(209,59,41,-43),(241,55,48,-39),(265,51,47,-34),(300,46,46,-33),(340,48,45,-32),(384,57,51,-37)],
     [(171,42,43,-54),(195,78,57,-64),(219,118,69,-71),(246,110,80,-74),(278,103,94,-76),(307,91,91,-71),(352,79,86,-67),(382,84,81,-70),(414,91,77,-75),(455,101,67,-74),(486,89,55,-59),(508,28,31,-34)]][idx]
    def uniform(j,t,x,y,z):
        if j==len(torso)-1 and not rex:y+=6*cos(t)**2
        # Set the armhole inside the deltoid, rather than stretching the front
        # texture across the top and side of the arm.
        if mira or ezra:
            scoop=max(0,1-abs(y-(210 if mira else 200))/52)
            x*=1-.21*scoop*sin(t)**4
        return x,y,z
    core(torso,lambda j,x,y,z:skin(y),'body',24,uniform)
    if mira or ezra:
        # Follow the V-neck down the chest, including the bevel on the binding.
        edge=[(28,173,3),(23,181,18),(14,190,35),(0,201,47)] if mira else [
              (27,155,1),(22,165,15),(13,175,24),(0,184,30)]
        for sign in [-1,1]:
            tube([(sign*x,y,z,3.8,3.4) for x,y,z in edge],C,(235,178) if mira else (265,185),8)
        for sign in [-1,1]:
            edge=[(49,184,13),(48,195,24),(48,208,35),(52,222,48),(58,239,48),(61,254,38)] if mira else [
                 (52,170,6),(50,180,16),(48,192,23),(48,209,28),(48,226,27),(51,239,16)]
            tube([(x*sign,y,z,2.3,2.3) for x,y,z in edge],C,(263,201) if mira else (265,184),7)
    if yuna:
        core([(138,23,24,-23),(141,25,27,-25),(144,25,27,-25)],C,(296,163),16)
        tube([(0,153,31,2,2),(0,175,40,2,2),(0,203,57,2,2)],C,(271,193),6)
        attach(0,173,41,3,6,3,C,(271,177),8)
        for sign in [-1,1]:
            tube([(sign*x,y,z,3,3) for x,y,z in [(31,158,9),(52,166,8),(77,175,0),
                 (88,186,-4),(95,204,-4),(101,222,-5)]],
                 lambda j,*_:mix(C,'UpperArm.R' if sign<0 else 'UpperArm.L',max(0,j-2)/3),(296,163),6)
        def pleat(j,t,x,y,z):
            a=[0,.97,.94,1][round(t*48/pi)%4] if j>0 else 1
            k=1 if a==1 else .96 if a==0 else a
            return x*k,y+(7*sin(t)**2 if j==3 else 0),z*k
        core([(359,61,54,-39),(389,69,61,-44),(438,92,78,-61),(481,106,96,-67)],
             lambda j,x,y,z:mix(P,'Thigh.R' if x<0 else 'Thigh.L',[0,.04,.31,.66][j]*min(1,abs(x)/54)),'skirt',48,pleat)
def limbs():
    for sign,side in [(-1,'.R'),(1,'.L')]:
        U='UpperArm'+side;F='Forearm'+side;D='Hand'+side
        T='Thigh'+side;L='Shin'+side;A='Foot'+side
        def limb(rows,bone,proj='limb',n=12):
            loft([(y,x*sign,r,z,d) for y,x,r,z,d in rows],bone,proj,n)
        shoulder=[
         [(171,68,10,-12,12),(182,75,18,-14,20),(195,80,19,-18,26),(219,86,20,-17,28),(226,87,22,-16,31),(243,92,21,-16,29)],
         [(184,51,8,0,11),(191,63,16,0,20),(207,69,21,-1,31),(221,72,22,-11,31),(236,74,20,-12,28)],
         [(174,54,8,-4,11),(182,63,16,-5,20),(197,69,20,-6,27),(211,71,20,-12,27),(229,73,17,-11,25)],
         [(202,88,17,-13,19),(220,100,31,-17,34),(251,114,39,-22,43),(278,121,36,-25,46)]][idx]
        armrows=[
         [(237,91,17,-15,24),(278,102,18,-21,19),(300,111,15,-24,18),(317,120,21,-21,20),(333,127,20,-22,19),(366,144,15,-11,17),(406,169,10,-4,13)],
         [(244,77,18,-15,23),(283,95,17,-18,20),(308,103,15,-19,17),(331,115,22,-15,23),(350,124,21,-9,21),(386,142,16,-3,17),(428,159,10,0,15)],
         [(241,75,16,-13,19),(273,84,14,-17,16),(300,96,13,-20,15),(317,104,19,-20,20),(341,117,20,-18,18),(378,130,12,-10,15),(426,150,10,-6,13)],
         [(288,125,37,-22,45),(309,132,38,-21,44),(331,142,35,-20,39),(355,155,39,-15,43),(381,168,39,-11,40),(412,184,32,-7,33),(427,193,24,-4,27),(444,193,21,-4,26)]][idx]
        if vik:
            shoulder=[(174,95,12,0,15),(191,109,25,-8,33),(214,116,30,-13,41),
                      (241,127,32,-15,43),(245,128,35,-16,45),(265,136,34,-17,44)]
            armrows=[(246,130,27,-16,35),(276,138,26,-17,31),(296,146,25,-17,29),
                     (317,158,32,-14,34),(348,175,31,-11,32),(384,193,21,-6,23),(414,205,16,-4,18)]
            limb(shoulder,lambda j,*_:mix(C,U,min(1,j*.34)),(143,223),16)
        elif not yuna:
            armrows=shoulder+armrows
        else:
            limb(shoulder,lambda j,*_:mix(C,U,min(1,j*.32)))
        def armweight(j,x,y,z):
            if vik and y<270:return U
            if y<220:return mix(C,U,max(0,(y-171)/50))
            if y<270:return U
            if y>380:return mix(F,D,max(0,.36*(1-(armrows[-1][0]-y)/23)))
            return mix(U,F,max(0,min(1,.5+(y-elbow[1])/44)))
        if mira or ezra:
            end=armrows[-1]
            armrows[-1:]=[(end[0]-18,end[1]-6,11.6,end[3]-3,14.3),
                          (end[0]-5,end[1]-2,10.5,end[3]-1,12.4),
                          (end[0],end[1],10,end[3],11.3)]
        # Support rings above and below the bend prevent the inside of the
        # elbow from collapsing when aiming the racket across the chest.
        elbow=elbows[name]
        for height in [elbow[1]-11,elbow[1]+11]:
            if min(abs(row[0]-height) for row in armrows)<6:continue
            i=next(i for i,row in enumerate(armrows) if row[0]>height)
            a,b=armrows[i-1:i+1]
            armrows.insert(i,tuple(u+(v-u)*(height-a[0])/(b[0]-a[0]) for u,v in zip(a,b)))
        limb(armrows,armweight)
        x,y=armrows[-1][:2][::-1]
        k=[.89,.95,.89,1.2][idx]
        # Place the digit roots at the existing hand rig then blend to the sheet contours.
        def finger(data,bone):
            tube([(sign*(x+a*k),y+b*k,-4+z*k,w*k,d*k) for a,b,z,w,d in data],bone,'hand',8)
        finger([(0,-8,0,10,13),(2,7,0,12,16),(7,18,1,14,20),(11,31,1,14.5,24),(16,43,1,12,24),(18,48,1,9,22)],D)
        finger([(5,14,12,9,9),(-1,27,18,8,8),(-5,37,21,6.4,6.4),(-6,51,23,5.6,5.6),(-5,60,24,5,5),(-4,63,24,2,2)],lambda j,*_:D if not j else 'Thumb'+side)
        for i,z in enumerate([17,5,-7,-19]):
            digit=['Index','Middle','Ring','Little'][i]+side
            length=[93,101,98,87][i]
            w=[5.6,5.7,5.4,4.7][i]
            def knuckle(j,*_):
                return [D,mix(D,digit,.58),digit,mix(digit,digit+'.tip',.54),digit+'.tip',digit+'.tip',digit+'.tip'][j]
            finger([(15,37,z,w+1,6),(19,48,z,w+.5,w),(21,58,z,w-.4,w-.6),
                    (22-i,70,z,w,w-.3),(19-i,length-11,z+(1-i),w-.6,w-.5),
                    (16-i,length-3,z+(1-i),w-1,w-1),(15-i,length,z+(1-i),2,2)],knuckle)
        legs=[
         [(417,41,30,0,39),(477,49,33,0,41),(523,55,29,1,37),(566,60,22,2,29),(589,63,21,1,28),(609,69,21,-2,27),(645,74,26,-8,30),(674,77,26,-10,31),(735,83,17,-12,23),(803,86,13,-12,17)],
         [(445,45,44,-7,55),(497,51,43,-6,47),(545,55,34,0,39),(584,56,26,0,31),(605,61,24,0,32),(629,67,27,-5,35),(663,70,31,-9,36),(700,73,26,-10,31),(775,78,15,-12,19),(819,79,15,-10,18)],
         [(475,40,30,-4,38),(529,44,24,0,30),(580,50,18,3,25),(599,52,17,4,24),(622,58,20,-4,25),(655,62,23,-12,26),(693,65,20,-13,24),(777,70,11,-13,16),(823,72,11,-12,15)],
         [(401,42,43,0,55),(452,55,48,0,65),(485,62,56,0,67),(528,66,58,6,66),(565,66,51,11,55),(598,73,39,8,42),(617,77,36,4,42),(655,84,50,-4,48),(683,87,49,-10,51),(716,90,37,-12,41),(763,94,26,-13,30),(777,94,31,-13,34),(795,95,25,-12,28)]][idx]
        def leg(j,x,y,z):
            if y<447:return mix(P,T,max(0,(y-397)/50))
            if y<558:return T
            if y<635:return mix(T,L,(y-558)/77)
            return mix(L,A,max(0,min(1,(y-761)/43)))
        if vik:
            legs=[(470,60,54,0,60),(551,64,47,0,55),(585,68,38,1,45),(607,73,33,1,40),
                  (625,77,39,-2,43),(661,83,47,-7,49),(707,87,34,-10,39),
                  (720,88,32,-10,36),(722,88,34,-10,38),(735,89,32,-10,35),
                  (765,90,25,-11,30),(814,92,21,-11,26)]
            limb([(391,49,49,0,65),(423,53,56,0,76),(467,59,60,0,78),(556,68,58,0,64)],leg,'shorts',16)
        limb(legs,leg,'leg',14)
        if mira or ezra:
            shorts=[(369,27,27,4,45),(397,30,32,2,51),(427,33,34,0,55),(450,35,35,0,53),(521,44,35,0,46)] if ezra else [(369,32,35,0,46),(400,40,46,-2,54),(432,47,50,-1,62),(452,50,50,2,63),(500,53,48,3,60)]
            limb(shorts,lambda j,x,y,z:mix(P,T,[0,.18,.36,.64,.96][j]),'shorts',16)
        # Layered soles and a broader toe box.
        foot=92 if vik else [86,80,73,95][idx]
        forshoe=[(ground-72,16,14,-16),(ground-62,22,29,-29),(ground-44,25,58,-34),(ground-26,31,89,-39),(ground-17,32,95,-40),(ground-11,33,96,-42),(ground-4,32,95,-41),(ground,29,91,-39)]
        if rex:forshoe=[(782,25,27,-27),(793,35,34,-39),(808,43,66,-61),(827,50,88,-65),(844,52,99,-65),(859,52,99,-65),(865,47,94,-61)]
        limb([(yy,foot+(j*1.35),w,(f+b)/2,(f-b)/2) for j,(yy,w,f,b) in enumerate(forshoe)],A,'shoe',16)
        if not rex:
            # Three raised lace rows over the tongue, separate from the side panels.
            colour=(165,821) if vik else (265,206) if ezra else (9,9)
            for row in range(3):
                y=ground-54+row*7
                z=43+row*12
                tube([(sign*(foot+3+u*14),y+abs(u)*2,z+3-abs(u)*7,1.9,1.9)
                      for u in (-1,0,1)],A,colour,6)
        if rex:
            for k in [-1,0,1]:
                tube([(sign*(105+k*31),832,73-abs(k)*16,12,13),(sign*(105+k*31),836,90-abs(k)*14,9,10),(sign*(105+k*31),850,102-abs(k)*10,1,1)],A,(158,826),7)

if name!='Kai':
    elbows={'Yuna':(111,300,-24),'Mira':(103,308,-19),'Ezra':(96,300,-20),
            'Vikram':(146,296,-17),'Rex':(142,331,-20),'MiraClub':(103,308,-19)}
    files['Vikram']=('Vikram*character sheet.png',271,1101,671,1525,874)
    files['MiraClub']=files['Mira']
    idx=1 if orange else 3 if vik else list(files).index(name)
    pattern,front,back,left,right,ground=files[name]
    build()
    # Fit the finger pivots to the different rest lengths without changing the action.
    bpy.context.view_layer.objects.active=rig
    rig.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT')
    for side,s in [('.R',-1),('.L',1)]:
        base=rig.data.edit_bones['Hand'+side].head.copy()
        k=[.89,.95,.89,1.2][idx]
        wrist=xyz(s*205,414,-4) if vik else xyz(s*[169,159,150,193][idx],[406,428,426,444][idx],-4)
        for b in rig.data.edit_bones:
            if b.name.startswith(('Thumb','Hand','Index','Middle','Ring','Little')) and side in b.name:
                a,w=b.head.copy(),b.tail.copy()
                b.head=wrist+(a-base)*k
                b.tail=wrist+(w-base)*k
        x,y,z=elbows[name]
        elbow=xyz(s*x,y,z)
        upper=rig.data.edit_bones['UpperArm'+side]
        fore=rig.data.edit_bones['Forearm'+side]
        upper.tail=elbow
        fore.head=elbow
        fore.tail=wrist
        # Align the ankle with the shoe, keeping a common world-space sole height.
        foot=rig.data.edit_bones['Foot'+side]
        ankle=xyz(s*(92 if vik else [86,80,73,95][idx]),ground-77,-13)
        foot.translate(ankle-foot.head)
        rig.data.edit_bones['Shin'+side].tail=ankle
    bpy.ops.object.mode_set(mode='OBJECT')
    rig.select_set(False)
    sc.frame_set(1)
    im=bpy.data.images.load(str(next((Path.home()/'Downloads').glob(pattern))))
    im.pack()
    mesh=bpy.data.meshes.new(name+' • uniform')
    mesh.from_pydata([xyz(*p) for p in pts],[],faces)
    mesh.update()
    model=bpy.data.objects.new(name,mesh);sc.collection.objects.link(model);model.parent=rig
    groups={b.name:model.vertex_groups.new(name=b.name) for b in rig.data.bones}
    for i,w in enumerate(weights):
        for b,k in (w if isinstance(w,dict) else {w:1}).items():
            if k>0:groups[b].add([i],k,'REPLACE')
    mod=model.modifiers.new('Drive','ARMATURE');mod.object=rig
    # Keep the atlas exactly as supplied. Fit the UVs to each mesh section.
    uv=mesh.uv_layers.new(name='Turnaround')
    pixels=np.empty(1774*887*4,np.float32)
    im.pixels.foreach_get(pixels)
    rgb=pixels.reshape(887,1774,4)[::-1,:,:3]
    inside=rgb.min(axis=2)<.83
    safe=inside.copy()
    for a in [-2,2]:
        for b in [-2,2]:safe &= np.roll(inside,(a,b),(0,1))
    def sample(p,mode,normal,center):
        if isinstance(mode,tuple):return mode
        x,y,z=p
        X,Y,Z=center
        nx,nz,ny=normal
        if vik:
            if mode=='face':
                if Y>120 and Z<36:return (271,135)
                if Z<0 or abs(X)>38:return (1101+x*.7,max(28,y)) if Y<107 else (270,151)
                return front+x*.93,y
            if mode=='body':return (front+x*.88 if Z>0 else back-x*.88),min(y,400)
            if mode=='shorts':return 271+math.copysign(np.clip(abs(x)*.82,27,99),X),np.clip(y,431,537)
            if mode in ('limb','hand'):
                at=np.clip(y,280,400)
                line=np.interp(at,[280,315,345,385,400],[132,109,95,77,68])
                return line+np.clip((271-abs(x)-line)*.32,-7,7),at
            if mode=='leg':return 182+np.clip(abs(x)-88,-12,12), max(y,566)
            if mode=='shoe':
                if abs(nx)>.55:return 671-.8*z,np.clip(y,822,870)
                return (182 if nz<0 else 1014)-(abs(x)-94)*.6,np.clip(y,815,870)
        if mode=='skirt':return 271+x*.78,np.clip(y,380,455)
        if mode=='limb' and rex:
            line=np.interp(y,[202,250,315,380,426],[86,112,137,171,193])
            return front+math.copysign(line+np.clip((abs(x)-line)*.39,-13,13),X),np.clip(y,225,432)
        if mode=='shoe' and (ezra or yuna):
            if yuna:
                if Y>ground-14:return 175,866
                if abs(nx)>.6:return 671-z*.68,np.clip(y,837,852)
                return 173+np.clip((abs(x)-86)*.35,-7,7),849
            if abs(nx)>.6:return left-z*.86,np.clip(y,ground-43,ground-5)
            return front-73-(abs(x)-77)*.62,np.clip(y,ground-54,ground-4)
        if yuna and mode=='leg' and Y<477:return (280,431)
        if yuna and mode=='body' and Y>370 and abs(X)>55:return (280,431)
        if yuna and mode=='body' and Y<363 and abs(nx)>.86:return (266,304)
        # The four orthographic views have white gutters. Keep the narrow
        # leggings and shorts UV islands inset even at coarse replay mip levels.
        if (ezra or mira) and mode=='leg':
            at=np.clip(y,549 if ezra else 520,781)
            line=np.interp(at,[520,595,665,781],[54,59,70,78] if mira else [44,51,62,70])
            return front+math.copysign(line+np.clip((abs(x)-line)*.19,-5,5),X),at
        if (ezra or mira) and mode=='shorts':
            return front+math.copysign(np.clip(abs(x)*.78,19,64 if ezra else 77),X),np.clip(y,397,480)
        if (ezra or mira) and mode=='limb' and Y>=300:
            at=np.clip(y,300,399)
            line=np.interp(at,[300,328,350,390,399],[100,113,122,143,147] if mira else [96,109,120,140,144])
            return front+math.copysign(line+np.clip((abs(x)-line)*.24,-4,4),X),at
        if mira and mode=='body' and Y>225 and abs(nx)>.84:return (219,315)
        side=abs(nx)>abs(nz)*1.32
        if mode=='body' and (mira or ezra) and Y<227:
            # Continuous projection through the top of the diagonal jersey stripe.
            limit=np.interp(y,[169,185,205,226],[24,46,53,58]) if mira else np.interp(y,[152,164,177,226],[22,43,56,54])
            u=np.clip(x,-limit,limit)
            v=max(y,181 if mira else 166)
            if abs(x)>34:v=max(v,189 if mira else 173)
            return (front+u,v) if nz<0 else (back-u,v)
        if mode=='neck' and not rex:return front+x*.22,[136,160,146,151][idx]+np.clip((y-150)*.16,-4,4)
        if mode=='body' and Y<[139,168,151,163][idx]:
            return front+np.clip(x,-12,12),[136,160,146,151][idx]
        if yuna and mode=='bob' and Y<36:return (273,34)
        if mode=='bob':
            if Y>62:return (237+4*math.cos(X),58+2*math.sin(Y))
            if abs(X)<35:return front+x,min(57,y)
            side=False
        if mode=='body' and yuna and abs(X)>55 and Y<202:return 222,203
        if mode=='limb' and yuna and Y<240:return (194,215) if Y<224 else (191,231)
        if mode=='limb' and (ezra or mira) and Y<300:
            # Follow the centre line of each arm so atlas seams stay off the deltoids.
            u=71+max(0,y-226)*.34
            return front+math.copysign(u+np.clip((abs(x)-u)*.36,-4,4),x),np.clip(y,206,295)
        if mode=='head' and (mira or ezra):
            return (front+4,[0,160,147,0][idx])
        if mode=='band':return (265+x*.22,52+min(3,max(-2,(y-54)*.27)))
        if mode=='coil':return (259+X*.48,24+Z*.15)
        if mode=='lock':return 251+x*.42,56+(y-62)*.47
        if mode=='fringe':
            if Y>54 and Z>0:return 261+x*.48,52+(y-60)*.25
            return 1086+x*.6,65+(y-70)*.38
        if mode=='hood':
            return 1108+min(48,23+abs(X)*.32),max(88,min(162,113+(Y-110)*.65))
        if mode=='snout':return 245+.16*X,45+(Y-50)*.20
        if mode=='tail':
            if ny<-.3:return 267,331
            return 1133+min(abs(X)*.23,24),364+(Y-500)*.42
        if mode=='pony':return 1086+X*.51,max(42,min(96,76+(Y-80)*.35))

        if mode=='face':
            if not (ezra or mira):return front+x,y
            if ezra and Y<74 and Z>=2:return front+np.clip(x,-14,14),70
            if ezra and abs(X)>20 and 78<Y<97 and Z<32:return front+3,150
            if Z<19 and Y>(119 if mira else 96):return front+2,159 if mira else 146
            if abs(X)>(30 if mira else 22) and Z<32 and Y>(90 if mira else 72):
                return front+3,160 if mira else 150
            if Z<2:
                if (ezra and Y<98) or (mira and Y<127):return (front,27 if ezra else 57)
                return (front+3,159 if mira else 146)
            # Map the cheeks into the front view as far as the jaw line.
            width=max(5,32-max(0,y-126)*1.02) if mira else max(6,24-max(0,y-102)*.54)
            if ezra and y>128 and abs(x)<12:return front+x*.84,y-1
            return front+np.clip(x,-width,width),y
        if mode in ['limb','leg','hand','shorts']:side=False
        if mode=='body' and Y<400:side=False
        if mode=='shoe':side=abs(nx)>abs(nz)*.8 and abs(nx)>.42
        if mode=='head' and Z>0:side=False

        near=Z>=0
        if mode in ['leg','limb','hand','shorts','body','shoe']:near=nz<=0
        if side:
            u=left-z if X<=0 else right+z
            target=left if X<=0 else right
        else:
            u=front+x if near else back-x
            target=front if near else back

        if mode=='limb' and abs(nx)>.69 and not rex and (not yuna or Y>241):
            return [(164,271),(164,278),(179,271),None][idx]
        if mode=='body' and ezra and Y>226 and abs(nx)>.8:return (224,257)
        if mode=='leg' and rex and (Y<478 or Y>718 or abs(nx)>.55):return (192+X*.09,560+abs(X)*.3)
        if mode=='hand' and ezra:return 175,279
        if mode=='hand':
            return [ (270+int(math.copysign(109,x)),274),(262+int(math.copysign(96,x)),283),(265+int(math.copysign(94,x)),285),(263+int(math.copysign(192,x)),462) ][idx]
        if mode in ['leg','limb','shorts','shoe'] and not side:
            # For lateral surfaces, use the centre of this limb's own strip.
            u=.97*u+.03*(front+X if near else back-X)
        if mode=='tail' and not side:
            u=back-x*.8
            y=460+(y-444)*1.06
        u=np.clip(u,2,1771);y=np.clip(y,2,884)
        if not safe[round(y),round(u)]:
            for r in [2,4,7,11,16,24,38,62]:
                l=max(0,round(u)-r);t=max(0,round(y)-r)
                yy,xx=np.nonzero(safe[t:round(y)+r+1,l:round(u)+r+1])
                if len(xx):
                    i=np.argmin((xx+l-u)**2+1.15*(yy+t-y)**2)
                    return int(xx[i])+l,int(yy[i])+t
        return u,y
    # Resolve winding before choosing the projection plane. Keep per-polygon material tags.
    tag=mesh.attributes.new(name='section',type='INT',domain='FACE')
    tag.data.foreach_set('value',np.arange(len(maps),dtype=np.int32))
    bm=bmesh.new();bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    bm.to_mesh(mesh);bm.free();mesh.update()
    uv=mesh.uv_layers.active
    if orange:
        fabric=mesh.color_attributes.new(name='Fabric',type='FLOAT_COLOR',domain='CORNER')
        uv=mesh.uv_layers['Turnaround']
    for f in mesh.polygons:
        mode=maps[mesh.attributes['section'].data[f.index].value]
        centre=np.mean([pts[i] for i in f.vertices],axis=0)
        coords=[]
        for i in f.loop_indices:
            u,v=sample(pts[mesh.loops[i].vertex_index],mode,f.normal,centre)
            coords.append((u,v))
        mu,mv=np.mean(coords,axis=0)
        # Prevent polygons spanning the white gaps between orthographic views.
        broken=any(abs(u-mu)>100 or not inside[round((v+mv)/2),round((u+mu)/2)] for u,v in coords)
        if mode not in ('face','bob','fringe','head') and (broken or not inside[round(mv),round(mu)]):
            if mode in ['face','limb','hand','leg'] and not rex:
                mu,mv=(front+4,154) if mode=='face' else coords[0]
            elif mode in ['leg','limb','tail'] and rex:mu,mv=185,556
            else:mu,mv=coords[0]
            coords=[(mu,mv)]*len(coords)
        if orange:
            x,y,z=centre
            jersey=(mode=='body' or mode=='limb' and y<241 or mode==(263,201))
            trim=mode=='limb' and abs(x)>70 and abs(z)<18 or mode=='body' and abs(x)>26 and y<185
            if jersey:coords=[(8,8)]*len(coords)
            for i in f.loop_indices:
                fabric.data[i].color=((1,.84,.65,1) if trim else (.84,.127,.012,1)) if jersey else (1,1,1,1)
        for i,(u,v) in zip(f.loop_indices,coords):uv.data[i].uv=(u/1774,1-v/887)
    mesh.attributes.remove(mesh.attributes['section'])
    mat=bpy.data.materials.new(name+' • sheet');mesh.materials.append(mat)
    mat.use_nodes=True
    nt=mat.node_tree
    bs=next(n for n in nt.nodes if n.type=='BSDF_PRINCIPLED')
    bs.inputs['Roughness'].default_value=.86
    bs.inputs['Specular IOR Level'].default_value=.08
    tex=nt.nodes.new('ShaderNodeTexImage');tex.image=im;tex.location=(-600,300)
    if orange:
        vc=nt.nodes.new('ShaderNodeVertexColor');vc.layer_name='Fabric'
        tint=nt.nodes.new('ShaderNodeMixRGB');tint.blend_type='MULTIPLY';tint.inputs[0].default_value=1
        nt.links.new(tex.outputs[0],tint.inputs[1]);nt.links.new(vc.outputs[0],tint.inputs[2])
        tex=tint
    nt.links.new(tex.outputs[0],bs.inputs['Base Color'])
    bpy.context.view_layer.objects.active=model
    model.select_set(True);rig.select_set(True)
    nt.links.new(tex.outputs[0],bs.inputs['Emission Color'])
    bs.inputs['Emission Strength'].default_value=.32
    print(name,len(pts),'vertices')
else:
    ground=864;model=b.objects[1];mesh=model.data

    # Soften the plane below the eyes and taper the jaw to the original sheet.
    colours=mesh.color_attributes['Turnaround']
    for vert in mesh.vertices:
        x,z,y=vert.co/S
        y=ground-y
        # Give the cheekbones and chin distinct planes under side lighting.
        if 87<y<106 and -z>25:
            vert.co.y-=S*1.65*sin((y-87)*pi/19)*max(0,1-abs(abs(x)-19)/13)
        if 106<y<138 and -z>18:
            vert.co.x*=1-.084*sin((y-106)*pi/32)
            vert.co.y-=S*1.3*max(0,1-abs(y-130)/8)
        if y<70 and -z>40:
            vert.co.y+=.006*sin(pi*y/70)
        # Round the outer deltoids and taper the polo into the waistband.
        if 183<y<244 and 80<abs(x)<124:
            vert.co.x*=1+.025*sin((y-183)*pi/61)
        if 263<y<406 and abs(x)<85:
            vert.co.x*=1-.045*sin((y-263)*pi/143)
    for f in mesh.polygons:
        label=mesh.materials[f.material_index].name
        mult={'skin':(1.12,1.14,1.10),'polo':(1.03,1.10,1.09),'iris':(1.22,1.14,1.09),
              'lock':(1.21,1.20,1.19),'eye':(1.1,1.1,1.1)}.get(label)
        if mult:
            for i in f.loop_indices:
                colour=colours.data[i].color
                colours.data[i].color=(*[min(1,a*b) for a,b in zip(colour,mult)],1)
    mesh.update()

# Blend adjacent normals on continuous forms. Retain planar crease edges,
# particularly on the little eyelid panels, zip, hair and teeth.
normals=[]
for f in mesh.polygons:
    position=f.center.z/S
    face=ground-position<155
    blend=.88 if face else .78
    if name=='Kai' and mesh.materials[f.material_index].name not in ['polo','skin','short']:
        blend=.34
    for i in f.vertices:
        n=mesh.vertices[i].normal
        # Keep crisp edges at the soles and hems. Share normals on shallow
        # curves so the highlights stay continuous during a stroke.
        dot=n.dot(f.normal)
        norm=n if dot>.965 else f.normal.lerp(n,blend) if dot>.64 else f.normal
        normals.append(norm.normalized())
    f.use_smooth=True
mesh.normals_split_custom_set(normals)
mesh.update()

if 'export' in sys.argv:
    bpy.context.view_layer.objects.active=model
    model.select_set(True);rig.select_set(True)
    original=model.data
    if name=='Kai':
        # A single vertex-colour material for every jersey panel and facial detail.
        game=mesh.copy()
        model.data=game
        game.color_attributes.active_color=game.color_attributes['Turnaround']
        game.materials.clear()
        mat=bpy.data.materials.new('Kai • Court')
        mat.use_nodes=True
        bs=next(n for n in mat.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
        vcol=mat.node_tree.nodes.new('ShaderNodeVertexColor')
        vcol.layer_name='Turnaround'
        mat.node_tree.links.new(vcol.outputs[0],bs.inputs['Base Color'])
        mat.use_backface_culling=True
        game.materials.append(mat)
    else:
        bs.inputs['Emission Strength'].default_value=0
    bs.inputs['Roughness'].default_value=.78
    path=web.parent/'kai-v2.glb' if name=='Kai' else web/(name.lower()+'.glb')
    result=bpy.ops.export_scene.gltf(filepath=str(path),export_format='GLB',use_selection=True,
         export_image_format='JPEG',export_jpeg_quality=96 if mira or ezra else 94,export_animation_mode='ACTIVE_ACTIONS',
         export_vertex_color='ACTIVE',export_all_vertex_colors=False,export_texcoords=name!='Kai',
         export_frame_range=True,export_frame_step=1,export_animations=True,
         export_skins=True,export_def_bones=True)
    assert 'FINISHED' in result
    if name=='Kai':
        model.data=original
        bpy.data.meshes.remove(game)
    else:
        bs.inputs['Emission Strength'].default_value=.32
    sc.frame_set(1)
sc.view_settings.view_transform='Standard'
sc.render.engine='CYCLES';sc.cycles.samples=8;sc.cycles.max_bounces=1
sc.cycles.use_denoising=True
sc.render.resolution_percentage=100
sc.render.image_settings.file_format='PNG'
sc.world=bpy.data.worlds.new('Softbox');sc.world.color=(.27,.27,.27)
sc.render.film_transparent=True
def new(o):sc.collection.objects.link(o);return o
def area(n,x,y,z,power):
    light=bpy.data.lights.new(n,'AREA');light.energy=power;light.size=3
    o=new(bpy.data.objects.new(n,light));o.location=(x,y,z)
    o.rotation_euler=(V((0,0,1.2))-o.location).to_track_quat('-Z','Y').to_euler()
area('Key',-2,-4,5,216 if name=='Kai' else 167)
area('Edge',2,1.6,3,305)
area('Fill',1.9,-4,1.6,76)
sc.view_settings.exposure=.17 if yuna or rex else .22 if mira or ezra else .31
cam=new(bpy.data.objects.new('Portrait',bpy.data.cameras.new('Portrait')))
sc.camera=cam;cam.data.type='ORTHO'
def render(path,x,y,w,h,px,rot=0):
    cam.location=xyz(x+3000*sin(rot),y,3000*cos(rot))
    cam.rotation_euler=(pi/2,0,rot)
    cam.data.ortho_scale=max(w,h)*S
    sc.render.resolution_x=px;sc.render.resolution_y=round(px*h/w)
    sc.render.filepath=str(path)
    bpy.ops.render.render(write_still=True)
if 'sheet' in sys.argv:
    copies=[]
    for dx,angle in [(480,-pi/2),(960,pi),(1440,pi/2)]:
        obj=new(bpy.data.objects.new('Profile',model.data));copies.append(obj)
        obj.location.x=dx*S;obj.rotation_euler.z=angle
    render(out/(name+'-views.png'),720,444,1940,894,1940)
    for obj in copies:bpy.data.objects.remove(obj,do_unlink=True)
if 'pose' in sys.argv:
    sc.frame_set(52)
    render(out/(name+'-drive.png'),0,463,810,880,480,.28)
    sc.frame_set(1)
w={'Vikram':230,'MiraClub':204,'Mira':204,'Ezra':192,'Rex':270,'Yuna':184,'Kai':193}[name]
render(out/(name+'.png'),0,w*.49,w,w,384,.055)
if 'export' in sys.argv:
    shutil.copyfile(out/(name+'.png'),web/(name.lower()+'.png'))
    sc.render.filepath='//'+name+'-render.png'
    for area in bpy.context.screen.areas:
        if area.type=='VIEW_3D':
            space=area.spaces.active
            space.overlay.show_overlays=False
            space.shading.type='SOLID';space.shading.color_type='VERTEX' if name=='Kai' else 'TEXTURE'
            space.region_3d.view_rotation=Quaternion((1,0,0),pi/2)
            space.region_3d.view_location=(0,0,.9);space.region_3d.view_distance=2.6
            space.region_3d.view_perspective='ORTHO'
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(out/(name+'.blend')),compress=True)

# The portrait uses the same blade and hand as first person. Keep the open
# reference hand in the editable model, hiding it just for the card.
sc.frame_set(21)
# Freeze only the portrait pass so Cycles does not resample the drive action.
rig.animation_data_clear()
grip_group=model.vertex_groups.new(name='Open right hand')
ids={g.index for g in model.vertex_groups if g.name.startswith(('Hand.R','Thumb.R','Index.R','Middle.R','Ring.R','Little.R'))}
grip_group.add([v.index for v in mesh.vertices if v.groups and all(g.group in ids for g in v.groups)],1,'REPLACE')
mask=model.modifiers.new('Replace reference hand','MASK')
mask.vertex_group=grip_group.name
mask.invert_vertex_group=True
with bpy.data.libraries.load(str(root/'RallyLab-Precision.blend')) as (lib,loaded):
    loaded.objects=['Player '+n for n in ['Grip','Blade','FH','BH']]
def srgb(h):
    return tuple(((int(h[i:i+2],16)/255+.055)/1.055)**2.4 for i in (0,2,4))
tones={'Vikram':'CD7841','MiraClub':'B66940','Kai':'DE8E4A','Mira':'B66940','Ezra':'73432D','Yuna':'F8BE92','Rex':'F09F61'}
fore=rig.pose.bones['Forearm.R']
fore.matrix=Matrix.LocRotScale(fore.head,Quaternion((0,0,1),.17 if vik else .56 if mira or ezra else .47)@Quaternion((1,0,0),-.05 if mira or ezra or vik else -.14)@fore.matrix.to_quaternion(),V((1,1,1)))
bpy.context.view_layer.update()
wrist=rig.matrix_world@rig.pose.bones['Hand.R'].head
# Positive local Y points along the long axis of the blade toward the tip.
angle=.8 if mira or ezra else .75 if rex else .66
q=Quaternion((0,0,1),-.27)@Quaternion((0,-1,0),-angle)@Quaternion((0,0,1),pi+.75)
anchor=V((.033,-.024,-.153))
for obj in loaded.objects:
    new(obj)
    obj.parent=None
    obj.rotation_mode='QUATERNION'
    obj.rotation_quaternion=q
    obj.location=wrist-q@anchor
    obj.scale=(1,1,1)
    for slot in obj.material_slots:
        m=slot.material
        bs=next(node for node in m.node_tree.nodes if node.type=='BSDF_PRINCIPLED')
        if m.name.startswith(('PlayerSkin','Nail')):
            skin=V(srgb(tones[name]))
            if m.name.startswith('Nail'):skin=skin.lerp(V((1,.66,.49)),.15)
            # Match the contact shading baked into the browser asset.
            tree=m.node_tree
            col=tree.nodes.new('ShaderNodeVertexColor')
            col.layer_name='Contact'
            mult=tree.nodes.new('ShaderNodeMixRGB')
            mult.blend_type='MULTIPLY'
            mult.inputs[0].default_value=1
            mult.inputs[1].default_value=(*skin,1)
            tree.links.new(col.outputs[0],mult.inputs[2])
            tree.links.new(mult.outputs[0],bs.inputs['Base Color'])
            tree.links.new(mult.outputs[0],bs.inputs['Emission Color'])
            bs.inputs['Emission Strength'].default_value=.25
        if m.name.startswith(('Forehand','Backhand')):
            near=obj.name.endswith('FH')
            dark=near==(mira or rex or vik)
            bs.inputs['Base Color'].default_value=(*srgb('211F23' if dark else 'C2241A'),1)
# A three-quarter crop with the gaze held toward the camera.
head=rig.pose.bones['Head']
head.matrix=Matrix.LocRotScale(head.head, Quaternion((0,0,1),-.16)@head.matrix.to_quaternion(),V((1,1,1)))
bpy.context.view_layer.update()
sc.render.image_settings.file_format='WEBP'
sc.render.image_settings.color_mode='RGBA'
sc.render.image_settings.quality=96
sc.cycles.samples=18
height=415 if vik else 411 if rex else 358 if mira or ezra else 354
render(web/(name.lower()+'.webp'),24,ground-(1.634 if name=='Kai' else 1.68)/S+height/2,height*.64,height,512,-.20)
