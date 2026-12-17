// The tile border contains a 16px periodic extension. Tile-local derivatives
// keep distant mip footprints inside each scan, even at grazing view angles.
export const surfaceGLSL = `
struct EcivSurface {
 vec3 color;
 float ao;
 vec2 slope;
 float height;
 float roughness;
};
vec2 ecivTile(float id,vec2 p,float lod) {
 vec2 cell=vec2(mod(id,4.),floor(id*.25));
 float edge=max(16.,.68*exp2(lod))/512.;
 return (cell+mix(vec2(edge),vec2(1.-edge),fract(p)))*.25;
}
float ecivNoise(vec2 cell) {
 vec3 q=fract(cell.xyx*vec3(.1031,.11369,.13787));
 q+=dot(q,q.yzx+19.19);
 return fract((q.x+q.y)*q.z);
}
float ecivField(vec2 p) {
 vec2 f=fract(p),i=floor(p);
 f=f*f*(3.-2.*f);
 return mix(mix(ecivNoise(i),ecivNoise(i+vec2(1.,0.)),f.x),
            mix(ecivNoise(i+vec2(0.,1.)),ecivNoise(i+1.),f.x),f.y);
}
EcivSurface ecivSample(float id,vec2 p,float lod) {
 vec2 uv=ecivTile(id,p,lod);
 vec4 pigment=textureLod(scan_pbr,uv,lod);
 vec4 relief=textureLod(scan_pbrN,uv,lod);
 vec2 mean=id==2.?vec2(.60):id==4.?vec2(.453):vec2(.5);
 return EcivSurface(pigment.rgb,pigment.a,(relief.rg-mean)*2.,relief.b,relief.a);
}
// Eye is expressed along increasing texture U, V and the surface normal.
// Use positive depth for masonry, negative depth for stochastic natural
// surfaces and zero for patterned material where each seam must stay aligned.
EcivSurface ecivPBR(float id,vec2 p,vec3 eye,float depth) {
 vec2 footprint=max(abs(dFdx(p)),abs(dFdy(p)))*480.;
 float lod=clamp(log2(max(max(footprint.x,footprint.y),1.)),0.,7.);
 float scale=depth*(1.-smoothstep(1.9,3.4,lod));
 if(scale>.0001) {
  // Intersection of the view ray and the first crossing in the height field.
  vec2 stepUV=eye.xy/max(.19,eye.z)*scale*.125;
  p+=stepUV*4.;
  float gap=1.-textureLod(scan_pbrN,ecivTile(id,p,lod),lod).b;
  for(int j=1;j<=8;j++) {
   if(gap<=0.)break;
   p-=stepUV;
   float next=1.-float(j)*.125-textureLod(scan_pbrN,ecivTile(id,p,lod),lod).b;
   if(next<=0.)p+=stepUV*(-next/max(.00001,gap-next));
   gap=next;
  }
 }
 float variation=ecivField(p*.297);
 EcivSurface material=ecivSample(id,p,lod);
 if(depth<0.&&lod<5.8) {
  // A second offset scan is mixed by low-frequency noise, preserving mortar
  // courses on architectural surfaces by applying this only to organics.
  EcivSurface alternate=ecivSample(id,p+vec2(.397,.651),lod);
  float m=smoothstep(.32,.68,variation+(alternate.height-material.height)*.28);
  material.color=mix(material.color,alternate.color,m);
  material.ao=mix(material.ao,alternate.ao,m);
  material.slope=mix(material.slope,alternate.slope,m);
  material.height=mix(material.height,alternate.height,m);
  material.roughness=mix(material.roughness,alternate.roughness,m);
 }
 material.color*=(.865+.257*variation)*mix(1.,material.ao,.54);
 return material;
}
`
