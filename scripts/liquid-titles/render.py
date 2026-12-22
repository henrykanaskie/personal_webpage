"""Renders the liquid chrome titles (components/GlassTitle.tsx).

Each title is set in Unbounded, its corners rounded and near neighbours
fused as surface tension would, inflated into a skin of liquid, and path traced
as mirror metal: blacker for the light sheet, brighter for the dark one. A title
not in TITLES falls back to the CSS chrome (.metal-text).

Card titles wrap, so they're rendered a word at a time (every word of the titles
in app/cs/content.ts and lib/site.ts, and the parts list's) and packed into one sheet per theme.
They're small: they get a calmer skin and a plainer room, one band and one light.

    pip install bpy opencv-python-headless pillow scipy pyamg fonttools brotli
    npm pack @fontsource/unbounded    # then convert the latin 800 and 700 woff2 to TTF
    python scripts/liquid-titles/render.py Unbounded-ExtraBold.ttf Unbounded-Bold.ttf [title ... | cards | controls]

Writes public/titles/*.webp and lib/liquidTitles.ts. Name titles, "cards" or
"controls", to redo just those.

The controls are the same metal. A button (.metal-surface) is a small spill: a
few round pools run together and now and then a loose drop, in four shapes (pill, short,
dot, wide) and a few variants of each, so neighbours differ (lib/spill.ts). Its
face is nearly flat, so a label reads. Then the bead (.metal-bead) and the
portrait's frame (.metal-frame).
"""
import bpy, cv2, json, pathlib, re, sys, tempfile, numpy as np
from PIL import Image, ImageDraw, ImageFont
import scipy.sparse as sp, pyamg
from scipy.ndimage import gaussian_filter as gf, map_coordinates
# Unbounded is very wide: set at this share of the title's font size, a title is
# about as long as it was in Space Grotesk, so the layout holds.
CAP=.75
def noise(shape,scale,seed):
    n=np.random.default_rng(seed).normal(size=(int(shape[0]/scale)+4,int(shape[1]/scale)+4)).astype('f4')
    b=cv2.resize(n,None,fx=scale,fy=scale,interpolation=cv2.INTER_CUBIC)[int(scale):int(scale)+shape[0],int(scale):int(scale)+shape[1]]
    return b/ b.std()
def hooked_j(size,f,p,base,em):
    """Unbounded's j is a straight stem: in metal it read as an i that had slipped.
    This keeps its dot and stem and turns the foot into a hook, like the y's tail."""
    im=Image.new('L',size); d=ImageDraw.Draw(im); d.text((p,base),'j',font=f,fill=255,anchor='ls')
    d.rectangle((0,base-.05*em,size[0],size[1]),fill=0)
    l,_,r,_=f.getbbox('j',anchor='ls'); a=np.linspace(0,np.pi/2,40)
    x=np.concatenate([[0,0],-.185*(1-np.cos(a)),[-.36]]); y=np.concatenate([[-.08,0],.02+.195*np.sin(a),[.205]])
    w=np.concatenate([[.188,.188],.188-.05*(a/a[-1]),[.128]])/2      # thins into the tail
    tx,ty=np.gradient(x),np.gradient(y); n=np.hypot(tx,ty); nx,ny=-ty/n,tx/n
    pts=np.concatenate([np.stack([x+nx*w,y+ny*w],1),np.stack([x-nx*w,y-ny*w],1)[::-1]])*em+[p+(l+r)/2,base]
    d.polygon([tuple(q) for q in pts],fill=255); return im
def build(text,FONT,SIZE,E=640,seed=7,TR=.03,CUT=.40,swell=1.):
    SS=2; f=ImageFont.truetype(FONT,round(E*SS*SIZE)); pad=int(.42*E)
    x=0; pos=[]
    for a,b in zip(text,text[1:]+' '):
        pos.append(x); x+=(f.getlength(a+b)-f.getlength(b))-TR*E*SS
    W=int(x/SS)+2*pad; H=int(1.276*E)+2*pad-int(.3*E)
    base=pad+int((.984-.15-.35+CAP*SIZE/2)*E)   # capitals centred on the line
    im=Image.new('L',(W*SS,H*SS)); d=ImageDraw.Draw(im)
    for c,p in zip(text,pos):
        if c=='j': im.paste(255,mask=hooked_j(im.size,f,p+pad*SS,base*SS,E*SS*SIZE))
        else: d.text((p+pad*SS,base*SS),c,font=f,fill=255,anchor='ls')
    m=cv2.resize(np.asarray(im),(W,H),interpolation=cv2.INTER_AREA).astype('f4')/255
    # slack edges: a slow wander, then surface tension rounds the corners
    gx,gy=np.meshgrid(np.arange(W,dtype='f4'),np.arange(H,dtype='f4'))
    m=cv2.remap(m,gx+noise((H,W),.30*E,seed)*.006*E,gy+noise((H,W),.32*E,seed+1)*.0065*E,cv2.INTER_LINEAR)
    s=gf(m,.022*SIZE*E); m=1/(1+np.exp(-(s-CUT)*40))
    sol=m>.5
    # inflate: solve lap(u) = -1 inside, height = sqrt(2u)
    idx=-np.ones((H,W),'i4'); ys,xs=np.nonzero(sol); N=len(ys); idx[ys,xs]=np.arange(N)
    R=[];C=[]
    for dy,dx in((0,1),(1,0),(0,-1),(-1,0)):
        j=idx[ys+dy,xs+dx]; k=j>=0; R.append(np.nonzero(k)[0]); C.append(j[k])
    R=np.concatenate(R);C=np.concatenate(C)
    A=sp.csr_matrix((-np.ones(len(R)),(R,C)),(N,N))+4*sp.eye(N)
    u=pyamg.ruge_stuben_solver(A.tocsr()).solve(np.ones(N),tol=1e-6)
    # take the edge from a smooth level of u, not the pixel mask: no stair-steps in the rim
    U=np.zeros((H,W),'f4'); U[ys,xs]=u; U=gf(U,.005*E); rim=sol&~cv2.erode(sol.astype('u1'),np.ones((3,3))).astype(bool)
    U-=np.median(U[rim])*1.15; sol=U>0; h=np.sqrt(2*np.maximum(U,0))
    # it is liquid: the skin rolls in slow swells
    h*=1+swell*.105*noise((H,W),.24*E,seed+5)+swell*.022*noise((H,W),.11*E,seed+6)
    h=np.where(sol,np.maximum(h,0),0)
    return h/E,sol,(W,H,pad,base)
MX,MY=.34,.26      # room round the pill for what spills past it, in heights
def spill(w,seed,drops,E=300):
    """A button as spilled metal, w times as wide as it's tall: round pools of
    different sizes that ran into each other, so no side is ever straight."""
    r=np.random.default_rng(seed); H=round((1+2*MY)*E); W=round((w+2*MX)*E)
    Y,X=np.mgrid[0:H,0:W].astype('f4'); X=(X+.5)/E-MX; Y=(Y+.5)/E-MY
    k=.055; u=lambda a,b:np.logaddexp(a/k,b/k)*k
    n=lambda L,s: map_coordinates(np.random.default_rng(s).normal(size=(24,64)),[(Y+2)/L,(X+2)/L],order=3,mode='wrap')
    pools=max(1,round((w-.5)/.78)); big=r.integers(0,2); f=np.full(X.shape,-9.,'f4')
    for i in range(pools):                                       # the pools, big and small by turns
        x=w/2 if pools==1 else .46+(w-.92)*i/(pools-1); rad=r.uniform(.53,.63) if (i+big)%2==0 or pools==1 else r.uniform(.33,.43)
        if pools>1: x+=r.uniform(-.09,.09)
        y=.5+r.uniform(-1,1)*max(0,.70-rad)*.55; sx=r.uniform(1.0,1.3) if pools>1 else r.uniform(.92,1.12)
        f=u(f,rad-np.hypot((X-x)/sx,Y-y))
    for i in range(r.integers(1,3)):                         # and where one crept out
        a=r.uniform(0,2*np.pi); x=w/2+(w/2-.12)*np.cos(a); y=.5+.40*np.sin(a); f=u(f,r.uniform(.17,.25)-np.hypot(X-x,Y-y))
    a,b=max(.42,w/2-.22),.37                                 # behind the label it's always whole
    f=u(f,(1-np.hypot((X-w/2)/a,(Y-.5)/b))*b)
    m=gf(1/(1+np.exp(-f*60)),.05*E); f=np.where(m>.5,1,-1)*np.abs(m-.5)
    sol=gf(f,.012*E)>0
    for i in range(drops):                                   # drops that came away, clear of the pool
        away=cv2.distanceTransform((~sol).astype('u1'),cv2.DIST_L2,5)/E
        for _ in range(4000):
            rad=r.uniform(.10,.125); x=r.uniform(-MX+.15,w+MX-.15); y=r.uniform(-MY+.13,1+MY-.13)
            if .03<away[int((y+MY)*E),int((x+MX)*E)]-rad<.10: sol|=np.hypot((X-x)*.92,Y-y)<rad; break
    sol[:3]=sol[-3:]=False; sol[:,:3]=sol[:,-3:]=False
    idx=-np.ones(sol.shape,'i4'); ys,xs=np.nonzero(sol); N=len(ys); idx[ys,xs]=np.arange(N); R=[];C=[]
    for dy,dx in((0,1),(1,0),(0,-1),(-1,0)):
        j=idx[ys+dy,xs+dx]; q=j>=0; R.append(np.nonzero(q)[0]); C.append(j[q])
    R=np.concatenate(R);C=np.concatenate(C)
    v=pyamg.ruge_stuben_solver((sp.csr_matrix((-np.ones(len(R)),(R,C)),(N,N))+4*sp.eye(N)).tocsr()).solve(np.ones(N),tol=1e-6)
    U=np.zeros(sol.shape,'f4'); U[ys,xs]=v; U=gf(U,.007*E); lim=np.median(U[sol&~gf(sol.astype('f4'),1).__gt__(.75)]) ; U-=lim; sol=U>0
    h=np.sqrt(2*np.maximum(U,0))/E; cap=.235                  # round at the rim, levelling off to a flat face
    h=cap*np.tanh((h/cap)**1.15)*(1+.075*n(.42,seed*7+3)*np.clip(h/.2,0,1))
    return np.where(sol,h,0),sol,E
def render(h,sol,E,out,ppe=320,spp=64,dark=False,small=False,stops=None):
    sc=bpy.context.scene
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    H,W=h.shape; keep=np.zeros_like(sol); keep[1:-1,1:-1]=sol[1:-1,1:-1]
    cell=keep[:-1,:-1]&keep[1:,:-1]&keep[:-1,1:]&keep[1:,1:]
    v=np.zeros((H,W),bool); v[:-1,:-1]|=cell;v[1:,:-1]|=cell;v[:-1,1:]|=cell;v[1:,1:]|=cell
    ids=-np.ones((H,W),'i4'); ys,xs=np.nonzero(v); ids[ys,xs]=np.arange(len(ys))
    co=np.stack([(xs-W/2)/E,-(ys-H/2)/E,h[ys,xs]],-1).astype('f4')
    cy,cx=np.nonzero(cell); F=np.stack([ids[cy,cx],ids[cy+1,cx],ids[cy+1,cx+1],ids[cy,cx+1]],-1)
    me=bpy.data.meshes.new('t'); me.vertices.add(len(co)); me.vertices.foreach_set('co',co.ravel()); me.loops.add(F.size); me.polygons.add(len(F))
    me.loops.foreach_set('vertex_index',F.ravel().astype('i4')); me.polygons.foreach_set('loop_start',np.arange(len(F),dtype='i4')*4); me.polygons.foreach_set('use_smooth',np.ones(len(F),bool)); me.update(calc_edges=True)
    ob=bpy.data.objects.new('t',me); sc.collection.objects.link(ob)
    m=bpy.data.materials.new('m'); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value=(.93,.915,.89,1); b.inputs['Metallic'].default_value=1; b.inputs['Roughness'].default_value=.035; me.materials.append(m)
    # the room: a studio sweep with hard-edged black flags, bent by slow noise so reflections run like liquid
    w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; n=w.node_tree.nodes; l=w.node_tree.links; bg=n['Background']
    tc=n.new('ShaderNodeTexCoord'); nz=n.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value=1.25; nz.inputs['Detail'].default_value=.4; l.new(tc.outputs['Generated'],nz.inputs['Vector'])
    sx=n.new('ShaderNodeSeparateXYZ'); l.new(tc.outputs['Generated'],sx.inputs[0])
    def M(op,a,b):
        q=n.new('ShaderNodeMath'); q.operation=op
        for i,z in enumerate((a,b)):
            if isinstance(z,(int,float)): q.inputs[i].default_value=z
            else: l.new(z,q.inputs[i])
        return q.outputs[0]
    e=M('ADD',M('MULTIPLY',sx.outputs['Y'],.5),M('ADD',.5,M('MULTIPLY',M('SUBTRACT',nz.outputs[0],.5),.14 if small else .55)))
    e=M('ADD',e,M('MULTIPLY',sx.outputs['X'],-.10))
    r=n.new('ShaderNodeValToRGB'); l.new(e,r.inputs[0]); cr=r.color_ramp; cr.interpolation='EASE'
    st=[(0,.34),(.13,.70),(.25,.16),(.335,.035),(.40,.30),(.475,.92),(.52,.80),(.55,.03),(.635,.012),(.69,.22),(.765,1.05),(.87,1.3),(1,.6)]
    if not dark: st=[(0,.16),(.13,.42),(.25,.05),(.335,.012),(.40,.07),(.47,.80),(.51,.40),(.545,.012),(.65,.006),(.715,.03),(.785,.62),(.875,1.25),(1,.22)]   # on paper: blacker room, thinner lights
    if small: st=[(0,.50),(.20,.80),(.40,.30),(.49,.045),(.57,.10),(.72,.85),(.86,1.2),(1,.9)] if dark else [(0,.20),(.20,.10),(.42,.018),(.60,.010),(.74,.05),(.845,.75),(.92,1.1),(1,.5)]
    if stops: st=stops
    cr.elements[0].position=0; cr.elements[1].position=1
    for p,_ in st[1:-1]: cr.elements.new(p)
    for el,(p,c) in zip(cr.elements,st): el.color=(c,c*.985,c*.955,1)
    l.new(r.outputs[0],bg.inputs[0]); bg.inputs[1].default_value=1.0
    cam=bpy.data.cameras.new('c'); cam.type='ORTHO'; cam.ortho_scale=W/E; c=bpy.data.objects.new('c',cam); sc.collection.objects.link(c); sc.camera=c; c.location=(0,0,5)
    sc.render.engine='CYCLES'; y=sc.cycles; y.device='CPU'; y.samples=spp; y.use_adaptive_sampling=True; y.adaptive_threshold=.02; y.use_denoising=True; y.max_bounces=5; y.glossy_bounces=5
    sc.render.film_transparent=True; sc.render.resolution_x=round(W/E*ppe); sc.render.resolution_y=round(H/E*ppe); sc.view_settings.view_transform='Standard'
    sc.render.image_settings.file_format='PNG'; sc.render.image_settings.color_mode='RGBA'; sc.render.filepath=out; bpy.ops.render.render(write_still=True)

BOLD,CARD=sys.argv[1:3]; only=sys.argv[3:]
TITLES=["Computer","Science","Henry Kanaskie","Experience","Projects","Education","Resume"]
ROOT=pathlib.Path(__file__).resolve().parents[2]; OUT=ROOT/'public'/'titles'; OUT.mkdir(exist_ok=True)
JS=pathlib.Path(__file__).with_name('sizes.json'); meta=json.loads(JS.read_text()) if JS.exists() else {"titles":{},"cards":{}}
def shot(h,sol,E,**k):
    with tempfile.TemporaryDirectory() as d:
        render(h,sol,E,d+'/t.png',**k); return cv2.imread(d+'/t.png',cv2.IMREAD_UNCHANGED)
def save(name,a,q=86): Image.fromarray(cv2.cvtColor(a,cv2.COLOR_BGRA2RGBA)).save(OUT/name,quality=q,alpha_quality=q,method=6)
def finish(a,ppe):
    """A pool's picture with room round it for its shadow, a fine dark outline baked in, and the shadow
    on its own. No CSS drop-shadow: Safari cuts those off square at the edge of the button's layer."""
    a=cv2.copyMakeBorder(a,*[round(SY*ppe)]*2,*[round(SX*ppe)]*2,cv2.BORDER_CONSTANT); al=a[...,3].astype('f4')/255
    line=cv2.GaussianBlur(al,(0,0),.016*ppe)*.6; out=al+line*(1-al)
    rgb=(a[...,:3]*al[...,None]+np.array((28,38,46))*(line*(1-al))[...,None])/np.maximum(out,1e-4)[...,None]
    pic=np.dstack([rgb,out*255]).round().astype('u1')
    fall=cv2.GaussianBlur(cv2.warpAffine(al,np.float32([[1,0,0],[0,1,.13*ppe]]),al.shape[::-1]),(0,0),.16*ppe)
    shade=np.dstack([np.full(al.shape,v,'f4') for v in (20,30,40)]+[fall*.24*255])
    return pic,cv2.resize(shade,None,fx=.4,fy=.4,interpolation=cv2.INTER_AREA).round().astype('u1')
SX,SY=.50,.54                                               # that room, in heights of the button
for text in TITLES:
    if only and text not in only: continue
    E=640; slug=re.sub(r'\W+','-',text.lower()); h,sol,(W,H,pad,base)=build(text,BOLD,.80,E)
    for t in ('light','dark'): save(f"{slug}-{t}.webp",shot(h,sol,E,dark=t=='dark'))
    meta["titles"][text]={"slug":slug,"width":round(W/E,3)}; print('DONE',text,flush=True)
if not only or 'cards' in only:
    E,PPE,SIZE=300,96,.86; src=''.join((ROOT/f).read_text() for f in ('app/cs/content.ts','lib/site.ts'))
    names=re.findall(r'\b(?:title|school): "(.+?)"',src)+["Everything I've built"]
    words=sorted({w for n in names for w in n.split()}); cut={}
    M,UP,TALL=.12,.80,1.16                                  # margin a side, room above the baseline, height: em
    for w in words:
        h,sol,(W,H,pad,base)=build(w,CARD,SIZE,E,TR=.008,CUT=.44,swell=.3); q=PPE/E
        y0=round((base/E-UP)*PPE); x0=round((pad/E-M)*PPE); wd=round((W/E-.84+2*M)*PPE)
        cut[w]=[shot(h,sol,E,ppe=PPE,spp=96,dark=d,small=True)[y0:y0+round(TALL*PPE),x0:x0+wd] for d in (False,True)]
        print('DONE',w,flush=True)
    gap,wide,x,y,at=6,1536,0,0,{}; tall=round(TALL*PPE)     # shelves of words
    for w in sorted(words,key=lambda w:-cut[w][0].shape[1]):
        n=cut[w][0].shape[1]
        hit=next((r for r in at.setdefault('',[]) if r[1]+n<=wide),None)
        if not hit: hit=[len(at[''])*(tall+gap),0]; at[''].append(hit)
        at[w]=(hit[1],hit[0]); hit[1]+=n+gap
    high=len(at.pop(''))*(tall+gap)
    for k,t in enumerate(('light','dark')):
        sheet=np.zeros((high,wide,4),np.uint8)
        for w,(x,y) in at.items(): a=cut[w][k]; sheet[y:y+a.shape[0],x:x+a.shape[1]]=a
        save(f'cards-{t}.webp',sheet,78)
    e=lambda v:round(v/PPE,4)
    meta["cards"]={"sheet":[e(wide),e(high)],"top":round(.496+CAP*SIZE/2-UP,4),"height":TALL,"margin":M,
        "words":{w:[e(x),e(y),e(cut[w][0].shape[1])] for w,(x,y) in sorted(at.items())}}
if not only or 'controls' in only:
    FACE=[(0,.40),(.12,.85),(.20,.55),(.255,.07),(.33,.60),(.5,.76),(.67,.86),(.745,.10),(.82,.95),(.9,1.25),(1,.8)]      # the room a button's face sees
    E=420; m=round(.06*E)
    def inside(w,h,r):                                      # distance in from a rounded box's edge, in em
        Y,X=np.mgrid[0:round(h*E)+2*m,0:round(w*E)+2*m].astype('f4'); X=abs((X-m+.5)/E-w/2)-w/2+r; Y=abs((Y-m+.5)/E-h/2)-h/2+r
        return -(np.hypot(np.maximum(X,0),np.maximum(Y,0))+np.minimum(np.maximum(X,Y),0)-r)
    def trim(a,ppe): k=round(m/E*ppe); return a[k:-k,k:-k]
    dome=lambda d,b: b*np.sqrt(np.clip(1-(1-np.clip(d/b,0,1))**2,0,1))
    d2=inside(1,1,.5); bead=dome(d2,.5)*(d2>0)
    d3=inside(3,3,.45); t=.0875; tube=np.clip(1-((d3-t)/t)**2,0,1)**.5*t*1.25*(1+.10*noise(d3.shape,.5*E,5)); on=(d3>0)&(d3<2*t)
    # shape: how wide for its height, then a seed and a count of loose drops for each variant
    POOLS={'pill':(2.6,[(1,1),(7,1),(9,0),(12,0),(3,1)]),'short':(1.85,[(22,0),(23,1),(28,0),(30,0),(31,1)]),
           'dot':(1,[(48,0),(47,1),(42,0)]),'wide':(9,[(61,2)])}
    for kind,(w,shapes) in POOLS.items():
        for i,(seed,drops) in enumerate(shapes):
            h,sol,q=spill(w,seed,drops)
            pic,shade=finish(shot(h,sol,q,ppe=150,spp=96,stops=FACE,small=True),150)
            save(f'{kind}-{i+1}.webp',pic,82); save(f'{kind}-{i+1}-shade.webp',shade,90)
    print('DONE pools',flush=True)
    for t in ('light','dark'):
        save(f'bead-{t}.webp',trim(shot(bead,d2>0,E,ppe=64,spp=96,dark=t=='dark',small=True),64),90)
        save(f'frame-{t}.webp',trim(shot(tube*on,on,E,ppe=160,spp=96,dark=t=='dark'),160),86)
        print('DONE controls',t,flush=True)
JS.write_text(json.dumps(meta))
(ROOT/'lib'/'liquidTitles.ts').write_text("""// Written by scripts/liquid-titles/render.py. All sizes are in em of the title's type.

/** The page titles that exist as liquid chrome, with each picture's width (its margins included). */
export const LIQUID_TITLES: Record<string, { slug: string; width: number }> = """+json.dumps(meta["titles"],indent=2)+""";

/** The card titles' words, all on one sheet per theme (public/titles/cards-*.webp): x, y and width. */
export const LIQUID_WORDS: Record<string, [number, number, number]> = {
"""+"".join(f"  {json.dumps(w)}: {v},\n" for w,v in meta["cards"]["words"].items())+"""};
""")
