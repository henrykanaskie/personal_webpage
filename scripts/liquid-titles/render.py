"""Renders the liquid chrome titles (components/GlassTitle.tsx).

Each title is set in Unbounded SemiBold, its corners rounded and near neighbours
fused as surface tension would, inflated into a skin of liquid, and path traced
as mirror metal: blacker for the light sheet, brighter for the dark one. A title
not in TITLES falls back to the CSS chrome (.metal-text).

    pip install bpy opencv-python-headless pillow scipy pyamg fonttools brotli
    npm pack @fontsource/unbounded    # then convert the latin 600 woff2 to TTF
    python scripts/liquid-titles/render.py path/to/Unbounded-SemiBold.ttf [title ...]

Writes public/titles/*.webp and lib/liquidTitles.ts.
"""
import bpy, cv2, json, pathlib, re, sys, tempfile, numpy as np
from PIL import Image, ImageDraw, ImageFont
import scipy.sparse as sp, pyamg
from scipy.ndimage import gaussian_filter as gf
# Unbounded is very wide: set at this share of the title's font size, a title is
# about as long as it was in Space Grotesk, so the layout holds.
SIZE,CAP=.74,.75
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
def build(text,E=640,seed=7,TR=.04*SIZE):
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
    s=gf(m,.022*SIZE*E); m=1/(1+np.exp(-(s-.40)*40))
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
    h*=1+.105*noise((H,W),.24*E,seed+5)+.022*noise((H,W),.11*E,seed+6)
    h=np.where(sol,np.maximum(h,0),0)
    return h/E,sol,(W,H,pad,base)
def render(h,sol,E,out,ppe=320,spp=64,dark=False):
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
    e=M('ADD',M('MULTIPLY',sx.outputs['Y'],.5),M('ADD',.5,M('MULTIPLY',M('SUBTRACT',nz.outputs[0],.5),.55)))
    e=M('ADD',e,M('MULTIPLY',sx.outputs['X'],-.10))
    r=n.new('ShaderNodeValToRGB'); l.new(e,r.inputs[0]); cr=r.color_ramp; cr.interpolation='EASE'
    st=[(0,.34),(.13,.70),(.25,.16),(.335,.035),(.40,.30),(.475,.92),(.52,.80),(.55,.03),(.635,.012),(.69,.22),(.765,1.05),(.87,1.3),(1,.6)]
    if not dark: st=[(0,.16),(.13,.42),(.25,.05),(.335,.012),(.40,.07),(.47,.80),(.51,.40),(.545,.012),(.65,.006),(.715,.03),(.785,.62),(.875,1.25),(1,.22)]   # on paper: blacker room, thinner lights
    cr.elements[0].position=0; cr.elements[1].position=1
    for p,_ in st[1:-1]: cr.elements.new(p)
    for el,(p,c) in zip(cr.elements,st): el.color=(c,c*.985,c*.955,1)
    l.new(r.outputs[0],bg.inputs[0]); bg.inputs[1].default_value=1.0
    cam=bpy.data.cameras.new('c'); cam.type='ORTHO'; cam.ortho_scale=W/E; c=bpy.data.objects.new('c',cam); sc.collection.objects.link(c); sc.camera=c; c.location=(0,0,5)
    sc.render.engine='CYCLES'; y=sc.cycles; y.device='CPU'; y.samples=spp; y.use_adaptive_sampling=True; y.adaptive_threshold=.02; y.use_denoising=True; y.max_bounces=5; y.glossy_bounces=5
    sc.render.film_transparent=True; sc.render.resolution_x=round(W/E*ppe); sc.render.resolution_y=round(H/E*ppe); sc.view_settings.view_transform='Standard'
    sc.render.image_settings.file_format='PNG'; sc.render.image_settings.color_mode='RGBA'; sc.render.filepath=out; bpy.ops.render.render(write_still=True)

FONT=sys.argv[1]
TITLES=["Computer Science","Henry Kanaskie","Experience","Projects","Education","Resume"]
ROOT=pathlib.Path(__file__).resolve().parents[2]; OUT=ROOT/'public'/'titles'; OUT.mkdir(exist_ok=True)
E=640; TS=ROOT/'lib'/'liquidTitles.ts'; only=sys.argv[2:]     # name titles to redo just those
meta=json.loads(TS.read_text().split('= ',1)[1].rstrip(';\n')) if only else {}
for text in only or TITLES:
    slug=re.sub(r'\W+','-',text.lower()); h,sol,(W,H,pad,base)=build(text,E)
    for dark in (False,True):
        with tempfile.TemporaryDirectory() as d:
            render(h,sol,E,d+'/t.png',dark=dark); a=cv2.imread(d+'/t.png',cv2.IMREAD_UNCHANGED)
        cv2.imwrite(str(OUT/f"{slug}-{'dark' if dark else 'light'}.webp"),a,[cv2.IMWRITE_WEBP_QUALITY,86])
    meta[text]={"slug":slug,"width":round(W/E,3)}; print('DONE',text,flush=True)
TS.write_text("""// Written by scripts/liquid-titles/render.py: the titles that exist as liquid
// chrome lettering, and each picture's width in em (its margins included).
export const LIQUID_TITLES: Record<string, { slug: string; width: number }> = """+json.dumps(meta,indent=2)+";\n")
