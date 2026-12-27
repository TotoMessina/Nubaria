const ENCABEZADO = 'precision highp float;precision highp int;precision highp sampler2D;\n';

/** Cielo con nubes y, debajo del horizonte, el mar de bruma. Trabaja con luz lineal. */
export const cieloF = ENCABEZADO + `
in vec2 q;out vec4 o;
uniform vec3 uHor,uCen,uSol,uSolCol,uR,uU,uF,uOjo;uniform vec2 uT;uniform float uSeg,uNoche,uNubes,uAgua;
float az(vec2 p){uvec2 i=uvec2(ivec2(p));uint n=i.x*1597334677u^i.y*3812015801u;n=(n^(n>>15))*2246822519u;n^=n>>13;n*=3266489917u;n^=n>>16;return float(n)/4294967295.;}
float nz(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(az(i),az(i+vec2(1,0)),f.x),mix(az(i+vec2(0,1)),az(i+1.),f.x),f.y);}
float fbm(vec2 p,int n){float v=0.,a=.5;for(int i=0;i<n;i++){v+=a*nz(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.7;a*=.5;}return v;}
void main(){
  vec3 d=normalize(uF+uR*q.x*uT.x+uU*q.y*uT.y);
  // En un mundo de agua no hay cielo: el azul se aclara hacia arriba, con la luz que tiembla.
  if(uAgua>.5){
    float t=smoothstep(.25,1.,d.y);vec2 p=d.xz/max(d.y,.2)*2.2;
    o=vec4(mix(uHor,uCen*1.15,t)*(1.+t*.5*(fbm(p+uSeg*.12,3)-.5+pow(1.-abs(2.*nz(p*1.7-uSeg*.17)-1.),6.)*.5)),1);return;
  }
  float s=max(dot(d,uSol),0.),alto=max(d.y,0.),lim=1.-.85*uNubes;
  vec3 halo=uSolCol*(pow(s,6.)*.1+pow(s,48.)*.3+pow(s,600.)*1.2)*lim,luz=uSolCol*1.1+(uHor+uCen)*.45;
  vec3 c=mix(uHor,uCen,1.-exp(-alto*3.4))+halo;
  if(d.y>0.){
    c+=uSolCol*30.*smoothstep(.99982,.99992,s)*lim;
    float l=dot(d,-uSol);
    if(uNoche>0.){
      vec3 e=floor(d*170.);float r=az(e.xy+e.z*57.),br=smoothstep(.5,.0,length(fract(d*170.)-.5));
      c+=uNoche*step(.9965,r)*br*(.15+1.4*pow(fract(r*7919.),4.))*smoothstep(.02,.35,d.y);
      vec3 m=vec3(.95,.97,1.)*(.55+.45*fbm(d.xy*46.,4));c+=uNoche*(m*1.3*smoothstep(.99935,.99945,l)+vec3(.05,.06,.09)*pow(max(l,0.),160.));
    }
    vec2 p=d.xz/(d.y+.12)*1.15+vec2(uSeg*.006,uSeg*.0025);
    float n=fbm(p+fbm(p*.7,3)*.5,6),corte=mix(.53,.27,uNubes),a=smoothstep(corte,corte+.24,n);
    if(a>0.){
      float n2=fbm(p+uSol.xz*.13+fbm(p*.7,3)*.5,4),claro=clamp(.62+(n-n2)*2.6-(n-corte)*.7,.12,1.);
      vec3 nube=mix((uHor+uCen)*.42,luz,claro)*mix(1.,.62,uNubes)+halo*(1.-a)*1.5;
      c=mix(c,nube,a*smoothstep(.0,.2,d.y)*.94);
    }
  }else{
    vec2 p=(uOjo.xz+d.xz*max(uOjo.y+6.,1.)/-d.y)*.021+vec2(uSeg*.008,uSeg*.003);
    vec2 w=vec2(fbm(p*.8+uSeg*.004,3),fbm(p*.8+9.-uSeg*.003,3));
    float n=fbm(p+w*1.3,5),n2=fbm(p+w*1.3+normalize(uSol.xz+.001)*.11,4),claro=clamp(.55+(n-n2)*3.2+(n-.5)*.9,.05,1.15);
    vec3 mar=mix(mix(uHor,uCen,.55)*.55,luz*.82,claro);
    c=mix(c,mar,smoothstep(.0,.16,-d.y));
  }
  o=vec4(c,1);
}`;

export const puntosV = ENCABEZADO + `
in vec3 position;in vec4 aCol;uniform mat4 projectionMatrix,viewMatrix;uniform float uPx;out vec4 k;
void main(){k=aCol;gl_Position=projectionMatrix*viewMatrix*vec4(position,1);gl_PointSize=clamp(uPx/gl_Position.w,1.5,30.);}`;
export const puntosF = ENCABEZADO + `in vec4 k;out vec4 o;uniform float uLuz;
void main(){float r=length(gl_PointCoord-.5);if(r>.5)discard;o=vec4(pow(k.rgb,vec3(2.2))*uLuz*(1.15-r*.7),k.a*smoothstep(.5,.3,r));}`;

/* Acabado: resplandor de lo que brilla, rayos de sol y revelado, como en una cámara. */
export const bajarF = ENCABEZADO + `in vec2 q;out vec4 o;uniform sampler2D uImg;uniform vec2 uPaso;uniform float uPrimero;
vec3 t(vec2 d){vec3 c=min(texture(uImg,q*.5+.5+d*uPaso).rgb,vec3(24.));return c;}
void main(){vec3 a=t(vec2(-1,-1)),b=t(vec2(1,-1)),c=t(vec2(-1,1)),d=t(vec2(1,1)),e=t(vec2(0));
  if(uPrimero>.5){vec4 w=1./(1.+vec4(max(a.r,max(a.g,a.b)),max(b.r,max(b.g,b.b)),max(c.r,max(c.g,c.b)),max(d.r,max(d.g,d.b))));o=vec4((a*w.x+b*w.y+c*w.z+d*w.w)/dot(w,vec4(1)),1);}
  else o=vec4((a+b+c+d)*.2+e*.2,1);}`;
export const subirF = ENCABEZADO + `in vec2 q;out vec4 o;uniform sampler2D uImg;uniform vec2 uPaso;
void main(){vec2 u=q*.5+.5;vec3 c=texture(uImg,u).rgb*4.;
  for(int i=0;i<4;i++){vec2 d=i<2?vec2(float(i)*2.-1.,0):vec2(0,float(i)*2.-5.);c+=texture(uImg,u+d*uPaso).rgb*2.;}
  for(int i=0;i<4;i++)c+=texture(uImg,u+vec2(float(i&1)*2.-1.,float(i>>1)*2.-1.)*uPaso).rgb;o=vec4(c/16.,1);}`;
export const revelarF = ENCABEZADO + `in vec2 q;out vec4 o;uniform sampler2D uImg,uBrillo,uBajo;uniform vec3 uRayos;uniform float uExpo,uTiempo;
vec3 aces(vec3 x){x=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*x;vec3 a=x*(x+.0245786)-.000090537,b=x*(.983729*x+.432951)+.238081;return mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*(a/b);}
void main(){vec2 u=q*.5+.5;vec3 c=texture(uImg,u).rgb;
  // Un poco de nitidez, para compensar cuando se dibuja en menor resolución.
  {vec2 t=1./vec2(textureSize(uImg,0));vec3 v=(texture(uImg,u+vec2(t.x,0)).rgb+texture(uImg,u-vec2(t.x,0)).rgb+texture(uImg,u+vec2(0,t.y)).rgb+texture(uImg,u-vec2(0,t.y)).rgb)*.25;c=max(mix(c,clamp(c+(c-v)*.7,min(c,v)*.8,max(c,v)*1.2),.6),0.);}
  if(uRayos.z>0.){vec3 r=vec3(0);vec2 p=u,s=(uRayos.xy-u)/14.;float w=1.;p+=s*fract(sin(dot(u,vec2(12.9898,78.233)))*43758.5453);
    for(int i=0;i<12;i++){r+=max(texture(uBajo,p).rgb-1.1,0.)*w;w*=.89;p+=s;}c+=min(r*.02,vec3(.5))*uRayos.z;}
  c=mix(c,texture(uBrillo,u).rgb,.055);
  c=aces(c*uExpo*1.45);
  c*=1.-.22*pow(length(q)*.72,3.);
  c=pow(clamp(c,0.,1.),vec3(1./2.2));
  c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,1.14);c=mix(c,c*c*(3.-2.*c),.28);
  o=vec4(c+(fract(sin(dot(u+uTiempo,vec2(12.9898,78.233)))*43758.5453)-.5)/200.,1);}`;
