import * as T from './vendor/three.module.min.js';

function seeded(seed){return ()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)}

export function createSky(){
 return new T.Mesh(new T.SphereGeometry(1000,32,20),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,
  uniforms:{sunDir:{value:new T.Vector3(-.69,.34,-.64).normalize()}},
  vertexShader:`varying vec3 ray; void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`
   varying vec3 ray;
   uniform vec3 sunDir;
   float hash(vec2 v){return fract(sin(dot(v,vec2(127.1,311.7)))*43758.5453);}
   float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
   float fbm(vec2 p){float f=0.,a=.52;for(int i=0;i<5;i++){f+=a*noise(p);p=mat2(.8,-.6,.6,.8)*p*2.04+8.;a*=.5;}return f;}
   void main(){
    vec3 d=normalize(ray);float h=max(0.,d.y);float angle=max(dot(d,sunDir),0.);
    vec3 color=mix(vec3(.805,.894,.886),vec3(.232,.558,.778),pow(h,.43));
    color+=vec3(.19,.13,.025)*pow(angle,10.);
    vec2 p=d.xz/(.16+h)*2.45+vec2(-12.,8.);
    float cl=fbm(p*1.27+vec2(0.,fbm(p)*.7));
    float bank=smoothstep(.47,.66,cl)*smoothstep(.025,.19,h);
    float light=smoothstep(.50,.68,cl+.045*noise(p+vec2(-.14,.21)));
    vec3 cloud=mix(vec3(.71,.79,.82),vec3(1.,.99,.93),light);
    color=mix(color,cloud,bank*.86);
    color+=vec3(1.,.84,.49)*(pow(angle,92.)*.16+smoothstep(.99952,.99985,angle)*.57);
    gl_FragColor=vec4(color,1.);
   }`
 }));
}

function detailTexture(){
 const rand=seeded(819379), c=document.createElement('canvas');c.width=c.height=128;
 const ctx=c.getContext('2d');ctx.fillStyle='#acacac';ctx.fillRect(0,0,128,128);
 for(let i=0;i<5900;i++){
  const x=rand()*128,y=rand()*128,n=112+(rand()*122)|0;
  ctx.strokeStyle=`rgba(${n},${n},${n},${.2+rand()*.64})`;
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-1.7+rand()*2.5,y+1.3+rand()*4.6);ctx.stroke()
 }
 const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;
 return t;
}
export function turfMaterial(){
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.94});
 const turf=detailTexture();
 mat.onBeforeCompile=shader=>{
  shader.uniforms.turfNoise={value:turf};
  shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 worldTurf;').replace('#include <begin_vertex>','#include <begin_vertex>\nworldTurf=position;');
  shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D turfNoise;\nvarying vec3 worldTurf;').replace('#include <color_fragment>',`#include <color_fragment>
    vec2 field=worldTurf.xz;
    float d=distance(cameraPosition,worldTurf);
    float micro=texture2D(turfNoise,field*.88).r-.62;
    float mid=texture2D(turfNoise,field*.046+vec2(.139,.631)).r-.62;
    float patches=sin(field.x*.19+sin(field.y*.06)*1.4)*sin(field.y*.12+field.x*.07);
    diffuseColor.rgb*=1.+micro*.54*(1.-smoothstep(12.,72.,d))+mid*.54+patches*.065;
  `);
 };
 return mat;
}
export function foliageMaterial(tone){
 const m=new T.MeshStandardMaterial({color:tone,roughness:.91});
 const pattern=detailTexture();
 m.onBeforeCompile=s=>{
  s.uniforms.leafDetail={value:pattern};
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D leafDetail;')
    .replace('#include <color_fragment>',`#include <color_fragment>
     float detail=texture2D(leafDetail, vViewPosition.xy*2.5+vViewPosition.z*.43).r;
     diffuseColor.rgb*=.72+detail*.49;`);
 };
 return m;
}
export function crownGeometry(){
 const g=new T.IcosahedronGeometry(1,2), a=g.attributes.position;
 for(let i=0;i<a.count;i++){
  const x=a.getX(i),y=a.getY(i),z=a.getZ(i);
  const f=1+.11*Math.sin(x*12.4+y*13)*Math.cos(z*14)+.09*Math.sin(z*8+y*9.3);
  a.setXYZ(i,x*f,y*f,z*f);
 }
 g.computeVertexNormals();
 const n=g.attributes.normal, normal=new T.Vector3(), radial=new T.Vector3();
 for(let i=0;i<n.count;i++){
  radial.fromBufferAttribute(a,i).normalize();normal.fromBufferAttribute(n,i).lerp(radial,.63).normalize();n.setXYZ(i,normal.x,normal.y,normal.z);
 }
 return g;
}
export function pineGeometry(){
 const g=new T.ConeGeometry(1,1,13,5,true), a=g.attributes.position;
 for(let i=0;i<a.count;i++){
  const x=a.getX(i),y=a.getY(i),z=a.getZ(i), th=Math.atan2(z,x);
  const sc=1+.22*Math.cos(th*6+y*9)+.11*Math.sin(th*9-y*14);
  a.setXYZ(i,x*sc,y+(1-y)*.052*Math.cos(th*7),z*sc);
 }
 g.computeVertexNormals();return g;
}
export function shadowDecal(){
 const c=document.createElement('canvas');c.width=c.height=64;
 const ctx=c.getContext('2d'),f=ctx.createRadialGradient(32,32,0,32,32,32);
 f.addColorStop(0,'rgba(19,29,19,.30)');f.addColorStop(.48,'rgba(18,29,20,.16)');f.addColorStop(1,'rgba(15,26,16,0)');
 ctx.fillStyle=f;ctx.fillRect(0,0,64,64);
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
 return new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,side:T.DoubleSide});
}
