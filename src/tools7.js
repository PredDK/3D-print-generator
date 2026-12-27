
// ================= KØLESKABSSKUFFE =================
// Koordinater (højre skinne): x = dybde (0 = hyldens forkant), y = til siden (box-siden er y<0), z op (0 = hyldens underside).
function mirrorY(t){const o=new Array(t.length);for(let i=0;i<t.length;i+=9){for(let k=0;k<3;k++){const s=[0,6,3][k];o[i+k*3]=t[i+s];o[i+k*3+1]=-t[i+s+1];o[i+k*3+2]=t[i+s+2];}}return o;}
function fridgeDims(P){
  const c=P.fc,tw=P.ftw,hr=P.fhr,gd=P.fgd,gh=P.fft+2*c,bl=2,tl=2,lw=gd+2,hd=P.fhd;
  // rillen sidder øverst (lige under hylden), lommen til samlestykket under den
  const bh=bl+gd+gh+tl,zs1=-tl;
  const wall=1.6,tc=P.ftc,to=1.6,pb=tw-to,pa=pb-(tc+2*c+hd),zc0=-hr+wall,zc1=-bh-wall;
  return {c,tw,hr,gd,gh,bl,tl,lw,bh,zs1,wall,tc,to,hd,pa,pb,zc0,zc1,zc:(zc0+zc1)/2};
}
// ét skinnestykke (x0..x1): krog i yderenden, lomme med fjedrende tunge + tand i den indre ende
function railPiece(P,F,x0,x1,hook,pocketAt,Lp){
  const o=[],{c,tw,hr,gd,gh,lw,bh,zs1,pa,pb,zc0,zc1,hd}=F,p=P.fp,sl=0.6,Lt=18,web=[[x0,-hr],[x1,-hr],[x1,0],[x0,0]];
  extrude(o,web,[],-pa,0,MAP_Y);                                   // inderste lag (mod boksen)
  if(pocketAt){const xa=pocketAt==='end'?x1-Lp:x0,xb=pocketAt==='end'?x1:x0+Lp;
    const mid=pocketAt==='end'?[[x0,-hr],[x1,-hr],[x1,zc0],[xa,zc0],[xa,zc1],[x1,zc1],[x1,0],[x0,0]]
                              :[[x0,-hr],[x1,-hr],[x1,0],[x0,0],[x0,zc1],[xb,zc1],[xb,zc0],[x0,zc0]];
    extrude(o,mid,[],-pb-0.01,-pa+0.01,MAP_Y);
    // yderste lag med en fjedrende tunge (U-formet slids); tanden sidder på tungens spids og griber i samlestykket
    const f=pocketAt==="end"?1:-1,xe=pocketAt==="end"?x1:x0,xt=xe-f*Math.max(6,p+sl+1.5);  // tandens lodrette flade
    const free=xt+f*(p+sl),att=xt-f*Lt,hx0=Math.min(free,att),hx1=Math.max(free,att);
    extrude(o,web,[[[hx0,zc0],[hx1,zc0],[hx1,zc1],[hx0,zc1]]],-tw,-pb,MAP_Y);
    const tx0=f>0?att-0.3:free+sl,tx1=f>0?free-sl:att+0.3;
    extrude(o,[[tx0,zc0+sl],[tx1,zc0+sl],[tx1,zc1-sl],[tx0,zc1-sl]],[],-tw,-pb,MAP_Y);
    const th=f>0?[[xt,pb+0.01],[xt,pb-hd],[xt+p,pb+0.01]]:[[xt,pb+0.01],[xt-p,pb+0.01],[xt,pb-hd]];
    extrude(o,th,[],zc0+sl,zc1-sl,MAP_Z);}
  else{extrude(o,web,[],-pb-0.01,-pa+0.01,MAP_Y);extrude(o,web,[],-tw,-pb,MAP_Y);}
  // øverste bjælke med rille (åben mod boksen), ekstruderet langs x
  const bar=[[-lw,-bh],[0.01,-bh],[0.01,0],[-lw,0],[-lw,zs1],[-lw+gd,zs1],[-lw+gd,zs1-gh],[-lw,zs1-gh-gd]];
  extrude(o,bar,[],x0,x1,MAP_X);
  if(hook){const T=P.fT,ht=P.fht,hl=P.fhl,sq=P.fsq;
    const xe=hook==='front'?x0:x1,s=hook==='front'?1:-1,xo=xe-s*(c+ht);
    const pts=s>0?[[xo,-hr],[xe+0.01,-hr],[xe+0.01,0],[xe-c,0],[xe-c,T+c],[xe+hl,T+c],[xe+hl,T+c+ht],[xo,T+c+ht]]
                 :[[xe-0.01,-hr],[xo,-hr],[xo,T+c+ht],[xe-hl,T+c+ht],[xe-hl,T+c],[xe+c,T+c],[xe+c,0],[xe-0.01,0]];
    extrude(o,pts,[],-tw,0,MAP_Y);
    if(sq>0.05){const bx=xe+s*(hl-2.5),b=s>0?[[bx-2,T+c+0.01],[bx+2,T+c+0.01],[bx,T+c-sq]]:[[bx+2,T+c+0.01],[bx,T+c-sq],[bx-2,T+c+0.01]];
      extrude(o,s>0?b.slice().reverse():b,[],-tw,0,MAP_Y);}
    extrude(o,bar,[],s>0?xo:xe-0.01,s>0?xe+0.01:xo,MAP_X);
  }
  return o;
}
function buildFridge(P0){
  const warn=[];let P={...P0};
  {const F0=fridgeDims(P),needH=F0.bh+2*F0.wall+5+2*P.fc;
   if(P.fhr<needH){P.fhr=Math.ceil(needH*2)/2;warn.push(`Skinnen er gjort ${f1n(P.fhr)} mm høj, så der er plads til rillen og samlestykket.`);}
   const needT=1.2+P.ftc+2*P.fc+P.fhd+1.6;if(P.ftw<needT){P.ftw=Math.ceil(needT*10)/10;warn.push(`Skinnen er gjort ${f1n(P.ftw)} mm tyk, så samlestykket og tænderne kan være der.`);}
   if(P.fp<2*P.fhd){P.fp=Math.ceil(2*P.fhd*2)/2;warn.push(`Tandafstanden er gjort ${f1n(P.fp)} mm, så tænderne ikke bliver for spidse.`);}}
  const F=fridgeDims(P),{c,tw,hr,lw,zc0,zc1,tc,zs1,gd,gh}=F,p=P.fp;
  const Dmin=P.fDmin,Dmax=Math.max(P.fDmax,Dmin);let R=Dmax-Dmin;
  const ovMin=Math.max(6,P.fp+2.1)+4*P.fp+4;let Lp=Math.ceil((R/2+ovMin)/p)*p;
  if(Lp>Dmin/2-5){Lp=Math.max(2*p,Math.floor((Dmin/2-5)/p)*p);R=Math.max(0,2*(Lp-ovMin));warn.push(`Med den korteste dybde kan skinnen kun forlænges ${f1n(Math.max(0,R))} mm – vælg et mindre spænd.`);}
  const Lc=2*Lp-0.6,Lf=Dmin/2,Lb=Dmin-Lf;
  // stykker i samlet position ved den viste dybde
  const Dv=Math.max(Dmin,Math.min(Dmin+Math.max(0,R),P.fDv||Dmin)),g=Math.round((Dv-Dmin)/p)*p;
  const front=railPiece(P,F,0,Lf,'front','end',Lp),back=railPiece(P,F,Lf,Lf+Lb,'back','start',Lp);
  // samlestykke: flad bjælke med savtakker på ydersiden – venstre halvdel låser i forstykket, højre i bagstykket (spejlvendt)
  const conn=[],hc=zc1-zc0-2*c,yb=F.pa+c+tc;{
    extrude(conn,[[0,0],[Lc,0],[Lc,hc],[0,hc]],[],-yb,-(F.pa+c),MAP_Y);
    const tp=[[0,yb-0.01]],n=Math.floor(Lc/2/p);
    for(let k=0;k<n;k++){const x=k*p;tp.push([x+p,yb+F.hd],[x+p,yb]);}
    for(let k=n-1;k>=0;k--){const x=Lc-(k+1)*p;tp.push([x,yb],[x,yb+F.hd],[x+p,yb]);}
    tp.push([Lc,yb-0.01]);
    extrude(conn,dedupe(tp,0.02),[],0.4,hc-0.4,MAP_Z);}
  const pin=[];
  // ---------- boks ----------
  const Wb=P.bW,Db=P.bD,Hb=P.bH,t=P.bt,fb=P.bfb,top=zs1-c,z0=top-Hb,wo=Wb/2-c,box=[];
  const x0b=P.bx;
  if(Db>Dmin-2*x0b)warn.push('Boksen er dybere end hylden – gør den kortere.');
  // bund + vægge
  const yi=wo-t,xi0=x0b+t,xi1=x0b+Db-t;
  if(P.btype==='egg'){const n=Math.max(1,P.ben|0),w=2*yi/n,dep=Math.min(P.bed*0.35,w/2,Hb-fb-4),zt=z0+fb+dep,prof=[[-yi-0.01,z0+fb-0.01],[yi+0.01,z0+fb-0.01]];
    for(let k=n-1;k>=0;k--){const cy=-yi+w*(k+0.5);for(let a=0;a<=16;a++){const th=a/16*Math.PI;prof.push([cy+(w/2)*Math.cos(th)*(k===n-1&&a===0?1.0005:1)*(k===0&&a===16?1.0005:1),zt-dep*Math.sin(th)]);}}
    extrude(box,dedupe(prof,0.05),[],xi0-0.01,xi1+0.01,MAP_X);}
  box_(box,x0b,x0b+Db,-wo,wo,z0,z0+fb);
  const notch=P.bnotch&&Hb>15;
  // forvæg (med evt. greb-udskæring), bagvæg, sidevægge
  const fw=[[-wo,z0],[wo,z0],[wo,top]];if(notch){const nw=Math.min(P.bnw,2*yi-4)/2,nd=Math.min(P.bnd,Hb-fb-3);fw.push([nw,top]);for(let a=0;a<=16;a++){const th=a/16*Math.PI;fw.push([nw*Math.cos(th),top-nd*Math.sin(th)]);}fw.push([-nw,top]);}fw.push([-wo,top]);
  extrude(box,dedupe(fw,0.05),[],x0b,x0b+t,MAP_X);
  box_(box,x0b+Db-t,x0b+Db,-wo,wo,z0,top);
  for(const s of [-1,1]){box_(box,x0b,x0b+Db,s>0?wo-t:-wo,s>0?wo:-wo+t,z0,top);
    // flange der glider i skinnens rille (45° underside)
    const fl=[[wo-0.01,top],[wo+gd,top],[wo+gd,top-(gh-2*c)],[wo-0.01,top-(gh-2*c)-gd-0.01]].map(([y,z])=>[s*y,z]);
    extrude(box,s>0?fl:fl.slice().reverse(),[],x0b,x0b+Db,MAP_X);}
  // skillevægge
  const ndx=Math.max(1,P.bdx|0),ndy=Math.max(1,P.bdy|0);
  for(let i=1;i<ndx;i++){const x=xi0+(xi1-xi0)*i/ndx;box_(box,x-0.6,x+0.6,-yi-0.3,yi+0.3,z0+fb-0.2,top-P.bdl);}
  for(let j=1;j<ndy;j++){const y=-yi+2*yi*j/ndy;box_(box,xi0-0.3,xi1+0.3,y-0.6,y+0.6,z0+fb-0.2,top-P.bdl);}
  if(Hb<fb+5)warn.push('Boksen er for lav.');
  return {F,P,warn,front,back,conn,pin,box,Lp,Lc,Lf,Lb,Dv,g,R,Wb,top,z0};
}
function box_(o,x0,x1,y0,y1,z0,z1){box(o,x0,x1,y0,y1,z0,z1);}
function fridgeView(m,P){
  const {F,front,back,conn,Lf,Lp,g,Wb}=m,bx=m.box,off=F.lw+Wb/2,toR=t=>tf(t,(x,y,z)=>[x,y+off,z]);
  // forstykket fast ved forkanten, bagstykket skubbet g bagud, samlestykket midt i spalten
  const b2=tf(back,(x,y,z)=>[x+g,y,z]);
  const cn=tf(conn,(x,y,z)=>[x+Lf-Lp+0.3+g/2,y,z+F.zc0+F.c]);
  const right=toR(front.concat(b2,cn)),left=mirrorY(right);
  // sæt x så 0 er midten
  const shelf=[];box(shelf,0,m.Dv,-Wb/2-F.lw-40,Wb/2+F.lw+40,0,P.fT);
  return {model:right.concat(left),box:bx,shelf};
}
function fridgePrint(m,P){
  const {F,front,back,conn,pin}=m,tw=F.tw;
  // skinner lægges på ydersiden (y=tw nedad) → y bliver højde
  const flat=t=>tf(t,(x,y,z)=>[x,z,tw-y]),flatL=t=>tf(mirrorY(t),(x,y,z)=>[x,z,tw+y]);
  const parts=[];let yo=0;
  const place=(t,gap=6)=>{const b=bboxOf(t),dy=yo-b.mn[1],dx=-b.mn[0];parts.push(tf(t,(x,y,z)=>[x+dx,y+dy,z-b.mn[2]]));yo+=b.mx[1]-b.mn[1]+gap;};
  place(flat(front));place(flat(back));place(flatL(front));place(flatL(back));
  const cf=tf(conn,(x,y,z)=>[x,z,y]);place(cf);place(cf);
  const rails=[].concat(...parts);
  // boksen står som den sidder (flangerne opad, 45° underside)
  const b=bboxOf(m.box),boxP=tf(m.box,(x,y,z)=>[x-b.mn[0],y-b.mn[1],z-b.mn[2]]);
  return {rails,boxP};
}


// afrundet trapez (bredde wf ved +y, wb ved -y, højde h, radius r) med N punkter fordelt efter vinkel – kan blandes med rectByAngle
function trapShape(wf,wb,h,r,N){
  r=Math.max(0.3,Math.min(r,h/2-0.05,Math.min(wf,wb)/2-0.05));
  const base=[[-wb/2,-h/2],[wb/2,-h/2],[wf/2,h/2],[-wf/2,h/2]];
  const inset=(poly,d)=>{const n=poly.length,L=[];for(let i=0;i<n;i++){const a=poly[i],b=poly[(i+1)%n],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy),nx=-dy/l,ny=dx/l;L.push([a[0]+nx*d,a[1]+ny*d,dx,dy]);}
    const out=[];for(let i=0;i<n;i++){const A=L[(i+n-1)%n],B=L[i],den=A[2]*B[3]-A[3]*B[2],t=((B[0]-A[0])*B[3]-(B[1]-A[1])*B[2])/den;out.push([A[0]+A[2]*t,A[1]+A[3]*t]);}return out;};
  let core=inset(base,r);for(let k=0;k<20;k++){const okw=core[1][0]-core[0][0]>0.01&&core[2][0]-core[3][0]>0.01&&core[3][1]-core[0][1]>0.01;if(okw)break;r*=0.8;core=inset(base,r);}
  const distSeg=(x,y,a,b)=>{const dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy)));return Math.hypot(x-a[0]-t*dx,y-a[1]-t*dy);};
  const inPoly=(x,y)=>{let s=0;for(let i=0;i<4;i++){const a=core[i],b=core[(i+1)%4];const c=(b[0]-a[0])*(y-a[1])-(b[1]-a[1])*(x-a[0]);if(c<0)return false;}return true;};
  const inside=(x,y)=>inPoly(x,y)||Math.min(...core.map((a,i)=>distSeg(x,y,a,core[(i+1)%4])))<=r;
  const out=[];for(let k=0;k<N;k++){const a=2*Math.PI*(k+0.5)/N,c=Math.cos(a),s2=Math.sin(a);let lo=0,hi=Math.hypot(Math.max(wf,wb),h);
    for(let i=0;i<40;i++){const m=(lo+hi)/2;if(inside(m*c,m*s2))lo=m;else hi=m;}out.push([lo*c,lo*s2]);}
  return out;
}
function simpPoly(p){const q=p.slice();let ch=true;while(ch){ch=false;for(let i=0;i<q.length&&q.length>3;i++){const a=q[(i+q.length-1)%q.length],b=q[i],c=q[(i+1)%q.length];
  const cr=(b[0]-a[0])*(c[1]-b[1])-(b[1]-a[1])*(c[0]-b[0]);if(Math.abs(cr)<1e-3*((c[0]-a[0])**2+(c[1]-a[1])**2)){q.splice(i,1);ch=true;break;}}}return q;}
// tilbehørs-form: "36" = rund, "40x22" = afrundet aflang, "40/30x22" = afrundet trapez (bred side forrest)
function parseAcc(str){return String(str||'').split(/[\s;]+/).map(t=>{const m=t.replace(/,/g,'.').match(/^(\d+(?:\.\d+)?)(?:\/(\d+(?:\.\d+)?))?(?:[x×*](\d+(?:\.\d+)?))?$/i);
  if(!m)return null;const a=+m[1],b=m[2]?+m[2]:a,h=m[3]?+m[3]:null;if(a<8||a>150)return null;if(h){const H=Math.max(8,Math.min(150,h)),bb=Math.max(8,Math.min(150,b)),aa=Math.max(8,a),tp=1.6*H;return {wf:Math.min(aa,bb+tp),wb:Math.min(bb,aa+tp),h:H,round:false};}return h?null:{d:a,round:true};}).filter(Boolean).slice(0,6);}
// ================= HOLDER TIL HÅNDSTØVSUGER =================
// x langs væggen, y ud fra væggen (væg ved y<0, bagplade y∈[0,bt]), z op. Støvsugeren hænger med mundstykket nedad i en skrå kop.
function buildVacHolder(P){
  const warn=[],o=[],c=P.vc,t=P.vt,bt=P.vbt,H=P.vH,N=72;
  const Wt=P.vW+2*c,Dt=P.vD+2*c,Rt=Math.min(P.vR+c,Math.min(Wt,Dt)/2),Wb=Math.min(P.vWn+2*c,Wt),Db=Math.min(P.vDn+2*c,Dt),Rb=Math.min(Rt,Math.min(Wb,Db)/2);
  const tap=Math.max((Wt-Wb)/2,(Dt-Db)/2);if(tap>H)warn.push('Koppen skrår mere end 45° – gør den højere eller mundstykkets mål større.');
  const cy=bt+Dt/2+t-0.4;   // koppen rører bagpladen
  const sh=(pts,dy)=>pts.map(([x,y])=>[x,y+dy]);
  // form: afrundet firkant/oval eller trapez/æg (forskellig bredde forrest og bagest)
  const kf=P.vshape==='trap'?Math.max(0.2,Math.min(5,P.vWf/P.vW)):1;
  const shp=(w,d,r)=>kf===1?rectByAngle(w,d,r,N):(kf<1?trapShape(w*kf,w,d,r,N):trapShape(w,w/kf,d,r,N));
  const IR=[{pts:sh(shp(Wb,Db,Rb),cy),z:0},{pts:sh(shp(Wt,Dt,Rt),cy),z:H}];
  const OR=[{pts:sh(shp(Wb+2*t,Db+2*t,Rb+t),cy),z:0},{pts:sh(shp(Wt+2*t,Dt+2*t,Rt+t),cy),z:H}];
  loftShell(o,OR,IR);
  // tilbehør: rør med en kant i bunden, som værktøjet hviler på
  const ds=parseAcc(P.vacc);
  const wmax=Math.max(Wt,kf>1?Wt*kf:Wt);let xR=wmax/2+t,xL=-xR;const tubes=[];
  ds.forEach((A,i)=>{const right=P.vside==='right'||(P.vside==='both'&&i%2===0);
    const hw=A.round?A.d/2+c+t:Math.max(A.wf,A.wb)/2+c+t,hd=A.round?hw:A.h/2+c+t;
    const x=right?xR+hw-0.4+P.vgap:xL-hw+0.4-P.vgap;if(right)xR=x+hw;else xL=x-hw;
    const y=bt+hd-0.4,ha=Math.min(P.vha,H);tubes.push({x,y,hw,hd});
    const S=(w,b,h,r)=>(A.round?circ(0,0,w/2,64):simpPoly(trapShape(w,b,h,r,96))).map(([u,v])=>[u+x,v+y]);
    const rr0=A.round?0:Math.min(6,A.h/2);
    const out=A.round?S(A.d+2*c+2*t):S(A.wf+2*c+2*t,A.wb+2*c+2*t,A.h+2*c+2*t,rr0+c+t);
    const inn=A.round?S(A.d+2*c):S(A.wf+2*c,A.wb+2*c,A.h+2*c,rr0+c);
    const lip=A.round?S(Math.max(4,A.d+2*c-6)):S(Math.max(4,A.wf+2*c-6),Math.max(4,A.wb+2*c-6),Math.max(4,A.h+2*c-6),Math.max(0.5,rr0+c-3));
    extrude(o,out,[inn],H-ha,H,MAP_Z);
    extrude(o,out,[lip],H-ha-1.6,H-ha+0.01,MAP_Z);
    if(P.vgap>0.01)box(o,right?x-hw-P.vgap-0.6:x+hw-0.6,right?x-hw+0.6:x+hw+P.vgap+0.6,bt-0.1,bt+Math.min(4,hd),H-ha-1.6,H);});
  // bagplade
  const x0=Math.min(xL,-wmax/2-t)-2,x1=Math.max(xR,wmax/2+t)+2,mt=P.vmount,stand=mt==='stand',zb=stand?-P.vleg:0;
  const plate=[[x0,zb],[x1,zb],[x1,H],[x0,H]];
  let feats=[];
  if(mt==='screw'){const e=Math.max(P.vshd/2+3,8);for(const x of [x0+e,x1-e])for(const z of (H>4*e?[e,H-e]:[H/2]))feats.push(...screwFeats(x,z,P.vsd,P.vshd,bt,'s'+x+z));}
  if(mt==='magnet'){if(bt<magNeed(P)-1e-6)warn.push(`Bagpladen er for tynd til magneterne – gør den mindst ${f1n(magNeed(P))} mm.`);
    else{const e=P.magD/2+4,zs=H>=2*e+P.magD+3?[e,H-e]:[H/2];
      if(H<P.magD+3)warn.push('Pladen er for lav til magneterne – gør koppen højere.');
      else feats=magFeats(zs.flatMap(z=>[[x0+e,z],[x1-e,z]]),P);}}
  if(feats.length)layered(o,plate,feats,-bt,0,mt==='magnet',MAP_Y);else extrude(o,plate,[],-bt,0,MAP_Y);
  // fod til bordet
  if(stand){const fd=Math.max(P.vfd,cy+Dt/2+t+10),fw=x1-x0;box(o,x0,x1,0.01-bt,fd,zb,zb+P.vft);
    // skrå støtte mellem plade og fod i siderne
    {const g=Math.min(fd-bt-2,P.vleg*0.8);if(g>3)for(const xs of [x0,x1-4])extrude(o,[[bt-0.1,zb+P.vft-0.1],[bt+g,zb+P.vft-0.1],[bt-0.1,zb+P.vft+g]],[],xs,xs+4,MAP_X);}
    if(P.vleg<10)warn.push('Benet er kort – mundstykket kan ramme bordet.');}
  // SKÅDIS-kroge bag på pladen
  let skadis=false;
  if(mt==='skadis'){const hk=[],Q={sbt:bt,Tb:P.Tb,hookPos:P.hookPos,skLow:P.skLow};skWallHooks(hk,Q,0,-H,x1-x0);
    for(const v of tf(hk,(u,v,w)=>[x1-w,-u,v+H]))o.push(v);skadis=true;}
  const b=bboxOf(o);
  // printes på hovedet (koppens top på pladen) – standeren printes som den står
  const print=stand?o:tf(o,(x,y,z)=>[x,-y,H-z]);
  // spøgelse: støvsugeren i koppen
  const g=[],gs=(w,d,r,dy)=>sh(shp(w,d,r),dy);
  loftShell(g,[{pts:gs(P.vWn,P.vDn,Math.min(P.vR,Math.min(P.vWn,P.vDn)/2),cy),z:-15},{pts:gs(P.vW,P.vD,P.vR,cy),z:H},{pts:gs(P.vW,P.vD,P.vR,cy),z:H+220}],
    [{pts:gs(P.vWn*0.5,P.vDn*0.5,2,cy),z:-15},{pts:gs(P.vW*0.5,P.vD*0.5,2,cy),z:H},{pts:gs(P.vW*0.5,P.vD*0.5,2,cy),z:H+220}]);
  return {tris:print,view:o,ghost:g,warn,dims:[b.mx[0]-b.mn[0],b.mx[1]-b.mn[1],b.mx[2]-b.mn[2]],tubes,cy,skadis,ntube:ds.length,x0,x1,H,stand};
}
