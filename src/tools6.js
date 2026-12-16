
// ================= JULELYS-KROGE =================
// Profil i (x,y): x = udad (væk fra huset), y = op. Ekstruderes langs z (bredden) og printes med profilen fladt.
const DEG=Math.PI/180;
const dedupe=(a,eps=0.3)=>a.filter((p,i)=>i===0||Math.hypot(p[0]-a[i-1][0],p[1]-a[i-1][1])>eps);
const stroke2=(pts,t)=>strokePoly(dedupe(pts),t);
// krog/clips under et punkt (x0,y0): lige stykke ned og en J-krog eller en klik-ring til kablet
function lightHookPath(x0,y0,P,dir=1){
  const pts=[],t=P.t,L=Math.max(P.drop,t+1);
  pts.push([x0,y0]);
  if(P.htype==='clip'){const rc=P.cd/2+0.2+t/2,cy=y0-L-rc;pts.push([x0,cy+rc]);
    // ring rundt om kablet med åbning udad/opad
    const a0=90*DEG,op=P.open*DEG;arcPts(pts,x0+0*dir,cy,rc,a0,a0+dir*(360*DEG-op),48);
    return {pts,low:cy-rc-t/2};}
  const rh=P.hr+t/2,yb=y0-L;pts.push([x0,yb]);
  arcPts(pts,x0+dir*rh,yb,rh,dir>0?Math.PI:0,dir>0?2*Math.PI:-Math.PI,24);
  if(P.tip>0.5)pts.push([x0+dir*2*rh,yb+P.tip]);
  return {pts,low:yb-rh-t/2};
}
function buildGutterHook(P){
  const o=[],warn=[],t=P.t,w=P.w,rb=P.bd/2,rm=rb+P.c+t/2,op=P.gop*DEG,mid=P.gdir*DEG;
  // C-ring om den rullede kant, åbning mod renden
  const a1=mid-op/2,a0=mid+op/2-2*Math.PI;const ring=[];ring.push([rm*Math.cos(a1),rm*Math.sin(a1)]);
  arcPts(ring,0,0,rm,a1,a0,64);   // med uret hele vejen rundt til den anden side af åbningen
  // krogen udgår fra ringens yderste punkt forneden (vinkel -60°)
  const ah=-60*DEG,hx=rm*Math.cos(ah),hy=rm*Math.sin(ah);
  const H=lightHookPath(hx,hy,P,1);
  extrude(o,stroke2(ring,t),[],0,w,MAP_Z);
  extrude(o,stroke2(H.pts,t),[],0,w,MAP_Z);
  // indføringsflige på åbningens kanter, så den klikker let på
  if(op>=150*DEG)warn.push('Åbningen er stor – clipsen kan falde af. Brug 90–130°.');
  if(op<70*DEG)warn.push('Åbningen er lille – den bliver svær at klikke på kanten.');
  // spøgelse: rullet kant + halvrund rende
  const g=[],R=P.gR;extrude(g,circ(0,0,rb-0.05,48),[circ(0,0,Math.max(0.5,rb-1.2),48)],-60,w+60,MAP_Z);
  const cx=-rb-R+0.6,hp=[];for(let k=0;k<=48;k++){const a=Math.PI+k/48*Math.PI;hp.push([cx+R*Math.cos(a),R*Math.sin(a)]);}
  for(let k=48;k>=0;k--){const a=Math.PI+k/48*Math.PI;hp.push([cx+(R-0.8)*Math.cos(a),(R-0.8)*Math.sin(a)]);}
  extrude(g,hp,[],-60,w+60,MAP_Z);
  return {o,g,warn};
}
function buildRoofClip(P){
  const o=[],warn=[],t=P.ct,w=P.w,E=P.E+P.c2,Lg=P.Lg,sq=P.sq2,hw=E/2;
  // U over kanten
  extrude(o,[[-hw-t,0],[hw+t,0],[hw+t,t],[-hw-t,t]].map(([x,y])=>[x,y]),[],0,w,MAP_Z);
  for(const s of [-1,1]){const xi=s*hw,xo=s*(hw+t);
    extrude(o,(s<0?[[xo,-Lg],[xi,-Lg],[xi,0.1],[xo,0.1]]:[[xi,-Lg],[xo,-Lg],[xo,0.1],[xi,0.1]]),[],0,w,MAP_Z);
    // klemvulst og udadbøjet indføring forneden
    const yb=-Lg,vb=[[xi,yb+6],[xi-s*sq,yb+3.5],[xi,yb+1]];if(sq>0.05)extrude(o,s<0?vb.slice().reverse():vb,[],0,w,MAP_Z);
    const fl=[[xi,yb],[xo,yb],[xo+s*1.6,yb-2.5],[xi+s*1.6,yb-2.5]];extrude(o,s<0?fl:fl.slice().reverse(),[],0,w,MAP_Z);
    if(P.side==='both'||(P.side==='out'&&s>0)||(P.side==='in'&&s<0)){
      // krogen sidder direkte på benets yderside (overlapper benet 0,4 mm), så der ikke er mellemrum
      const t2=Math.max(P.t,2),y0=-Lg*P.hpos,ov=0.4;
      if(P.htype==='clip'){const rm=P.cd/2+0.2+t2/2,cx=xo+s*(rm+t2/2-ov),cyHi=-t-rm-t2/2,cyLo=-Lg+rm+t2/2,cy=cyLo<=cyHi?Math.min(cyHi,Math.max(cyLo,y0)):(cyHi+cyLo)/2,op=P.open*DEG,oc=s>0?45*DEG:135*DEG;
        const ring=[];ring.push([cx+rm*Math.cos(oc+op/2),cy+rm*Math.sin(oc+op/2)]);arcPts(ring,cx,cy,rm,oc+op/2,oc+2*Math.PI-op/2,64);
        extrude(o,stroke2(ring,t2),[],0,w,MAP_Z);
        // ringen limes fast på benet med en flad tap
        const xa=xo-s*ov,xb=cx-s*rm;extrude(o,[[Math.min(xa,xb),cy-t2/2],[Math.max(xa,xb),cy-t2/2],[Math.max(xa,xb),cy+t2/2],[Math.min(xa,xb),cy+t2/2]],[],0,w,MAP_Z);
        if(cyLo>cyHi&&!warn.includes('RING'))warn.push('Benet er kortere end ringen – gør benet længere eller kablet tyndere.');}
      else{const rh=P.hr+t2/2,xs=xo+s*(t2/2-ov),yb=y0-Math.max(P.drop,t2+1),pts=[[xs,y0],[xs,yb]];
        arcPts(pts,xs+s*rh,yb,rh,s>0?Math.PI:0,s>0?2*Math.PI:-Math.PI,24);
        if(P.tip>0.5)pts.push([xs+s*2*rh,yb+P.tip]);
        extrude(o,stroke2(pts,t2),[],0,w,MAP_Z);}}
  }
  if(E<6)warn.push('Kanten er meget smal.');
  const g=[];box(g,-P.E/2,P.E/2,-150,0,-60,w+60);
  return {o,g,warn};
}
function buildXmasHook(P){
  const r=P.ltype==='roof'?buildRoofClip(P):buildGutterHook(P),w=P.w;
  const v=t=>{const out=[];for(let i=0;i<t.length;i+=3)out.push(t[i+2]-w/2,-t[i],t[i+1]);return out;};
  const b=bboxOf(r.o);
  // printfil: flere stk ved siden af hinanden
  const n=Math.max(1,P.count|0),cols=Math.ceil(Math.sqrt(n)),dx=b.mx[0]-b.mn[0]+5,dy=b.mx[1]-b.mn[1]+5;let print=[];
  for(let i=0;i<n;i++){const cx=(i%cols)*dx-b.mn[0],cy=Math.floor(i/cols)*dy-b.mn[1];print=print.concat(tf(r.o,(x,y,z)=>[x+cx,y+cy,z]));}
  return {tris:print,view:v(r.o),ghost:v(r.g),warn:r.warn,dims:[b.mx[0]-b.mn[0],b.mx[1]-b.mn[1],w],count:n};
}

// ================= VINDUESADAPTER (aircondition) =================
// lukket skal ud fra 3D-ringe (yder + inder) med samme antal punkter
function ringLoft3(o,OR,IR){const t=[],n=OR[0].length;
  for(let j=0;j+1<OR.length;j++)for(let k=0;k<n;k++){const k1=(k+1)%n;Q(t,OR[j][k],OR[j][k1],OR[j+1][k1],OR[j+1][k]);Q(t,IR[j][k],IR[j+1][k],IR[j+1][k1],IR[j][k1]);}
  const L=OR.length-1;for(let k=0;k<n;k++){const k1=(k+1)%n;Q(t,OR[0][k],IR[0][k],IR[0][k1],OR[0][k1]);Q(t,OR[L][k],OR[L][k1],IR[L][k1],IR[L][k]);}
  let v=0;for(let i=0;i<t.length;i+=9)v+=t[i]*(t[i+4]*t[i+8]-t[i+5]*t[i+7])-t[i+1]*(t[i+3]*t[i+8]-t[i+5]*t[i+6])+t[i+2]*(t[i+3]*t[i+7]-t[i+4]*t[i+6]);
  if(v<0)for(let i=0;i<t.length;i+=9)for(let j=0;j<3;j++){const q=t[i+3+j];t[i+3+j]=t[i+6+j];t[i+6+j]=q;}
  for(const x of t)o.push(x);}
// afrundet rektangel med punkter fordelt efter vinkel (så det kan blandes med en cirkel)
function rectByAngle(w,h,r,N){const out=[];r=Math.max(0,Math.min(r,w/2-0.01,h/2-0.01));
  for(let k=0;k<N;k++){const a=2*Math.PI*(k+0.5)/N,c=Math.cos(a),s=Math.sin(a);
    // stråle fra centrum til afrundet rektangel (find afstand ved bisektion)
    const inside=(x,y)=>{const qx=Math.abs(x)-(w/2-r),qy=Math.abs(y)-(h/2-r);if(qx<=0||qy<=0)return Math.abs(x)<=w/2&&Math.abs(y)<=h/2;return Math.hypot(qx,qy)<=r;};
    let lo=0,hi=Math.hypot(w,h);for(let i=0;i<40;i++){const m=(lo+hi)/2;if(inside(m*c,m*s))lo=m;else hi=m;}
    out.push([lo*c,lo*s]);}return out;}
function buildWindowAdapter(P){
  const warn=[],o=[],N=P.seg||96,t=P.wt,c=0.3;
  // slangetilslutning
  let ri,ro;if(P.wtype==='spigot'){ro=P.hd/2-c;ri=ro-t;}else{ri=P.hd/2+c;ro=ri+t;}
  if(ri<5)warn.push('Slangetilslutningen er meget lille.');
  const W=P.sw,H=P.sh,R=Math.min(P.sr,H/2);
  const cI=[...Array(N)].map((_,k)=>{const a=2*Math.PI*(k+0.5)/N;return [ri*Math.cos(a),ri*Math.sin(a)];});
  const cO=cI.map(([x,y])=>{const l=Math.hypot(x,y);return [x/l*ro,y/l*ro];});
  // snuden: bredden langs u (y-aksen), højden langs v (bøjeretningen)
  // slangens placering langs snudens bredde (0 = midt, ± mod siderne)
  const offMax=Math.max(0,(W+2*t)/2-ro);let off=P.hoff||0;
  if(Math.abs(off)>offMax+1e-6){off=Math.sign(off)*offMax;warn.push(`Slangen kan højst flyttes ${f1n(offMax)} mm til siden med den snudebredde.`);}
  const voffMax=Math.abs(ro-(H/2+t));let voff=P.hvoff||0;
  if(Math.abs(voff)>voffMax+1e-6){voff=Math.sign(voff)*voffMax;warn.push(`Slangen kan højst flyttes ${f1n(voffMax)} mm op/ned med den snudehøjde – så flugter snuden med slangens kant.`);}
  const rI=rectByAngle(W,H,R,N).map(([u,v])=>[u-off,v-voff]),rO=rectByAngle(W+2*t,H+2*t,R+t,N).map(([u,v])=>[u-off,v-voff]);
  // punkterne i rektanglet er byttet om (u=bredde), så de skal pareres med cirklens punkter efter vinkel
  const angSort=A=>{const r=A===rI||A===rO,du=r?off:0,dv=r?voff:0;return A.slice().sort((p,q)=>Math.atan2(p[1]+dv,p[0]+du)-Math.atan2(q[1]+dv,q[0]+du));};
  const cIs=angSort(cI),cOs=angSort(cO),rIs=angSort(rI),rOs=angSort(rO);
  const shift=Math.max(...cOs.map((p,i)=>Math.hypot(rOs[i][0]-p[0],rOs[i][1]-p[1])),...cIs.map((p,i)=>Math.hypot(rIs[i][0]-p[0],rIs[i][1]-p[1])));
  let Lt=P.tl;if(Lt<shift+1){Lt=Math.ceil(shift+1);warn.push(`Overgangen er gjort ${Lt} mm lang, så den kan printes uden support (højst 45°).`);}
  // sti: muffe, overgang, snude med 0–2 knæk (bøjes om bredde-aksen)
  const segs=[{L:P.hl,k:'sock'},{L:Lt,k:'tr'},{L:P.l1,k:'s'}];
  const nb=P.nb|0,Rb=P.bri+H/2+t;
  if(nb>=1)segs.push({b:P.a1*DEG,k:'s'},{L:P.l2,k:'s'});
  if(nb>=2)segs.push({b:P.a2*DEG,k:'s'},{L:P.l3,k:'s'});
  let pos=[0,0,0],T=[0,0,1],Nn=[1,0,0];const Y=[0,1,0],OR=[],IR=[];
  const ring=(sec,p,Nv)=>sec.map(([u,v])=>[p[0]+u*Y[0]+v*Nv[0],p[1]+u*Y[1]+v*Nv[1],p[2]+u*Y[2]+v*Nv[2]]);
  const push=(so,si)=>{OR.push(ring(so,pos,Nn));IR.push(ring(si,pos,Nn));};
  push(cOs,cIs);
  for(const g of segs){
    if(g.L!==undefined){const n=g.k==='tr'?16:1;for(let i=1;i<=n;i++){const f=i/n;pos=[pos[0]+T[0]*g.L/n,pos[1]+T[1]*g.L/n,pos[2]+T[2]*g.L/n];
        if(g.k==='sock')push(cOs,cIs);else if(g.k==='tr'){const e=f*f*(3-2*f);push(lerpP(cOs,rOs,e),lerpP(cIs,rIs,e));}else push(rOs,rIs);}}
    else{const n=Math.max(4,Math.ceil(Math.abs(g.b)/(5*DEG))),sg=Math.sign(g.b)||1,ctr=[pos[0]-sg*Nn[0]*Rb,pos[1],pos[2]-sg*Nn[2]*Rb];
      // knæk mod -N (nedad) for positiv vinkel
      const T0=T,N0=Nn;for(let i=1;i<=n;i++){const th=g.b*i/n,c=Math.cos(th),s=Math.sin(th);
        T=[T0[0]*c-N0[0]*s,0,T0[2]*c-N0[2]*s];Nn=[N0[0]*c+T0[0]*s,0,N0[2]*c+T0[2]*s];
        pos=[ctr[0]+sg*Nn[0]*Rb,0,ctr[2]+sg*Nn[2]*Rb];push(rOs,rIs);}}
  }
  ringLoft3(o,OR,IR);
  const tot=Math.max(P.nb>=1?Math.abs(P.a1):0,P.nb>=2?Math.abs(P.a1+P.a2):0);
  if(tot>45)warn.push('Knækkene vender snuden mere end 45° – slå support til (kun fra printpladen).');
  let mnz=Infinity;for(let i=2;i<o.length;i+=3)mnz=Math.min(mnz,o[i]);
  const b=bboxOf(o);
  return {tris:o,warn,dims:[b.mx[0]-b.mn[0],b.mx[1]-b.mn[1],b.mx[2]-b.mn[2]],area:{hose:Math.PI*ri*ri,snout:W*H-(4-Math.PI)*R*R},tot,Lt};
}
