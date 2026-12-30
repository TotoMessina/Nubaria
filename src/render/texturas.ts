import * as THREE from 'three';
import { TEXTURAS, type Textura } from '../motor/tipos';

/** Cada textura cubre 2 × 2 bloques y se repite sin costura. */
const LADO = 512;
/** Sólo se compila el código de una textura por programa: todas juntas traban la placa de video. */
const caso = (t: Textura, codigo: string) => `\n#if CAPA==${TEXTURAS.indexOf(t)}\n${codigo}return;\n#endif\n`;

/** Lo que no es de tela: vidrio, hielo, nieve y los faroles. */
const DUROS = new Set<Textura>(['nieve', 'hielo', 'cristal', 'farol']);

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
/** Un tejido de hilos que pasan uno por encima del otro. Devuelve lo que sobresale, de 0 a 1. */
float trama(vec2 u,float n){vec2 w=u*n,k=floor(w),f=(fract(w)-.5)*2.;bool va=mod(k.x+k.y,2.)<1.;float a=va?f.y:f.x,b=va?f.x:f.y;return (1.-a*a)*(.62+.38*(1.-b*b));}
/** Puntada corrida: a a lo ancho del hilo, de -1 a 1, y b a lo largo, en puntadas. */
float puntada(float a,float b){float l=abs(fract(b)-.5)/.33;return smoothstep(1.,.55,length(vec2(a,pow(min(l,1.),4.)))) ;}
void mat(int k,vec2 u,out vec3 c,out float h,out float ru){
  float f=fbm(u,ivec2(6),6,k*31),g=nz(u,ivec2(170),k*31+9);vec2 d;ru=.85;
  ${caso('hierba', `float b=nz(u+f*.03,ivec2(96),40),e=smoothstep(.55,.72,fbm(u,ivec2(5),5,41));
    c=mix(vec3(.5,.58,.42),vec3(1.3,1.28,.95),f*.55+b*.45);c=mix(c,vec3(.95,.62,.5)*(.6+.5*f),e*.55);h=f*.5+b*.4*(1.-e*.6);ru=.95;`)}
  ${caso('tierra', `vec2 q2;vec3 v=vor(u+f*.05,11,50,d),w=vor(u+(f-.5)*.07,27,53,q2);float gr=smoothstep(.0,.24,w.y-w.x);
    // Terrones sueltos y, entre ellos, alguna piedrita con aristas.
    float p=step(.8,v.z)*smoothstep(.07,.13,v.y-v.x)*smoothstep(.43,.36,v.x),luz=dot(d,vec2(.4,-.9));
    c=vec3(.62+.6*f)*(.84+.24*w.z)*mix(.74,1.,gr)*(.93+.14*g);c*=.88+.24*fbm(u,ivec2(2,14),3,51);
    c=mix(c*mix(1.,.72,step(.8,v.z)*smoothstep(.5,.42,v.x)),vec3(1.,1.1,1.22)*(.78+.5*luz+.3*f),p);h=mix(f*.45+gr*.24+w.z*.14,.72+luz*.35,p)+g*.05;ru=mix(.95,.75,p);`)}
  ${caso('roca', `float e=fbm(u+f*.03,ivec2(3,11),6,60);vec2 q2;vec3 v=vor(u+(f-.5)*.1,5,61,d),w=vor(u+(f-.5)*.14,12,64,q2);
    // Cada piedra está partida en un plano apenas inclinado, con el canto gastado.
    vec2 n=vec2(al(ivec2(v.z*9999.),66),al(ivec2(v.z*9999.),67))-.5;float a=v.y-v.x,gr=smoothstep(.0,.075,a),pl=dot(d,n),fi=0.;
    // Un acolchado: cada piedra es un parche, con su pespunte por adentro del borde.
    float ps=puntada((a-.17)/.034,atan(d.y,d.x)/6.2832*17.);
    c=vec3(.66+.5*e)*mix(.45,1.,gr)*(.74+.5*v.z)*(1.+pl*.2);c=mix(c,vec3(1.75,1.68,1.5),ps*.85);
    c*=mix(vec3(1),vec3(1.1,1.,.84),smoothstep(.5,.75,f));c*=.93+.14*g;h=e*.2+gr*.3+pl*.25+v.z*.1+ps*.2;ru=.9;`)}
  ${caso('corteza', `float w=fbm(u,ivec2(5,4),4,70),r=abs(nz(vec2(u.x+w*.07,u.y),ivec2(20,3),71)*2.-1.),r2=abs(nz(vec2(u.x+w*.05,u.y),ivec2(46,8),72)*2.-1.);
    float e=smoothstep(.0,.07,abs(nz(vec2(u.x+f*.03,u.y+w*.07),ivec2(13,13),73)-.5)),l=smoothstep(.03,.42,r);l*=.82+.18*e;float m=l*.76+smoothstep(.0,.45,r2)*.24;
    c=mix(vec3(.3,.25,.22),vec3(1.2,1.15,1.08),m)*(.74+.46*f);c*=1.+.16*smoothstep(.35,.6,r)*g;h=m*.85+g*.08;ru=.95;`)}
  ${caso('anillos', `vec2 p=fract(u*2.)-.5;float r=length(p)+(f-.5)*.09,a=.5+.5*sin(r*105.),m=max(abs(p.x),abs(p.y)),t=atan(p.y,p.x),ra=abs(fract(t*1.114+(f-.5)*.25)-.5);
    // Rajaduras de madera seca, del centro para afuera.
    float x=smoothstep(.035,.0,ra*r*2.)*smoothstep(.05,.16,r)*smoothstep(.46,.3,r);
    c=mix(vec3(.72,.65,.58),vec3(1.14,1.09,1.),a)*(.82+.3*f)*(1.-.5*x);c*=mix(.8,1.,smoothstep(.0,.07,r))*mix(1.,.42,smoothstep(.42,.455,m+(f-.5)*.04));h=a*.15+f*.2-x*.2+.25*smoothstep(.42,.455,m);ru=.85;`)}
  ${caso('hojas', `// Dos capas de hojas sueltas sobre el fondo oscuro de la copa, cada una con su nervio.
    c=vec3(.3+.2*f)*vec3(.8,.9,.7);h=.1*f;
    for(int i=0;i<2;i++){vec3 v=vor(u+float(i)*.37,i==0?13:11,80+i*5,d);float a=v.z*43.,l=.62-.12*fract(v.z*17.);d=mat2(cos(a),sin(a),-sin(a),cos(a))*d;
      float an=.33*(1.-d.x*d.x/(l*l)),m=smoothstep(.0,.04,an-abs(d.y))*step(abs(d.x),l)*smoothstep(.0,.05,v.y-v.x),ne=smoothstep(.0,.035,abs(d.y)),la=.5+.5*sin((abs(d.y)*1.3-d.x)*42.);
      vec3 t=mix(vec3(.72,.84,.58),vec3(1.22,1.14,.86),fract(v.z*7.))*(.66+.2*float(i)+.28*f)*mix(1.28,1.,ne)*(.94+.08*la);
      c=mix(c*mix(1.,.6,smoothstep(-.12,.04,an-abs(d.y))),t,m);h=mix(h,.35+float(i)*.3+.2*(1.-abs(d.y)*2.5)+.08*ne,m);}ru=.75;`)}
  ${caso('tablas', `float y=u.y*8.;int fi=int(floor(y));float t=fract(y),z=al(ivec2(fi,3),90),j=fract(u.x+z),ju=min(j,1.-j),bo=min(t,1.-t);
    float s=smoothstep(.0,.05,bo)*smoothstep(.0,.004,ju),bi=smoothstep(.03,.16,bo),v=fbm(vec2(u.x+z,u.y+z),ivec2(4,72),4,91),n=fbm(vec2(u.x+z,u.y),ivec2(3,16),3,92);
    // Un nudo en algunas tablas y dos clavos en cada punta.
    float kr=length(vec2((fract(u.x+al(ivec2(fi,5),97))-.5)*.55,(t-.5+(al(ivec2(fi,6),97)-.5)*.4)*.125)),kn=step(.4,al(ivec2(fi,7),97)),an=(.5+.5*sin(kr*900.+v*5.))*smoothstep(.04,.012,kr)*kn;
    float cl=0.,pe=puntada((bo-.17)/.05,u.x*20.+z)*smoothstep(.01,.02,ju);
    c=vec3(.64+.66*v)*(.8+.38*z)*mix(.22,1.,s)*mix(.86,1.,bi);c*=mix(vec3(1),vec3(.8,.7,.6),smoothstep(.6,.8,n));c*=1.-.3*an-.5*kn*smoothstep(.011,.006,kr);
    c=mix(c,vec3(1.7,1.6,1.4),pe*.8);h=s*.5+bi*.12+v*.12+pe*.16;ru=.85;`)}
  ${caso('ladrillo', `vec2 p=vec2(u.x*4.,u.y*8.);p.x+=.5*mod(floor(p.y),2.);ivec2 i=da(ivec2(floor(p)),ivec2(4,8));vec2 t=fract(p);t=min(t,1.-t)*vec2(.5,.25);
    // Cantos comidos y cada ladrillo cocido distinto. La junta queda baja: el terreno la pinta de su color.
    float e=min(t.x,t.y)+(fbm(u,ivec2(26),3,96)-.55)*.03,s=smoothstep(.007,.02,e),bi=smoothstep(.015,.05,e),z=al(i,95),po=step(.86,nz(u,ivec2(74),98));
    c=mix(vec3(.8+.4*g),vec3(.66+.52*f)*(.7+.56*z)*(.92+.16*g)*mix(.84,1.,bi)*(1.-.28*po)*mix(vec3(1),vec3(1.12,.94,.84),al(i,99)),s);float pq=puntada((e-.034)/.0075,(t.x*1.<t.y?p.y*5.:p.x*9.));c=mix(c,vec3(1.8,1.7,1.45),pq*.8);h=pq*.12+mix(.1+.14*g,.62+f*.16+bi*.12+z*.06-po*.08,s);ru=.9;`)}
  ${caso('nieve', `c=vec3(.95+.07*f)*mix(vec3(.94,.97,1.04),vec3(1),f);h=fbm(u,ivec2(3),5,100)*.75+g*.04;ru=.8-.55*step(.985,al(ivec2(u*512.),101));`)}
  ${caso('hielo', `vec3 v=vor(u+(f-.5)*.16,4,105,d),w=vor(u+(f-.5)*.1,9,108,d);float r=1.-smoothstep(.0,.035,v.y-v.x),r2=1.-smoothstep(.0,.03,w.y-w.x);
    c=mix(vec3(.62,.78,.9)+.5*f,vec3(1.5),r*.55+r2*.18);h=.5-r*.12+f*.12;ru=.08+.22*f+r*.3;`)}
  ${caso('arena', `float w=fbm(u,ivec2(3),4,110),y=.5+.5*sin((u.y+w*.16)*6.2832*13.);c=vec3(.84+.12*y+.12*f)*(.88+.24*g);h=y*.3+f*.3+g*.1;ru=.95;`)}
  ${caso('arenisca', `float e=fbm(vec2(u.x,u.y+(f-.5)*.05),ivec2(1,17),5,115),l=smoothstep(.0,.05,abs(fbm(vec2(u.x,u.y+(f-.5)*.03),ivec2(2,9),3,117)-.5));
    c=mix(vec3(.66,.58,.54),vec3(1.2,1.14,1.06),smoothstep(.25,.75,e))*(.85+.3*f)*(.92+.16*g)*mix(.78,1.,l);h=e*.55+f*.2+l*.2;ru=.9;`)}
  ${caso('cristal', `vec3 v=vor(u,5,120,d);vec2 n=vec2(al(ivec2(v.z*9999.),121),al(ivec2(v.z*9999.),122))-.5;float r=1.-smoothstep(.0,.03,v.y-v.x);
    c=vec3(.6+.65*v.z+.2*f)+r*.35;h=.5+dot(d,n)*1.7;ru=.07+.14*v.z;`)}
  ${caso('seta', `vec3 v=vor(u+(f-.5)*.05,9,125,d);float m=step(.55,v.z)*smoothstep(.34,.2,v.x);c=vec3(.72+.45*f)*(.95+.1*g);c=mix(c,vec3(1.35,1.5,1.7)*(.75+.3*f),m*.75);h=f*.4+m*.3;ru=.5+.2*f;`)}
  ${caso('laminas', `float w=fbm(u,ivec2(3,2),3,130),l=abs(sin((u.x+w*.03)*6.2832*20.));c=vec3(.42+.75*l)*(.85+.3*f);h=l*.7;ru=.7;`)}
  ${caso('farol', `vec2 p=fract(u*2.),e=min(p,1.-p);float m=min(e.x,e.y),cr=abs(p.x-.5),s=max(1.-smoothstep(.085,.1,m),1.-smoothstep(.018,.028,cr)),es=1.-smoothstep(.2,.215,e.x+e.y);s=max(s,es);
    float cl=smoothstep(.022,.016,length(e-.05)),luz=1.-smoothstep(.0,.5,length(p-.5));
    c=mix(vec3(1.02,.98,.9)*(.72+.2*f+.55*luz),vec3(.055)*(.6+.8*f)*(1.+1.4*smoothstep(.06,.085,m)*(1.-smoothstep(.085,.1,m))+2.5*cl),s);h=s*.65+cl*.2+f*.08;ru=mix(.18,.45,s);`)}
  ${caso('lana', `float b=1.-abs(2.*fbm(u,ivec2(7),5,140)-1.);c=vec3(.84+.18*b);h=b;ru=1.;`)}
  ${caso('surcos', `float w=(fbm(u,ivec2(6),3,150)-.5)*.02,s=.5+.5*sin((u.y+w)*6.2832*8.);vec3 v=vor(u+f*.02,19,151,d);float t=smoothstep(.5,.1,v.x)*step(.35,v.z);
    c=vec3(.5+.6*s)*(.7+.5*f)*(.9+.2*g)*(.9+.22*t);h=s*.72+t*.16+f*.1;ru=.95;`)}
  ${caso('mineral', `float e=fbm(u+f*.03,ivec2(3,11),6,60);vec2 q2;vec3 v=vor(u+(f-.5)*.1,5,61,d),w=vor(u+(f-.5)*.14,12,64,q2);
    // Cada piedra está partida en un plano apenas inclinado, con el canto gastado.
    vec2 n=vec2(al(ivec2(v.z*9999.),66),al(ivec2(v.z*9999.),67))-.5;float a=v.y-v.x,gr=smoothstep(.0,.075,a),pl=dot(d,n),fi=1.-smoothstep(.0,.045,w.y-w.x);
    // Pepitas talladas, en racimos: van siempre más altas que la piedra, y así el terreno sabe qué teñir.
    vec2 q3;vec3 y=vor(u+(f-.5)*.05,7,160,q3);vec2 ka=vec2(al(ivec2(y.z*9999.),162),al(ivec2(y.z*9999.),163))-.5;
    float va=step(.45,y.z),gd=.38+.24*fract(y.z*37.),bo=y.y-y.x,p=va*smoothstep(.1,.15,bo)*smoothstep(gd,gd-.05,y.x),ca=dot(q3,ka+vec2(.25,-.6));
    vec3 ro=vec3(.56+.74*e)*mix(.45,1.,gr)*(.86+.26*v.z)*(1.+pl*.3)*(.93+.14*g)*mix(1.,.5,va*smoothstep(gd+.13,gd,y.x));
    ro=mix(ro,vec3(1.75,1.68,1.5),.85*puntada((a-.17)/.034,atan(d.y,d.x)/6.2832*17.));
    c=mix(ro,vec3(.86+ca*1.1+.22*(g-.5))+.55*smoothstep(.3,.42,ca)+.25*smoothstep(.24,.16,bo),p);h=mix(min(e*.25+gr*.12+pl*.2,.42),.84+ca*.22,p);ru=mix(.8,.22,p);`)}
  ${caso('liso', `// Un revoque a la cal, con las pasadas de la llana.
    float w=fbm(u+(f-.5)*.12,ivec2(3,8),4,5);
  c=vec3(.8+.2*f+.2*w)*(.97+.06*g);h=f*.25+w*.4+g*.05;`)}
}
void main(){vec2 u=q*.5+.5;vec3 c;float h,r;mat(CAPA,u,c,h,r);
#if TELA
  // Todo está hecho de tela: menos mancha realista y más tejido.
  {float t=trama(u,64.);c=mix(vec3(dot(c,vec3(.33))),c,.9);c=mix(vec3(.82),c,.66)*(.8+.3*t);h+=(t-.5)*(CAPA==${TEXTURAS.indexOf('mineral')}||CAPA==${TEXTURAS.indexOf('ladrillo')}?.03:.14);r=max(r,.86);}
#endif
o=uSalida==0?vec4(sqrt(clamp(c*.5,0.,1.)),h):vec4(h,r,0,1);}`;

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
  const hornos = TEXTURAS.map((_, i) => completa(HORNO, u, { defines: { CAPA: i, TELA: Number(!DUROS.has(TEXTURAS[i]!)) } }));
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
