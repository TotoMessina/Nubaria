import * as THREE from 'three';
import { hash2 } from '../motor/azar';

export const LUCES = 12;
const v3 = () => ({ value: new THREE.Vector3() });

/* Aire: reemplaza la niebla de Three.js por una que se espesa con la distancia y cerca del mar de bruma. */
const F = THREE.ShaderChunk as unknown as Record<string, string>;
F.fog_pars_vertex = '#ifdef USE_FOG\nvarying vec2 vAire;\n#endif';
F.fog_vertex = '#ifdef USE_FOG\nvAire=vec2(length(mvPosition.xyz),dot(viewMatrix[1].xyz,mvPosition.xyz)+cameraPosition.y);\n#endif';
F.fog_pars_fragment = 'uniform float uEncierro;\n#ifdef USE_FOG\nuniform vec3 fogColor;uniform float fogNear,fogFar;varying vec2 vAire;\n#endif';
F.fog_fragment = '#ifdef USE_FOG\n{float a=1.-exp(-pow(vAire.x/fogFar,1.7));a=max(a,.85*smoothstep(17.,0.,vAire.y))*(1.-uEncierro);gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,a);}\n#endif';

/** Ruido suave ya calculado: leerlo cuesta mucho menos que hacer la cuenta en cada punto. */
function cuboDeRuido(): THREE.Data3DTexture {
  const n = 32, d = new Uint8Array(n ** 3);
  for (let i = 0; i < d.length; i++) d[i] = hash2(i % (n * n), Math.floor(i / (n * n)), 77) * 256;
  const t = new THREE.Data3DTexture(d, n, n, n);
  t.format = THREE.RedFormat;
  t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping;
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.unpackAlignment = 1;
  t.needsUpdate = true;
  return t;
}
/** Datos de la escena que comparten todos los materiales. Los actualiza Render en cada cuadro. */
export const comunes = {
  /** Época del año: brotes, sol, hojas secas y nieve, de 0 a 1. La cambia el paquete de estaciones. */
  uEpoca: { value: new THREE.Vector4() },
  uHor: v3(), uCen: v3(), uSol: v3(), uSolCol: v3(), uSeg: { value: 0 }, uViento: { value: 1 }, uPasto: { value: 45 }, uSombra: { value: 48 }, /** 0 al aire libre, 1 bajo tierra: apaga la luz del cielo y la niebla. */ uEncierro: { value: 0 }, uRuido: { value: cuboDeRuido() }, uLuces: { value: 0 },
  uLuzPos: { value: Array.from({ length: LUCES }, () => new THREE.Vector4()) },
  uLuzCol: { value: Array.from({ length: LUCES }, () => new THREE.Vector3()) },
};

export const RUIDO = `
uniform highp sampler3D uRuido;
float vn(vec3 p){return texture(uRuido,p/32.).x;}`;
/** Cómo se ve lo verde en cada época. `lugar` es la posición en el mundo; hace falta RUIDO. */
export const EPOCA = `
uniform vec4 uEpoca;
vec3 hojaEpoca(vec3 c,vec3 lugar){
  float luz=c.g*4.6,t=vn(vec3(lugar.x,3.,lugar.z)*.21),u=vn(lugar*.6+40.);
  vec3 seca=mix(mix(vec3(.5,.27,.03),vec3(.42,.12,.02),smoothstep(.42,.58,t)),vec3(.36,.06,.015),smoothstep(.62,.76,t))*(.75+.5*u);
  c*=mix(vec3(1.),vec3(1.02,1.12,.98),uEpoca.x);
  c=mix(c,seca*max(luz,c.r*2.6),uEpoca.z*.92);
  return mix(c,vec3(.13,.105,.08)*max(luz,c.r*2.6),uEpoca.w*.7);}
vec3 pastoEpoca(vec3 c,vec3 lugar){
  float seco=smoothstep(.3,.7,vn(lugar*.12+9.));
  c*=mix(vec3(1.),vec3(.96,1.07,.93),uEpoca.x);
  c*=mix(vec3(1.),vec3(1.22,1.05,.8),uEpoca.y*(.35+.65*seco));
  c*=mix(vec3(1.),mix(vec3(1.25,.95,.7),vec3(1.55,.9,.55),seco),uEpoca.z);
  return mix(c,vec3(dot(c,vec3(.4)))*vec3(1.15,1.,.8),uEpoca.w*.8);}
/** Cuánta nieve hay en ese punto si le da el cielo: primero en manchones y después pareja. */
float nevado(vec3 lugar){return smoothstep(.3,.62,uEpoca.w+(vn(lugar*.45+17.)-.5)*.6);}`;
export const LAMPARAS = `
uniform vec4 uLuzPos[${LUCES}];uniform vec3 uLuzCol[${LUCES}];uniform int uLuces;
vec3 lamparas(vec3 w,vec3 N){vec3 L=vec3(0);for(int i=0;i<uLuces;i++){vec3 v=uLuzPos[i].xyz-w;float r=uLuzPos[i].w,d=length(v);
  if(r>0.&&d<r){float k=1.-d/r;L+=uLuzCol[i]*k*k*(.3+.7*max(dot(N,v/max(d,.01)),0.))*1.7;}}return L;}`;

export type Cambios = [marca: string, codigo: string][];
/** Mete código propio en un material de Three.js. `clave` distingue una variante de otra. */
export function retocar<M extends THREE.Material>(m: M, clave: string, uniforms: Record<string, THREE.IUniform>, vertice: Cambios, fragmento: Cambios): M {
  const poner = (s: string, c: Cambios) => c.reduce((t, [marca, codigo]) => {
    const k = `#include <${marca}>`;
    if (!t.includes(k)) throw Error(`El material no tiene "${marca}".`);
    return t.replace(k, () => codigo.replace('@', k));
  }, s);
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = poner(s.vertexShader, vertice);
    s.fragmentShader = poner(s.fragmentShader, fragmento);
  };
  m.customProgramCacheKey = () => clave;
  return m;
}

/** Material para criaturas, plantas y herramientas: agrega grano y pequeñas irregularidades a cualquier modelo. `grano` 0 es liso. */
export function materialModelo(p: THREE.MeshStandardMaterialParameters = {}, grano = 1): THREE.MeshStandardMaterial {
  return retocar(new THREE.MeshStandardMaterial({ roughness: 0.72, ...p }), 'modelo', { ...comunes, uGrano: { value: grano } }, [
    ['common', '@\nvarying vec3 vProp,vLugar;'],
    ['project_vertex', `@
      vProp=position;vec4 lugar=vec4(transformed,1.);
      #ifdef USE_INSTANCING
      lugar=instanceMatrix*lugar;
      #endif
      vLugar=(modelMatrix*lugar).xyz;`],
  ], [
    ['common', `@\nvarying vec3 vProp,vLugar;uniform mat3 normalMatrix;uniform float uGrano;${RUIDO}${LAMPARAS}`],
    ['color_fragment', `@
      float grano=vn(vProp*11.+50.)*.5+vn(vProp*27.+90.)*.3+vn(vProp*71.+200.)*.2;diffuseColor.rgb*=mix(1.,.66+.68*grano,uGrano);`],
    ['normal_fragment_maps', `@
      {vec3 a=vProp*11.+50.,b=vProp*27.+90.;vec2 e=vec2(.35,0);
      vec3 g=vec3(vn(a+e.xyy),vn(a+e.yxy),vn(a+e.yyx))-vn(a)+.6*(vec3(vn(b+e.xyy),vn(b+e.yxy),vn(b+e.yyx))-vn(b));g*=uGrano;
      normal=normalize(normal-.8*normalize(normalMatrix[0])*g.x-.8*normalize(normalMatrix[1])*g.y-.8*normalize(normalMatrix[2])*g.z);}`],
    ['aomap_fragment', `@
      reflectedLight.indirectDiffuse*=1.-.9*uEncierro;reflectedLight.indirectDiffuse+=diffuseColor.rgb*lamparas(vLugar,normalize((vec4(normal,0.)*viewMatrix).xyz));`],
  ]);
}
