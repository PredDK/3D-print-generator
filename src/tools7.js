
// ================= KØLESKABSSKUFFE =================
// Koordinater (højre skinne): x = dybde (0 = hyldens forkant), y = til siden (box-siden er y<0), z op (0 = hyldens underside).
function mirrorY(t){const o=new Array(t.length);for(let i=0;i<t.length;i+=9){for(let k=0;k<3;k++){const s=[0,6,3][k];o[i+k*3]=t[i+s];o[i+k*3+1]=-t[i+s+1];o[i+k*3+2]=t[i+s+2];}}return o;}
function fridgeDims(P){
  const c=P.fc,tw=P.ftw,hr=P.fhr,gd=P.fgd,gh=P.fft+2*c,bl=2,tl=2,lw=gd+2;
  const bh=bl+gd+gh+tl,zs1=-hr+bh-tl;
  const wall=1.6,tc=P.ftc,pa=(tw-tc)/2-c,pb=(tw+tc)/2+c,zc0=-hr+bh+wall,zc1=-wall;
  return {c,tw,hr,gd,gh,bl,tl,lw,bh,zs1,wall,tc,pa,pb,zc0,zc1,zc:(zc0+zc1)/2};
}
// ét skinnestykke (x0..x1), krog i enden 'front'/'back' (eller ingen), lomme til samlestykket i den indre ende
function railPiece(P,F,x0,x1,hook,pocketAt,Lp){
  const o=[],{c,tw,hr,gd,gh,lw,bh,zs1,pa,pb,zc0,zc1,zc}=F,p=P.fp,dp=P.fpin/2+0.15;
  // pinhuller i lommeområdet
  const holes=[];if(pocketAt){const dir=pocketAt==='end'?-1:1,xe=pocketAt==='end'?x1:x0;
    for(let k=0;;k++){const x=xe+dir*(p/2+k*p);if(Math.abs(x-xe)>Lp-p/2+1e-6)break;holes.push(circ(x,zc,dp,24));}}
  const web=[[x0,-hr],[x1,-hr],[x1,0],[x0,0]];
  // web i tre lag (y): ydre, midte med lomme, indre
  extrude(o,web,holes,-pa,0,MAP_Y);                 // y∈[0,pa]
  extrude(o,web,holes,-tw,-pb,MAP_Y);               // y∈[pb,tw]
  if(pocketAt){const xa=pocketAt==='end'?x1-Lp:x0,xb=pocketAt==='end'?x1:x0+Lp;
    const mid=pocketAt==='end'?[[x0,-hr],[x1,-hr],[x1,zc0],[xa,zc0],[xa,zc1],[x1,zc1],[x1,0],[x0,0]]
                              :[[x0,-hr],[x1,-hr],[x1,0],[x0,0],[x0,zc1],[xb,zc1],[xb,zc0],[x0,zc0]];
    extrude(o,mid,[],-pb-0.01,-pa+0.01,MAP_Y);}
  else extrude(o,web,[],-pb-0.01,-pa+0.01,MAP_Y);
  // underbjælke med rille (åben mod boksen), ekstruderet langs x
  const bar=[[-lw,-hr],[0.01,-hr],[0.01,-hr+bh],[-lw,-hr+bh],[-lw,zs1],[-lw+gd,zs1],[-lw+gd,zs1-gh],[-lw,zs1-gh-gd]];
  extrude(o,bar,[],x0,x1,MAP_X);
  // krog over hyldekanten
  if(hook){const T=P.fT,ht=P.fht,hl=P.fhl,sq=P.fsq;
    const xe=hook==='front'?x0:x1,s=hook==='front'?1:-1,xo=xe-s*(c+ht);   // krogen ligger uden for hyldekanten
    const pts=s>0?[[xo,-hr],[xe+0.01,-hr],[xe+0.01,0],[xe-c,0],[xe-c,T+c],[xe+hl,T+c],[xe+hl,T+c+ht],[xo,T+c+ht]]
                 :[[xe-0.01,-hr],[xo,-hr],[xo,T+c+ht],[xe-hl,T+c+ht],[xe-hl,T+c],[xe+c,T+c],[xe+c,0],[xe-0.01,0]];
    extrude(o,pts,[],-tw,0,MAP_Y);
    if(sq>0.05){const bx=xe+s*(hl-2.5),b=s>0?[[bx-2,T+c+0.01],[bx+2,T+c+0.01],[bx,T+c-sq]]:[[bx+2,T+c+0.01],[bx,T+c-sq],[bx-2,T+c+0.01]];
      extrude(o,s>0?b.slice().reverse():b,[],-tw,0,MAP_Y);}
    // underbjælken følger med ud til krogen
    extrude(o,bar,[],s>0?xo:xe-0.01,s>0?xe+0.01:xo,MAP_X);
  }
  return o;
}
function buildFridge(P0){
  const warn=[];let P={...P0};
  {const F0=fridgeDims(P),dp=P.fpin+0.3,needH=F0.bh+2*F0.wall+Math.max(6,dp+3)+2*P.fc;
   if(P.fhr<needH){P.fhr=Math.ceil(needH*2)/2;warn.push(`Skinnen er gjort ${f1n(P.fhr)} mm høj, så der er plads til rillen og låsestiften.`);}
   const needT=P.ftc+2*P.fc+2.4;if(P.ftw<needT){P.ftw=Math.ceil(needT*10)/10;warn.push(`Skinnen er gjort ${f1n(P.ftw)} mm tyk, så samlestykket kan være der.`);}
   const needP=dp+1.2;if(P.fp<needP){P.fp=Math.ceil(needP*2)/2;warn.push(`Hulafstanden er gjort ${f1n(P.fp)} mm, så hullerne ikke løber sammen.`);}}
  const F=fridgeDims(P),{c,tw,hr,lw,zc0,zc1,tc,zs1,gd,gh}=F,p=P.fp;
  const Dmin=P.fDmin,Dmax=Math.max(P.fDmax,Dmin);let R=Dmax-Dmin;
  const ovMin=Math.max(3*p,15);let Lp=Math.ceil((R/2+ovMin)/p)*p;
  if(Lp>Dmin/2-5){Lp=Math.max(2*p,Math.floor((Dmin/2-5)/p)*p);R=Math.max(0,2*(Lp-ovMin));warn.push(`Med den korteste dybde kan skinnen kun forlænges ${f1n(Math.max(0,R))} mm – vælg et mindre spænd.`);}
  const Lc=2*Lp-0.6,Lf=Dmin/2,Lb=Dmin-Lf;
  // stykker i samlet position ved den viste dybde
  const Dv=Math.max(Dmin,Math.min(Dmin+Math.max(0,R),P.fDv||Dmin)),g=Math.round((Dv-Dmin)/p)*p;
  const front=railPiece(P,F,0,Lf,'front','end',Lp),back=railPiece(P,F,Lf,Lf+Lb,'back','start',Lp);
  const conn=[];{const hl=[];for(let j=0;;j++){const x=p/2+j*p;if(x>Lc-p/2+1e-6)break;hl.push(circ(x,(zc0+zc1)/2-(zc0+c),P.fpin/2+0.15,24));}
    extrude(conn,[[0,0],[Lc,0],[Lc,zc1-zc0-2*c],[0,zc1-zc0-2*c]],hl,-(F.pb-c),-(F.pa+c),MAP_Y);}
  const pin=[];{const r=P.fpin/2-0.1;extrude(pin,circ(0,0,r,24),[],0,tw+1.5,MAP_Z);extrude(pin,circ(0,0,r+1.5,24),[],0,1.2,MAP_Z);}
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
  const cf=tf(conn,(x,y,z)=>[x,z,-y]);place(cf);place(cf);
  // stifter (4 stk)
  const pins=[];for(let i=0;i<4;i++)pins.push(...tf(pin,(x,y,z)=>[x+i*(P.fpin+5),y,z]));place(pins);
  const rails=[].concat(...parts);
  // boksen står som den sidder (flangerne opad, 45° underside)
  const b=bboxOf(m.box),boxP=tf(m.box,(x,y,z)=>[x-b.mn[0],y-b.mn[1],z-b.mn[2]]);
  return {rails,boxP};
}
