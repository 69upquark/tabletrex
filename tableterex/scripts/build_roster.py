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
out=root/'Rally-Roster'/('Mira-Studio' if 'Mira' in sys.argv else 'Sheet-Fit')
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
def features(start, eye, brow, tip):
    # Interpolate the actual cheek and forehead surface at each landmark.
    # The outer loop is buried in the orbit. The rim, sclera and iris rise
    # above the socket with decreasing radii, following the slope of the face.
    rows={}
    for x,y,z in pts[start:]:
        if x>=-.01:
            row=rows.setdefault(y,{})
            row[round(x,3)]=max(row.get(round(x,3),-100),z)
    ys=sorted(rows)
    def depth(x,y):
        return np.interp(y,ys,[np.interp(abs(x),sorted(rows[h]),[rows[h][k] for k in sorted(rows[h])]) for h in ys])
    cx,cy,w,h,slope=eye
    for s in (-1,1):
        def almond(r,d):
            result=[]
            for i in range(12):
                a=i*pi/6
                x=cx+r*w*cos(a)
                y=cy+r*(h*sin(a)*(1-.33*abs(cos(a)))+slope*cos(a))
                result.append((s*x,y,depth(x,y)+d))
            return result
        shell([almond(1.2,-1.25),almond(1.03,.7),almond(.95,.98)],H,'waterline')
        shell([almond(.96,.96),almond(.56,1.7),almond(.30,1.88)],H,'white')
        # Keep the pupil, limbus and catchlight on one convex eye surface.
        def disk(r,d,dx=0,dy=0):
            points=[]
            for i in range(12):
                x=cx-.5+dx+h*r*cos(i*pi/6)
                y=cy-.32+dy+h*r*sin(i*pi/6)
                points.append((s*x,y,depth(x,y)+d))
            return points
        shell([disk(.83,1.21),disk(.76,2.08),disk(.53,2.25)],H,'iris')
        shell([disk(.55,2.26),disk(.5,2.47)],H,'pupil')
        shell([disk(.20,2.48,-s*.24*h,-.26*h),disk(.17,2.59,-s*.24*h,-.26*h)],H,'glint')
        tube([(s*x,y,depth(x,y)+.75,r,r*.65+.75) for x,y,r in brow],H,'brow',6)
        wing=2.6 if yuna or mira else .4
        tube([(s*x,y,depth(x,y)+1.54,r,r) for x,y,r in [
            (cx-w,cy-slope,.27),(cx-.45*w,cy-h*.79-.4*slope,.77),
            (cx+.28*w,cy-h+.24*slope,1.04),(cx+.87*w,cy+slope-h*.38,.95),
            (cx+w+wing,cy+slope-wing*.75,.12)]],H,'lid',5)
    if not rex:
        # Raised vermilion border with a recessed mouth seam.
        my,mw,smile=(116,14,-1) if vik else (111,10,0) if yuna else (134,16,3) if mira else (115,10,-.5)
        for s in (-1,1):
            tube([(s*x*mw,my+offset-smile*x*x,depth(x*mw,my)+.8,r,r*1.45)
                  for x,offset,r in [(0,0,1),(.32,-.4,1.18),(.7,0,.78),(1,0,.26)]],H,'lip',5)
    # A paired nose ring creates the bridge, tip and undercut in profile.
    y,w,d=tip
    z=depth(0,y)
    loft([(cy+1,0,w*.31,depth(0,cy),2),(y-5,0,w*.65,z-3,d*.75),
          (y,0,w,z-1,d),(y+3,0,w*.66,z-3,d*.62),(y+4,0,w*.21,z-6,2)],H,'nose',8)

def mira_frames():
    # Closed acetate rims. Lift the outer corner and wrap the brow line back
    # towards the hinges, leaving the eyes unobscured at match distance.
    outline=[(3.7,104.4,1.13),(5.6,100.6,1.52),(11,98.5,1.56),
             (20,97.2,1.55),(30,96.8,1.55),(36.8,97.3,1.82),
             (36.1,102,1.32),(34.4,110,1.05),(32.3,114.2,.98),
             (28,116.6,.92),(20,117.7,.94),(13,117,.96),
             (8.5,114.9,.96),(5.8,111.5,1.04)]
    for s in (-1,1):
        start=len(pts)
        for j,(x,y,r) in enumerate(outline):
            before,after=outline[j-1],outline[(j+1)%len(outline)]
            dx,dy=after[0]-before[0],after[1]-before[1]
            scale=r/math.hypot(dx,dy)
            z=56.7-.0068*x*x
            for side,d in [(-1,-1.1),(-1,1),(0,1.55),(1,1),(1,-1.1)]:
                pts.append((s*(x-side*dy*scale),y+side*dx*scale,z+d))
                weights.append(H)
        for i in range(len(outline)):
            a=start+i*5
            b=start+(i+1)%len(outline)*5
            for k in range(5):
                q=(k+1)%5
                faces.append([a+k,b+k,b+q,a+q])
                maps.append('polish' if k==2 and i<5 else 'frame')
        # The temples sit behind the rim and follow the ears.
        shell([[(s*(x+dx),y+dy,z) for dx,dy in [(-1,-h),(1,-h),(1,h),(-1,h)]]
               for x,y,z,h in [(36.5,99,49,1.96),(39,98,41,1.86),
                               (40.5,97,14,1.5),(40,98,-2,1.36),(39,108,-13,1)]],H,'frame')
        tube([(s*36.3,99,49.8,.77,.65),(s*37.8,99,49.6,.65,.5)],H,'stud',5)
    tube([(-4.8,103,56.5,1.66,1.4),(0,102.25,57,1.34,1.27),
          (4.8,103,56.5,1.66,1.4)],H,'frame',6)

def mira_upper():
    # Cross sections in sheet coordinates. The changing depth through the brow,
    # eye socket, cheek and mouth also anchors all the facial details.
    rows=[
        (42,18,31,-29),(58,36,49,-43),(74,40,52,-46),(86,39,52,-45),
        (94,38,51,-43),(101,37.7,49,-41),(107,38,49,-39),(113,38.8,51,-36),
        (119,38,51,-31),(122,37,51,-28),(124,36.8,50,-26),
        (127,36,50,-24),(132,33,50,-18),(139,28,48,-9),
        (147,20.5,46,5),(154,11,44,23),(156,5,40,30)]
    def sculpt(j,a,x,y,z):
        # Bias loops towards the centre for a continuous bridge, alae and tip.
        if cos(a)>0:
            t=min(a,2*pi-a)/(pi/2)
            a=math.copysign(t**1.46*pi/2,x)
            x=rows[j][1]*sin(a)
            z=(rows[j][2]+rows[j][3]+(rows[j][2]-rows[j][3])*cos(a))/2
        c=cos(a)
        if c>0:
            d=(rows[j][2]-rows[j][3])*.5
            z+=d*(c**.63-c)
            z+=math.exp(-((abs(x)-19)/11)**2-((y-118)/9)**2)*3.5
            z-=math.exp(-((abs(x)-16)/10)**2-((y-102)/7)**2)*1.2
            bridge=np.interp(y,[94,101,107,113,119,122,124,127],[.2,2.3,5.7,8,10.7,9.7,4.5,0])
            z+=bridge*math.exp(-(x/5.3)**2)
            z+=3.4*math.exp(-((abs(x)-5.65)/2.6)**2-((y-122)/2.55)**2)
            z+=math.exp(-(x/14)**2-((y-130)/12)**2)*2
        return x,y,z
    start=len(pts)
    core(rows,H,'face',32,sculpt)
    section=[pts[i:i+9] for i in range(start,len(pts),32)]
    def depth(x,y):
        a=next(i for i,row in enumerate(rows) if row[0]>=y)
        def surface(k):
            points=section[k]
            return np.interp(abs(x),[p[0] for p in points],[p[2] for p in points])
        u=(y-rows[a-1][0])/(rows[a][0]-rows[a-1][0])
        return surface(a-1)*(1-u)+surface(a)*u
    # Each band has its own colour, sharing the edge loops on both sides.
    def bands(rings,bones,colors):
        n=len(rings[0])
        first=len(maps)
        shell(rings,bones,colors[0])
        for j,color in enumerate(colors):
            maps[first+j*n:first+(j+1)*n]=[color]*n
        maps[-1]=colors[-1]
    for s in (-1,1):
        def eye(r,d,iris=False):
            ring=[]
            for i in range(12):
                t=i*pi/6
                u,v=cos(t),sin(t)
                x=16.8+10.5*r*u
                y=104+r*((3.8 if v>0 else 4.9)*v*(1-.22*abs(u))-.77*u)
                if iris:
                    x=16.25+r*u
                    y=103.6+r*v
                ring.append((s*x,y,depth(x,y)+d))
            return ring
        bands([eye(1.16,-1.4),eye(1.07,.76),eye(.99,1.1),
               eye(3.96,1.82,True),eye(3.5,2.03,True),eye(2.3,2.31,True),
               eye(2.04,2.38,True)],H,
              ['waterline','liner','white','limbus','iris','pupil'])
        x=s*16.25-1.22
        attach(x,102,depth(x,102)+2.49,1.03,1.03,.68,H,'glint',5)
        def arc(points,tag,z):
            tube([(s*x,y,depth(x,y)+z,r,r*.63+.18) for x,y,r in points],H,tag,6)
        arc([(6.35,104.7,.17),(10.4,101.2,.6),(16,99.26,.85),(21,99.5,.96),
             (25,100.8,1.03),(27,102.1,.84),(29,101.3,.16)],'lid',1.37)
        arc([(4.9,93.8,.85),(9,93,1.88),(16,91.9,2.23),(22.5,91.6,1.99),
             (28,92.7,1.18),(32,95.1,.25)],'brow',.76)
        attach(38*s,111,0,6.5,13,9,H,'ear',7)
        attach(39*s,110,6,3.2,7.5,3,H,'concha',5)
        loft([(118,40*s,1.5,6,1.6),(120,40*s,2.2,6,2.2),(123,40*s,.8,6,1),
              (127,40*s,1,6,1),(130,40*s,2.45,6,2.6),(132,40*s,1,6,1)],H,'stud',6)
    mira_frames()
    # Nostrils sit under the tip on the same continuous cheek surface.
    for s in [-1,1]:
        arc([(2.9,123.5,.16),(4.5,123.2,.55),(6,122.8,.16)],'nostrilM',.17)
    lips=[]
    for x in [-19,-16,-12,-8,-4,0,4,8,12,16,19]:
        u=abs(x)/19
        y=132.3-3.55*u*u-.34*x/19
        open_mouth=(1-u**2.55)*4.57
        upper=(1-u*u)*(2.21+.62*math.exp(-((abs(x)-4)/2.5)**2))
        lower=(1-u*u)*3.38
        lips.append([(x,y+dy,depth(x,y+dy)+dz) for dy,dz in [
            (-upper-.45,-.6),(-upper-.31,1.31),(-upper*.48-.22,2.7),(-.29,2.26),
            (.1,2.56),(open_mouth,2.66),(open_mouth+.43,2.37),
            (open_mouth+lower*.55+.43,2.85),(open_mouth+lower+.6,-.48)]])
    shell(lips,H,'lip')
    first=len(maps)-2-(len(lips)-1)*9
    for i in range(len(lips)-1):
        tooth='smile' if i in (0,len(lips)-2) else 'ivory'
        maps[first+i*9:first+(i+1)*9]=['lip','lip','lip','smile',tooth,'smile','rose','rose','lip']
    # A swept side part follows the crown into a low, tucked ponytail.
    # The narrow depression along the part is built into the scalp loops.
    def hairline(j,a,x,y,z):
        c=max(0,cos(a))
        part=math.exp(-((x-16)/4)**2)
        wave=math.exp(-((x+13)/22)**2)
        if j<5:
            y+=part*(3 if j<3 else 1.5)-wave*3
            z+=c*(wave*4.6-part*4)
        elif c>.01:
            y=102-c**.58*(30+3*sin(a)+4*part)
            z=1+56*c**.67
            if j==6:x,z=x*.91,z*.78
        elif j==6:y=103-26*cos(a)
        return x,y,z
    core([(31,10,12,-18),(35,24,33,-36),(43,34,46,-45),(55,41,55,-49),
          (63,43,55,-49),(102,42,47,-45),(129,39,25,-36)],H,'fringe',32,hairline)
    # Swept layers lie flush with the crown on either side of the part.
    tube([(15,50,48,1.3,4),(8,53,50,9,7),(-6,54,52,13,9),
          (-21,56,47,14,11),(-32,63,38,10,9),(-39,73,26,5,6),
          (-40,89,11,1,3)],H,'lock',10)
    tube([(17,48,43,2,3),(25,53,42,7,7),(35,66,32,7,8),
          (40,81,12,4,7),(39,97,1,1.3,3)],H,'fringe',8)
    loft([(94,0,11,-44,11),(116,0,19,-49,19),(137,1,22,-56,23),
          (160,3,19,-64,17),(180,7,16,-69,14),(202,12,11,-69,9),
          (218,19,2,-76,2)],H,'pony',10)
    loft([(100,0,15,-46,12),(104,0,18,-46,16),(110,0,17,-46,15)],H,'tie',8)
    # One continuous surface from neck to hem. The collar and binding are
    # adjacent loops, so the jab and recoil can't peel them away from the kit.
    body=[(114,19,14,-21),(144,19,21,-21),(161,20,22,-22),
          (168,24,25,-25),(169,28,28,-28),(174,43,31,-30),(183,56,35,-35),
          (197,61,46,-39),(212,61,58,-41),(226,66,72,-43),(243,72,86,-44),
          (255,73,90,-44),(266,71,86,-43),(278,65,75,-41),(288,56,61,-38),
          (305,49,53,-36),(322,47,51,-36),(337,51,53,-40),(355,63,58,-48),
          (370,75,62,-57),(375,77,62,-59)]
    rings=[]
    for j,(y,r,f,b) in enumerate(body):
        row=[]
        for i in range(28):
            a=i*pi/14
            c=max(0,cos(a))
            x=r*sin(a)
            h=y+(c**3*[0,0,8,17,22,21,18,11,5][j] if j<9 else 0)
            z=(f+b)/2+(f-b)/2*cos(a)
            if j<9:
                z+=c**3*[0,0,3,9,12,13,12,9,5][j]
            z+=math.exp(-((y-252)/32)**2)*c**1.2*(32*math.sin(a)**2-4*math.exp(-(x/15)**2))
            row.append((x,h,z))
        rings.append(row)
    def suit(j,x,y,z):
        if j<=1:return N
        if j<4:return mix(N,C,[.0,.0,.53,.92][j])
        return skin(y)
    first=len(pts)
    baseface=len(faces)
    bands(rings,suit,['neck']*3+['trim']+['jersey']*15+['binding'])
    # Open a 4x4 patch in each side panel. The two 16-vertex perimeters
    # run from the front of the armhole up and over the shoulder.
    cut=[]
    for sign in (-1,1):
        def index(j,i):return first+j*28+(sign*i)%28
        for j in range(6,10):
            cut.extend(baseface+j*28+min(sign*i,sign*(i+1))%28 for i in range(5,9))
        path=[(8,5),(7,5),(6,5),(6,6),(6,7),(6,8),(6,9),(7,9),
              (8,9),(9,9),(10,9),(10,8),(10,7),(10,6),(10,5),(9,5)]
        rim=[index(j,i) for j,i in path]
        armholes[sign]=rim
        for i,k in enumerate(rim):
            a=pi*i/8
            x=52-3*sin(a)+3*max(0,-sin(a))
            pts[k]=(sign*x,209-29*sin(a),30*cos(a)-1)
            weights[k]=mix(C,'UpperArm.R' if sign<0 else 'UpperArm.L',.09+.06*sin(a))
    for i in sorted(cut,reverse=True):
        del faces[i],maps[i]

def join_sleeve(sign,rows,armweight):
    # Tilt the deltoid loops into the armhole before transitioning down to
    # standard horizontal elbow rings. Share the actual seam vertices.
    last=armholes[sign]
    for j,(h,x,r,z,d) in enumerate(rows):
        ring=[]
        for i in range(16):
            a=i*pi/8
            tilt=[26,17,8][j] if j<3 else 0
            p=(sign*(x+r*sin(a)),h-tilt*sin(a),z+d*cos(a))
            ring.append(len(pts))
            pts.append(p)
            weights.append(armweight(j,*p))
        for i in range(16):
            faces.append([last[i-1],last[i],ring[i],ring[i-1]])
            maps.append('limb')
        last=ring
    faces.append(last)
    maps.append('limb')

armholes={}

def mira_shorts():
    # A single waist divides into two leg openings at a shared gusset.
    waist=[(359,63,53,-47),(376,76,60,-60),(396,90,63,-74),
           (414,100,64,-83),(428,104,64,-86)]
    core(waist,lambda j,x,y,z:mix(P,'Thigh.R' if x<0 else 'Thigh.L',
                                 max(0,(y-394)/105)*abs(x)/105),'waist',24)
    ring=faces.pop()
    # Round the seat through the midpoint of each side. Pull the transition
    # gently towards the thigh to keep the side profile convex in a squat.
    for k in ring:
        x,y,z=pts[k]
        pts[k]=(x,y,z-7*(abs(x)/74)**2*max(0,-z/86))
    maps.pop()
    gusset=[]
    for z in [-42,-8,24]:
        gusset.append(len(pts))
        pts.append((0,464-abs(z)*.24,z))
        weights.append(P)
    for s,side in [(-1,'.R'),(1,'.L')]:
        # The outside uses half the waist, the inside shares the centre seam.
        last=[ring[s*i%24] for i in range(13)]+gusset
        for j,(y,x,w,z,d,k) in enumerate([(445,50,56,-12,77,.42),
                                          (464,53,53,-10,73,.68),
                                          (492,55,50,-5,62,.93),(498,55,50,-5,62,.98)]):
            row=[]
            for i in range(16):
                a=(i-2)*pi/8
                row.append(len(pts))
                inner=max(0,-sin(a))
                h=y-6*max(0,sin(a))**2+[21,12,0,0][j]*inner
                point=(s*(x+w*sin(a)),h,z+d*cos(a))
                if j==0:
                    source=pts[last[i]]
                    point=tuple(.39*u+.61*v for u,v in zip(source,point))
                pts.append(point)
                weights.append(mix(P,'Thigh'+side,k))
            for i in range(16):
                faces.append([last[i-1],last[i],row[i],row[i-1]])
                maps.append('trimM' if j==3 else 'shorts')
            last=row
        faces.append(last)
        maps.append('trimM')

def build():
    if vik:
        start=len(pts)
        core([(19,9,19,-20),(24,23,37,-35),(38,34,51,-46),(55,43,57,-56),
              (68,43,60,-56),(76,42,55,-55),(87,43,57,-50),(97,43,58,-43),
              (109,42,59,-34),(122,40,56,-23),(137,27,53,2),(144,14,45,26)],H,'face',24,
              lambda j,t,x,y,z:(x,y,z+max(0,cos(t))*(.135*x*x/6 if abs(x)<14 else 4)+
                  max(0,1-abs(x)/14)*max(0,1-abs(y-96)/23)*13))
        features(start,(18.6,76,8.95,4.4,-.8),[(6,66,3.5),(16,64,4.4),(26,62,3.8),(35,67,.9)],(95,10,7))
        # Horseshoe hairline, open above the crown and tapered at the temples.
        rings=[]
        for y,w,d,a in [(36,34,40,1.06),(45,44,51,.98),(57,48,58,1.02),
                        (76,46,56,1.12),(92,43,53,1.42),(109,35,41,2.06)]:
            row=[]
            for i in range(21):
                t=a+(2*pi-2*a)*i/20
                row.append((w*sin(t),y-6*max(0,cos(t)),-3+d*cos(t)))
            rings.append(row+[(x*.87,h,z*.83) for x,h,z in row[::-1]])
        shell(rings,H,'silver')
        core([(106,30,39,-24),(145,29,38,-32),(178,30,50,-31),(194,12,65,-24)],N,'neck')
        for s in [-1,1]:
            attach(46*s,95,3,9,19,13,H,'ear')
            attach(48*s,95,13,4,11,3,H,'concha',8)
            tube([(s*x,y,z,w,w*1.12) for x,y,z,w in [(0,105,64,5),(10,104,66,8),
                  (23,111,62,9),(34,114,52,6),(42,111,42,4),(45,105,38,2),(43,99,37,.6)]],H,'silver',8)
            # Turned-down collar leaves the base of the neck exposed.
            tube([(s*x,y,z,4,6) for x,y,z in [(2,191,68),(22,173,64),(38,161,57),(45,150,41),(36,137,-4)]],C,'collar')
        core([(129,42,34,-44),(151,57,47,-53),(176,105,58,-64),(209,110,79,-67),
              (232,104,87,-69),(255,101,90,-70),(268,99,91,-70),(293,96,94,-70),
              (311,95,98,-70),(354,104,112,-72),(380,98,103,-74),(398,105,99,-75),
              (411,107,98,-78)],lambda j,x,y,z:skin(y),'body',28,
            lambda j,t,x,y,z:(x, y+max(0,cos(t))**6*[58,43,24][j] if j<3 else y+7*cos(t)**2 if j==12 else y,z))
        # Raised placket and the two turned-down points of the polo.
        loft([(193,0,9,67,4),(208,0,9,79,4),(226,0,9,85,3)],C,'collar',8)
        for s in [-1,1]:
            loft([(131,35*s,5,-5,7),(151,40*s,15,37,13),(168,38*s,19,53,12),
                  (185,56*s,2,59,2)],C,'collar',8)
    elif name=='Mira':
        mira_upper()
        mira_shorts()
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
            if mira:
                z+=max(0,1-abs(y-126)/22)*max(0,1-abs(x)/16)*5
                if y>120:x*=1-.062*min(1,(y-120)/20)
            if ezra and y>111:x*=1-.08*min(1,(y-111)/21)
            if ezra and y<106:z+=1.25*max(0,1-abs(y-92)/15)*sin(t)**2
            if mira and y>128:z+=max(0,1-abs(y-142)/16)*2*cos(t)
        return x,y,z
    start=len(pts)
    core(rows,H,'face',28,sculpt)
    if yuna:features(start,(17,79,8.8,3.5,-2.05),[(7,71,.8),(14,68.5,1.7),(23,67,1.7),(30,67,.3)],(100,5.8,5))
    if mira:features(start,(17.3,103.5,9.45,4.65,-1.55),[(7,96,1.1),(13,92,2.6),(24,89,2.5),(31,92,.45)],(121,7,6))
    if ezra:features(start,(14,84,7,3.1,-.5),[(5,78,2.3),(13,75,2.9),(22,74,2.5),(26,77,.45)],(102,6,5))
    if rex:features(start,(17.6,107,9.5,5.75,.1),[(7,96,2.9),(11,92,4.8),(24,91,4.6),(32,96,1.4)],(124,11,6))
    for s in [-1,1]:
        if mira or ezra:
            attach(s*[0,38,30,50][idx],[0,112,91,127][idx],0,7,14,9,H,'ear',10)
            attach(s*(39 if mira else 31),111 if mira else 91,6,3.6,8,3,H,'concha',8)
    neck=[21,21,19,34][idx]
    core([(109,neck,16,-20),(142,neck,20,-21),(169,neck+2,24,-23),(186 if ezra else 199,neck+2,29 if ezra else 42,-25)],lambda j,*_: [N,N,mix(N,C,.65),C][j],'neck' if not rex else 'body')
    if yuna:
        core([(12,6,8,-17),(16,22,29,-33),(29,36,45,-43),(45,45,55,-52),(62,49,57,-56),(65,49,58,-57)],H,'bob',24,
             lambda j,t,x,y,z:(x,y-(1.2 if j==5 and cos(t)>.75 else 0),z))
        # A short centre fringe, two pointed locks and the bevel along the bob.
        for sign in [-1,1]:
            for a,b,c in [(6,6,64),(20,8,64)]:
                loft([(32,a*sign,b,43,4),(51,a*sign,b+1,56-a*.29,6),
                      (c,(a-1)*sign,b,61-a*.28,3)],H,'bang',6)
        # Flared bob cut with open face and swept nape.
        rings=[]
        for y,w,d,k in [(42,44,50,.95),(61,49,60,.70),(86,54,61,.61),(108,58,65,.56),(130,49,58,.69)]:
            outer=[];inner=[]
            for i in range(25):
                t=k+(2*pi-2*k)*i/24
                yy=y if y!=130 else 125+16*max(0,cos(t))**2-17*sin(t)**6
                outer.append((w*sin(t),yy,-4+d*cos(t)))
                inner.append(((w-8)*sin(t),yy-1,-4+(d-9)*cos(t)))
            rings.append(outer+inner[::-1])
        shell(rings,H,'bob')
    if mira:
        # Dark, swept forelock with an asymmetric part, wrapped over the forehead.
        loft([(46,0,9,29,8),(52,0,24,35,13),(61,-5,32,41,15),
              (71,-9,31,46,14),(77,-16,21,49,10),(81,-29,7,46,6)],
             H,'lock',14,lambda j,a,x,y,z:(x,y-(x+13)*.43,z-abs(x)*.22))
        core([(34,8,8,-15),(40,26,28,-31),(51,37,41,-39),(64,45,53,-43),(71,46,51,-42),(105,40,44,-39),(132,27,2,-29)],H,'fringe',24,
             lambda j,a,x,y,z:(x,y-(max(0,cos(a))**2*(30+13*sin(a)) if j==5 else 6*sin(a)*max(0,cos(a)) if j==4 else 0),z+max(0,cos(a))*(3 if j==4 else 0)))
        # Shape the crown and the tapered end independently.
        loft([(11,0,4,-48,4),(15,0,17,-49,15),(28,0,29,-52,24),(48,0,34,-61,27),
              (70,0,33,-71,26),(91,1,29,-76,20),(115,2,21,-69,17),
              (135,4,12,-62,11),(156,8,1,-70,1)],H,'pony',14)
        loft([(31,0,12,-25,10),(34,0,17,-25,15),(43,0,18,-25,16)],H,'tie')
        for sign in [-1,1]:
            tube([(sign*34,77,20,6,9),(sign*38,94,14,6,7),(sign*36,112,12,3,4),
                  (sign*36,128,10,1,1)],H,(250,53),7)
    if ezra:
        core([(14,16,16,-23),(20,34,32,-31),(37,41,41,-41),(53,35,40,-40),(70,31,36,-36)],H,'coil')
        for j in range(12):
            a=j*pi/6
            attach(28*sin(a),26+3*cos(3*a),29*cos(a),14,15,14,H,'coil',7)
        for j in range(5):attach((j-2)*10,17+abs(j-2)*2,4,12,10,14,H,'coil',6)
        core([(43,36,47,-43),(45,37,48,-45),(59,35,47,-43),(63,34,46,-42)],H,'band',20,lambda j,t,x,y,z:(x,y+6*(1-cos(t))+sin(t)**2,z))
        # Continuous hairline under the band and a tapered chin.
        core([(49,34,40,-38),(66,32,36,-38),(81,30,18,-34),(96,25,5,-29),(113,20,-4,-24)],H,'coil',16)
        loft([(127,0,6,40,3),(132,0,13,38,7),(138,0,11,36,8),(141,0,5,35,4)],H,'goatee',12)
    if rex:
        # Hollow hood, raised muzzle, eyes, teeth and spine.
        rings=[]
        for y,w,f,b,opening in [(21,14,31,-34,.4),(32,56,66,-54,.78),(56,69,81,-70,.92),(78,74,86,-79,.97),(101,80,72,-80,.86),(127,77,64,-76,.85),(148,81,68,-72,.87),(173,70,62,-67,.75),(194,59,63,-58,.55),(218,23,55,-43,.22)]:
            outer=[];inner=[]
            for i in range(19):
                t=opening+(2*pi-2*opening)*i/18
                x=w*sin(t);z=(f+b)/2+(f-b)/2*cos(t)
                outer.append((x,y,z));inner.append((x*.89,y+1,z*.87))
            rings.append(outer+inner[::-1])
        shell(rings,H,'hood')
        core([(22,18,62,-18),(32,42,84,-18),(49,55,100,0),(61,64,107,19),(76,66,106,28),(91,55,101,44)],H,'snout',24,
            lambda j,t,x,y,z:(x,y-(max(0,j-2)*8*cos(t)**2),z))
        for s in (-1,1):
            attach(60*s,52,42,13,16,18,H,'spike')
            attach(65*s,52,58,2.8,11,4,H,'pupil',8)
            attach(23*s,36,83,7,5,5,H,'nostril',8)
        for x in range(-3,4):
            w=11-abs(x);y=60+1.72*x*x;z=108-2.6*x*x
            loft([(y,x*17,w,z,6),(y+6,x*17,w*.8,z,6),(y+21-abs(x),x*17,1,z,1)],H,'tooth',6)
        # Thick folded binding around the open hood.
        for sign in [-1,1]:
            tube([(sign*x,y,z,r,r) for x,y,z,r in [(50,77,52,8),(57,103,46,8),(56,126,44,8),
                  (60,147,45,9),(48,172,45,8),(31,194,51,6),(6,216,53,3)]],H,'binding',7)
        for i,(y,z,r) in enumerate([(3,-10,14),(47,-70,22),(104,-78,26),(155,-65,18),(218,-76,24),(282,-67,23),(342,-66,20),(404,-108,18),(446,-128,17),(484,-151,14),(515,-168,11)]):
            bone=H if i<4 else skin(y)
            loft([(y-5 if i else 3,0,1,z-r*.72,1),(y+14,0,r*.76,z-r*.33,r*.95),
                  (y+23,0,r*.85,z-r*.16,r*.84),(y+27,0,r*.5,z,r*.5)],bone,'spike',6)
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
            x*=1-.15*scoop*sin(t)**4
            if j<2:
                y+=max(0,cos(t))**8*([31,19][j] if mira else [32,22][j])
                z+=max(0,cos(t))**6*([22,11][j] if mira else [14,8][j])
        return x,y,z
    core(torso,lambda j,x,y,z:skin(y),'body',24,uniform)
    if mira or ezra:
        # Follow the V-neck down the chest, including the bevel on the binding.
        edge=[(28,173,3),(23,181,18),(14,190,35),(0,200,47)] if mira else [
              (27,155,1),(22,165,15),(13,175,24),(0,184,30)]
        for sign in [-1,1]:
            tube([(sign*x,y,z,3.8,3.4) for x,y,z in edge],C,'trim',8)
        for sign in [-1,1]:
            edge=[(48,184,16),(49,195,24),(50,208,31),(54,222,39),(60,239,39),(63,254,28)] if mira else [
                 (50,170,6),(49,180,16),(47,192,22),(47,209,24),(49,226,22),(51,239,14)]
            tube([(x*sign,y,z,2.3,2.3) for x,y,z in edge],C,'trim',7)
    if yuna:
        core([(136,24,26,-24),(139,25,27,-25),(141,25,27,-25)],C,'gold',24)
        tube([(0,153,31,1.2,1.2),(0,175,40,1.2,1.2),(0,203,57,1.2,1.2)],C,'zip',6)
        attach(0,173,41,3,6,3,C,'zip',8)
        for sign in [-1,1]:
            tube([(sign*x,y,z,3,3) for x,y,z in [(26,155,0),(50,164,-7),(74,169,-12),
                 (91,172,-14),(99,184,-18),(106,217,-17)]],
                 lambda j,*_:mix(C,'UpperArm.R' if sign<0 else 'UpperArm.L',[0,0,0,.32,.64,.98][j]),'gold',6)
        def pleat(j,t,x,y,z):
            a=[0,.98,.92,1][round(t*24/pi)%4] if j>0 else 1
            k=1 if a==1 else .93 if a==0 else a
            return x*k,y-(12*sin(t)**2 if j>=3 else 0),z*k
        # The hem turns back up into a lining. A filled end cap would span
        # both moving thighs and crease across the middle on wide drives.
        rings=[]
        for j,(y,r,f,b) in enumerate([(359,61,54,-39),(389,69,61,-44),(438,92,78,-61),
                                      (479,103,96,-70),(477,100,92,-67),(437,87,74,-58)]):
            rings.append([pleat(j,t,r*sin(t),y,(f+b)/2+(f-b)*cos(t)/2) for t in (i*pi/24 for i in range(48))])
        def skirt_weight(j,x,y,z):
            t=min(1,abs(x)/68)
            weight=[0,.04,.46,.73,.73,.46][j] * (1 if z>=0 else .71+.29*t)
            # Both thighs lift the centre front together on a split step.
            left=.5+.5*math.copysign(t,x)
            return {P:1-weight,'Thigh.L':left*weight,'Thigh.R':(1-left)*weight}
        shell(rings,skirt_weight,'skirt',False)
def limbs():
    for sign,side in [(-1,'.R'),(1,'.L')]:
        U='UpperArm'+side;F='Forearm'+side;D='Hand'+side
        T='Thigh'+side;L='Shin'+side;A='Foot'+side
        def limb(rows,bone,proj='limb',n=12):
            def fit(j,t,x,y,z):
                if proj=='sleeve':
                    # Follow the outward slope of the arm, including the rolled cuff.
                    y-=(x*sign-rows[j][1])*.49*min(1,j/3)
                if proj=='shorts' and j==len(rows)-1:
                    y-=9*max(0,sign*sin(t))**2
                return x,y,z
            loft([(y,x*sign,r,z,d) for y,x,r,z,d in rows],bone,proj,n,fit)
        shoulder=[
         [(169,62,9,-12,12),(181,73,17,-14,20),(195,79,20,-18,26),(226,86,20,-17,28),(230,87,22,-16,31),(242,92,21,-16,29)],
         [(183,50,7,1,14),(190,60,17,1,24),(207,67,23,-1,32),(221,71,22,-7,31),(236,74,20,-12,28)],
         [(171,51,9,-3,12),(182,60,17,-3,22),(197,67,21,-5,29),(211,71,20,-12,27),(229,73,17,-11,25)],
         [(202,88,17,-13,19),(220,100,31,-17,34),(251,114,39,-22,43),(278,121,36,-25,46)]][idx]
        armrows=[
         [(237,91,17,-15,24),(278,102,18,-21,19),(300,111,15,-24,18),(317,120,21,-21,20),(333,127,20,-22,19),(366,144,15,-11,17),(406,169,10,-4,13)],
         [(244,77,18,-15,23),(283,95,17,-18,20),(308,103,15,-19,17),(331,115,22,-15,23),(350,124,21,-9,21),(386,142,16,-3,17),(428,159,10,0,15)],
         [(241,75,16,-13,19),(273,84,14,-17,16),(300,96,13,-20,15),(317,104,19,-20,20),(341,117,20,-18,18),(378,130,12,-10,15),(426,150,10,-6,13)],
         [(288,125,37,-22,45),(309,132,38,-21,44),(331,142,35,-20,39),(355,155,39,-15,43),(381,168,39,-11,40),(412,184,32,-7,33),(427,193,24,-4,27),(444,193,21,-4,26)]][idx]
        if vik:
            shoulder=[(174,95,12,0,15),(191,109,25,-8,33),(214,116,30,-13,41),
                      (248,127,32,-15,43),(251,128,35,-16,45),(276,136,34,-17,44)]
            armrows=[(246,130,27,-16,35),(276,138,26,-17,31),(296,146,25,-17,29),
                     (317,158,32,-14,34),(348,175,31,-11,32),(384,193,21,-6,23),(414,205,16,-4,18)]
            limb(shoulder,lambda j,*_:mix(C,U,min(1,j*.34)),'sleeve',16)
        elif not yuna:
            armrows=shoulder+armrows
        else:
            limb(shoulder,lambda j,*_:mix(C,U,min(1,j*.32)),'sleeve',16)
        if name=='Mira':
            armrows[:6]=[(210,61,4,-1,31),(217,70,14,-4,30),(230,74,19,-8,27),(247,79,19,-12,24)]
        def armweight(j,x,y,z):
            if name=='Mira' and y<244:
                k=[.29,.59,.84][j]+(abs(x)-67)*.005 if j<3 else 1
                return mix(C,U,max(0,min(1,k)))
            if vik and y<270:return U
            if y<220:
                # Inner deltoid follows the clavicle, outer cap follows the
                # upper arm. Smoother roll when the paddle crosses the body.
                k=(y-171)/50
                if mira or ezra:k+=(abs(x)-66)*.008
                if rex:k=(y-201)/39
                return mix(C,U,max(0,min(1,k)))
            if rex and y<240:return mix(C,U,(y-201)/39)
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
        if name=='Mira':join_sleeve(sign,armrows,armweight)
        else:limb(armrows,armweight)
        x,y=armrows[-1][:2][::-1]
        k=[.89,.95,.89,1.2][idx]
        # Place the digit roots at the existing hand rig then blend to the sheet contours.
        def finger(data,bone):
            tube([(sign*(x+a*k),y+b*k,-4+z*k,w*k,d*k) for a,b,z,w,d in data],bone,'hand',5 if name=='Mira' else 6)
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
         [(417,41,27,0,35),(477,49,32,0,39),(523,55,29,1,37),(566,60,22,2,29),(589,63,21,1,28),(609,69,21,-2,27),(645,74,26,-8,30),(649,74,27,-8,31),(664,76,27,-9,32),(674,77,26,-10,31),(735,83,17,-12,23),(803,86,13,-12,17)],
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
                  (720,88,32,-10,36),(722,88,34,-10,38),(735,89,32,-10,35),(745,89,30,-10,33),(755,90,28,-11,32),
                  (767,90,25,-11,30),(814,92,21,-11,26)]
            limb([(399,47,47,3,50),(423,51,52,3,63),(467,59,60,0,78),(556,68,58,0,64)],leg,'shorts',16)
        if yuna:
            limb([(366,29,29,2,37),(398,33,34,2,43),(428,40,36,1,44),
                  (464,46,34,0,42)],leg,'undershorts',12)
        limb(legs,leg,'leg',12 if name=='Mira' else 14)
        if orange or ezra:
            shorts=[(373,26,25,5,28),(397,30,32,3,46),(427,33,34,0,55),(450,35,35,0,53),(521,44,35,0,46)] if ezra else [(370,31,30,6,32),(400,39,45,3,50),(432,47,50,-1,62),(452,50,50,2,63),(500,53,48,3,60)]
            limb(shorts,lambda j,x,y,z:mix(P,T,[0,.18,.36,.64,.96][j]),'shorts',16)
        # Layered soles and a broader toe box.
        foot=92 if vik else [86,80,73,95][idx]
        forshoe=[(ground-72,16,14,-16),(ground-62,22,29,-29),(ground-44,25,58,-34),(ground-26,31,89,-39),(ground-17,32,95,-40),(ground-11,33,96,-42),(ground-4,32,95,-41),(ground,29,91,-39)]
        if rex:forshoe=[(782,25,27,-27),(793,35,34,-39),(808,43,66,-61),(827,50,88,-65),(844,52,99,-65),(859,52,99,-65),(865,47,94,-61)]
        limb([(yy,foot+(j*1.35),w,(f+b)/2,(f-b)/2) for j,(yy,w,f,b) in enumerate(forshoe)],A,'shoe',12 if name=='Mira' else 16)
        if not rex:
            # Three raised lace rows over the tongue, separate from the side panels.
            colour='lace'
            for row in range(3):
                y=ground-54+row*7
                z=43+row*12
                tube([(sign*(foot+3+u*14),y+abs(u)*2,z+3-abs(u)*7,1.9,1.9)
                      for u in (-1,0,1)],A,colour,5 if name=='Mira' else 6)
        if rex:
            for k in [-1,0,1]:
                tube([(sign*(105+k*31),832,73-abs(k)*16,12,13),(sign*(105+k*31),836,90-abs(k)*14,9,10),(sign*(105+k*31),850,102-abs(k)*10,1,1)],A,'tooth',7)

if name!='Kai':
    elbows={'Yuna':(111,300,-24),'Mira':(103,308,-19),'Ezra':(96,300,-20),
            'Vikram':(146,296,-17),'Rex':(142,331,-20),'MiraClub':(103,308,-19)}
    files['Vikram']=('Vikram*character sheet.png',271,1101,671,1525,874)
    files['MiraClub']=files['Mira']
    idx=1 if orange else 3 if vik else list(files).index(name)
    pattern,front,back,left,right,ground=files[name]
    build()
    if name=='Mira':
        assert len(maps)==len(faces) and len(weights)==len(pts)
        # Drop the interior vertices of the two cutouts before skinning.
        used=sorted({i for f in faces for i in f})
        remap={old:new for new,old in enumerate(used)}
        pts=[pts[i] for i in used]
        weights=[weights[i] for i in used]
        faces=[[remap[i] for i in f] for f in faces]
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
    if name=='Mira':
        # Jersey print follows the skinned front and rear panels. Leave the
        # margin white for vertex-painted surfaces and their mip levels.
        im=bpy.data.images.new('Mira jersey',width=512,height=512,alpha=False)
        v,u=np.mgrid[0:512,0:512]
        x=(u-256)/2.5
        y=400-v*.5
        stripe=y+.78*x-236
        edge=abs(x)-np.interp(y,[165,210,265,315,375],[34,48,57,36,54])
        color=np.where(abs(stripe)<17,0xff7059,0x109694)
        color=np.where((stripe>20)&(stripe<22),0xffc396,color)
        color=np.where(edge>0,0x1c2331,np.where(edge>-2,0x65e6d6,color))
        color=np.where(abs(x)>85,0xffffff,color)
        rgba=np.ones((512,512,4),dtype=np.float32)
        for i,shift in enumerate((16,8,0)):
            rgba[:,:,i]=((color>>shift)&255)/255
        # Fine jacquard and tone-on-tone pinstripes, baked into the same sampler.
        weave=1+.017*np.cos(u*pi/2)*np.sin(v*pi/2)+.015*np.sin(stripe*.96)
        rgba[:,:,:3]*=np.where(abs(x)>85,1,weave)[:,:,None]
        # Use the right margin of the same material for swept strands. The
        # highlight follows the side part across the forehead and temples.
        hx=(v[:,462:]-256)/4.8
        hy=30+(u[:,462:]-466)*1.55
        part=14+.16*(68-hy)
        strand=hy-.012*(hx+9)**2+.22*(hx+9)
        strand=np.where(hx>part,hy-.62*(hx-part),strand)
        silk=.74+.075*np.sin(1.56*strand)+.049*np.sin(2.49*strand+.04*hx)
        silk+=.16*np.exp(-((hx+19)/9)**2)
        silk+=.12*np.exp(-((strand-57)/4)**2)
        silk-=.29*np.exp(-((hx-part)/1.35)**2)
        rgba[:,462:,:3]=np.clip(silk,.28,1)[:,:,None]
        im.pixels.foreach_set(rgba.ravel())
        im.update()
    else:
        # Other kits reference their original turnaround.
        im=bpy.data.images.load(str(next((Path.home()/'Downloads').glob(pattern))))
        assert tuple(im.size)==(1774,887), 'Expected the original four-view sheet'
    im.pack()
    mesh=bpy.data.meshes.new(name+' • uniform')
    mesh.from_pydata([xyz(*p) for p in pts],[],faces)
    mesh.update()
    assert not mesh.validate(verbose=True), 'Invalid geometry in '+name
    model=bpy.data.objects.new(name,mesh);sc.collection.objects.link(model);model.parent=rig
    groups={b.name:model.vertex_groups.new(name=b.name) for b in rig.data.bones}
    for i,w in enumerate(weights):
        for b,k in (w if isinstance(w,dict) else {w:1}).items():
            if k>0:groups[b].add([i],k,'REPLACE')
    mod=model.modifiers.new('Drive','ARMATURE');mod.object=rig
    # Keep the atlas exactly as supplied. Fit the UVs to each mesh section.
    uv=mesh.uv_layers.new(name='Turnaround')
    # Use uninterrupted UVs on printed panels. On narrow geometry use a
    # painted corner colour over the white margin of the same texture, so a
    # moving elbow or a distant mip never picks up part of another silhouette.
    base='D88147' if vik else ['FFC49A','C67645','77472F','FFA966'][idx]
    palette={
        'waterline':'AA542F' if vik or rex else 'C38A70' if yuna else '713326' if mira else '482624',
        'lip':'7D3023' if mira else 'A55D50' if yuna else '7F3D24' if vik else '361D16',
        'nose':base,'glint':'FFFFFF','iris':'673D27' if not yuna else '39202C',
        'white':'FFF5E6','lid':'23151A' if not rex else '753018',
        'brow':'7B3012' if rex else '342018' if vik else '1E151B',
        'undershorts':'1D2443','ear':base,'concha':'A7582D' if vik else '883F24' if mira else '472515',
        'silver':'C7C2BD','collar':'FFEBCA','bang':'51213E','trim':'2F2F36' if mira else '19191B',
        'tie':'00998C','spike':'FF8700','pupil':'1A100C','nostril':'00302E','tooth':'FFF0C9',
        'binding':'006059','gold':'FFCE00','zip':'C2CEDB','goatee':'181619',
        'pony':'582427','fringe':'512223','lock':'662D30','coil':'19181A',
        'band':'79F6AF','bob':'481D38','snout':'07766B','hood':'086B62',
        'lace':'096461' if vik else '19191B' if ezra else 'FFF6E8',
    }
    if name=='Mira':
        base='F5B58D'
        palette.update(trimM='10182A',ear=base,concha='DB795F',nose=base,nostrilM='AD5543',stud='FFCB66',
                       waterline='BD6050',liner='803F35',lip='E05862',rose='FF7784',smile='9B3B46',ivory='FFFBF1',
                       frame='17151F',polish='3C3944',brow='2C2025',iris='73412C',limbus='3E211F',pupil='211521',
                       fringe='312932',lock='463338',pony='24191E',
                       tie='1EC5B4',trim='182133',binding='0A615F',waist='202335')
    def surface(mode,center,normal):
        X,Y,Z=center
        nx,nz,ny=normal
        if name=='Mira':
            if mode=='face':return base
            if mode=='shorts':
                if abs(X)>92 and 17<Z<41:return '19B4AB'
                return '202335'
            if mode=='leg':return '171B2B'
            if mode=='shoe':
                if Y>ground-12:return 'FFF4DF'
                return 'FF6850' if abs(nx)>.57 and ground-42<Y<ground-27 else '0C8182'
        if mode=='face':
            # Place the UV boundary behind the cheekbone, outside the eye
            # and mouth regions. Keep the forehead continuous over the skull.
            if vik:return base
            if rex:
                if Y<117:return 'A64D17' if abs(X)>40 else 'FFB579'
                if Z<10:return '9F430F'
                return None
            if yuna and Y<60:return '481D38'
            if mira and Y<74:return '552325'
            if mira and (Y<116 or abs(X)>19 or Z<32):return base if Z>0 or Y>118 else '542323'
            if yuna and (Y<105 or abs(X)>15 or Z<34):return base
            if ezra and (Y<104 or abs(X)>15 or Z<22):return base if Z>0 or Y>100 else '271C19'
            if Z<0:
                return base
            return None
        if mode=='neck':return base
        if mode=='hand':return base
        if mode=='limb':
            if rex:return '007068' if Y<427 else '00554F'
            return base
        if mode=='leg':
            if rex:return '006860' if Y<763 else '00594F'
            if ezra or mira:return '27272C' if ezra else '303035'
            if yuna and Y>649:return 'ECE8E8' if Y>664 else 'F9F6F5'
            if vik and Y>720:
                return '176762' if 735<Y<745 else 'B95225' if 755<Y<767 else 'F5DEBB'
            return base
        if mode=='sleeve':
            if vik:return 'F8E1BF' if Y<251 else 'FFEAC7'
            return '0E4BB5' if Y<230 else '0B409F'
        if mode=='shorts':
            if vik:return '146361'
            if mira and abs(X)>84 and abs(nx)>.58 and Y>400 and 20<Z<43:return '158782'
            return '303035' if mira else '29292D'
        if mode=='skirt':return '242C4E' if abs(nx)<.91 else '192039'
        if mode=='body':
            if vik and Y<185:return 'FDE6C5'
            if mira and Y<200 and abs(X)<18 and Z>0:return base
            if orange:return 'E65B17'
            if rex and (Z<0 or Y<190 or abs(nx)>.91):return '00685F'
            if (mira or ezra) and abs(nx)>.93:return '28272C'
            if yuna and (abs(nx)>.90 or (abs(X)>49 and Y<181)):return '0C45AB'
            return None
        if mode=='shoe':
            if rex:return 'F87D06' if Y>=844 else '006760'
            if Y>ground-12:return '14625D' if vik else '74F3A8' if ezra else 'F6EFE5'
            if abs(nx)>.48 and Y>ground-55:return None
            return 'FBE7C8' if vik else '0E55CB' if yuna else '222327' if ezra else '057671'
        if mode=='tail':return 'F4D69A' if ny<-.39 else '00635D'
        if mode==(250,53):return '572122'
        return palette.get(mode)

    def project(p,mode,center):
        x,y,z=p
        X,Y,Z=center
        if mode=='face':
            if rex:
                # Project only the beard and cheek freckles. The eye sockets
                # and brows have their own geometry above this cheek loop.
                y=max(117,y)
                width=np.interp(y,[70,95,130,162,176,188,199],[24,40,48,54,43,27,4])
            elif yuna:
                width=np.interp(y,[66,81,105,120,130],[26,30,28,18,5])
            elif mira:
                width=np.interp(y,[79,94,108,122,138,146,155],[26,32,33,33,30,20,4])
            else:
                width=np.interp(y,[66,81,95,105,117,130,139],[23,26,25,23,20,14,6])
                y=max(67,y)
            return front+min(width,max(-width,x)),y
        if mode=='body':
            if vik:return (front+.87*x if Z>=0 else back-.87*x),np.clip(y,192,401)
            if rex:
                lim=np.interp(y,[190,218,250,310,360,415,480,508],[24,67,83,81,73,78,70,6])
                return front+np.clip(x,-lim,lim),np.clip(y,203,500)
            if yuna:
                lim=np.interp(y,[138,155,172,218,257,300,319,367],[20,25,65,60,51,43,44,61])
                y=np.clip(y,145,363)
            if mira:
                lim=np.interp(y,[169,185,205,226,247,289,320,375],[22,45,53,61,65,51,44,63])
                y=np.clip(y,180,371)
            if ezra:
                lim=np.interp(y,[152,164,177,226,259,300,337,384],[21,42,57,53,48,43,45,53])
                y=np.clip(y,160,380)
            u=np.clip(x,-lim,lim)
            return (front+u,y) if Z>=0 else (back-u,y)
        if mode=='shoe':
            # Profile origin at the ankle, not halfway down the foot.
            ankle=673 if vik else 693 if yuna else 667 if mira else 679
            return ankle-.9*z,np.clip(y,ground-43,ground-10)
        raise ValueError(mode)

    # Resolve winding before choosing the projection plane. Keep per-polygon material tags.
    tag=mesh.attributes.new(name='section',type='INT',domain='FACE')
    tag.data.foreach_set('value',np.arange(len(maps),dtype=np.int32))
    bm=bmesh.new();bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    # The two boundaries on the double-sided pleated skirt are intentional.
    assert sum(e.is_boundary for e in bm.edges)==(96 if yuna else 0)
    assert all(e.is_manifold or e.is_boundary for e in bm.edges)
    bm.to_mesh(mesh);bm.free();mesh.update()
    uv=mesh.uv_layers.active
    fabric=mesh.color_attributes.new(name='Fabric',type='BYTE_COLOR',domain='CORNER')
    mesh.color_attributes.active_color=fabric
    uv=mesh.uv_layers['Turnaround']
    for f in mesh.polygons:
        mode=maps[mesh.attributes['section'].data[f.index].value]
        centre=np.mean([pts[i] for i in f.vertices],axis=0)
        paint=surface(mode,centre,f.normal)
        tint_rgb=tuple(int((paint or 'FFFFFF')[i:i+2],16)/255 for i in (0,2,4))
        for i in f.loop_indices:
            col=tint_rgb
            p=pts[mesh.loops[i].vertex_index]
            if name=='Mira':
                assert paint or mode=='jersey'
                if mode in ('fringe','lock') and centre[2]>10:
                    uv.data[i].uv=((466+min(39,max(0,(p[1]-30)/1.55)))/512,.5+4.8*p[0]/512)
                else:
                    uv.data[i].uv=(.015,.015) if paint else (.5+p[0]*2.5/512,(400-p[1])/256)
            else:
                u,v=(12,12) if paint else project(p,mode,centre)
                uv.data[i].uv=(u/1774,1-v/887)
            # Bake soft cavity values into the rest mesh so flexing joints
            # retain the shadow under a sleeve, jaw, waistband or sock.
            x,y,z=p
            ao=1.
            if mode=='neck':
                jaw=142 if vik else [130,150,140,195][idx]
                ao=.72+.27*np.clip((y-jaw+6)/39,0,1)
            elif mode=='face' and paint==base:
                browline=76 if vik else [79,104,84,107][idx]
                jaw=142 if vik else [130,154,139,195][idx]
                socket=max(0,1-abs(y-browline)/12)*max(0,1-abs(abs(x)-16)/17)
                ao=1.055-.12*socket-.14*max(0,1-abs(y-jaw)/22)-.10*max(0,1-z/37)
            elif mode=='limb':
                ao=1.-.12*max(0,1-abs(y-(277 if vik else 241))/24)-.07*max(0,1-abs(y-elbows[name][1])/21)
            elif mode=='leg':
                edge=554 if vik else [473,499,520,451][idx]
                ao=1.-.15*max(0,1-abs(y-edge)/55)
            elif mode in ('bob','fringe','hood','lock','pony','coil','shorts','waist'):
                ao=.91+.11*max(-.5,min(1,z/53))
            elif mode=='nose':ao=1.04 if f.normal.z>-.25 else .80
            elif mode=='skirt' and abs(f.normal.x)>.85:ao=.84
            if name=='Mira':
                if mode=='face':
                    blush=math.exp(-((abs(x)-23)/10)**2-((y-117)/8)**2)
                    col=(col[0],col[1]*(1-.18*blush),col[2]*(1-.1*blush))
                if mode in ('pony','lock','fringe'):
                    ao*=.99+.07*cos(x*.71+y*.07)+.12*math.exp(-((y-61)/14)**2)
                if mode=='ivory':
                    ao=1-.19*(abs(x)/16)**2
                if mode=='iris':
                    col=tuple(c*(.63+.51*max(0,min(1,(y-101)/4))) for c in col)
                if mode=='jersey':
                    ao=.97-.14*math.exp(-((y-285)/16)**2)+.045*cos((y-220)/26)
            fabric.data[i].color_srgb=(*(max(0,min(1,c*ao)) for c in col),1)
    mesh.attributes.remove(mesh.attributes['section'])
    mat=bpy.data.materials.new(name+' • sheet');mesh.materials.append(mat)
    mat.use_nodes=True
    nt=mat.node_tree
    bs=next(n for n in nt.nodes if n.type=='BSDF_PRINCIPLED')
    bs.inputs['Roughness'].default_value=.86
    bs.inputs['Specular IOR Level'].default_value=.08
    tex=nt.nodes.new('ShaderNodeTexImage');tex.image=im;tex.location=(-600,300)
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
    # Give the temple, collar and jaw separate profiles. Preserve the
    # original eyelid panels, whose vertices must stay above the eye surface.
    labels={i:set() for i in range(len(mesh.vertices))}
    for face in mesh.polygons:
        for i in face.vertices:labels[i].add(mesh.materials[face.material_index].name)
    for vert in mesh.vertices:
        tags=labels[vert.index]
        x,z,y=vert.co/S
        y=ground-y
        if tags.intersection({'hair','lock','rim'}):
            vert.co.x*=1.055
            if y<62:vert.co.y*=1.05
        if 'skin' in tags and 115<y<162 and -z<26:
            vert.co.x*=.94
            vert.co.y+=S*max(0,1-abs(y-136)/22)*2
        if tags.intersection({'trim','trim2'}) and y<181 and -z<2:
            vert.co.z-=S*max(0,1-abs(y-156)/25)*6
        if 'skin' in tags and 95<y<113 and abs(x)<8 and -z>46:
            vert.co.y+=S*1.6
        # Give the cheekbones and chin distinct planes under side lighting.
        if 87<y<106 and -z>25:
            vert.co.y-=S*1.65*sin((y-87)*pi/19)*max(0,1-abs(abs(x)-19)/13)
        if 106<y<138 and -z>18:
            vert.co.x*=1-.047*sin((y-106)*pi/32)
            vert.co.y-=S*1.3*max(0,1-abs(y-130)/8)
        if y<70 and -z>40:
            vert.co.y+=.006*sin(pi*y/70)
        # Round the outer deltoids and taper the polo into the waistband.
        if 138<y<183 and tags.intersection({'trim','trim2'}) and -z<0:
            vert.co.y*=.78
            vert.co.z-=S*7
        if 183<y<244 and 80<abs(x)<124:
            vert.co.x*=1+.025*sin((y-183)*pi/61)
        if 263<y<406 and abs(x)<85:
            vert.co.x*=1-.045*sin((y-263)*pi/143)
    for f in mesh.polygons:
        label=mesh.materials[f.material_index].name
        mult={'skin':(1.09,1.09,1.03),'polo':(.97,1.01,1.04),'iris':(1.22,1.14,1.09),
              'lock':(1.21,1.20,1.19),'eye':(1.1,1.1,1.1)}.get(label)
        if mult:
            for i in f.loop_indices:
                colour=colours.data[i].color
                x,z,y=mesh.vertices[mesh.loops[i].vertex_index].co/S
                y=ground-y
                ao=1.
                if label=='skin' and abs(x)<30 and -z<32 and 112<y<184:
                    ao=.59+.40*np.clip((y-127)/48,0,1)
                if label=='polo':
                    ao=1.-.19*max(0,1-abs(y-184)/39)*max(0,1-abs(x)/55)
                colours.data[i].color=(*[min(1,a*b*ao) for a,b in zip(colour,mult)],1)
    mesh.update()

# Blend adjacent normals on continuous forms. Retain planar crease edges,
# particularly on the little eyelid panels, zip, hair and teeth.
normals=[]
for f in mesh.polygons:
    position=f.center.z/S
    face=ground-position<155
    blend=.56 if face else .46
    if name=='Mira':blend=.95 if face else .87
    if name=='Kai' and mesh.materials[f.material_index].name not in ['polo','skin','short']:
        blend=.34
    for i in f.vertices:
        n=mesh.vertices[i].normal
        # Keep crisp edges at the soles and hems. Share normals on shallow
        # curves so the highlights stay continuous during a stroke.
        dot=n.dot(f.normal)
        norm=n if dot>(.8 if name=='Mira' else .96) else f.normal.lerp(n,blend) if dot>.64 else f.normal
        normals.append(norm.normalized())
    f.use_smooth=True
mesh.normals_split_custom_set(normals)
mesh.update()

# Bake short-range contact occlusion at mesh vertices in the rest pose.
# The colours follow the bones. This adds detail without a second draw pass.
from mathutils.bvhtree import BVHTree
tree=BVHTree.FromPolygons([v.co for v in mesh.vertices],[p.vertices[:] for p in mesh.polygons])
def contact_shade(v):
    n=v.normal
    if n.length<.01:return 1.
    t=n.orthogonal().normalized()
    b=n.cross(t)
    origin=v.co+n*S*.48
    hits=0
    for i in range(40):
        r=math.sqrt((i+.5)/40)
        phi=i*2.39996323
        ray=n*math.sqrt(1-r*r)+t*(r*cos(phi))+b*(r*sin(phi))
        _,_,_,d=tree.ray_cast(origin,ray,S*30)
        if d is not None:hits+=(1-d/(S*30))**1.5
    return max(.42,1-.86*hits/40)
occlusion=[contact_shade(v) for v in mesh.vertices]
pigment=mesh.color_attributes['Turnaround' if name=='Kai' else 'Fabric']
for i,loop in enumerate(mesh.loops):
    k=occlusion[loop.vertex_index]
    rgb=pigment.data[i].color
    if name=='Mira' and mesh.vertices[loop.vertex_index].co.z>1.49:
        k=max(k,.91 if min(rgb[:3])>.6 else .73)
    pigment.data[i].color=(rgb[0]*k,rgb[1]*k,rgb[2]*k,1)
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
         export_image_format='JPEG',export_image_quality=86 if rex else 93,export_animation_mode='ACTIVE_ACTIONS',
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
if 'fast' in sys.argv:sys.exit(0)
sc.view_settings.view_transform='Standard'
sc.render.engine='CYCLES';sc.cycles.samples=12;sc.cycles.max_bounces=1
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
area('Key',-2,-4,5,227 if name=='Kai' else 177)
area('Edge',2,1.6,3,195)
area('Fill',1.9,-4,1.6,76)
sc.view_settings.exposure=.10 if name=='Kai' else -.06 if vik else .04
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
w={'Vikram':230,'MiraClub':204,'Mira':171,'Ezra':192,'Rex':270,'Yuna':184,'Kai':193}[name]
render(out/(name+'.png'),0,w*.49,w,w,384,.055)
if 'export' in sys.argv:
    shutil.copyfile(out/(name+'.png'),web/(name.lower()+'.png'))
    sc.render.filepath='//'+name+'-render.png'
    for area in bpy.context.screen.areas:
        if area.type=='VIEW_3D':
            space=area.spaces.active
            space.overlay.show_overlays=False
            space.shading.type='SOLID';space.shading.color_type='VERTEX' if name in ('Kai','Mira') else 'TEXTURE'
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
tones={'Vikram':'CD7841','MiraClub':'B66940','Kai':'DE8E4A','Mira':'F5B58D','Ezra':'73432D','Yuna':'F8BE92','Rex':'F09F61'}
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
