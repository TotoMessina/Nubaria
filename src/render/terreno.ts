import * as THREE from 'three';
import { BLOQUES, type Registro } from '../motor/registro';
import { TEXTURAS } from '../motor/tipos';
import { comunes, EPOCA, LAMPARAS, retocar, RUIDO } from './materiales';

/** Hacia dónde mira cada rampa: de costado y hacia arriba, contra su subida. */
const RAMPA = `
vec3 rampa(int c){vec2 r=c==6?vec2(0,1):c==7?vec2(1,0):c==8?vec2(0,-1):vec2(-1,0);return normalize(vec3(-r.x,1.,-r.y));}`;

/** El material de todos los bloques. Los datos de cada uno salen de una tabla y las texturas, de dos pilas. */
export function materialTerreno(registro: Registro, t: { color: THREE.Texture; relieve: THREE.Texture }): THREE.MeshStandardMaterial {
  const k = (n: (typeof TEXTURAS)[number]) => `${TEXTURAS.indexOf(n)}.`;
  const uniforms = { ...comunes, uBloques: { value: tabla(registro) }, uColor: { value: t.color }, uRelieve: { value: t.relieve } };
  return retocar(new THREE.MeshStandardMaterial(), 'terreno', uniforms, [
    ['common', `@${RAMPA}
      attribute float aCara;attribute vec4 aDat;varying vec3 vPos,vLugar;centroid varying vec3 vCanto;varying vec2 vTapa;flat varying int vId,vCara,vBorde;`],
    ['beginnormal_vertex', `vCara=int(aCara+.5)&15;vec3 objectNormal=vec3(0);
      if(vCara>5)objectNormal=rampa(vCara);else objectNormal[vCara/2]=vCara%2==0?1.:-1.;`],
    ['begin_vertex', `@
      vPos=vCanto=position;vLugar=(modelMatrix*vec4(position,1.)).xyz;int tapa=int(aDat.x+.5);vTapa=vec2(float(tapa&3)/3.,aDat.z/4.);vId=int(aDat.y+.5)+(tapa>>2)*256;vBorde=int(aDat.w+.5);`],
  ], [
    ['common', `@
      varying vec3 vPos,vLugar;centroid varying vec3 vCanto;varying vec2 vTapa;flat varying int vId,vCara,vBorde;
      uniform sampler2D uBloques;uniform highp sampler2DArray uColor,uRelieve;uniform vec3 uHor,uCen;uniform float uSombra;uniform mat3 normalMatrix;${RUIDO}${EPOCA}${LAMPARAS}${RAMPA}`],
    ['map_fragment', `
      bool cae=vCara>5;int eje=cae?1:vCara/2;vec3 N=vec3(0);if(cae)N=rampa(vCara);else N[eje]=vCara%2==0?1.:-1.;
      // Esto no se pasa nunca del triángulo: si no, el canto de arriba asomaba como una raya en el borde de abajo.
      vec3 qq=vPos-N*.002,enBloque=fract(vCanto-N*.002);vec2 uv=eje==0?qq.zy:eje==1?qq.xz:qq.xy;
      // En una rampa la textura sigue la pendiente: uv.y sube con ella.
      if(cae)uv=vCara%2==0?vec2(qq.x,qq.y*1.4142):vec2(qq.z,qq.y*1.4142);
      vec4 bA=texelFetch(uBloques,ivec2(vId,0),0),bL=texelFetch(uBloques,ivec2(vId,1),0),bX=texelFetch(uBloques,ivec2(vId,2),0);
      bool cima=vCara==2||cae;float capa=cima?bX.x:bX.y;vec3 tinte=cima?bA.rgb:bL.rgb;
      // El pasto y la nieve cuelgan un poco sobre los costados cuando arriba no hay nada.
      int arriba=eje==0?2:8;
      if(eje!=1&&bX.x==${k('hierba')}&&(vBorde&arriba)!=0){
        float cuelga=texture(uColor,vec3(uv*vec2(.5,.2),${k('hierba')})).a*.34+vn(vPos*7.)*.16-.05;
        if(1.-enBloque.y<cuelga){capa=bX.x;tinte=bA.rgb*.85;}
      }
      vec4 tC=texture(uColor,vec3(uv*.5,capa)),tR=texture(uRelieve,vec3(uv*.5,capa));
      // Manchas grandes, para que no se note que la textura se repite.
      float mancha=vn(vPos*.19+7.)*.6+vn(vPos*.83+31.)*.4;
      diffuseColor.rgb=tinte*tC.rgb*tC.rgb*2.*(.72+.56*mancha);
      // En un mineral el color es sólo de las pepitas: el resto es piedra.
      if(capa==${k('mineral')})diffuseColor.rgb=mix(vec3(.156,.162,.171)*diffuseColor.rgb/max(tinte,.01),diffuseColor.rgb,smoothstep(.5,.75,tC.a));
      // La junta es de cal, más clara que el ladrillo, y no toma su color.
      if(capa==${k('ladrillo')})diffuseColor.rgb=mix((vec3(1.06,1.,.92)*dot(tinte,vec3(.3,.5,.2))*1.15+.025)*diffuseColor.rgb/max(tinte,.01),diffuseColor.rgb,smoothstep(.3,.5,tC.a));
      if(capa==${k('hojas')})diffuseColor.rgb*=.5;
      if(capa==${k('hierba')})diffuseColor.rgb*=mix(vec3(1.),vec3(1.35,1.02,.7),smoothstep(.45,.8,vn(vPos*.09+3.)));
      // La época se ve en el mundo, no en lo que se lleva en la mano, en el piso ni en los íconos: sólo el terreno está sin mover.
      bool puesto=distance(vPos,vLugar)<.02;
      if(puesto&&capa==${k('hojas')})diffuseColor.rgb=hojaEpoca(diffuseColor.rgb,vLugar);
      if(puesto&&capa==${k('hierba')})diffuseColor.rgb=pastoEpoca(diffuseColor.rgb,vLugar);
      // Tejas: hileras que se pisan, corridas media teja una de otra.
      if(cae){float s=uv.y*2.8284,fila=floor(s),h=fract(s),j=abs(fract(uv.x*3.+fila*.5)-.5);
        diffuseColor.rgb*=(1.-.5*smoothstep(.72,1.,h))*(1.-.4*smoothstep(.44,.49,j))*(.86+.28*fract(sin(dot(vec2(floor(uv.x*3.+fila*.5+.5),fila),vec2(12.99,78.23)))*4375.5));}
      // La nieve se junta donde da el cielo. En la arena, la tierra suelta y lo que brilla no queda.
      if(uEpoca.w>.01){
        vec3 nv=texture(uColor,vec3(uv*.5,${k('nieve')})).rgb;
        float agarra=!puesto||bA.a>.05||capa==${k('arena')}||capa==${k('tierra')}||capa==${k('cristal')}||capa==${k('hielo')}||capa==${k('seta')}||capa==${k('farol')}||capa==${k('nieve')}?0.:capa==${k('surcos')}?.45:1.;
        float cubre=cima?smoothstep(.55,.95,vTapa.y)*nevado(vLugar):capa==${k('hierba')}?nevado(vLugar)*step(.3,vTapa.y):0.;
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.82,.86,.91)*nv*nv*2.*(.78+.44*mancha),cubre*agarra);
      }
      // Cantos gastados: donde termina el bloque, la superficie se redondea.
      vec3 Nw=N;float gasta=0.;
      {int eu=(eje+1)%3,ev=(eje+2)%3;float r=.05+.09*vn(vPos*6.+11.);vec3 f=enBloque;
      float a=(vBorde&1)!=0?smoothstep(r,0.,f[eu]):0.,b=(vBorde&2)!=0?smoothstep(r,0.,1.-f[eu]):0.,c=(vBorde&4)!=0?smoothstep(r,0.,f[ev]):0.,d=(vBorde&8)!=0?smoothstep(r,0.,1.-f[ev]):0.;
      Nw[eu]+=b-a;Nw[ev]+=d-c;gasta=max(max(a,b),max(c,d));}
      diffuseColor.rgb*=1.+.24*gasta;
      // Un pespunte de hilo crudo por adentro de cada canto: el mundo está cosido. De lejos no se llega a ver, así que no se dibuja.
      float cerca=1.-smoothstep(12.,22.,length(vLugar-cameraPosition));
      if(cerca>0.&&!cae&&(vBorde&15)!=0&&capa!=${k('cristal')}&&capa!=${k('hielo')}&&capa!=${k('farol')}&&capa!=${k('hojas')}&&capa!=${k('nieve')}){
        int eu=(eje+1)%3,ev=(eje+2)%3;vec2 p=vec2(enBloque[eu],enBloque[ev]);
        vec2 lejosDe=vec2(min((vBorde&1)!=0?p.x:9.,(vBorde&2)!=0?1.-p.x:9.),min((vBorde&4)!=0?p.y:9.,(vBorde&8)!=0?1.-p.y:9.));
        // Cuatro puntadas por bloque; en las esquinas, la de un lado no pisa a la del otro.
        vec2 largo=abs(fract(p.yx*4.)-.5),hilo=smoothstep(.02,.011,abs(lejosDe-.105))*smoothstep(.36,.3,largo)*step(.09,lejosDe.yx);
        float punto=max(hilo.x,hilo.y)*cerca;
        diffuseColor.rgb=mix(diffuseColor.rgb*(1.-.35*cerca*max(smoothstep(.05,.02,abs(lejosDe.x-.105)),smoothstep(.05,.02,abs(lejosDe.y-.105)))),vec3(.7,.57,.38),punto*.85);
      }
      {vec2 n=tR.xy*2.-1.;n/=sqrt(max(.2,1.-dot(n,n)));Nw+=(eje==0?vec3(0,n.y,n.x):eje==1?vec3(n.x,0,n.y):vec3(n,0));}
      Nw=normalize(Nw);`],
    ['roughnessmap_fragment', 'float roughnessFactor=clamp(tR.z,.06,1.);'],
    ['normal_fragment_maps', 'normal=normalize(normalMatrix*Nw);'],
    ['emissivemap_fragment', 'totalEmissiveRadiance+=diffuseColor.rgb*bA.a*bA.a*2.;'],
    ['aomap_fragment', `
      float tapado=mix(.28,1.,vTapa.x),cielo=mix(mix(.22,.035,uEncierro),1.,vTapa.y);
      reflectedLight.indirectDiffuse*=tapado*cielo;reflectedLight.directDiffuse*=mix(.7,1.,vTapa.x);
      vec3 Nm=normalize((vec4(normal,0.)*viewMatrix).xyz);
      // Más allá de donde llegan las sombras, y bajo tierra para que no se cuele sol por las juntas, alcanza con saber si hay techo.
      float lejos=smoothstep(uSombra*.8,uSombra,length(vLugar-cameraPosition));
      reflectedLight.directDiffuse*=mix(1.,smoothstep(.2,.9,vTapa.y),(vBorde&16)!=0?1.:max(lejos,uEncierro));reflectedLight.directSpecular*=1.-lejos;
      reflectedLight.indirectDiffuse+=diffuseColor.rgb*lamparas(vLugar,Nm)*mix(.5,1.,vTapa.x);
      {vec3 V=normalize(cameraPosition-vLugar),R=reflect(-V,Nm);float s=1.-roughnessFactor;
      reflectedLight.indirectSpecular+=mix(uHor,uCen,clamp(R.y,0.,1.))*(.04+.96*pow(1.-max(dot(Nm,V),0.),5.))*s*s*cielo*step(-.3,R.y);}`],
  ]);
}

/** Fila 0: color de arriba y brillo; fila 1: color del costado; fila 2: qué textura lleva cada uno. */
function tabla(r: Registro): THREE.DataTexture {
  const d = new Float32Array(BLOQUES * 3 * 4), c = new THREE.Color();
  for (const b of r.bloques) if (b) {
    c.set(b.arriba); d.set([c.r, c.g, c.b, b.brillo], b.num * 4);
    c.set(b.lado); d.set([c.r, c.g, c.b, 0], (BLOQUES + b.num) * 4);
    d.set(b.texturas.map((t) => TEXTURAS.indexOf(t)), (2 * BLOQUES + b.num) * 4);
  }
  const t = new THREE.DataTexture(d, BLOQUES, 3, THREE.RGBAFormat, THREE.FloatType);
  t.needsUpdate = true;
  return t;
}
