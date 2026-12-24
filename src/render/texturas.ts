import * as THREE from 'three';
import { TEXTURAS, type Textura } from '../motor/tipos';

/** Cada textura cubre 2 × 2 bloques y se repite sin costura. */
const LADO = 512;
/** Sólo se compila el código de una textura por programa: todas juntas traban la placa de video. */
const caso = (t: Textura, codigo: string) => `\n#if CAPA==${TEXTURAS.indexOf(t)}\n${codigo}return;\n#endif\n`;

/** Un multiplicador de color cercano a 1, una altura de 0 a 1 y qué tan áspero es. */
const HORNO = `precision highp float;precision highp int;
in vec2 q;out vec4 o;uniform int uSalida;
float al(ivec2 p,int s){uint n=uint(p.x)*1597334677u^uint(p.y)*3812015801u^uint(s+7)*2798796415u;n=(n^(n>>15))*2246822519u;n^=n>>13;n*=3266489917u;n^=n>>16;return float(n)/4294967295.;}
ivec2 da(ivec2 i,ivec2 r){return ((i%r)+r)%r;}
float nz(vec2 u,ivec2 r,int s){u*=vec2(r);ivec2 i=ivec2(floor(u));vec2 f=fract(u);f=f*f*f*(f*(f*6.-15.)+10.);
  return mix(mix(al(da(i,r),s),al(da(i+ivec2(1,0),r),s),f.x),mix(al(da(i+ivec2(0,1),r),s),al(da(i+1,r),s),f.x),f.y);}
float fbm(vec2 u,ivec2 r,int n,int s){float v=0.,a=.5,t=0.;for(int i=0;i<n;i++){v+=a*nz(u,r,s+i);t+=a;a*=.5;r*=2;}return v/t;}
/** x: al centro, y: al segundo, z: azar de la celda; d: vector al centro. */
vec3 vor(vec2 u,int r,int s,out vec2 d){u*=float(r);ivec2 i=ivec2(floor(u));vec2 f=fract(u);vec3 m=vec3(9,9,0);d=vec2(0);
  for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){ivec2 c=da(i+ivec2(x,y),ivec2(r));vec2 p=vec2(x,y)+vec2(al(c,s),al(c,s+1))-f;float l=length(p);
    if(l<m.x){m=vec3(l,m.x,al(c,s+2));d=p;}else if(l<m.y)m.y=l;}return m;}
void mat(int k,vec2 u,out vec3 c,out float h,out float ru){
  float f=fbm(u,ivec2(6),6,k*31),g=nz(u,ivec2(170),k*31+9);vec2 d;ru=.85;
  ${caso('hierba', `float b=nz(u+f*.03,ivec2(96),40),e=smoothstep(.55,.72,fbm(u,ivec2(5),5,41));
    c=mix(vec3(.5,.58,.42),vec3(1.3,1.28,.95),f*.55+b*.45);c=mix(c,vec3(.95,.62,.5)*(.6+.5*f),e*.55);h=f*.5+b*.4*(1.-e*.6);ru=.95;`)}
  ${caso('tierra', `vec3 v=vor(u+f*.02,15,50,d);float p=step(.7,v.z)*smoothstep(.36,.26,v.x);
    c=vec3(.55+.75*f)*(.9+.2*g);c*=.86+.28*fbm(u,ivec2(2,14),3,51);c=mix(c,vec3(1.05,1.15,1.3)*(.55+.6*v.z*f+.2*g),p);h=f*.7+p*(.36-v.x*.6)+g*.06;ru=.95;`)}
  ${caso('roca', `float e=fbm(u+f*.03,ivec2(3,11),6,60);vec3 v=vor(u+(f-.5)*.12,5,61,d);float gr=smoothstep(.0,.07,v.y-v.x);
    c=vec3(.5+.85*e)*mix(.5,1.,gr)*(.84+.3*v.z);c*=mix(vec3(1),vec3(1.1,1.,.84),smoothstep(.5,.75,f));c*=.93+.14*g;h=e*.55+gr*.25+v.z*.2;ru=.78;`)}
  ${caso('corteza', `float w=fbm(u,ivec2(5,4),4,70),r=abs(nz(vec2(u.x+w*.06,u.y),ivec2(26,4),71)*2.-1.),r2=abs(nz(vec2(u.x+w*.05,u.y),ivec2(44,9),72)*2.-1.);
    float l=smoothstep(.04,.5,r)*.75+smoothstep(.0,.4,r2)*.25,e=smoothstep(.0,.12,abs(nz(vec2(u.x,u.y+w*.05),ivec2(9,24),73)-.5));l*=.6+.4*e;
    c=mix(vec3(.3,.26,.23),vec3(1.2,1.16,1.1),l)*(.72+.5*f);h=l*.85+g*.08;ru=.95;`)}
  ${caso('anillos', `vec2 p=fract(u*2.)-.5;float r=length(p)+(f-.5)*.09,a=.5+.5*sin(r*105.),m=max(abs(p.x),abs(p.y));
    c=mix(vec3(.7,.64,.58),vec3(1.12,1.08,1.),a)*(.82+.3*f);c*=mix(1.,.45,smoothstep(.43,.47,m+(f-.5)*.04));h=a*.15+f*.2;ru=.85;`)}
  ${caso('hojas', `vec3 a=vor(u,17,80,d);float x=smoothstep(.0,.2,a.y-a.x);vec3 b=vor(u+.31,29,83,d);
    c=mix(vec3(.75,.85,.6),vec3(1.2,1.12,.85),a.z)*(.35+.75*x)*(.65+.5*b.z);h=(1.-a.x)*.6*x+b.z*.2;ru=.8;`)}
  ${caso('tablas', `float y=u.y*8.;int fi=int(floor(y));float t=fract(y),z=al(ivec2(fi,3),90),j=fract(u.x+z);
    float s=smoothstep(.0,.05,min(t,1.-t))*smoothstep(.0,.004,min(j,1.-j)),v=fbm(vec2(u.x+z,u.y+z),ivec2(4,72),4,91),n=fbm(vec2(u.x+z,u.y),ivec2(3,16),3,92);
    c=vec3(.62+.7*v)*(.78+.42*z)*mix(.22,1.,s);c*=mix(vec3(1),vec3(.8,.7,.6),smoothstep(.6,.8,n));h=s*.6+v*.22;ru=.72;`)}
  ${caso('ladrillo', `vec2 p=vec2(u.x*4.,u.y*8.);p.x+=.5*mod(floor(p.y),2.);ivec2 i=da(ivec2(floor(p)),ivec2(4,8));vec2 t=fract(p);t=min(t,1.-t)*vec2(.5,.25);
    float e=min(t.x,t.y)+(fbm(u,ivec2(22),3,96)-.5)*.022,s=smoothstep(.01,.024,e),z=al(i,95);
    c=mix(vec3(.85,1.45,1.6)*(.7+.35*g),vec3(.6+.6*f)*(.72+.55*z)*(.9+.2*g),s);h=s*.6+f*.25+g*.05;ru=.9;`)}
  ${caso('nieve', `c=vec3(.95+.07*f)*mix(vec3(.94,.97,1.04),vec3(1),f);h=fbm(u,ivec2(3),5,100)*.75+g*.04;ru=.8-.55*step(.985,al(ivec2(u*512.),101));`)}
  ${caso('hielo', `vec3 v=vor(u+(f-.5)*.16,4,105,d),w=vor(u+(f-.5)*.1,9,108,d);float r=1.-smoothstep(.0,.035,v.y-v.x),r2=1.-smoothstep(.0,.03,w.y-w.x);
    c=mix(vec3(.62,.78,.9)+.5*f,vec3(1.5),r*.55+r2*.18);h=.5-r*.12+f*.12;ru=.08+.22*f+r*.3;`)}
  ${caso('arena', `float w=fbm(u,ivec2(3),4,110),y=.5+.5*sin((u.y+w*.16)*6.2832*13.);c=vec3(.84+.12*y+.12*f)*(.88+.24*g);h=y*.3+f*.3+g*.1;ru=.95;`)}
  ${caso('arenisca', `float e=fbm(vec2(u.x,u.y+(f-.5)*.05),ivec2(1,17),5,115);c=mix(vec3(.62,.55,.52),vec3(1.22,1.16,1.08),smoothstep(.25,.75,e))*(.85+.3*f)*(.94+.12*g);h=e*.75+f*.25;ru=.9;`)}
  ${caso('cristal', `vec3 v=vor(u,5,120,d);vec2 n=vec2(al(ivec2(v.z*9999.),121),al(ivec2(v.z*9999.),122))-.5;float r=1.-smoothstep(.0,.03,v.y-v.x);
    c=vec3(.6+.65*v.z+.2*f)+r*.35;h=.5+dot(d,n)*1.7;ru=.07+.14*v.z;`)}
  ${caso('seta', `vec3 v=vor(u+(f-.5)*.05,9,125,d);float m=step(.55,v.z)*smoothstep(.34,.2,v.x);c=vec3(.72+.45*f)*(.95+.1*g);c=mix(c,vec3(1.35,1.5,1.7)*(.75+.3*f),m*.75);h=f*.4+m*.3;ru=.5+.2*f;`)}
  ${caso('laminas', `float w=fbm(u,ivec2(3,2),3,130),l=abs(sin((u.x+w*.03)*6.2832*20.));c=vec3(.42+.75*l)*(.85+.3*f);h=l*.7;ru=.7;`)}
  ${caso('farol', `vec2 p=fract(u*2.),e=min(p,1.-p);float m=min(e.x,e.y),s=max(1.-smoothstep(.085,.1,m),1.-smoothstep(.018,.028,abs(p.x-.5)));
    c=mix(vec3(1.1)*(.8+.4*f),vec3(.05)*(.6+.8*f),s);h=s*.7+f*.08;ru=mix(.22,.5,s);`)}
  ${caso('lana', `float b=1.-abs(2.*fbm(u,ivec2(7),5,140)-1.);c=vec3(.84+.18*b);h=b;ru=1.;`)}
  ${caso('surcos', `float w=(fbm(u,ivec2(6),3,150)-.5)*.02,s=.5+.5*sin((u.y+w)*6.2832*8.);vec3 v=vor(u+f*.02,19,151,d);float t=smoothstep(.5,.1,v.x)*step(.35,v.z);
    c=vec3(.5+.6*s)*(.7+.5*f)*(.9+.2*g)*(.9+.22*t);h=s*.72+t*.16+f*.1;ru=.95;`)}
  ${caso('mineral', `float e=fbm(u+f*.03,ivec2(3,11),6,60);vec3 v=vor(u+(f-.5)*.14,5,160,d);float p=step(.3,v.z)*smoothstep(.4,.33,v.x+(g-.5)*.12);
    c=mix(vec3(.5+.85*e)*(.86+.2*g),vec3(.7+.5*v.z+.45*(g-.5)),p);h=mix(e*.45,.85+.1*f,p);ru=mix(.8,.32,p);`)}
  c=vec3(.86+.28*f);h=f*.4+g*.05;
}
void main(){vec3 c;float h,r;mat(CAPA,q*.5+.5,c,h,r);o=uSalida==0?vec4(sqrt(clamp(c*.5,0.,1.)),h):vec4(h,r,0,1);}`;

/** Saca la inclinación de la superficie comparando alturas vecinas. */
const RELIEVE = `precision highp float;in vec2 q;out vec4 o;uniform sampler2D uAltura;
float h(ivec2 p){return texelFetch(uAltura,(p+${LADO})%${LADO},0).x;}
void main(){ivec2 p=ivec2(gl_FragCoord.xy);
  vec2 d=vec2(h(p+ivec2(1,0))-h(p-ivec2(1,0)),h(p+ivec2(0,1))-h(p-ivec2(0,1)))*${LADO / 2}.*.5*.045;
  o=vec4(normalize(vec3(-d,1)).xy*.5+.5,texelFetch(uAltura,p,0).y,1);}`;

/** Cocina todas las texturas en la placa de video, una sola vez al arrancar. */
export function hornear(gl: THREE.WebGLRenderer): { color: THREE.Texture; relieve: THREE.Texture } {
  const u = { uSalida: { value: 0 } }, altura = new THREE.WebGLRenderTarget(LADO, LADO, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  const pila = () => new THREE.WebGLArrayRenderTarget(LADO, LADO, TEXTURAS.length, { depthBuffer: false, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: Math.min(4, gl.capabilities.getMaxAnisotropy()), generateMipmaps: true });
  const color = pila(), relieve = pila(), inclinar = completa(RELIEVE, { uAltura: { value: altura.texture } });
  const hornos = TEXTURAS.map((_, i) => completa(HORNO, u, { defines: { CAPA: i } }));
  // Primero se piden todos los programas, para que la placa los prepare a la vez.
  for (const h of [...hornos, inclinar]) h.preparar(gl);
  hornos.forEach((h, i) => {
    u.uSalida.value = 0; gl.setRenderTarget(color, i); h.dibujar(gl);
    u.uSalida.value = 1; gl.setRenderTarget(altura); h.dibujar(gl);
    gl.setRenderTarget(relieve, i); inclinar.dibujar(gl);
    h.malla.material.dispose();
  });
  gl.setRenderTarget(null);
  altura.dispose();
  return { color: color.texture, relieve: relieve.texture };
}

const CAMARA = new THREE.Camera();
/** Un pase que cubre toda la pantalla. En el fragmento, `q` va de -1 a 1. */
export function completa(fragmento: string, uniforms: Record<string, THREE.IUniform>, extra: THREE.ShaderMaterialParameters = {}) {
  const g = new THREE.BufferGeometry(), m = new THREE.Mesh(g, new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3, uniforms, fragmentShader: fragmento, depthTest: false, depthWrite: false, ...extra,
    vertexShader: 'precision highp float;out vec2 q;void main(){q=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(q,1,1);}',
  })), escena = new THREE.Scene();
  g.setDrawRange(0, 3);
  m.frustumCulled = false;
  escena.add(m);
  return { malla: m, preparar(gl: THREE.WebGLRenderer) { gl.compile(escena, CAMARA); }, dibujar(gl: THREE.WebGLRenderer) { gl.render(escena, CAMARA); } };
}
