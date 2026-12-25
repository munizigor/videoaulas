"""Gera a arte da contagem no Blender: o TNT e o pedaço de corda do pavio, que se repete na horizontal.

    pip install bpy scipy          # o Blender como biblioteca, gratuito
    python arte/dinamite.py dinamite saida.png [amostras] [escala%]
    python arte/dinamite.py corda saida.png [amostras] [escala%]

Os PNG viram os .webp desta pasta. dinamite.webp é o recorte (222, 40, 618, 968) da imagem de
840 x 1050; corda.webp é a corda reduzida para 280 x 80, com brilho 1,32 e cor 0,78 no Pillow.
Quem mudar o recorte, a escala ou a ponta do pavio ajusta também Din.foto e Din.ponta no index.html.
"""
import bpy, sys, math, random, numpy as np
from mathutils import noise, Vector
from scipy.spatial import ConvexHull
QUAL, OUT = sys.argv[1], sys.argv[2]
SAMP = int(sys.argv[3]) if len(sys.argv) > 3 else 110
PCT = int(sys.argv[4]) if len(sys.argv) > 4 else 100
random.seed(4); rng=np.random.default_rng(4)
bpy.ops.wm.read_factory_settings(use_empty=True)
S=bpy.context.scene; col=S.collection
def obj(nome,v,f,mat,uv=None,attr=None,smooth=True):
    m=bpy.data.meshes.new(nome); m.from_pydata([tuple(p) for p in v],[],f); m.materials.append(mat)
    if uv is not None:
        l=m.uv_layers.new(name='UV'); vi=np.empty(len(m.loops),int); m.loops.foreach_get('vertex_index',vi); l.data.foreach_set('uv',np.asarray(uv,float)[vi].ravel())
    if attr is not None:
        a=m.attributes.new('gasto','FLOAT','POINT'); a.data.foreach_set('value',np.asarray(attr,float))
    m.polygons.foreach_set('use_smooth',[smooth]*len(m.polygons)); m.update()
    o=bpy.data.objects.new(nome,m); col.objects.link(o); o.parent=raiz; return o
raiz=bpy.data.objects.new('raiz',None); col.objects.link(raiz)
class N:
    def __init__(s,nome):
        s.m=bpy.data.materials.new(nome); s.m.use_nodes=True; s.t=s.m.node_tree; s.b=next(n for n in s.t.nodes if n.type=='BSDF_PRINCIPLED')
    def n(s,tipo,**k):
        x=s.t.nodes.new(tipo)
        for a,b in k.items():
            if a.startswith('i_'): x.inputs[a[2:].replace('_',' ')].default_value=b
            else: setattr(x,a,b)
        return x
    def l(s,a,b): s.t.links.new(a,b)
    def rampa(s,fac,pts):
        r=s.n('ShaderNodeValToRGB'); e=r.color_ramp.elements
        while len(e)<len(pts): e.new(.5)
        for x,(p,c) in zip(e,pts): x.position=p; x.color=(*c,1)
        s.l(fac,r.inputs[0]); return r.outputs[0]
    def bump(s,h,f,d,ant=None):
        b=s.n('ShaderNodeBump'); b.inputs['Strength'].default_value=f; b.inputs['Distance'].default_value=d; s.l(h,b.inputs['Height'])
        if ant: s.l(ant,b.inputs['Normal'])
        return b.outputs[0]
    def ruido(s,esc,det=6,rug=.6,mapa=None,dist=0):
        x=s.n('ShaderNodeTexNoise'); x.inputs['Scale'].default_value=esc; x.inputs['Detail'].default_value=det; x.inputs['Roughness'].default_value=rug; x.inputs['Distortion'].default_value=dist
        if mapa: s.l(mapa,x.inputs['Vector'])
        return x.outputs[0]
    def mapa(s,esc):
        c=s.n('ShaderNodeTexCoord'); m=s.n('ShaderNodeMapping'); m.inputs['Scale'].default_value=esc; s.l(c.outputs['Object'],m.inputs[0]); return m.outputs[0]
    def mix(s,fac,a,b,modo='MIX'):
        m=s.n('ShaderNodeMix',data_type='RGBA',blend_type=modo)
        def p(i,v):
            if hasattr(v,'links'): s.l(v,m.inputs[i])
            else: m.inputs[i].default_value=(*v,1) if i>1 else v
        p(0,fac);p(6,a);p(7,b); return m.outputs[2]
def liso(nome,cor,rug,esc=8,f=.4,d=.05,cor2=None):
    n=N(nome); c=n.mapa((1,1,1)); n.l(n.rampa(n.ruido(esc*.3,7,.65,c),[(.3,cor2 or tuple(x*.55 for x in cor)),(.7,cor)]),n.b.inputs['Base Color']); n.b.inputs['Roughness'].default_value=rug
    n.l(n.bump(n.ruido(esc,8,.65,c),f,d),n.b.inputs['Normal']); return n.m
CORDA=liso('corda',(.62,.43,.22),.95,16,.9,.06,(.30,.18,.075)); PELO=liso('pelo',(.72,.54,.31),.9,4,0,0)

VERM=N('verm'); c=VERM.mapa((1,1,1)); g=VERM.n('ShaderNodeAttribute',attribute_name='gasto').outputs['Fac']
base_=VERM.rampa(VERM.ruido(.5,6,.6,c),[(.3,(.56,.024,.010)),(.7,(.68,.036,.014))])
base_=VERM.mix(g,base_,(.20,.008,.005)); VERM.l(base_,VERM.b.inputs['Base Color'])
VERM.l(VERM.rampa(VERM.ruido(1.3,6,.6,c),[(.3,(.5,)*3),(.7,(.64,)*3)]),VERM.b.inputs['Roughness'])
q=VERM.bump(VERM.ruido(20,6,.6,VERM.mapa((3,3,.6))),.12,.03); q=VERM.bump(VERM.ruido(.7,5,.5,c,.5),.22,.16,q); VERM.l(q,VERM.b.inputs['Normal']); VERM=VERM.m
FITA=N('fita2'); FITA.b.inputs['Base Color'].default_value=(.014,.014,.015,1); FITA.l(FITA.rampa(FITA.ruido(1.5,5,.6,FITA.mapa((1,1,1))),[(.3,(.34,)*3),(.7,(.5,)*3)]),FITA.b.inputs['Roughness'])
q=FITA.bump(FITA.ruido(1.2,5,.5,FITA.mapa((1,1,3)),.5),.22,.07); FITA.l(q,FITA.b.inputs['Normal']); FITA=FITA.m
FIO=N('fio'); FIO.b.inputs['Base Color'].default_value=(.012,.012,.013,1); FIO.b.inputs['Roughness'].default_value=.27; FIO.l(FIO.bump(FIO.ruido(2,4,.5,FIO.mapa((1,1,1))),.1,.05),FIO.b.inputs['Normal']); FIO=FIO.m
RB=1.78; H=9.0; A=2*RB+.03
C7=[(0,0)]+[(math.cos(math.radians(k*60))*A,math.sin(math.radians(k*60))*A) for k in range(6)]
def tubo_papel(x,y,sem,dz):
    nu=200; off=Vector((sem*13.7,sem*5.1,sem*3.3)); h=H
    # por fora, a borda, o papel dobrado para dentro e o fundo escuro
    def topo(sg):
        p=[(RB,h-.35,0,0)]
        p+=[(RB-.16+.16*math.cos(t),h-.16+.16*math.sin(t),.35,0) for t in np.linspace(0,math.pi/2,6)]
        p+=[(RB-.16-(RB-.16-.92)*t,h-.02-.22*t**1.5,1,.10*t) for t in np.linspace(.08,1,14)]
        p+=[(.92-.10*t,h-.24-2.6*t,1-t,.25+.75*t) for t in np.linspace(.05,1,12)]+[(.02,h-2.9,0,1)]
        return [(r,z*sg,pl,g) for r,z,pl,g in p]
    prof=list(reversed(topo(-1)))+[(RB,z,0,0) for z in np.linspace(-h+.5,h-.5,160)]+topo(1)
    v=[];gs=[]
    for r,z,pl,g in prof:
        for k in range(nu):
            a=2*math.pi*k/nu; d=Vector((math.cos(a),math.sin(a),0)); w=d*1.5+Vector((0,0,z*.7))+off
            j=abs(((a*11/(2*math.pi)+.55*noise.noise(Vector((math.cos(a)*1.6,math.sin(a)*1.6,sem)))+(RB-r)*.35)%1)-.5)*2   # dobras do papel
            q=r+(.022*noise.noise(w*.5) if r>RB-.2 else 0)
            zz=z
            if pl and r<RB-.05: q+=pl*(.20*(j-.5)+.14*noise.noise(d*2.2+off)); zz+=math.copysign(pl*(.13*(j-.5)+.12*noise.noise(d*3+off)),z)
            if r>=RB-.001: # a emenda do papel enrolado
                q+=.018*math.exp(-((a-(2.2+sem*1.3))%(2*math.pi))*5)
            v.append((x+d.x*q,y+d.y*q,zz+dz)); gs.append(min(1,g+(.35*(1-j)**3 if pl>.9 else 0)))
    n=len(prof); o=obj('bastao',v,[(i*nu+k,i*nu+(k+1)%nu,(i+1)*nu+(k+1)%nu,(i+1)*nu+k) for i in range(n-1) for k in range(nu)],VERM,attr=gs)
dzs=[.1,-.12,.16,-.05,.12,-.14,.06]
for i,(x,y) in enumerate(C7): tubo_papel(x,y,i+1,dzs[i])
def casco(r):
    p=np.array([(x+math.cos(a)*r,y+math.sin(a)*r) for x,y in C7 for a in np.linspace(0,2*math.pi,180,endpoint=False)])
    c=p[ConvexHull(p).vertices]; c=np.vstack([c,c[:1]]); L=np.r_[0,np.cumsum(np.hypot(*np.diff(c,axis=0).T))]; s=np.linspace(0,L[-1],600,endpoint=False)
    return np.c_[np.interp(s,L,c[:,0]),np.interp(s,L,c[:,1])]
def solid(o,e): m=o.modifiers.new('s','SOLIDIFY'); m.thickness=e; m.offset=1
for z0,inc,sem in ((5.0,.012,1),(-5.2,-.015,2)):
    c=casco(RB+.035); n=len(c); hs=np.linspace(-.5,.5,12); m=len(hs)
    v=[(x,y,z0+h*1.75+inc*x+.03*noise.noise(Vector((i*.03,sem*7,h)))) for i,(x,y) in enumerate(c) for h in hs]
    solid(obj('fita',v,[(i*m+j,((i+1)%n)*m+j,((i+1)%n)*m+j+1,i*m+j+1) for i in range(n) for j in range(m-1)],FITA),.05)
def tubo(pts,r,mat,nome='fio'):
    cu=bpy.data.curves.new(nome,'CURVE'); cu.dimensions='3D'; cu.bevel_depth=r; cu.bevel_resolution=6; cu.use_fill_caps=True
    for ps in pts:
        s=cu.splines.new('POLY'); s.points.add(len(ps)-1); s.points.foreach_set('co',[z for p in ps for z in (*p,1)]); s.use_smooth=True
    cu.materials.append(mat); o=bpy.data.objects.new(nome,cu); col.objects.link(o); o.parent=raiz
def spl(P,t):
    P=[Vector(p) for p in P]; t*=len(P)-1; i=min(int(t),len(P)-2); t-=i; a,b,c_,d=P[max(i-1,0)],P[i],P[i+1],P[min(i+2,len(P)-1)]
    return .5*((2*b)+(c_-a)*t+(2*a-5*b+4*c_-d)*t*t+(3*b-a-3*c_+d)*t**3)
J0=Vector((.5,-.2,13.6)); J1=Vector((.95,-.35,15.7)); dj=(J1-J0).normalized(); e1=dj.cross(Vector((0,1,0))).normalized(); e2=dj.cross(e1)
fs=[]
for i,(x,y) in enumerate(C7):
    a=math.atan2(y,x) if i else 0; r=.34 if i else 0; alvo=J0+e1*math.cos(a)*r-e2*math.sin(a)*r*1; alvo=J0+Vector((math.cos(a)*r,math.sin(a)*r,0)); jx,jy=rng.uniform(-.35,.35,2)
    P=[(x*1.0+jx*.5,y+jy*.5,7),(x+jx*.6,y+jy*.6,9.3),(x*.86+jx,y*.86+jy,10.9),(x*.38+J0.x*.5+jx*.5,y*.38+jy*.5,12.5),tuple(alvo),tuple(alvo+dj*1.0)]
    fs.append([spl(P,t) for t in np.linspace(0,1,90)])
tubo(fs,.235,FIO)
# a emenda: fita enrolada em volta dos fios e do pavio
nu=90; hs=np.linspace(0,1,120); v=[]
for h in hs:
    for k in range(nu):
        a=2*math.pi*k/nu; u=(h*3.6+a/(2*math.pi))%1; d=e1*math.cos(a)+e2*math.sin(a)
        r=.70-.10*h+.085*u+.05*noise.noise(d*1.4+Vector((0,0,h*4)))-.22*max(0,h-.88)*4
        v.append(J0+dj*(h*2.2-.1)+d*r)
obj('emenda',v,[(i*nu+k,i*nu+(k+1)%nu,(i+1)*nu+(k+1)%nu,(i+1)*nu+k) for i in range(len(hs)-1) for k in range(nu)],FITA)
PV=[tuple(J1-dj*.6),tuple(J1),tuple(J1+dj*.9),tuple(J1+dj*1.7+Vector((.15,0,0)))]
def base(t):
    d=(spl(PV,min(1,t+.02))-spl(PV,max(0,t-.02))).normalized(); e=d.cross(Vector((0,1,0))).normalized(); return spl(PV,t),d,e,d.cross(e)
fios=[[] for _ in range(3)]; pelos=[]
for i in range(160):
    t=i/159; c0,d,e,g=base(t)
    for k in range(3): a=2*math.pi*k/3+t*11; fios[k].append(c0+(e*math.cos(a)+g*math.sin(a))*.27)
tubo(fios,.29,CORDA)
for _ in range(110):
    c0,d,e,g=base(rng.random()); a=rng.random()*6.28; r=e*math.cos(a)+g*math.sin(a); q=c0+r*.48; l=.08+rng.random()**2*.3; k=d*(rng.random()-.3)+r*.6; pelos.append([q,q+k*l*.5,q+k*l])
tubo(pelos,.012,PELO,'pelo')
TIP=PV[-1]
# --- luz e câmera
raiz.rotation_euler=(0,0,math.radians(-14))
w=bpy.data.worlds.new('w'); S.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.75,.82,.95,1); w.node_tree.nodes['Background'].inputs[1].default_value=.3
def area(p,tam,en,cor,alvo=(0,0,0)):
    l=bpy.data.lights.new('l','AREA'); l.shape='RECTANGLE'; l.size,l.size_y=tam; l.energy=en; l.color=cor; o=bpy.data.objects.new('l',l); o.location=p; o.rotation_euler=(Vector(alvo)-Vector(p)).to_track_quat('-Z','Y').to_euler(); col.objects.link(o)
area((-26,-30,26),(14,20),34000,(1,.94,.86)); area((30,8,14),(6,30),15000,(1,.86,.72)); area((-20,24,20),(10,20),7000,(.8,.9,1))
cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); col.objects.link(co); el=math.radians(27); D=130
co.location=(0,-D*math.cos(el),D*math.sin(el)+2.2); co.rotation_euler=(Vector((0,0,2.2))-co.location).to_track_quat('-Z','Y').to_euler(); cam.type='ORTHO'; cam.ortho_scale=30; S.camera=co
R=S.render; R.engine='CYCLES'; S.cycles.device='CPU'; S.cycles.samples=SAMP; S.cycles.use_denoising=True; R.film_transparent=True; R.resolution_x=840; R.resolution_y=1050; R.resolution_percentage=PCT; R.image_settings.file_format='PNG'; R.image_settings.color_mode='RGBA'
S.view_settings.view_transform='AgX'; S.view_settings.look='AgX - High Contrast'; S.view_settings.exposure=.15

if QUAL == 'corda':  # ladrilho da corda, que se repete na horizontal
    for o in list(raiz.children): bpy.data.objects.remove(o)
    raiz.rotation_euler=(0,0,0); G=4.5; per=2*math.pi/G; W=4*per
    fs=[[Vector((x,math.sin(2*math.pi*k/3+x*G)*.27,math.cos(2*math.pi*k/3+x*G)*.27)) for x in np.linspace(-W,W,500)] for k in range(3)]
    tubo(fs,.29,CORDA); ps=[]
    for _ in range(330):
        x=rng.random()*W-W/2;a=rng.random()*6.28;r=Vector((0,math.sin(a),math.cos(a)));l=.1+rng.random()**2*.4;k=Vector((rng.random()-.5,0,0))+r*.6
        for dx in (-W,0,W): q=Vector((x+dx,0,0))+r*.48; ps.append([q,q+k*l*.5,q+k*l+Vector((l*.2,0,0))])
    tubo(ps,.012,PELO,'pelo')
    co.location=(0,-60,0); co.rotation_euler=(math.pi/2,0,0); cam.ortho_scale=W; R.resolution_x=560; R.resolution_y=160

R.filepath=OUT; bpy.ops.render.render(write_still=True)
