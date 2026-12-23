// ชุดเชดเดอร์ของตู้ปลา ทุกวัสดุใช้แสงใต้น้ำชุดเดียวกัน (COMMON) ภาพจึงกลืนเป็นฉากเดียว
export const COMMON = /* glsl */`
precision highp float;
uniform float uT, uW, uH, uD, uLevel;
uniform sampler2D uCaus;
float h11(float p){ p=fract(p*.1031); p*=p+33.33; p*=p+p; return fract(p); }
float h21(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float h31(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+1.),f.x),f.y); }
float n3(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+1.),f.x),f.y),f.z); }
float fbm3(vec3 p){ return n3(p)*.5+n3(p*2.03+7.1)*.25+n3(p*4.1+3.7)*.125+n3(p*8.3+1.3)*.0625; }
// สีของน้ำที่ความลึกต่าง ๆ
vec3 waterCol(vec3 p){
  float y=clamp(p.y/uLevel,0.,1.), x=p.x/uW*2.;
  vec3 c=mix(vec3(.005,.030,.040),vec3(.035,.160,.185),pow(y,1.7));
  return c*(1.-.4*x*x);
}
vec3 caustic(vec3 p){
  vec2 uv=(p.xz+p.y*vec2(.28,.12))/(uH*.62);
  vec3 c=vec3(texture2D(uCaus,uv).r,texture2D(uCaus,uv+.004).r,texture2D(uCaus,uv+.008).r);
  return c*smoothstep(-.1,.5,1.-(uLevel-p.y)/uLevel*.75);
}
float lamp(vec3 p){ float y=clamp(p.y/uLevel,0.,1.); return mix(.62,1.2,y)*(1.-.3*pow(abs(p.x/uW*2.),2.5)); }
vec3 underwater(vec3 c, vec3 p){
  float d=max(0.,-p.z)/uD, top=clamp((uLevel-p.y)/uLevel,0.,1.);
  c*=exp(-(d*1.0+top*.28)*vec3(.42,.12,.11));
  return mix(waterCol(p),c,exp(-d*.5));
}
vec3 tone(vec3 c){ c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14); return pow(clamp(c,0.,1.),vec3(1./2.2)); }
`;

export const CAUSTIC_F = /* glsl */`
precision highp float; varying vec2 vUv; uniform float uT;
#define TAU 6.28318530718
void main(){
  float time=uT*.42+23.; vec2 p=mod(vUv*TAU,TAU)-250.; vec2 i=p; float c=1.;
  for(int n=0;n<5;n++){ float t=time*(1.-(3.5/float(n+1)));
    i=p+vec2(cos(t-i.x)+sin(t+i.y),sin(t-i.y)+cos(t+i.x));
    c+=1./length(vec2(p.x/(sin(i.x+t)/.005),p.y/(cos(i.y+t)/.005))); }
  c/=5.; c=1.17-pow(c,1.4); float v=pow(abs(c),8.);
  gl_FragColor=vec4(vec3(clamp(v*.8,0.,1.)),1.);
}`;

export const FLAT_V = /* glsl */`varying vec2 vUv; varying vec3 vP;
void main(){ vUv=uv; vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;

export const WALL_F = COMMON + /* glsl */`varying vec2 vUv; varying vec3 vP;
uniform float uSide,uGreen; uniform sampler2D uGrain;
void main(){
  if(uSide>.5){ // กระจกข้างสะท้อนภาพในตู้: ยิงแสงสะท้อนไปหาพื้นทรายหรือผนังหลัง
    vec3 e=vec3(0.,uH*.5,uH*1.539), d=normalize(vP-e); d.x=-d.x;
    float tb=(-uD-vP.z)/d.z, tf=d.y<0.?(uH*.12-vP.y)/d.y:1e5, tu=d.y>0.?(uLevel-vP.y)/d.y:1e5, t=min(tb,min(tf,tu));
    vec3 q=vP+d*t, c;
    if(t==tf){ vec3 g=pow(texture2D(uGrain,q.xz/uH*2.6).rgb,vec3(2.2)); c=g*(.5+caustic(q)*.8); float gr=smoothstep(.62-uGreen*.35,.8-uGreen*.3,n2(q.xz/uH*vec2(9.,16.))); c=mix(c,vec3(.035,.11,.02)*(.5+n2(q.xz/uH*60.)),gr*.85); c=underwater(c,q); }
    else if(t==tu){ c=waterCol(q)*1.5+vec3(.2,.32,.34)*texture2D(uCaus,q.xz/uH*.9).r; }
    else { c=waterCol(q); float x=q.x/uH, h=.45+.3*n2(vec2(x*9.,2.)); float bl=smoothstep(.2,.85,n2(vec2(x*17.+n2(vec2(floor(x*8.),5.))*q.y/uH*3.+sin(uT*.8+q.y/uH*4.)*.12,1.)))*(.6+.6*n2(vec2(x*70.,q.y/uH*3.)))*smoothstep(h+.12,h-.1,q.y/uH)*smoothstep(uW*.12,uW*.34,abs(q.x)); c=mix(c,vec3(.03,.11,.025)*(.5+q.y/uH*1.6),bl*.9); }
    float fr=.34+.5*pow(1.-abs(d.x),3.);
    c=mix(waterCol(vP)*.55,c,fr); c+=vec3(.10,.2,.2)*exp(-(uD+vP.z)/uH*90.)*.25;
    gl_FragColor=vec4(tone(c),1.); return;
  }
  vec3 c=waterCol(vP)*.82;
  float a=vP.x/uH+(uLevel-vP.y)/uH*.22;
  float r=n2(vec2(a*7.+uT*.05,uT*.12))*n2(vec2(a*17.-uT*.07,3.+uT*.09));
  c+=vec3(.05,.14,.145)*r*pow(clamp(vP.y/uLevel,0.,1.),1.8);
  gl_FragColor=vec4(tone(c),1.);
}`;

export const SAND_V = /* glsl */`attribute float aAo; varying vec3 vP,vN; varying float vAo;
void main(){ vP=position; vN=normal; vAo=aAo; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`;
export const SAND_F = COMMON + /* glsl */`varying vec3 vP,vN; varying float vAo;
uniform sampler2D uGrain; uniform vec4 uBlob[24]; uniform int uBlobs;
void main(){
  vec2 q=vP.xz/uH;
  vec3 g=texture2D(uGrain,q*2.6).rgb, g2=texture2D(uGrain,q.yx*1.1+.37).rgb;
  vec3 alb=pow(mix(g,g2,.35),vec3(2.2))*(.82+.36*n2(q*5.));
  vec3 n=normalize(vN); n.xz+=(g.rg-g2.gr)*.55; n=normalize(n);
  float sh=1.;
  for(int i=0;i<24;i++){ if(i>=uBlobs)break; vec2 d=(vP.xz-uBlob[i].xy)/vec2(uBlob[i].z,uBlob[i].z*.6); sh*=1.-uBlob[i].w*exp(-dot(d,d)*1.6); }
  float l=max(dot(n,normalize(vec3(.22,1.,.25))),0.);
  vec3 c=alb*((vec3(.30,.38,.40)*.45+vec3(1.,.95,.85)*l*.85*lamp(vP))*mix(sh,1.,.12)*vAo+caustic(vP)*vec3(1.,.98,.86)*2.1*sh*vAo);
  gl_FragColor=vec4(tone(underwater(c,vP)),1.);
}`;
export const CUT_F = COMMON + /* glsl */`varying vec2 vUv; varying vec3 vP; uniform sampler2D uGrain;
void main(){
  vec2 q=vP.xy/uH; float t=1.-vUv.y;
  vec3 g=pow(texture2D(uGrain,q*3.1).rgb,vec3(2.2));
  float peb=n2(q*60.)*.6+n2(q*130.)*.4;
  vec3 c=g*mix(1.,.42,smoothstep(.05,.9,t+n2(q*9.)*.3-.15))*(.55+.75*peb);
  c*=mix(vec3(1.),vec3(.62,.55,.45),smoothstep(.45,.75,t+n2(q*14.+4.)*.25-.1));
  c*=.42+.5*exp(-t*5.); c+=vec3(.25,.24,.2)*exp(-t*38.)*.5;
  c*=1.-.45*pow(abs(vP.x/uW*2.),4.);
  gl_FragColor=vec4(tone(c),1.);
}`;

export const ROCK_V = /* glsl */`varying vec3 vP,vN,vO; varying vec2 vUv;
void main(){ vO=position; vUv=uv; vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; vN=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*w; }`;
export const ROCK_F = COMMON + /* glsl */`varying vec3 vP,vN,vO; varying vec2 vUv; uniform float uWood,uSeed,uFloor,uMoss;
float hgt(vec3 p){
  if(uWood>.5) return n3(p*vec3(1.,1.,.8))*.42+n3(p*vec3(2.7,2.7,1.1))*.30+n3(p*vec3(5.2,5.2,1.9))*.2+n3(p*vec3(7.,7.,9.))*.08;
  return fbm3(p*3.)+.35*abs(n3(p*4.+9.)-.5);
}
void main(){
  vec3 p=uWood>.5?vec3(vUv.x*5.,vUv.y*46.+n3(vP*4./uH)*3.,uSeed):vO*4.2+uSeed, n=normalize(vN);
  if(uWood>.5) p=vec3(cos(vUv.y*6.283)*4.5,sin(vUv.y*6.283)*4.5,vUv.x*7.+uSeed);
  float e=.05,h=hgt(p);
  vec3 g=vec3(hgt(p+vec3(e,0,0)),hgt(p+vec3(0,e,0)),hgt(p+vec3(0,0,e)))-h;
  n=normalize(n-g*(uWood>.5?4.2:5.));
  vec3 alb;
  if(uWood>.5){ alb=mix(vec3(.05,.026,.014),vec3(.40,.24,.135),smoothstep(.3,.72,h)); alb*=.6+.7*n3(vP*11./uH); alb*=smoothstep(.22,.42,h)*.7+.3; }
  else { float v=fbm3(p*1.3+4.); alb=mix(vec3(.10,.105,.105),vec3(.42,.42,.39),smoothstep(.25,.7,v)); alb=mix(alb,vec3(.16,.12,.08),smoothstep(.5,.75,n3(p*.8+11.))*.6);
    float vein=smoothstep(.035,.0,abs(n3(p*1.1+20.)-.5)); alb=mix(alb,vec3(.6,.6,.56),vein*.6); alb*=smoothstep(.10,.40,h)*.7+.3; }
  float mo=smoothstep(.62,.9,n.y*.55+n3(vP*8./uH)*.75)*uMoss; vec3 ms=mix(vec3(.02,.06,.012),vec3(.13,.24,.04),n3(vP*60./uH)); alb=mix(alb,ms,mo);
  float l=max(dot(n,normalize(vec3(.25,1.,.35))),0.), up=.5+.5*n.y, ao=smoothstep(0.,.11,(vP.y-uFloor)/uH)*.65+.35;
  vec3 V=normalize(vec3(0.,uH*.5,uH*1.6)-vP);
  float sp=pow(max(dot(n,normalize(V+vec3(.2,1.,.2))),0.),28.)*.10;
  vec3 c=alb*((vec3(.20,.31,.35)*up*.8+vec3(1.,.97,.88)*l*1.35*lamp(vP))*ao+caustic(vP)*max(n.y,0.)*1.5)+sp*lamp(vP);
  gl_FragColor=vec4(tone(underwater(c,vP)),1.);
}`;

// พืชน้ำ: ใบเดียวกันทั้งหมด เปลี่ยนรูปด้วยค่าต่อใบ
export const PLANT_V = /* glsl */`uniform float uT,uH;
attribute vec3 iPos; attribute vec4 iA; attribute vec4 iB; attribute vec4 iC;
varying vec3 vP,vN,vCol; varying vec2 vQ; varying float vHt,vLeaf;
void main(){
  float t=uv.y, lean=max(iB.x,.02), ph=iA.w, len=iA.x;
  vec3 dir=vec3(cos(iA.z),0.,sin(iA.z)), up=vec3(0.,1.,0.);
  float tw=iB.z*(.4+t)+iB.y;
  vec3 tan_=dir*sin(lean*t)+up*cos(lean*t), s0=normalize(cross(dir,up)), nn=cross(s0,tan_);
  vec3 side=s0*cos(tw)+nn*sin(tw); 
  float leaf=iB.w, rib=(1.-pow(t,5.))*(.75+.25*sin(t*3.1)), lf=t<.22?.10:pow(sin(3.14159*pow((t-.2)/.8,.72)),.8)+.04;
  float w=iA.y*mix(rib,max(lf,.03),leaf);
  vec3 p=iPos+dir*len*(1.-cos(lean*t))/lean+up*len*sin(lean*t)/lean+side*(uv.x-.5)*w;
  float edge=(uv.x-.5)*2.; p+=normalize(cross(tan_,side))*edge*edge*w*.18;
  float y=max(p.y-iC.w,0.)/uH, a=pow(y,1.4)*uH*.085;
  p.x+=sin(uT*.85+ph+y*3.5)*a+sin(uT*.37+iPos.x*2.)*a*.8; p.z+=cos(uT*.7+ph*1.7+y*3.)*a*.5;
  vP=p; vN=normalize(cross(tan_,side)+side*edge*.35); vQ=uv; vCol=iC.rgb; vHt=y; vLeaf=leaf;
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`;
export const PLANT_F = COMMON + /* glsl */`varying vec3 vP,vN,vCol; varying vec2 vQ; varying float vHt,vLeaf;
void main(){
  vec3 n=normalize(vN); if(n.y<0.)n=-n;
  float e=abs(vQ.x-.5)*2., rib=smoothstep(.10,.0,e), vein=.5+.5*sin((vQ.y*46.-e*7.));
  vec3 alb=vCol*(.62+.7*n3(vP*vec3(26.,7.,26.)/uH))*(1.-.16*vein*vLeaf)*(1.-.10*(1.-vLeaf)*sin(vQ.x*26.));
  alb=mix(alb,alb*1.5+.012,rib*.55*vLeaf);
  alb=mix(alb,alb*vec3(1.35,1.05,.5),smoothstep(.75,1.,vQ.y)*.5);
  float l=abs(dot(n,normalize(vec3(.25,1.,.3)))), occ=smoothstep(-.02,.24,vHt)*.8+.2;
  vec3 V=normalize(vec3(0.,uH*.5,uH*1.6)-vP);
  float sp=pow(max(dot(n,normalize(V+vec3(.2,1.1,.1))),0.),26.);
  vec3 c=alb*((vec3(.22,.36,.36)*.8+vec3(1.,.98,.85)*(l*1.15+.25)*lamp(vP)*1.1)*occ+caustic(vP)*1.6*occ)+sp*vec3(.6,.75,.7)*.22*occ;
  c+=alb*vec3(.5,1.,.2)*pow(vQ.y,2.)*.35*lamp(vP);
  gl_FragColor=vec4(tone(underwater(c,vP)),1.);
}`;

// ปลาและของตกแต่งที่เด็กวาด
export const ART_V = /* glsl */`uniform float uPh,uTurn,uLen,uT,uSeedA,uAsp,uGo; uniform int uStyle;
varying vec2 vUv; varying vec3 vP,vN;
void main(){
  vec3 p=position, n=normal; vUv=uv;
  if(uStyle<4){
    float s=.5-p.x, A,k,hd,vy; // 0 หัว 1 หาง
    if(uStyle==0){A=.17;k=4.2;hd=.06;vy=.10;} else if(uStyle==1){A=.13;k=3.0;hd=.22;vy=.05;} else if(uStyle==2){A=.115;k=7.0;hd=.40;vy=.55;} else {A=.03;k=3.;hd=.1;vy=0.;}
    float env=hd+(1.-hd)*s*s, a=k*s-uPh, lat=A*env*sin(a)+uTurn*.42*s*s;
    float dl=A*(env*k*cos(a)+2.*(1.-hd)*s*sin(a))+uTurn*.84*s, th=atan(dl);
    // หดตามความยาวส่วนโค้ง ทำให้เห็นหางปัดจากด้านข้าง
    float cx=.5-(s-.5*s*s*dl*dl*.55), c=cos(th), sn=sin(th);
    float swing=smoothstep(.55,1.,s); 
    p=vec3(mix(p.x,cx,.9)+p.z*sn, p.y*(1.+swing*.10*sin(a+.6)*step(float(uStyle),2.5))+lat*vy, lat+p.z*c);
    n=normalize(vec3(n.x*c+n.z*sn,n.y,-n.x*sn+n.z*c));
    if(uStyle==3){ float b=sin(uPh), q=b*b*b*.5+b*.5; p.x*=1.+q*.22; p.y*=1.-q*.24; p.y+=.05*sin(uPh-1.2)*s; p.x+=.07*sin(uPh-1.4)*abs(position.y)*2.*s; p.z*=1.-q*.2; }
  } else if(uStyle==6){ // แมงกะพรุน: หมวกหุบพอง แรงส่งไล่ลงไปตามหนวด
    float v=.5-p.y/uAsp, rim=smoothstep(0.,.42,v), tail=smoothstep(.35,1.,v), q=sin(uPh-v*2.4);
    p.x*=1.-.17*q*rim*(1.-.5*tail); p.z*=1.-.17*q*rim; p.y*=1.+.06*sin(uPh-.3);
    p.x+=tail*.06*sin(uT*1.3+uSeedA+v*5.+position.x*5.); p.z+=tail*.08*cos(uT*1.1+uSeedA+v*4.+position.x*7.);
  } else if(uStyle==7){ // เดิน: ยกขาสลับกันทีละช่วง ตัวโยกตามก้าว
    float v=.5-p.y/uAsp, leg=smoothstep(.5,.75,v), a=uPh+position.x*13.;
    p.y+=uGo*leg*max(0.,sin(a))*.22*(v-.5)*uAsp+(1.-v)*(.02*uGo*abs(sin(uPh))+.012*sin(uT*1.6+uSeedA)); p.x+=uGo*leg*.028*cos(a);
    float r=uGo*.05*sin(uPh), y=p.y+.5*uAsp; p.xy=vec2(p.x*cos(r)-y*sin(r),p.x*sin(r)+y*cos(r)-.5*uAsp);
  } else if(uStyle==8){ // เลื้อย: คลื่นวิ่งจากหัวไปหาง ความหนาตัวคงเดิม
    float s=.5-p.x, k=9.5, e=.35+.65*s, a=k*s-uPh, th=.085*(e*k*cos(a)+.65*sin(a)), y=p.y, lat=.05*e*sin(a*.8+1.)+uTurn*.42*s*s;
    p=vec3(p.x*.93+y*sin(th)*.8,y*cos(th)+.085*e*sin(a),p.z+lat); n=normalize(vec3(n.x+lat,n.y,n.z));
  } else {
    float b=uStyle==5?1.:0., y=max(p.y,0.); p.x+=b*(sin(uT*.95+uSeedA+y*2.6)*.10+sin(uT*.41+uSeedA*2.)*.05)*y*y; p.z+=b*cos(uT*.8+uSeedA+y*2.)*.06*y*y;
  }
  vec4 w=modelMatrix*vec4(p*uLen,1.); vP=w.xyz; vN=mat3(modelMatrix)*n;
  gl_Position=projectionMatrix*viewMatrix*w;
}`;
export const ART_F = COMMON + /* glsl */`uniform sampler2D uMap; uniform float uFade,uRain; varying vec2 vUv; varying vec3 vP,vN;
void main(){
  vec4 t=texture2D(uMap,vUv); float a=clamp((t.a-.5)/max(fwidth(t.a),.0001)+.5,0.,1.);
  if(a<.06||h21(gl_FragCoord.xy)>uFade)discard;
  vec3 alb=pow(t.rgb/max(t.a,.02),vec3(2.2)), n=normalize(vN), V=normalize(vec3(0.,uH*.5,uH*1.6)-vP);
  float wrap=clamp(dot(n,normalize(vec3(.18,1.,.5)))*.55+.45,0.,1.);
  float sp=pow(max(dot(n,normalize(normalize(V)+normalize(vec3(.15,1.,.35)))),0.),42.);
  float rim=pow(1.-abs(dot(n,V)),3.);
  vec3 light=vec3(.50,.60,.62)*.62+vec3(1.,.98,.92)*wrap*.92*lamp(vP)+caustic(vP)*(.22+.78*max(n.y,0.)+.25*wrap)*.62;
  vec3 c=alb*light+vec3(.8,.95,1.)*(sp*.22+rim*.05)*lamp(vP);
  if(uRain>0.){ vec3 r=pow(.5+.5*cos(6.283*(vUv.x*1.1+vUv.y*.5-uT*.28+vec3(0.,.33,.67))),vec3(1.6)); float lum=dot(c,vec3(.3,.55,.15)); c=mix(c,r*(.12+lum*1.7),.6)+r*(.5*rim+.35*sp)*uRain; } // เหลือบรุ้ง ยังเห็นลายเดิม
  float d=max(0.,-vP.z)/uD; c*=exp(-d*vec3(.40,.10,.08));
  c=mix(waterCol(vP),c,exp(-d*.42));
  gl_FragColor=vec4(tone(c),a);
}`;

export const SURF_F = COMMON + /* glsl */`varying vec2 vUv; varying vec3 vP; uniform sampler2D uRefl; uniform mat4 uRM;
float wv(vec2 p){ p+=.25*vec2(n2(p*.9+3.),n2(p*.9+9.)); return n2(p*1.1+uT*vec2(.25,.16))*.6+n2(p*2.3-uT*vec2(.22,.32))*.3+n2(p*5.1+uT*vec2(-.4,.5))*.10; }
void main(){
  vec2 q=vP.xz/uH*vec2(3.2,3.6); float e=.08,h=wv(q); vec2 g=vec2(wv(q+vec2(e,0.))-h,wv(q+vec2(0.,e))-h)/e;
  vec4 s=uRM*vec4(vP.x+g.x*uH*.045,vP.y,vP.z+g.y*uH*.08,1.);
  vec3 r=pow(texture2D(uRefl,clamp(s.xy/s.w,.002,.998)).rgb,vec3(2.2));
  float f=clamp(-vP.z/uD,0.,1.);
  float glint=smoothstep(.55,1.5,abs(g.y)+abs(g.x)*.5), cs=texture2D(uCaus,vP.xz/uH*.9).r;
  float sw=smoothstep(-.9,1.1,g.y);
  vec3 c=r*(.55+.95*sw)+vec3(.012,.045,.052)*(.4+sw);
  float lampSpot=exp(-pow((f-.42)*2.6+g.y*.55,2.))*(1.-.5*pow(abs(vP.x/uW*2.),2.));
  c+=vec3(.85,.97,1.)*(pow(glint,2.)*.25+smoothstep(.38,1.1,g.y+g.x*.3)*lampSpot*.7+cs*cs*.10);
  c+=vec3(.55,.75,.78)*exp(-f*22.)*.25;
  c=mix(c,waterCol(vP),.10+.22*f);
  gl_FragColor=vec4(tone(c),1.);
}`;
export const AIR_F = COMMON + /* glsl */`varying vec2 vUv; varying vec3 vP;
void main(){
  float wob=(n2(vec2(vP.x/uH*6.,uT*.5))-.5)*.006*uH+(n2(vec2(vP.x/uH*19.,uT*.9))-.5)*.002*uH;
  float y=(vP.y-uLevel-wob)/(uH-uLevel); // 0 = ผิวน้ำ
  float x=vP.x/uW*2.;
  vec3 c=mix(vec3(.05,.075,.08),vec3(.012,.016,.018),smoothstep(.1,.75,y))*(1.-.4*x*x)+vec3(1.1,1.2,1.15)*exp(-pow((y-1.02)*5.,2.))*smoothstep(1.04,.8,abs(x));
  c+=vec3(.9,1.,1.)*exp(-pow((y-.02)*18.,2.))*.6;
  c*=1.-.55*exp(-pow((y-.17)*13.,2.));
  float under=smoothstep(0.,-.30,y);
  vec3 u=vec3(.35,.62,.66)*(.35+.3*n2(vec2(vP.x/uH*11.,uT*.7)));
  float a=y>0.?1.:(1.-under)*.75; c=y>0.?c:u;
  gl_FragColor=vec4(tone(c),a);
}`;
export const RAY_F = COMMON + /* glsl */`varying vec2 vUv; varying vec3 vP; uniform float uK;
void main(){
  float d=(uLevel-vP.y)/uLevel, a=(vP.x/uH+uK*3.)/(1.+d*.25)+d*(.16+.06*uK);
  float r=n2(vec2(a*6.+uT*.06,uT*.10+uK*9.)); r*=n2(vec2(a*15.-uT*.08,uT*.13+4.)); r=smoothstep(.16,.75,r);
  r*=pow(clamp(1.-d,0.,1.),.9)*(1.-pow(abs(vP.x/uW*2.),4.))*smoothstep(0.,.03,d);
  gl_FragColor=vec4(vec3(.50,.76,.74)*r*.095,1.);
}`;

export const DOT_V = /* glsl */`attribute float aS; attribute float aK; uniform float uPx; varying float vK; varying vec3 vP;
void main(){ vK=aK; vP=position; vec4 m=viewMatrix*vec4(position,1.); gl_Position=projectionMatrix*m; gl_PointSize=max(aS*uPx/-m.z,aS>0.?1.2:0.); }`;
export const BUB_F = COMMON + /* glsl */`varying float vK; varying vec3 vP;
void main(){
  vec2 q=gl_PointCoord*2.-1.; float r=length(q); if(r>1.)discard;
  float rim=smoothstep(.55,.95,r)*smoothstep(1.,.93,r);
  float hi=smoothstep(.32,.0,length(q-vec2(-.32,-.42)))+smoothstep(.22,.0,length(q-vec2(.35,.48)))*.45;
  float top=smoothstep(.2,-1.,q.y);
  vec3 c=vec3(.6,.9,.95)*(rim*(.35+.5*top))+vec3(1.)*hi*.85+waterCol(vP)*.15; float a=clamp(rim*.65+hi*.9+.07,0.,1.);
  gl_FragColor=vec4(tone(c*lamp(vP)),a*exp(vP.z/uD*.7));
}`;
export const SPARK_F = COMMON + /* glsl */`varying float vK; varying vec3 vP;
void main(){ // vK 0-1 = ดาวทอง, 1-2 = ประกายลาวา ส่วนทศนิยมคืออายุที่เหลือ
  vec2 q=gl_PointCoord*2.-1.; float ember=step(1.,vK), k=fract(vK), r=length(q);
  float star=1.-smoothstep(.72,.86,pow(abs(q.x),.62)+pow(abs(q.y),.62)), dot_=smoothstep(1.,0.,r);
  vec3 c=mix(vec3(1.,.62,.05)+smoothstep(.3,0.,r)*vec3(.2,.5,.5),vec3(1.6,.55,.1)+smoothstep(.35,0.,r),ember); float a=mix(star,dot_,ember)*smoothstep(0.,.35,k);
  gl_FragColor=vec4(tone(c),clamp(a,0.,1.));
}`;
export const DUST_F = COMMON + /* glsl */`varying float vK; varying vec3 vP;
void main(){ float r=length(gl_PointCoord*2.-1.); gl_FragColor=vec4(vec3(.75,.92,.9),smoothstep(1.,.0,r)*.26*vK*lamp(vP)); }`;

export const COIN_V = /* glsl */`varying vec3 vP,vN,vL,vLN; varying mat3 vM;
void main(){ mat4 m=modelMatrix*instanceMatrix; vL=position; vLN=normal; vM=mat3(m); vec4 w=m*vec4(position,1.); vP=w.xyz; vN=mat3(m)*normal; gl_Position=projectionMatrix*viewMatrix*w; }`;
export const COIN_F = COMMON + /* glsl */`varying vec3 vP,vN,vL,vLN; varying mat3 vM;
float emb(vec2 p){
  float r=length(p), ring=smoothstep(.035,.0,abs(r-.80)-.035);
  float body=length((p-vec2(.10,0.))/vec2(.40,.25))-1.;
  vec2 t=p-vec2(-.26,0.); float tail=max(abs(t.y)+t.x*.95-.02,-t.x-.27);
  float f=max(smoothstep(.10,-.10,body),smoothstep(.04,-.04,tail)*step(p.x,-.2));
  f-=smoothstep(.055,.03,length(p-vec2(.30,.06)))*.8;
  return ring*.8+f;
}
void main(){
  vec3 n=normalize(vN);
  if(abs(vLN.z)>.7){ float e=.02,s=sign(vLN.z),h=emb(vL.xy); vec2 g=vec2(emb(vL.xy+vec2(e,0.))-h,emb(vL.xy+vec2(0.,e))-h)/e;
    n=normalize(vM*normalize(vec3(-g*.13,s))); }
  vec3 V=normalize(vec3(0.,uH*.5,uH*1.6)-vP), r=reflect(-V,n);
  float up=r.y*.5+.5; vec3 env=mix(vec3(.16,.10,.04),vec3(1.25,1.15,.95),smoothstep(.30,.95,up)); env+=vec3(2.4)*smoothstep(.93,.99,dot(r,normalize(vec3(.1,1.,.3))));
  env+=vec3(.55,.5,.4)*smoothstep(.5,1.,r.z);
  float h=abs(vLN.z)>.7?emb(vL.xy):.5;
  vec3 c=vec3(1.,.50,.055)*(env+.16)*(.62+.42*h)+caustic(vP)*vec3(1.,.8,.4)*.35;
  float d=max(0.,-vP.z)/uD; c=mix(waterCol(vP),c,exp(-d*.4));
  gl_FragColor=vec4(tone(c),1.);
}`;
export const PEL_F = COMMON + /* glsl */`varying vec3 vP,vN,vL,vLN; varying mat3 vM;
void main(){ vec3 n=normalize(vN); float l=clamp(n.y*.5+.55,0.,1.); vec3 c=mix(vec3(.30,.10,.03),vec3(.62,.28,.08),n3(vL*5.+vM[0]*9.))*(l*1.3+.2); gl_FragColor=vec4(tone(underwater(c,vP)),1.); }`;
