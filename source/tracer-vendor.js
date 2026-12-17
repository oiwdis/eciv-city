var zo=Object.defineProperty;var Ho=(o,e)=>{for(var t in e)zo(o,t,{get:e[t],enumerable:!0})};import{RGBAFormat as Bi,FloatType as Li,Color as ra,Vector2 as oa,WebGLRenderTarget as Ni,NoBlending as sa,NormalBlending as na,Vector4 as Oi,NearestFilter as Le}from"./three.module.min.js";import{BufferGeometry as Uo,Float32BufferAttribute as Vi,OrthographicCamera as ko,Mesh as Vo}from"./three.module.min.js";var Wo=new ko(-1,1,1,-1,0,1),Qt=class extends Uo{constructor(){super(),this.setAttribute("position",new Vi([-1,3,0,-1,-1,0,3,-1,0],3)),this.setAttribute("uv",new Vi([0,2,0,0,2,0],2))}},Go=new Qt,$=class{constructor(e){this._mesh=new Vo(Go,e)}dispose(){this._mesh.geometry.dispose()}render(e){e.render(this._mesh,Wo)}get material(){return this._mesh.material}set material(e){this._mesh.material=e}};import{NoBlending as $o}from"./three.module.min.js";import{ShaderMaterial as qo}from"./three.module.min.js";var re=class extends qo{set needsUpdate(e){super.needsUpdate=!0,this.dispatchEvent({type:"recompilation"})}constructor(e){super(e);for(let t in this.uniforms)Object.defineProperty(this,t,{get(){return this.uniforms[t].value},set(r){this.uniforms[t].value=r}})}setDefine(e,t=void 0){if(t==null){if(e in this.defines)return delete this.defines[e],this.needsUpdate=!0,!0}else if(this.defines[e]!==t)return this.defines[e]=t,this.needsUpdate=!0,!0;return!1}};var et=class extends re{constructor(e){super({blending:$o,uniforms:{target1:{value:null},target2:{value:null},opacity:{value:1}},vertexShader:`

				varying vec2 vUv;

				void main() {

					vUv = uv;
					gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

				}`,fragmentShader:`

				uniform float opacity;

				uniform sampler2D target1;
				uniform sampler2D target2;

				varying vec2 vUv;

				void main() {

					vec4 color1 = texture2D( target1, vUv );
					vec4 color2 = texture2D( target2, vUv );

					float invOpacity = 1.0 - opacity;
					float totalAlpha = color1.a * invOpacity + color2.a * opacity;

					if ( color1.a != 0.0 || color2.a != 0.0 ) {

						gl_FragColor.rgb = color1.rgb * ( invOpacity * color1.a / totalAlpha ) + color2.rgb * ( opacity * color2.a / totalAlpha );
						gl_FragColor.a = totalAlpha;

					} else {

						gl_FragColor = vec4( 0.0 );

					}

				}`}),this.setValues(e)}};import{FloatType as Yo,NearestFilter as qi,NoBlending as jo,RGBAFormat as Xo,Vector2 as Qo,WebGLRenderTarget as Ko}from"./three.module.min.js";function tt(o=1){let e="uint";return o>1&&(e="uvec"+o),`
		${e} sobolReverseBits( ${e} x ) {

			x = ( ( ( x & 0xaaaaaaaau ) >> 1 ) | ( ( x & 0x55555555u ) << 1 ) );
			x = ( ( ( x & 0xccccccccu ) >> 2 ) | ( ( x & 0x33333333u ) << 2 ) );
			x = ( ( ( x & 0xf0f0f0f0u ) >> 4 ) | ( ( x & 0x0f0f0f0fu ) << 4 ) );
			x = ( ( ( x & 0xff00ff00u ) >> 8 ) | ( ( x & 0x00ff00ffu ) << 8 ) );
			return ( ( x >> 16 ) | ( x << 16 ) );

		}

		${e} sobolHashCombine( uint seed, ${e} v ) {

			return seed ^ ( v + ${e}( ( seed << 6 ) + ( seed >> 2 ) ) );

		}

		${e} sobolLaineKarrasPermutation( ${e} x, ${e} seed ) {

			x += seed;
			x ^= x * 0x6c50b47cu;
			x ^= x * 0xb82f1e52u;
			x ^= x * 0xc7afe638u;
			x ^= x * 0x8d22f6e6u;
			return x;

		}

		${e} nestedUniformScrambleBase2( ${e} x, ${e} seed ) {

			x = sobolLaineKarrasPermutation( x, seed );
			x = sobolReverseBits( x );
			return x;

		}
	`}function it(o=1){let e="uint",t="float",r="",s=".r",a="1u";return o>1&&(e="uvec"+o,t="vec"+o,r=o+"",o===2?(s=".rg",a="uvec2( 1u, 2u )"):o===3?(s=".rgb",a="uvec3( 1u, 2u, 3u )"):(s="",a="uvec4( 1u, 2u, 3u, 4u )")),`

		${t} sobol${r}( int effect ) {

			uint seed = sobolGetSeed( sobolBounceIndex, uint( effect ) );
			uint index = sobolPathIndex;

			uint shuffle_seed = sobolHashCombine( seed, 0u );
			uint shuffled_index = nestedUniformScrambleBase2( sobolReverseBits( index ), shuffle_seed );
			${t} sobol_pt = sobolGetTexturePoint( shuffled_index )${s};
			${e} result = ${e}( sobol_pt * 16777216.0 );

			${e} seed2 = sobolHashCombine( seed, ${a} );
			result = nestedUniformScrambleBase2( result, seed2 );

			return SOBOL_FACTOR * ${t}( result >> 8 );

		}
	`}var rt=`

	// Utils
	const float SOBOL_FACTOR = 1.0 / 16777216.0;
	const uint SOBOL_MAX_POINTS = 256u * 256u;

	${tt(1)}
	${tt(2)}
	${tt(3)}
	${tt(4)}

	uint sobolHash( uint x ) {

		// finalizer from murmurhash3
		x ^= x >> 16;
		x *= 0x85ebca6bu;
		x ^= x >> 13;
		x *= 0xc2b2ae35u;
		x ^= x >> 16;
		return x;

	}

`,Wi=`

	const uint SOBOL_DIRECTIONS_1[ 32 ] = uint[ 32 ](
		0x80000000u, 0xc0000000u, 0xa0000000u, 0xf0000000u,
		0x88000000u, 0xcc000000u, 0xaa000000u, 0xff000000u,
		0x80800000u, 0xc0c00000u, 0xa0a00000u, 0xf0f00000u,
		0x88880000u, 0xcccc0000u, 0xaaaa0000u, 0xffff0000u,
		0x80008000u, 0xc000c000u, 0xa000a000u, 0xf000f000u,
		0x88008800u, 0xcc00cc00u, 0xaa00aa00u, 0xff00ff00u,
		0x80808080u, 0xc0c0c0c0u, 0xa0a0a0a0u, 0xf0f0f0f0u,
		0x88888888u, 0xccccccccu, 0xaaaaaaaau, 0xffffffffu
	);

	const uint SOBOL_DIRECTIONS_2[ 32 ] = uint[ 32 ](
		0x80000000u, 0xc0000000u, 0x60000000u, 0x90000000u,
		0xe8000000u, 0x5c000000u, 0x8e000000u, 0xc5000000u,
		0x68800000u, 0x9cc00000u, 0xee600000u, 0x55900000u,
		0x80680000u, 0xc09c0000u, 0x60ee0000u, 0x90550000u,
		0xe8808000u, 0x5cc0c000u, 0x8e606000u, 0xc5909000u,
		0x6868e800u, 0x9c9c5c00u, 0xeeee8e00u, 0x5555c500u,
		0x8000e880u, 0xc0005cc0u, 0x60008e60u, 0x9000c590u,
		0xe8006868u, 0x5c009c9cu, 0x8e00eeeeu, 0xc5005555u
	);

	const uint SOBOL_DIRECTIONS_3[ 32 ] = uint[ 32 ](
		0x80000000u, 0xc0000000u, 0x20000000u, 0x50000000u,
		0xf8000000u, 0x74000000u, 0xa2000000u, 0x93000000u,
		0xd8800000u, 0x25400000u, 0x59e00000u, 0xe6d00000u,
		0x78080000u, 0xb40c0000u, 0x82020000u, 0xc3050000u,
		0x208f8000u, 0x51474000u, 0xfbea2000u, 0x75d93000u,
		0xa0858800u, 0x914e5400u, 0xdbe79e00u, 0x25db6d00u,
		0x58800080u, 0xe54000c0u, 0x79e00020u, 0xb6d00050u,
		0x800800f8u, 0xc00c0074u, 0x200200a2u, 0x50050093u
	);

	const uint SOBOL_DIRECTIONS_4[ 32 ] = uint[ 32 ](
		0x80000000u, 0x40000000u, 0x20000000u, 0xb0000000u,
		0xf8000000u, 0xdc000000u, 0x7a000000u, 0x9d000000u,
		0x5a800000u, 0x2fc00000u, 0xa1600000u, 0xf0b00000u,
		0xda880000u, 0x6fc40000u, 0x81620000u, 0x40bb0000u,
		0x22878000u, 0xb3c9c000u, 0xfb65a000u, 0xddb2d000u,
		0x78022800u, 0x9c0b3c00u, 0x5a0fb600u, 0x2d0ddb00u,
		0xa2878080u, 0xf3c9c040u, 0xdb65a020u, 0x6db2d0b0u,
		0x800228f8u, 0x400b3cdcu, 0x200fb67au, 0xb00ddb9du
	);

	uint getMaskedSobol( uint index, uint directions[ 32 ] ) {

		uint X = 0u;
		for ( int bit = 0; bit < 32; bit ++ ) {

			uint mask = ( index >> bit ) & 1u;
			X ^= mask * directions[ bit ];

		}
		return X;

	}

	vec4 generateSobolPoint( uint index ) {

		if ( index >= SOBOL_MAX_POINTS ) {

			return vec4( 0.0 );

		}

		// NOTE: this sobol "direction" is also available but we can't write out 5 components
		// uint x = index & 0x00ffffffu;
		uint x = sobolReverseBits( getMaskedSobol( index, SOBOL_DIRECTIONS_1 ) ) & 0x00ffffffu;
		uint y = sobolReverseBits( getMaskedSobol( index, SOBOL_DIRECTIONS_2 ) ) & 0x00ffffffu;
		uint z = sobolReverseBits( getMaskedSobol( index, SOBOL_DIRECTIONS_3 ) ) & 0x00ffffffu;
		uint w = sobolReverseBits( getMaskedSobol( index, SOBOL_DIRECTIONS_4 ) ) & 0x00ffffffu;

		return vec4( x, y, z, w ) * SOBOL_FACTOR;

	}

`,Gi=`

	// Seeds
	uniform sampler2D sobolTexture;
	uint sobolPixelIndex = 0u;
	uint sobolPathIndex = 0u;
	uint sobolBounceIndex = 0u;

	uint sobolGetSeed( uint bounce, uint effect ) {

		return sobolHash(
			sobolHashCombine(
				sobolHashCombine(
					sobolHash( bounce ),
					sobolPixelIndex
				),
				effect
			)
		);

	}

	vec4 sobolGetTexturePoint( uint index ) {

		if ( index >= SOBOL_MAX_POINTS ) {

			index = index % SOBOL_MAX_POINTS;

		}

		uvec2 dim = uvec2( textureSize( sobolTexture, 0 ).xy );
		uint y = index / dim.x;
		uint x = index - y * dim.x;
		vec2 uv = vec2( x, y ) / vec2( dim );
		return texture( sobolTexture, uv );

	}

	${it(1)}
	${it(2)}
	${it(3)}
	${it(4)}

`;var Kt=class extends re{constructor(){super({blending:jo,uniforms:{resolution:{value:new Qo}},vertexShader:`

				varying vec2 vUv;
				void main() {

					vUv = uv;
					gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

				}
			`,fragmentShader:`

				${rt}
				${Wi}

				varying vec2 vUv;
				uniform vec2 resolution;
				void main() {

					uint index = uint( gl_FragCoord.y ) * uint( resolution.x ) + uint( gl_FragCoord.x );
					gl_FragColor = generateSobolPoint( index );

				}
			`})}},ot=class{generate(e,t=256){let r=new Ko(t,t,{type:Yo,format:Xo,minFilter:qi,magFilter:qi,generateMipmaps:!1}),s=e.getRenderTarget();e.setRenderTarget(r);let a=new $(new Kt);return a.material.resolution.set(t,t),a.render(e),e.setRenderTarget(s),a.material.dispose(),a.dispose(),r}};import{ClampToEdgeWrapping as Lo,HalfFloatType as ta,Matrix4 as Yt,Vector2 as ia}from"./three.module.min.js";import{BufferAttribute as Us,Box3 as Nr,FrontSide as Br}from"./three.module.min.js";var Ne=0;var $i=Math.pow(2,-24),st=Symbol("SKIP_GENERATION");import{BufferAttribute as Zo}from"./three.module.min.js";function Zt(o){return o.index?o.index.count:o.attributes.position.count}function Z(o){return Zt(o)/3}function Jt(o,e=ArrayBuffer){return o>65535?new Uint32Array(new e(4*o)):new Uint16Array(new e(2*o))}function Yi(o,e){if(!o.index){let t=o.attributes.position.count,r=e.useSharedArrayBuffer?SharedArrayBuffer:ArrayBuffer,s=Jt(t,r);o.setIndex(new Zo(s,1));for(let a=0;a<t;a++)s[a]=a}}function ei(o,e){let t=Z(o),r=e||o.drawRange,s=r.start/3,a=(r.start+r.count)/3,i=Math.max(0,s),c=Math.min(t,a)-i;return[{offset:Math.floor(i),count:Math.floor(c)}]}function ti(o,e){if(!o.groups||!o.groups.length)return ei(o,e);let t=[],r=new Set,s=e||o.drawRange,a=s.start/3,i=(s.start+s.count)/3;for(let l of o.groups){let d=l.start/3,f=(l.start+l.count)/3;r.add(Math.max(a,d)),r.add(Math.min(i,f))}let c=Array.from(r.values()).sort((l,d)=>l-d);for(let l=0;l<c.length-1;l++){let d=c[l],f=c[l+1];t.push({offset:Math.floor(d),count:Math.floor(f-d)})}return t}function ji(o,e){let t=Z(o),r=ti(o,e).sort((i,c)=>i.offset-c.offset),s=r[r.length-1];s.count=Math.min(t-s.offset,s.count);let a=0;return r.forEach(({count:i})=>a+=i),t!==a}function nt(o,e,t,r,s){let a=1/0,i=1/0,c=1/0,l=-1/0,d=-1/0,f=-1/0,u=1/0,n=1/0,h=1/0,g=-1/0,y=-1/0,m=-1/0;for(let p=e*6,v=(e+t)*6;p<v;p+=6){let x=o[p+0],b=o[p+1],T=x-b,w=x+b;T<a&&(a=T),w>l&&(l=w),x<u&&(u=x),x>g&&(g=x);let S=o[p+2],_=o[p+3],I=S-_,A=S+_;I<i&&(i=I),A>d&&(d=A),S<n&&(n=S),S>y&&(y=S);let F=o[p+4],R=o[p+5],P=F-R,D=F+R;P<c&&(c=P),D>f&&(f=D),F<h&&(h=F),F>m&&(m=F)}r[0]=a,r[1]=i,r[2]=c,r[3]=l,r[4]=d,r[5]=f,s[0]=u,s[1]=n,s[2]=h,s[3]=g,s[4]=y,s[5]=m}function Xi(o,e=null,t=null,r=null){let s=o.attributes.position,a=o.index?o.index.array:null,i=Z(o),c=s.normalized,l;e===null?(l=new Float32Array(i*6),t=0,r=i):(l=e,t=t||0,r=r||i);let d=s.array,f=s.offset||0,u=3;s.isInterleavedBufferAttribute&&(u=s.data.stride);let n=["getX","getY","getZ"];for(let h=t;h<t+r;h++){let g=h*3,y=h*6,m=g+0,p=g+1,v=g+2;a&&(m=a[m],p=a[p],v=a[v]),c||(m=m*u+f,p=p*u+f,v=v*u+f);for(let x=0;x<3;x++){let b,T,w;c?(b=s[n[x]](m),T=s[n[x]](p),w=s[n[x]](v)):(b=d[m+x],T=d[p+x],w=d[v+x]);let S=b;T<S&&(S=T),w<S&&(S=w);let _=b;T>_&&(_=T),w>_&&(_=w);let I=(_-S)/2,A=x*2;l[y+A+0]=S+I,l[y+A+1]=I+(Math.abs(S)+I)*$i}}return l}function E(o,e,t){return t.min.x=e[o],t.min.y=e[o+1],t.min.z=e[o+2],t.max.x=e[o+3],t.max.y=e[o+4],t.max.z=e[o+5],t}function ii(o){let e=-1,t=-1/0;for(let r=0;r<3;r++){let s=o[r+3]-o[r];s>t&&(t=s,e=r)}return e}function ri(o,e){e.set(o)}function oi(o,e,t){let r,s;for(let a=0;a<3;a++){let i=a+3;r=o[a],s=e[a],t[a]=r<s?r:s,r=o[i],s=e[i],t[i]=r>s?r:s}}function Oe(o,e,t){for(let r=0;r<3;r++){let s=e[o+2*r],a=e[o+2*r+1],i=s-a,c=s+a;i<t[r]&&(t[r]=i),c>t[r+3]&&(t[r+3]=c)}}function ve(o){let e=o[3]-o[0],t=o[4]-o[1],r=o[5]-o[2];return 2*(e*t+t*r+r*e)}var te=32,is=(o,e)=>o.candidate-e.candidate,oe=new Array(te).fill().map(()=>({count:0,bounds:new Float32Array(6),rightCacheBounds:new Float32Array(6),leftCacheBounds:new Float32Array(6),candidate:0})),at=new Float32Array(6);function Ki(o,e,t,r,s,a){let i=-1,c=0;if(a===0)i=ii(e),i!==-1&&(c=(e[i]+e[i+3])/2);else if(a===1)i=ii(o),i!==-1&&(c=rs(t,r,s,i));else if(a===2){let l=ve(o),d=1.25*s,f=r*6,u=(r+s)*6;for(let n=0;n<3;n++){let h=e[n],m=(e[n+3]-h)/te;if(s<te/4){let p=[...oe];p.length=s;let v=0;for(let b=f;b<u;b+=6,v++){let T=p[v];T.candidate=t[b+2*n],T.count=0;let{bounds:w,leftCacheBounds:S,rightCacheBounds:_}=T;for(let I=0;I<3;I++)_[I]=1/0,_[I+3]=-1/0,S[I]=1/0,S[I+3]=-1/0,w[I]=1/0,w[I+3]=-1/0;Oe(b,t,w)}p.sort(is);let x=s;for(let b=0;b<x;b++){let T=p[b];for(;b+1<x&&p[b+1].candidate===T.candidate;)p.splice(b+1,1),x--}for(let b=f;b<u;b+=6){let T=t[b+2*n];for(let w=0;w<x;w++){let S=p[w];T>=S.candidate?Oe(b,t,S.rightCacheBounds):(Oe(b,t,S.leftCacheBounds),S.count++)}}for(let b=0;b<x;b++){let T=p[b],w=T.count,S=s-T.count,_=T.leftCacheBounds,I=T.rightCacheBounds,A=0;w!==0&&(A=ve(_)/l);let F=0;S!==0&&(F=ve(I)/l);let R=1+1.25*(A*w+F*S);R<d&&(i=n,d=R,c=T.candidate)}}else{for(let x=0;x<te;x++){let b=oe[x];b.count=0,b.candidate=h+m+x*m;let T=b.bounds;for(let w=0;w<3;w++)T[w]=1/0,T[w+3]=-1/0}for(let x=f;x<u;x+=6){let w=~~((t[x+2*n]-h)/m);w>=te&&(w=te-1);let S=oe[w];S.count++,Oe(x,t,S.bounds)}let p=oe[te-1];ri(p.bounds,p.rightCacheBounds);for(let x=te-2;x>=0;x--){let b=oe[x],T=oe[x+1];oi(b.bounds,T.rightCacheBounds,b.rightCacheBounds)}let v=0;for(let x=0;x<te-1;x++){let b=oe[x],T=b.count,w=b.bounds,_=oe[x+1].rightCacheBounds;T!==0&&(v===0?ri(w,at):oi(w,at,at)),v+=T;let I=0,A=0;v!==0&&(I=ve(at)/l);let F=s-v;F!==0&&(A=ve(_)/l);let R=1+1.25*(I*v+A*F);R<d&&(i=n,d=R,c=b.candidate)}}}}else console.warn(`MeshBVH: Invalid build strategy value ${a} used.`);return{axis:i,pos:c}}function rs(o,e,t,r){let s=0;for(let a=e,i=e+t;a<i;a++)s+=o[a*6+r*2];return s/t}var xe=class{constructor(){this.boundingData=new Float32Array(6)}};function Zi(o,e,t,r,s,a){let i=r,c=r+s-1,l=a.pos,d=a.axis*2;for(;;){for(;i<=c&&t[i*6+d]<l;)i++;for(;i<=c&&t[c*6+d]>=l;)c--;if(i<c){for(let f=0;f<3;f++){let u=e[i*3+f];e[i*3+f]=e[c*3+f],e[c*3+f]=u}for(let f=0;f<6;f++){let u=t[i*6+f];t[i*6+f]=t[c*6+f],t[c*6+f]=u}i++,c--}else return i}}function Ji(o,e,t,r,s,a){let i=r,c=r+s-1,l=a.pos,d=a.axis*2;for(;;){for(;i<=c&&t[i*6+d]<l;)i++;for(;i<=c&&t[c*6+d]>=l;)c--;if(i<c){let f=o[i];o[i]=o[c],o[c]=f;for(let u=0;u<6;u++){let n=t[i*6+u];t[i*6+u]=t[c*6+u],t[c*6+u]=n}i++,c--}else return i}}function L(o,e){return e[o+15]===65535}function O(o,e){return e[o+6]}function z(o,e){return e[o+14]}function k(o){return o+8}function U(o,e){return e[o+6]}function ye(o,e){return e[o+7]}var er,ze,ct,tr,os=Math.pow(2,32);function lt(o){return"count"in o?1:1+lt(o.left)+lt(o.right)}function ir(o,e,t){return er=new Float32Array(t),ze=new Uint32Array(t),ct=new Uint16Array(t),tr=new Uint8Array(t),si(o,e)}function si(o,e){let t=o/4,r=o/2,s="count"in e,a=e.boundingData;for(let i=0;i<6;i++)er[t+i]=a[i];if(s)if(e.buffer){let i=e.buffer;tr.set(new Uint8Array(i),o);for(let c=o,l=o+i.byteLength;c<l;c+=32){let d=c/2;L(d,ct)||(ze[c/4+6]+=t)}return o+i.byteLength}else{let i=e.offset,c=e.count;return ze[t+6]=i,ct[r+14]=c,ct[r+15]=65535,o+32}else{let i=e.left,c=e.right,l=e.splitAxis,d;if(d=si(o+32,i),d/4>os)throw new Error("MeshBVH: Cannot store child pointer greater than 32 bits.");return ze[t+6]=d/4,d=si(d,c),ze[t+7]=l,d}}function ss(o,e){let t=(o.index?o.index.count:o.attributes.position.count)/3,r=t>2**16,s=r?4:2,a=e?new SharedArrayBuffer(t*s):new ArrayBuffer(t*s),i=r?new Uint32Array(a):new Uint16Array(a);for(let c=0,l=i.length;c<l;c++)i[c]=c;return i}function ns(o,e,t,r,s){let{maxDepth:a,verbose:i,maxLeafTris:c,strategy:l,onProgress:d,indirect:f}=s,u=o._indirectBuffer,n=o.geometry,h=n.index?n.index.array:null,g=f?Ji:Zi,y=Z(n),m=new Float32Array(6),p=!1,v=new xe;return nt(e,t,r,v.boundingData,m),b(v,t,r,m),v;function x(T){d&&d(T/y)}function b(T,w,S,_=null,I=0){if(!p&&I>=a&&(p=!0,i&&(console.warn(`MeshBVH: Max depth of ${a} reached when generating BVH. Consider increasing maxDepth.`),console.warn(n))),S<=c||I>=a)return x(w+S),T.offset=w,T.count=S,T;let A=Ki(T.boundingData,_,e,w,S,l);if(A.axis===-1)return x(w+S),T.offset=w,T.count=S,T;let F=g(u,h,e,w,S,A);if(F===w||F===w+S)x(w+S),T.offset=w,T.count=S;else{T.splitAxis=A.axis;let R=new xe,P=w,D=F-w;T.left=R,nt(e,P,D,R.boundingData,m),b(R,P,D,m,I+1);let M=new xe,N=F,K=S-D;T.right=M,nt(e,N,K,M.boundingData,m),b(M,N,K,m,I+1)}return T}}function rr(o,e){let t=o.geometry;e.indirect&&(o._indirectBuffer=ss(t,e.useSharedArrayBuffer),ji(t,e.range)&&!e.verbose&&console.warn('MeshBVH: Provided geometry contains groups or a range that do not fully span the vertex contents while using the "indirect" option. BVH may incorrectly report intersections on unrendered portions of the geometry.')),o._indirectBuffer||Yi(t,e);let r=e.useSharedArrayBuffer?SharedArrayBuffer:ArrayBuffer,s=Xi(t),a=e.indirect?ei(t,e.range):ti(t,e.range);o._roots=a.map(i=>{let c=ns(o,s,i.offset,i.count,e),l=lt(c),d=new r(32*l);return ir(0,c,d),d})}import{Vector3 as ne,Matrix4 as sr,Line3 as nr}from"./three.module.min.js";import{Vector3 as as}from"./three.module.min.js";var G=class{constructor(){this.min=1/0,this.max=-1/0}setFromPointsField(e,t){let r=1/0,s=-1/0;for(let a=0,i=e.length;a<i;a++){let l=e[a][t];r=l<r?l:r,s=l>s?l:s}this.min=r,this.max=s}setFromPoints(e,t){let r=1/0,s=-1/0;for(let a=0,i=t.length;a<i;a++){let c=t[a],l=e.dot(c);r=l<r?l:r,s=l>s?l:s}this.min=r,this.max=s}isSeparated(e){return this.min>e.max||e.min>this.max}};G.prototype.setFromBox=(function(){let o=new as;return function(t,r){let s=r.min,a=r.max,i=1/0,c=-1/0;for(let l=0;l<=1;l++)for(let d=0;d<=1;d++)for(let f=0;f<=1;f++){o.x=s.x*l+a.x*(1-l),o.y=s.y*d+a.y*(1-d),o.z=s.z*f+a.z*(1-f);let u=t.dot(o);i=Math.min(u,i),c=Math.max(u,c)}this.min=i,this.max=c}})();var ic=(function(){let o=new G;return function(t,r){let s=t.points,a=t.satAxes,i=t.satBounds,c=r.points,l=r.satAxes,d=r.satBounds;for(let f=0;f<3;f++){let u=i[f],n=a[f];if(o.setFromPoints(n,c),u.isSeparated(o))return!1}for(let f=0;f<3;f++){let u=d[f],n=l[f];if(o.setFromPoints(n,s),u.isSeparated(o))return!1}}})();import{Triangle as ms,Vector3 as Y,Line3 as Te,Sphere as ds,Plane as hs}from"./three.module.min.js";import{Vector3 as fe,Vector2 as cs,Plane as ls,Line3 as us}from"./three.module.min.js";var fs=(function(){let o=new fe,e=new fe,t=new fe;return function(s,a,i){let c=s.start,l=o,d=a.start,f=e;t.subVectors(c,d),o.subVectors(s.end,s.start),e.subVectors(a.end,a.start);let u=t.dot(f),n=f.dot(l),h=f.dot(f),g=t.dot(l),m=l.dot(l)*h-n*n,p,v;m!==0?p=(u*n-g*h)/m:p=0,v=(u+p*n)/h,i.x=p,i.y=v}})(),He=(function(){let o=new cs,e=new fe,t=new fe;return function(s,a,i,c){fs(s,a,o);let l=o.x,d=o.y;if(l>=0&&l<=1&&d>=0&&d<=1){s.at(l,i),a.at(d,c);return}else if(l>=0&&l<=1){d<0?a.at(0,c):a.at(1,c),s.closestPointToPoint(c,!0,i);return}else if(d>=0&&d<=1){l<0?s.at(0,i):s.at(1,i),a.closestPointToPoint(i,!0,c);return}else{let f;l<0?f=s.start:f=s.end;let u;d<0?u=a.start:u=a.end;let n=e,h=t;if(s.closestPointToPoint(u,!0,e),a.closestPointToPoint(f,!0,t),n.distanceToSquared(u)<=h.distanceToSquared(f)){i.copy(n),c.copy(u);return}else{i.copy(f),c.copy(h);return}}}})(),or=(function(){let o=new fe,e=new fe,t=new ls,r=new us;return function(a,i){let{radius:c,center:l}=a,{a:d,b:f,c:u}=i;if(r.start=d,r.end=f,r.closestPointToPoint(l,!0,o).distanceTo(l)<=c||(r.start=d,r.end=u,r.closestPointToPoint(l,!0,o).distanceTo(l)<=c)||(r.start=f,r.end=u,r.closestPointToPoint(l,!0,o).distanceTo(l)<=c))return!0;let y=i.getPlane(t);if(Math.abs(y.distanceToPoint(l))<=c){let p=y.projectPoint(l,e);if(i.containsPoint(p))return!0}return!1}})();var ps=1e-15;function ni(o){return Math.abs(o)<ps}var V=class extends ms{constructor(...e){super(...e),this.isExtendedTriangle=!0,this.satAxes=new Array(4).fill().map(()=>new Y),this.satBounds=new Array(4).fill().map(()=>new G),this.points=[this.a,this.b,this.c],this.sphere=new ds,this.plane=new hs,this.needsUpdate=!0}intersectsSphere(e){return or(e,this)}update(){let e=this.a,t=this.b,r=this.c,s=this.points,a=this.satAxes,i=this.satBounds,c=a[0],l=i[0];this.getNormal(c),l.setFromPoints(c,s);let d=a[1],f=i[1];d.subVectors(e,t),f.setFromPoints(d,s);let u=a[2],n=i[2];u.subVectors(t,r),n.setFromPoints(u,s);let h=a[3],g=i[3];h.subVectors(r,e),g.setFromPoints(h,s),this.sphere.setFromPoints(this.points),this.plane.setFromNormalAndCoplanarPoint(c,e),this.needsUpdate=!1}};V.prototype.closestPointToSegment=(function(){let o=new Y,e=new Y,t=new Te;return function(s,a=null,i=null){let{start:c,end:l}=s,d=this.points,f,u=1/0;for(let n=0;n<3;n++){let h=(n+1)%3;t.start.copy(d[n]),t.end.copy(d[h]),He(t,s,o,e),f=o.distanceToSquared(e),f<u&&(u=f,a&&a.copy(o),i&&i.copy(e))}return this.closestPointToPoint(c,o),f=c.distanceToSquared(o),f<u&&(u=f,a&&a.copy(o),i&&i.copy(c)),this.closestPointToPoint(l,o),f=l.distanceToSquared(o),f<u&&(u=f,a&&a.copy(o),i&&i.copy(l)),Math.sqrt(u)}})();V.prototype.intersectsTriangle=(function(){let o=new V,e=new Array(3),t=new Array(3),r=new G,s=new G,a=new Y,i=new Y,c=new Y,l=new Y,d=new Y,f=new Te,u=new Te,n=new Te,h=new Y;function g(y,m,p){let v=y.points,x=0,b=-1;for(let T=0;T<3;T++){let{start:w,end:S}=f;w.copy(v[T]),S.copy(v[(T+1)%3]),f.delta(i);let _=ni(m.distanceToPoint(w));if(ni(m.normal.dot(i))&&_){p.copy(f),x=2;break}let I=m.intersectLine(f,h);if(!I&&_&&h.copy(w),(I||_)&&!ni(h.distanceTo(S))){if(x<=1)(x===1?p.start:p.end).copy(h),_&&(b=x);else if(x>=2){(b===1?p.start:p.end).copy(h),x=2;break}if(x++,x===2&&b===-1)break}}return x}return function(m,p=null,v=!1){this.needsUpdate&&this.update(),m.isExtendedTriangle?m.needsUpdate&&m.update():(o.copy(m),o.update(),m=o);let x=this.plane,b=m.plane;if(Math.abs(x.normal.dot(b.normal))>1-1e-10){let T=this.satBounds,w=this.satAxes;t[0]=m.a,t[1]=m.b,t[2]=m.c;for(let I=0;I<4;I++){let A=T[I],F=w[I];if(r.setFromPoints(F,t),A.isSeparated(r))return!1}let S=m.satBounds,_=m.satAxes;e[0]=this.a,e[1]=this.b,e[2]=this.c;for(let I=0;I<4;I++){let A=S[I],F=_[I];if(r.setFromPoints(F,e),A.isSeparated(r))return!1}for(let I=0;I<4;I++){let A=w[I];for(let F=0;F<4;F++){let R=_[F];if(a.crossVectors(A,R),r.setFromPoints(a,e),s.setFromPoints(a,t),r.isSeparated(s))return!1}}return p&&(v||console.warn("ExtendedTriangle.intersectsTriangle: Triangles are coplanar which does not support an output edge. Setting edge to 0, 0, 0."),p.start.set(0,0,0),p.end.set(0,0,0)),!0}else{let T=g(this,b,u);if(T===1&&m.containsPoint(u.end))return p&&(p.start.copy(u.end),p.end.copy(u.end)),!0;if(T!==2)return!1;let w=g(m,x,n);if(w===1&&this.containsPoint(n.end))return p&&(p.start.copy(n.end),p.end.copy(n.end)),!0;if(w!==2)return!1;if(u.delta(c),n.delta(l),c.dot(l)<0){let P=n.start;n.start=n.end,n.end=P}let S=u.start.dot(c),_=u.end.dot(c),I=n.start.dot(c),A=n.end.dot(c),F=_<I,R=S<A;return S!==A&&I!==_&&F===R?!1:(p&&(d.subVectors(u.start,n.start),d.dot(c)>0?p.start.copy(u.start):p.start.copy(n.start),d.subVectors(u.end,n.end),d.dot(c)<0?p.end.copy(u.end):p.end.copy(n.end)),!0)}}})();V.prototype.distanceToPoint=(function(){let o=new Y;return function(t){return this.closestPointToPoint(t,o),t.distanceTo(o)}})();V.prototype.distanceToTriangle=(function(){let o=new Y,e=new Y,t=["a","b","c"],r=new Te,s=new Te;return function(i,c=null,l=null){let d=c||l?r:null;if(this.intersectsTriangle(i,d))return(c||l)&&(c&&d.getCenter(c),l&&d.getCenter(l)),0;let f=1/0;for(let u=0;u<3;u++){let n,h=t[u],g=i[h];this.closestPointToPoint(g,o),n=g.distanceToSquared(o),n<f&&(f=n,c&&c.copy(o),l&&l.copy(g));let y=this[h];i.closestPointToPoint(y,o),n=y.distanceToSquared(o),n<f&&(f=n,c&&c.copy(y),l&&l.copy(o))}for(let u=0;u<3;u++){let n=t[u],h=t[(u+1)%3];r.set(this[n],this[h]);for(let g=0;g<3;g++){let y=t[g],m=t[(g+1)%3];s.set(i[y],i[m]),He(r,s,o,e);let p=o.distanceToSquared(e);p<f&&(f=p,c&&c.copy(o),l&&l.copy(e))}}return Math.sqrt(f)}})();var H=class{constructor(e,t,r){this.isOrientedBox=!0,this.min=new ne,this.max=new ne,this.matrix=new sr,this.invMatrix=new sr,this.points=new Array(8).fill().map(()=>new ne),this.satAxes=new Array(3).fill().map(()=>new ne),this.satBounds=new Array(3).fill().map(()=>new G),this.alignedSatBounds=new Array(3).fill().map(()=>new G),this.needsUpdate=!1,e&&this.min.copy(e),t&&this.max.copy(t),r&&this.matrix.copy(r)}set(e,t,r){this.min.copy(e),this.max.copy(t),this.matrix.copy(r),this.needsUpdate=!0}copy(e){this.min.copy(e.min),this.max.copy(e.max),this.matrix.copy(e.matrix),this.needsUpdate=!0}};H.prototype.update=(function(){return function(){let e=this.matrix,t=this.min,r=this.max,s=this.points;for(let d=0;d<=1;d++)for(let f=0;f<=1;f++)for(let u=0;u<=1;u++){let n=1*d|2*f|4*u,h=s[n];h.x=d?r.x:t.x,h.y=f?r.y:t.y,h.z=u?r.z:t.z,h.applyMatrix4(e)}let a=this.satBounds,i=this.satAxes,c=s[0];for(let d=0;d<3;d++){let f=i[d],u=a[d],n=1<<d,h=s[n];f.subVectors(c,h),u.setFromPoints(f,s)}let l=this.alignedSatBounds;l[0].setFromPointsField(s,"x"),l[1].setFromPointsField(s,"y"),l[2].setFromPointsField(s,"z"),this.invMatrix.copy(this.matrix).invert(),this.needsUpdate=!1}})();H.prototype.intersectsBox=(function(){let o=new G;return function(t){this.needsUpdate&&this.update();let r=t.min,s=t.max,a=this.satBounds,i=this.satAxes,c=this.alignedSatBounds;if(o.min=r.x,o.max=s.x,c[0].isSeparated(o)||(o.min=r.y,o.max=s.y,c[1].isSeparated(o))||(o.min=r.z,o.max=s.z,c[2].isSeparated(o)))return!1;for(let l=0;l<3;l++){let d=i[l],f=a[l];if(o.setFromBox(d,t),f.isSeparated(o))return!1}return!0}})();H.prototype.intersectsTriangle=(function(){let o=new V,e=new Array(3),t=new G,r=new G,s=new ne;return function(i){this.needsUpdate&&this.update(),i.isExtendedTriangle?i.needsUpdate&&i.update():(o.copy(i),o.update(),i=o);let c=this.satBounds,l=this.satAxes;e[0]=i.a,e[1]=i.b,e[2]=i.c;for(let n=0;n<3;n++){let h=c[n],g=l[n];if(t.setFromPoints(g,e),h.isSeparated(t))return!1}let d=i.satBounds,f=i.satAxes,u=this.points;for(let n=0;n<3;n++){let h=d[n],g=f[n];if(t.setFromPoints(g,u),h.isSeparated(t))return!1}for(let n=0;n<3;n++){let h=l[n];for(let g=0;g<4;g++){let y=f[g];if(s.crossVectors(h,y),t.setFromPoints(s,e),r.setFromPoints(s,u),t.isSeparated(r))return!1}}return!0}})();H.prototype.closestPointToPoint=(function(){return function(e,t){return this.needsUpdate&&this.update(),t.copy(e).applyMatrix4(this.invMatrix).clamp(this.min,this.max).applyMatrix4(this.matrix),t}})();H.prototype.distanceToPoint=(function(){let o=new ne;return function(t){return this.closestPointToPoint(t,o),t.distanceTo(o)}})();H.prototype.distanceToBox=(function(){let o=["x","y","z"],e=new Array(12).fill().map(()=>new nr),t=new Array(12).fill().map(()=>new nr),r=new ne,s=new ne;return function(i,c=0,l=null,d=null){if(this.needsUpdate&&this.update(),this.intersectsBox(i))return(l||d)&&(i.getCenter(s),this.closestPointToPoint(s,r),i.closestPointToPoint(r,s),l&&l.copy(r),d&&d.copy(s)),0;let f=c*c,u=i.min,n=i.max,h=this.points,g=1/0;for(let m=0;m<8;m++){let p=h[m];s.copy(p).clamp(u,n);let v=p.distanceToSquared(s);if(v<g&&(g=v,l&&l.copy(p),d&&d.copy(s),v<f))return Math.sqrt(v)}let y=0;for(let m=0;m<3;m++)for(let p=0;p<=1;p++)for(let v=0;v<=1;v++){let x=(m+1)%3,b=(m+2)%3,T=p<<x|v<<b,w=1<<m|p<<x|v<<b,S=h[T],_=h[w];e[y].set(S,_);let A=o[m],F=o[x],R=o[b],P=t[y],D=P.start,M=P.end;D[A]=u[A],D[F]=p?u[F]:n[F],D[R]=v?u[R]:n[F],M[A]=n[A],M[F]=p?u[F]:n[F],M[R]=v?u[R]:n[F],y++}for(let m=0;m<=1;m++)for(let p=0;p<=1;p++)for(let v=0;v<=1;v++){s.x=m?n.x:u.x,s.y=p?n.y:u.y,s.z=v?n.z:u.z,this.closestPointToPoint(s,r);let x=s.distanceToSquared(r);if(x<g&&(g=x,l&&l.copy(r),d&&d.copy(s),x<f))return Math.sqrt(x)}for(let m=0;m<12;m++){let p=e[m];for(let v=0;v<12;v++){let x=t[v];He(p,x,r,s);let b=r.distanceToSquared(s);if(b<g&&(g=b,l&&l.copy(r),d&&d.copy(s),b<f))return Math.sqrt(b)}}return Math.sqrt(g)}})();var ae=class{constructor(e){this._getNewPrimitive=e,this._primitives=[]}getPrimitive(){let e=this._primitives;return e.length===0?this._getNewPrimitive():e.pop()}releasePrimitive(e){this._primitives.push(e)}};var ai=class extends ae{constructor(){super(()=>new V)}},W=new ai;import{Box3 as gs}from"./three.module.min.js";var ci=class{constructor(){this.float32Array=null,this.uint16Array=null,this.uint32Array=null;let e=[],t=null;this.setBuffer=r=>{t&&e.push(t),t=r,this.float32Array=new Float32Array(r),this.uint16Array=new Uint16Array(r),this.uint32Array=new Uint32Array(r)},this.clearBuffer=()=>{t=null,this.float32Array=null,this.uint16Array=null,this.uint32Array=null,e.length!==0&&this.setBuffer(e.pop())}}},C=new ci;var ce,we,be=[],ft=new ae(()=>new gs);function cr(o,e,t,r,s,a){ce=ft.getPrimitive(),we=ft.getPrimitive(),be.push(ce,we),C.setBuffer(o._roots[e]);let i=li(0,o.geometry,t,r,s,a);C.clearBuffer(),ft.releasePrimitive(ce),ft.releasePrimitive(we),be.pop(),be.pop();let c=be.length;return c>0&&(we=be[c-1],ce=be[c-2]),i}function li(o,e,t,r,s=null,a=0,i=0){let{float32Array:c,uint16Array:l,uint32Array:d}=C,f=o*2;if(L(f,l)){let n=O(o,d),h=z(f,l);return E(o,c,ce),r(n,h,!1,i,a+o,ce)}else{let A=function(R){let{uint16Array:P,uint32Array:D}=C,M=R*2;for(;!L(M,P);)R=k(R),M=R*2;return O(R,D)},F=function(R){let{uint16Array:P,uint32Array:D}=C,M=R*2;for(;!L(M,P);)R=U(R,D),M=R*2;return O(R,D)+z(M,P)},n=k(o),h=U(o,d),g=n,y=h,m,p,v,x;if(s&&(v=ce,x=we,E(g,c,v),E(y,c,x),m=s(v),p=s(x),p<m)){g=h,y=n;let R=m;m=p,p=R,v=x}v||(v=ce,E(g,c,v));let b=L(g*2,l),T=t(v,b,m,i+1,a+g),w;if(T===2){let R=A(g),D=F(g)-R;w=r(R,D,!0,i+1,a+g,v)}else w=T&&li(g,e,t,r,s,a,i+1);if(w)return!0;x=we,E(y,c,x);let S=L(y*2,l),_=t(x,S,p,i+1,a+y),I;if(_===2){let R=A(y),D=F(y)-R;I=r(R,D,!0,i+1,a+y,x)}else I=_&&li(y,e,t,r,s,a,i+1);return!!I}}import{Vector3 as lr}from"./three.module.min.js";var Ue=new lr,ui=new lr;function ur(o,e,t={},r=0,s=1/0){let a=r*r,i=s*s,c=1/0,l=null;if(o.shapecast({boundsTraverseOrder:f=>(Ue.copy(e).clamp(f.min,f.max),Ue.distanceToSquared(e)),intersectsBounds:(f,u,n)=>n<c&&n<i,intersectsTriangle:(f,u)=>{f.closestPointToPoint(e,Ue);let n=e.distanceToSquared(Ue);return n<c&&(ui.copy(Ue),c=n,l=u),n<a}}),c===1/0)return null;let d=Math.sqrt(c);return t.point?t.point.copy(ui):t.point=ui.clone(),t.distance=d,t.faceIndex=l,t}import{Vector3 as J,Vector2 as We,Triangle as ke,DoubleSide as vs,BackSide as xs,REVISION as ys}from"./three.module.min.js";var Ts=parseInt(ys)>=169,me=new J,de=new J,he=new J,dt=new We,ht=new We,pt=new We,fr=new J,mr=new J,dr=new J,Ve=new J;function bs(o,e,t,r,s,a,i,c){let l;if(a===xs?l=o.intersectTriangle(r,t,e,!0,s):l=o.intersectTriangle(e,t,r,a!==vs,s),l===null)return null;let d=o.origin.distanceTo(s);return d<i||d>c?null:{distance:d,point:s.clone()}}function ws(o,e,t,r,s,a,i,c,l,d,f){me.fromBufferAttribute(e,a),de.fromBufferAttribute(e,i),he.fromBufferAttribute(e,c);let u=bs(o,me,de,he,Ve,l,d,f);if(u){let n=new J;ke.getBarycoord(Ve,me,de,he,n),r&&(dt.fromBufferAttribute(r,a),ht.fromBufferAttribute(r,i),pt.fromBufferAttribute(r,c),u.uv=ke.getInterpolation(Ve,me,de,he,dt,ht,pt,new We)),s&&(dt.fromBufferAttribute(s,a),ht.fromBufferAttribute(s,i),pt.fromBufferAttribute(s,c),u.uv1=ke.getInterpolation(Ve,me,de,he,dt,ht,pt,new We)),t&&(fr.fromBufferAttribute(t,a),mr.fromBufferAttribute(t,i),dr.fromBufferAttribute(t,c),u.normal=ke.getInterpolation(Ve,me,de,he,fr,mr,dr,new J),u.normal.dot(o.direction)>0&&u.normal.multiplyScalar(-1));let h={a,b:i,c,normal:new J,materialIndex:0};ke.getNormal(me,de,he,h.normal),u.face=h,u.faceIndex=a,Ts&&(u.barycoord=n)}return u}function Se(o,e,t,r,s,a,i){let c=r*3,l=c+0,d=c+1,f=c+2,u=o.index;o.index&&(l=u.getX(l),d=u.getX(d),f=u.getX(f));let{position:n,normal:h,uv:g,uv1:y}=o.attributes,m=ws(t,n,h,g,y,l,d,f,e,a,i);return m?(m.faceIndex=r,s&&s.push(m),m):null}import{Vector2 as Mc,Vector3 as Cc,Triangle as Ec}from"./three.module.min.js";function B(o,e,t,r){let s=o.a,a=o.b,i=o.c,c=e,l=e+1,d=e+2;t&&(c=t.getX(c),l=t.getX(l),d=t.getX(d)),s.x=r.getX(c),s.y=r.getY(c),s.z=r.getZ(c),a.x=r.getX(l),a.y=r.getY(l),a.z=r.getZ(l),i.x=r.getX(d),i.y=r.getY(d),i.z=r.getZ(d)}function hr(o,e,t,r,s,a,i,c){let{geometry:l,_indirectBuffer:d}=o;for(let f=r,u=r+s;f<u;f++)Se(l,e,t,f,a,i,c)}function pr(o,e,t,r,s,a,i){let{geometry:c,_indirectBuffer:l}=o,d=1/0,f=null;for(let u=r,n=r+s;u<n;u++){let h;h=Se(c,e,t,u,null,a,i),h&&h.distance<d&&(f=h,d=h.distance)}return f}function gr(o,e,t,r,s,a,i){let{geometry:c}=t,{index:l}=c,d=c.attributes.position;for(let f=o,u=e+o;f<u;f++){let n;if(n=f,B(i,n*3,l,d),i.needsUpdate=!0,r(i,n,s,a))return!0}return!1}function vr(o,e=null){e&&Array.isArray(e)&&(e=new Set(e));let t=o.geometry,r=t.index?t.index.array:null,s=t.attributes.position,a,i,c,l,d=0,f=o._roots;for(let n=0,h=f.length;n<h;n++)a=f[n],i=new Uint32Array(a),c=new Uint16Array(a),l=new Float32Array(a),u(0,d),d+=a.byteLength;function u(n,h,g=!1){let y=n*2;if(c[y+15]===65535){let p=i[n+6],v=c[y+14],x=1/0,b=1/0,T=1/0,w=-1/0,S=-1/0,_=-1/0;for(let I=3*p,A=3*(p+v);I<A;I++){let F=r[I],R=s.getX(F),P=s.getY(F),D=s.getZ(F);R<x&&(x=R),R>w&&(w=R),P<b&&(b=P),P>S&&(S=P),D<T&&(T=D),D>_&&(_=D)}return l[n+0]!==x||l[n+1]!==b||l[n+2]!==T||l[n+3]!==w||l[n+4]!==S||l[n+5]!==_?(l[n+0]=x,l[n+1]=b,l[n+2]=T,l[n+3]=w,l[n+4]=S,l[n+5]=_,!0):!1}else{let p=n+8,v=i[n+6],x=p+h,b=v+h,T=g,w=!1,S=!1;e?T||(w=e.has(x),S=e.has(b),T=!w&&!S):(w=!0,S=!0);let _=T||w,I=T||S,A=!1;_&&(A=u(p,h,T));let F=!1;I&&(F=u(v,h,T));let R=A||F;if(R)for(let P=0;P<3;P++){let D=p+P,M=v+P,N=l[D],K=l[D+3],ee=l[M],ie=l[M+3];l[n+P]=N<ee?N:ee,l[n+P+3]=K>ie?K:ie}return R}}}function j(o,e,t,r,s){let a,i,c,l,d,f,u=1/t.direction.x,n=1/t.direction.y,h=1/t.direction.z,g=t.origin.x,y=t.origin.y,m=t.origin.z,p=e[o],v=e[o+3],x=e[o+1],b=e[o+3+1],T=e[o+2],w=e[o+3+2];return u>=0?(a=(p-g)*u,i=(v-g)*u):(a=(v-g)*u,i=(p-g)*u),n>=0?(c=(x-y)*n,l=(b-y)*n):(c=(b-y)*n,l=(x-y)*n),a>l||c>i||((c>a||isNaN(a))&&(a=c),(l<i||isNaN(i))&&(i=l),h>=0?(d=(T-m)*h,f=(w-m)*h):(d=(w-m)*h,f=(T-m)*h),a>f||d>i)?!1:((d>a||a!==a)&&(a=d),(f<i||i!==i)&&(i=f),a<=s&&i>=r)}function xr(o,e,t,r,s,a,i,c){let{geometry:l,_indirectBuffer:d}=o;for(let f=r,u=r+s;f<u;f++){let n=d?d[f]:f;Se(l,e,t,n,a,i,c)}}function yr(o,e,t,r,s,a,i){let{geometry:c,_indirectBuffer:l}=o,d=1/0,f=null;for(let u=r,n=r+s;u<n;u++){let h;h=Se(c,e,t,l?l[u]:u,null,a,i),h&&h.distance<d&&(f=h,d=h.distance)}return f}function Tr(o,e,t,r,s,a,i){let{geometry:c}=t,{index:l}=c,d=c.attributes.position;for(let f=o,u=e+o;f<u;f++){let n;if(n=t.resolveTriangleIndex(f),B(i,n*3,l,d),i.needsUpdate=!0,r(i,n,s,a))return!0}return!1}function br(o,e,t,r,s,a,i){C.setBuffer(o._roots[e]),fi(0,o,t,r,s,a,i),C.clearBuffer()}function fi(o,e,t,r,s,a,i){let{float32Array:c,uint16Array:l,uint32Array:d}=C,f=o*2;if(L(f,l)){let n=O(o,d),h=z(f,l);hr(e,t,r,n,h,s,a,i)}else{let n=k(o);j(n,c,r,a,i)&&fi(n,e,t,r,s,a,i);let h=U(o,d);j(h,c,r,a,i)&&fi(h,e,t,r,s,a,i)}}var Ss=["x","y","z"];function wr(o,e,t,r,s,a){C.setBuffer(o._roots[e]);let i=mi(0,o,t,r,s,a);return C.clearBuffer(),i}function mi(o,e,t,r,s,a){let{float32Array:i,uint16Array:c,uint32Array:l}=C,d=o*2;if(L(d,c)){let u=O(o,l),n=z(d,c);return pr(e,t,r,u,n,s,a)}else{let u=ye(o,l),n=Ss[u],g=r.direction[n]>=0,y,m;g?(y=k(o),m=U(o,l)):(y=U(o,l),m=k(o));let v=j(y,i,r,s,a)?mi(y,e,t,r,s,a):null;if(v){let T=v.point[n];if(g?T<=i[m+u]:T>=i[m+u+3])return v}let b=j(m,i,r,s,a)?mi(m,e,t,r,s,a):null;return v&&b?v.distance<=b.distance?v:b:v||b||null}}import{Box3 as _s,Matrix4 as Is}from"./three.module.min.js";var gt=new _s,_e=new V,Ie=new V,Ge=new Is,Sr=new H,vt=new H;function _r(o,e,t,r){C.setBuffer(o._roots[e]);let s=di(0,o,t,r);return C.clearBuffer(),s}function di(o,e,t,r,s=null){let{float32Array:a,uint16Array:i,uint32Array:c}=C,l=o*2;if(s===null&&(t.boundingBox||t.computeBoundingBox(),Sr.set(t.boundingBox.min,t.boundingBox.max,r),s=Sr),L(l,i)){let f=e.geometry,u=f.index,n=f.attributes.position,h=t.index,g=t.attributes.position,y=O(o,c),m=z(l,i);if(Ge.copy(r).invert(),t.boundsTree)return E(o,a,vt),vt.matrix.copy(Ge),vt.needsUpdate=!0,t.boundsTree.shapecast({intersectsBounds:v=>vt.intersectsBox(v),intersectsTriangle:v=>{v.a.applyMatrix4(r),v.b.applyMatrix4(r),v.c.applyMatrix4(r),v.needsUpdate=!0;for(let x=y*3,b=(m+y)*3;x<b;x+=3)if(B(Ie,x,u,n),Ie.needsUpdate=!0,v.intersectsTriangle(Ie))return!0;return!1}});for(let p=y*3,v=(m+y)*3;p<v;p+=3){B(_e,p,u,n),_e.a.applyMatrix4(Ge),_e.b.applyMatrix4(Ge),_e.c.applyMatrix4(Ge),_e.needsUpdate=!0;for(let x=0,b=h.count;x<b;x+=3)if(B(Ie,x,h,g),Ie.needsUpdate=!0,_e.intersectsTriangle(Ie))return!0}}else{let f=o+8,u=c[o+6];return E(f,a,gt),!!(s.intersectsBox(gt)&&di(f,e,t,r,s)||(E(u,a,gt),s.intersectsBox(gt)&&di(u,e,t,r,s)))}}import{Matrix4 as Rs,Vector3 as yt}from"./three.module.min.js";var xt=new Rs,hi=new H,qe=new H,As=new yt,Fs=new yt,Ps=new yt,Ds=new yt;function Ir(o,e,t,r={},s={},a=0,i=1/0){e.boundingBox||e.computeBoundingBox(),hi.set(e.boundingBox.min,e.boundingBox.max,t),hi.needsUpdate=!0;let c=o.geometry,l=c.attributes.position,d=c.index,f=e.attributes.position,u=e.index,n=W.getPrimitive(),h=W.getPrimitive(),g=As,y=Fs,m=null,p=null;s&&(m=Ps,p=Ds);let v=1/0,x=null,b=null;return xt.copy(t).invert(),qe.matrix.copy(xt),o.shapecast({boundsTraverseOrder:T=>hi.distanceToBox(T),intersectsBounds:(T,w,S)=>S<v&&S<i?(w&&(qe.min.copy(T.min),qe.max.copy(T.max),qe.needsUpdate=!0),!0):!1,intersectsRange:(T,w)=>{if(e.boundsTree)return e.boundsTree.shapecast({boundsTraverseOrder:_=>qe.distanceToBox(_),intersectsBounds:(_,I,A)=>A<v&&A<i,intersectsRange:(_,I)=>{for(let A=_,F=_+I;A<F;A++){B(h,3*A,u,f),h.a.applyMatrix4(t),h.b.applyMatrix4(t),h.c.applyMatrix4(t),h.needsUpdate=!0;for(let R=T,P=T+w;R<P;R++){B(n,3*R,d,l),n.needsUpdate=!0;let D=n.distanceToTriangle(h,g,m);if(D<v&&(y.copy(g),p&&p.copy(m),v=D,x=R,b=A),D<a)return!0}}}});{let S=Z(e);for(let _=0,I=S;_<I;_++){B(h,3*_,u,f),h.a.applyMatrix4(t),h.b.applyMatrix4(t),h.c.applyMatrix4(t),h.needsUpdate=!0;for(let A=T,F=T+w;A<F;A++){B(n,3*A,d,l),n.needsUpdate=!0;let R=n.distanceToTriangle(h,g,m);if(R<v&&(y.copy(g),p&&p.copy(m),v=R,x=A,b=_),R<a)return!0}}}}}),W.releasePrimitive(n),W.releasePrimitive(h),v===1/0?null:(r.point?r.point.copy(y):r.point=y.clone(),r.distance=v,r.faceIndex=x,s&&(s.point?s.point.copy(p):s.point=p.clone(),s.point.applyMatrix4(xt),y.applyMatrix4(xt),s.distance=y.sub(s.point).length(),s.faceIndex=b),r)}function Rr(o,e=null){e&&Array.isArray(e)&&(e=new Set(e));let t=o.geometry,r=t.index?t.index.array:null,s=t.attributes.position,a,i,c,l,d=0,f=o._roots;for(let n=0,h=f.length;n<h;n++)a=f[n],i=new Uint32Array(a),c=new Uint16Array(a),l=new Float32Array(a),u(0,d),d+=a.byteLength;function u(n,h,g=!1){let y=n*2;if(c[y+15]===65535){let p=i[n+6],v=c[y+14],x=1/0,b=1/0,T=1/0,w=-1/0,S=-1/0,_=-1/0;for(let I=p,A=p+v;I<A;I++){let F=3*o.resolveTriangleIndex(I);for(let R=0;R<3;R++){let P=F+R;P=r?r[P]:P;let D=s.getX(P),M=s.getY(P),N=s.getZ(P);D<x&&(x=D),D>w&&(w=D),M<b&&(b=M),M>S&&(S=M),N<T&&(T=N),N>_&&(_=N)}}return l[n+0]!==x||l[n+1]!==b||l[n+2]!==T||l[n+3]!==w||l[n+4]!==S||l[n+5]!==_?(l[n+0]=x,l[n+1]=b,l[n+2]=T,l[n+3]=w,l[n+4]=S,l[n+5]=_,!0):!1}else{let p=n+8,v=i[n+6],x=p+h,b=v+h,T=g,w=!1,S=!1;e?T||(w=e.has(x),S=e.has(b),T=!w&&!S):(w=!0,S=!0);let _=T||w,I=T||S,A=!1;_&&(A=u(p,h,T));let F=!1;I&&(F=u(v,h,T));let R=A||F;if(R)for(let P=0;P<3;P++){let D=p+P,M=v+P,N=l[D],K=l[D+3],ee=l[M],ie=l[M+3];l[n+P]=N<ee?N:ee,l[n+P+3]=K>ie?K:ie}return R}}}function Ar(o,e,t,r,s,a,i){C.setBuffer(o._roots[e]),pi(0,o,t,r,s,a,i),C.clearBuffer()}function pi(o,e,t,r,s,a,i){let{float32Array:c,uint16Array:l,uint32Array:d}=C,f=o*2;if(L(f,l)){let n=O(o,d),h=z(f,l);xr(e,t,r,n,h,s,a,i)}else{let n=k(o);j(n,c,r,a,i)&&pi(n,e,t,r,s,a,i);let h=U(o,d);j(h,c,r,a,i)&&pi(h,e,t,r,s,a,i)}}var Ms=["x","y","z"];function Fr(o,e,t,r,s,a){C.setBuffer(o._roots[e]);let i=gi(0,o,t,r,s,a);return C.clearBuffer(),i}function gi(o,e,t,r,s,a){let{float32Array:i,uint16Array:c,uint32Array:l}=C,d=o*2;if(L(d,c)){let u=O(o,l),n=z(d,c);return yr(e,t,r,u,n,s,a)}else{let u=ye(o,l),n=Ms[u],g=r.direction[n]>=0,y,m;g?(y=k(o),m=U(o,l)):(y=U(o,l),m=k(o));let v=j(y,i,r,s,a)?gi(y,e,t,r,s,a):null;if(v){let T=v.point[n];if(g?T<=i[m+u]:T>=i[m+u+3])return v}let b=j(m,i,r,s,a)?gi(m,e,t,r,s,a):null;return v&&b?v.distance<=b.distance?v:b:v||b||null}}import{Box3 as Cs,Matrix4 as Es}from"./three.module.min.js";var Tt=new Cs,Re=new V,Ae=new V,$e=new Es,Pr=new H,bt=new H;function Dr(o,e,t,r){C.setBuffer(o._roots[e]);let s=vi(0,o,t,r);return C.clearBuffer(),s}function vi(o,e,t,r,s=null){let{float32Array:a,uint16Array:i,uint32Array:c}=C,l=o*2;if(s===null&&(t.boundingBox||t.computeBoundingBox(),Pr.set(t.boundingBox.min,t.boundingBox.max,r),s=Pr),L(l,i)){let f=e.geometry,u=f.index,n=f.attributes.position,h=t.index,g=t.attributes.position,y=O(o,c),m=z(l,i);if($e.copy(r).invert(),t.boundsTree)return E(o,a,bt),bt.matrix.copy($e),bt.needsUpdate=!0,t.boundsTree.shapecast({intersectsBounds:v=>bt.intersectsBox(v),intersectsTriangle:v=>{v.a.applyMatrix4(r),v.b.applyMatrix4(r),v.c.applyMatrix4(r),v.needsUpdate=!0;for(let x=y,b=m+y;x<b;x++)if(B(Ae,3*e.resolveTriangleIndex(x),u,n),Ae.needsUpdate=!0,v.intersectsTriangle(Ae))return!0;return!1}});for(let p=y,v=m+y;p<v;p++){let x=e.resolveTriangleIndex(p);B(Re,3*x,u,n),Re.a.applyMatrix4($e),Re.b.applyMatrix4($e),Re.c.applyMatrix4($e),Re.needsUpdate=!0;for(let b=0,T=h.count;b<T;b+=3)if(B(Ae,b,h,g),Ae.needsUpdate=!0,Re.intersectsTriangle(Ae))return!0}}else{let f=o+8,u=c[o+6];return E(f,a,Tt),!!(s.intersectsBox(Tt)&&vi(f,e,t,r,s)||(E(u,a,Tt),s.intersectsBox(Tt)&&vi(u,e,t,r,s)))}}import{Matrix4 as Bs,Vector3 as St}from"./three.module.min.js";var wt=new Bs,xi=new H,Ye=new H,Ls=new St,Ns=new St,Os=new St,zs=new St;function Mr(o,e,t,r={},s={},a=0,i=1/0){e.boundingBox||e.computeBoundingBox(),xi.set(e.boundingBox.min,e.boundingBox.max,t),xi.needsUpdate=!0;let c=o.geometry,l=c.attributes.position,d=c.index,f=e.attributes.position,u=e.index,n=W.getPrimitive(),h=W.getPrimitive(),g=Ls,y=Ns,m=null,p=null;s&&(m=Os,p=zs);let v=1/0,x=null,b=null;return wt.copy(t).invert(),Ye.matrix.copy(wt),o.shapecast({boundsTraverseOrder:T=>xi.distanceToBox(T),intersectsBounds:(T,w,S)=>S<v&&S<i?(w&&(Ye.min.copy(T.min),Ye.max.copy(T.max),Ye.needsUpdate=!0),!0):!1,intersectsRange:(T,w)=>{if(e.boundsTree){let S=e.boundsTree;return S.shapecast({boundsTraverseOrder:_=>Ye.distanceToBox(_),intersectsBounds:(_,I,A)=>A<v&&A<i,intersectsRange:(_,I)=>{for(let A=_,F=_+I;A<F;A++){let R=S.resolveTriangleIndex(A);B(h,3*R,u,f),h.a.applyMatrix4(t),h.b.applyMatrix4(t),h.c.applyMatrix4(t),h.needsUpdate=!0;for(let P=T,D=T+w;P<D;P++){let M=o.resolveTriangleIndex(P);B(n,3*M,d,l),n.needsUpdate=!0;let N=n.distanceToTriangle(h,g,m);if(N<v&&(y.copy(g),p&&p.copy(m),v=N,x=P,b=A),N<a)return!0}}}})}else{let S=Z(e);for(let _=0,I=S;_<I;_++){B(h,3*_,u,f),h.a.applyMatrix4(t),h.b.applyMatrix4(t),h.c.applyMatrix4(t),h.needsUpdate=!0;for(let A=T,F=T+w;A<F;A++){let R=o.resolveTriangleIndex(A);B(n,3*R,d,l),n.needsUpdate=!0;let P=n.distanceToTriangle(h,g,m);if(P<v&&(y.copy(g),p&&p.copy(m),v=P,x=A,b=_),P<a)return!0}}}}}),W.releasePrimitive(n),W.releasePrimitive(h),v===1/0?null:(r.point?r.point.copy(y):r.point=y.clone(),r.distance=v,r.faceIndex=x,s&&(s.point?s.point.copy(p):s.point=p.clone(),s.point.applyMatrix4(wt),y.applyMatrix4(wt),s.distance=y.sub(s.point).length(),s.faceIndex=b),r)}function Cr(){return typeof SharedArrayBuffer<"u"}import{Box3 as Xe,Matrix4 as Hs}from"./three.module.min.js";var je=new C.constructor,_t=new C.constructor,le=new ae(()=>new Xe),Fe=new Xe,Pe=new Xe,yi=new Xe,Ti=new Xe,bi=!1;function Er(o,e,t,r){if(bi)throw new Error("MeshBVH: Recursive calls to bvhcast not supported.");bi=!0;let s=o._roots,a=e._roots,i,c=0,l=0,d=new Hs().copy(t).invert();for(let f=0,u=s.length;f<u;f++){je.setBuffer(s[f]),l=0;let n=le.getPrimitive();E(0,je.float32Array,n),n.applyMatrix4(d);for(let h=0,g=a.length;h<g&&(_t.setBuffer(a[h]),i=X(0,0,t,d,r,c,l,0,0,n),_t.clearBuffer(),l+=a[h].length,!i);h++);if(le.releasePrimitive(n),je.clearBuffer(),c+=s[f].length,i)break}return bi=!1,i}function X(o,e,t,r,s,a=0,i=0,c=0,l=0,d=null,f=!1){let u,n;f?(u=_t,n=je):(u=je,n=_t);let h=u.float32Array,g=u.uint32Array,y=u.uint16Array,m=n.float32Array,p=n.uint32Array,v=n.uint16Array,x=o*2,b=e*2,T=L(x,y),w=L(b,v),S=!1;if(w&&T)f?S=s(O(e,p),z(e*2,v),O(o,g),z(o*2,y),l,i+e,c,a+o):S=s(O(o,g),z(o*2,y),O(e,p),z(e*2,v),c,a+o,l,i+e);else if(w){let _=le.getPrimitive();E(e,m,_),_.applyMatrix4(t);let I=k(o),A=U(o,g);E(I,h,Fe),E(A,h,Pe);let F=_.intersectsBox(Fe),R=_.intersectsBox(Pe);S=F&&X(e,I,r,t,s,i,a,l,c+1,_,!f)||R&&X(e,A,r,t,s,i,a,l,c+1,_,!f),le.releasePrimitive(_)}else{let _=k(e),I=U(e,p);E(_,m,yi),E(I,m,Ti);let A=d.intersectsBox(yi),F=d.intersectsBox(Ti);if(A&&F)S=X(o,_,t,r,s,a,i,c,l+1,d,f)||X(o,I,t,r,s,a,i,c,l+1,d,f);else if(A)if(T)S=X(o,_,t,r,s,a,i,c,l+1,d,f);else{let R=le.getPrimitive();R.copy(yi).applyMatrix4(t);let P=k(o),D=U(o,g);E(P,h,Fe),E(D,h,Pe);let M=R.intersectsBox(Fe),N=R.intersectsBox(Pe);S=M&&X(_,P,r,t,s,i,a,l,c+1,R,!f)||N&&X(_,D,r,t,s,i,a,l,c+1,R,!f),le.releasePrimitive(R)}else if(F)if(T)S=X(o,I,t,r,s,a,i,c,l+1,d,f);else{let R=le.getPrimitive();R.copy(Ti).applyMatrix4(t);let P=k(o),D=U(o,g);E(P,h,Fe),E(D,h,Pe);let M=R.intersectsBox(Fe),N=R.intersectsBox(Pe);S=M&&X(I,P,r,t,s,i,a,l,c+1,R,!f)||N&&X(I,D,r,t,s,i,a,l,c+1,R,!f),le.releasePrimitive(R)}}return S}var It=new H,Lr=new Nr,ks={strategy:0,maxDepth:40,maxLeafTris:10,useSharedArrayBuffer:!1,setBoundingBox:!0,onProgress:null,indirect:!1,verbose:!0,range:null},Rt=class o{static serialize(e,t={}){t={cloneBuffers:!0,...t};let r=e.geometry,s=e._roots,a=e._indirectBuffer,i=r.getIndex(),c;return t.cloneBuffers?c={roots:s.map(l=>l.slice()),index:i?i.array.slice():null,indirectBuffer:a?a.slice():null}:c={roots:s,index:i?i.array:null,indirectBuffer:a},c}static deserialize(e,t,r={}){r={setIndex:!0,indirect:!!e.indirectBuffer,...r};let{index:s,roots:a,indirectBuffer:i}=e,c=new o(t,{...r,[st]:!0});if(c._roots=a,c._indirectBuffer=i||null,r.setIndex){let l=t.getIndex();if(l===null){let d=new Us(e.index,1,!1);t.setIndex(d)}else l.array!==s&&(l.array.set(s),l.needsUpdate=!0)}return c}get indirect(){return!!this._indirectBuffer}constructor(e,t={}){if(e.isBufferGeometry){if(e.index&&e.index.isInterleavedBufferAttribute)throw new Error("MeshBVH: InterleavedBufferAttribute is not supported for the index attribute.")}else throw new Error("MeshBVH: Only BufferGeometries are supported.");if(t=Object.assign({...ks,[st]:!1},t),t.useSharedArrayBuffer&&!Cr())throw new Error("MeshBVH: SharedArrayBuffer is not available.");this.geometry=e,this._roots=null,this._indirectBuffer=null,t[st]||(rr(this,t),!e.boundingBox&&t.setBoundingBox&&(e.boundingBox=this.getBoundingBox(new Nr))),this.resolveTriangleIndex=t.indirect?r=>this._indirectBuffer[r]:r=>r}refit(e=null){return(this.indirect?Rr:vr)(this,e)}traverse(e,t=0){let r=this._roots[t],s=new Uint32Array(r),a=new Uint16Array(r);i(0);function i(c,l=0){let d=c*2,f=a[d+15]===65535;if(f){let u=s[c+6],n=a[d+14];e(l,f,new Float32Array(r,c*4,6),u,n)}else{let u=c+32/4,n=s[c+6],h=s[c+7];e(l,f,new Float32Array(r,c*4,6),h)||(i(u,l+1),i(n,l+1))}}}raycast(e,t=Br,r=0,s=1/0){let a=this._roots,i=this.geometry,c=[],l=t.isMaterial,d=Array.isArray(t),f=i.groups,u=l?t.side:t,n=this.indirect?Ar:br;for(let h=0,g=a.length;h<g;h++){let y=d?t[f[h].materialIndex].side:u,m=c.length;if(n(this,h,y,e,c,r,s),d){let p=f[h].materialIndex;for(let v=m,x=c.length;v<x;v++)c[v].face.materialIndex=p}}return c}raycastFirst(e,t=Br,r=0,s=1/0){let a=this._roots,i=this.geometry,c=t.isMaterial,l=Array.isArray(t),d=null,f=i.groups,u=c?t.side:t,n=this.indirect?Fr:wr;for(let h=0,g=a.length;h<g;h++){let y=l?t[f[h].materialIndex].side:u,m=n(this,h,y,e,r,s);m!=null&&(d==null||m.distance<d.distance)&&(d=m,l&&(m.face.materialIndex=f[h].materialIndex))}return d}intersectsGeometry(e,t){let r=!1,s=this._roots,a=this.indirect?Dr:_r;for(let i=0,c=s.length;i<c&&(r=a(this,i,e,t),!r);i++);return r}shapecast(e){let t=W.getPrimitive(),r=this.indirect?Tr:gr,{boundsTraverseOrder:s,intersectsBounds:a,intersectsRange:i,intersectsTriangle:c}=e;if(i&&c){let u=i;i=(n,h,g,y,m)=>u(n,h,g,y,m)?!0:r(n,h,this,c,g,y,t)}else i||(c?i=(u,n,h,g)=>r(u,n,this,c,h,g,t):i=(u,n,h)=>h);let l=!1,d=0,f=this._roots;for(let u=0,n=f.length;u<n;u++){let h=f[u];if(l=cr(this,u,a,i,s,d),l)break;d+=h.byteLength}return W.releasePrimitive(t),l}bvhcast(e,t,r){let{intersectsRanges:s,intersectsTriangles:a}=r,i=W.getPrimitive(),c=this.geometry.index,l=this.geometry.attributes.position,d=this.indirect?g=>{let y=this.resolveTriangleIndex(g);B(i,y*3,c,l)}:g=>{B(i,g*3,c,l)},f=W.getPrimitive(),u=e.geometry.index,n=e.geometry.attributes.position,h=e.indirect?g=>{let y=e.resolveTriangleIndex(g);B(f,y*3,u,n)}:g=>{B(f,g*3,u,n)};if(a){let g=(y,m,p,v,x,b,T,w)=>{for(let S=p,_=p+v;S<_;S++){h(S),f.a.applyMatrix4(t),f.b.applyMatrix4(t),f.c.applyMatrix4(t),f.needsUpdate=!0;for(let I=y,A=y+m;I<A;I++)if(d(I),i.needsUpdate=!0,a(i,f,I,S,x,b,T,w))return!0}return!1};if(s){let y=s;s=function(m,p,v,x,b,T,w,S){return y(m,p,v,x,b,T,w,S)?!0:g(m,p,v,x,b,T,w,S)}}else s=g}return Er(this,e,t,s)}intersectsBox(e,t){return It.set(e.min,e.max,t),It.needsUpdate=!0,this.shapecast({intersectsBounds:r=>It.intersectsBox(r),intersectsTriangle:r=>It.intersectsTriangle(r)})}intersectsSphere(e){return this.shapecast({intersectsBounds:t=>e.intersectsBox(t),intersectsTriangle:t=>t.intersectsSphere(e)})}closestPointToGeometry(e,t,r={},s={},a=0,i=1/0){return(this.indirect?Mr:Ir)(this,e,t,r,s,a,i)}closestPointToPoint(e,t={},r=0,s=1/0){return ur(this,e,t,r,s)}getBoundingBox(e){return e.makeEmpty(),this._roots.forEach(r=>{E(0,new Float32Array(r),Lr),e.union(Lr)}),e}};import{DataTexture as kr,FloatType as Ks,UnsignedIntType as Zs,RGBAFormat as Js,RGIntegerFormat as en,NearestFilter as Dt,BufferAttribute as tn}from"./three.module.min.js";import{DataTexture as Vs,FloatType as At,IntType as wi,UnsignedIntType as Ft,ByteType as Or,UnsignedByteType as zr,ShortType as Ws,UnsignedShortType as Gs,RedFormat as qs,RGFormat as $s,RGBAFormat as Si,RedIntegerFormat as Ys,RGIntegerFormat as js,RGBAIntegerFormat as _i,NearestFilter as Hr}from"./three.module.min.js";function Xs(o){switch(o){case 1:return"R";case 2:return"RG";case 3:return"RGBA";case 4:return"RGBA"}throw new Error}function Qs(o){switch(o){case 1:return qs;case 2:return $s;case 3:return Si;case 4:return Si}}function Ur(o){switch(o){case 1:return Ys;case 2:return js;case 3:return _i;case 4:return _i}}var Pt=class extends Vs{constructor(){super(),this.minFilter=Hr,this.magFilter=Hr,this.generateMipmaps=!1,this.overrideItemSize=null,this._forcedType=null}updateFrom(e){let t=this.overrideItemSize,r=e.itemSize,s=e.count;if(t!==null){if(r*s%t!==0)throw new Error("VertexAttributeTexture: overrideItemSize must divide evenly into buffer length.");e.itemSize=t,e.count=s*r/t}let a=e.itemSize,i=e.count,c=e.normalized,l=e.array.constructor,d=l.BYTES_PER_ELEMENT,f=this._forcedType,u=a;if(f===null)switch(l){case Float32Array:f=At;break;case Uint8Array:case Uint16Array:case Uint32Array:f=Ft;break;case Int8Array:case Int16Array:case Int32Array:f=wi;break}let n,h,g,y,m=Xs(a);switch(f){case At:g=1,h=Qs(a),c&&d===1?(y=l,m+="8",l===Uint8Array?n=zr:(n=Or,m+="_SNORM")):(y=Float32Array,m+="32F",n=At);break;case wi:m+=d*8+"I",g=c?Math.pow(2,l.BYTES_PER_ELEMENT*8-1):1,h=Ur(a),d===1?(y=Int8Array,n=Or):d===2?(y=Int16Array,n=Ws):(y=Int32Array,n=wi);break;case Ft:m+=d*8+"UI",g=c?Math.pow(2,l.BYTES_PER_ELEMENT*8-1):1,h=Ur(a),d===1?(y=Uint8Array,n=zr):d===2?(y=Uint16Array,n=Gs):(y=Uint32Array,n=Ft);break}u===3&&(h===Si||h===_i)&&(u=4);let p=Math.ceil(Math.sqrt(i))||1,v=u*p*p,x=new y(v),b=e.normalized;e.normalized=!1;for(let T=0;T<i;T++){let w=u*T;x[w]=e.getX(T)/g,a>=2&&(x[w+1]=e.getY(T)/g),a>=3&&(x[w+2]=e.getZ(T)/g,u===4&&(x[w+3]=1)),a>=4&&(x[w+3]=e.getW(T)/g)}e.normalized=b,this.internalFormat=m,this.format=h,this.type=n,this.image.width=p,this.image.height=p,this.image.data=x,this.needsUpdate=!0,this.dispose(),e.itemSize=r,e.count=s}},De=class extends Pt{constructor(){super(),this._forcedType=Ft}};var Me=class extends Pt{constructor(){super(),this._forcedType=At}};var Mt=class{constructor(){this.index=new De,this.position=new Me,this.bvhBounds=new kr,this.bvhContents=new kr,this._cachedIndexAttr=null,this.index.overrideItemSize=3}updateFrom(e){let{geometry:t}=e;if(on(e,this.bvhBounds,this.bvhContents),this.position.updateFrom(t.attributes.position),e.indirect){let r=e._indirectBuffer;if(this._cachedIndexAttr===null||this._cachedIndexAttr.count!==r.length)if(t.index)this._cachedIndexAttr=t.index.clone();else{let s=Jt(Zt(t));this._cachedIndexAttr=new tn(s,1,!1)}rn(t,r,this._cachedIndexAttr),this.index.updateFrom(this._cachedIndexAttr)}else this.index.updateFrom(t.index)}dispose(){let{index:e,position:t,bvhBounds:r,bvhContents:s}=this;e&&e.dispose(),t&&t.dispose(),r&&r.dispose(),s&&s.dispose()}};function rn(o,e,t){let r=t.array,s=o.index?o.index.array:null;for(let a=0,i=e.length;a<i;a++){let c=3*a,l=3*e[a];for(let d=0;d<3;d++)r[c+d]=s?s[l+d]:l+d}}function on(o,e,t){let r=o._roots;if(r.length!==1)throw new Error("MeshBVHUniformStruct: Multi-root BVHs not supported.");let s=r[0],a=new Uint16Array(s),i=new Uint32Array(s),c=new Float32Array(s),l=s.byteLength/32,d=2*Math.ceil(Math.sqrt(l/2)),f=new Float32Array(4*d*d),u=Math.ceil(Math.sqrt(l)),n=new Uint32Array(2*u*u);for(let h=0;h<l;h++){let g=h*32/4,y=g*2,m=g;for(let p=0;p<3;p++)f[8*h+0+p]=c[m+0+p],f[8*h+4+p]=c[m+3+p];if(L(y,a)){let p=z(y,a),v=O(g,i),x=4294901760|p;n[h*2+0]=x,n[h*2+1]=v}else{let p=4*U(g,i)/32,v=ye(g,i);n[h*2+0]=v,n[h*2+1]=p}}e.image.data=f,e.image.width=d,e.image.height=d,e.format=Js,e.type=Ks,e.internalFormat="RGBA32F",e.minFilter=Dt,e.magFilter=Dt,e.generateMipmaps=!1,e.needsUpdate=!0,e.dispose(),t.image.data=n,t.image.width=u,t.image.height=u,t.format=en,t.type=Zs,t.internalFormat="RG32UI",t.minFilter=Dt,t.magFilter=Dt,t.generateMipmaps=!1,t.needsUpdate=!0,t.dispose()}var pe={};Ho(pe,{bvh_distance_functions:()=>Vr,bvh_ray_functions:()=>Ri,bvh_struct_definitions:()=>Wr,common_functions:()=>Ii});var Ii=`

// A stack of uint32 indices can can store the indices for
// a perfectly balanced tree with a depth up to 31. Lower stack
// depth gets higher performance.
//
// However not all trees are balanced. Best value to set this to
// is the trees max depth.
#ifndef BVH_STACK_DEPTH
#define BVH_STACK_DEPTH 60
#endif

#ifndef INFINITY
#define INFINITY 1e20
#endif

// Utilities
uvec4 uTexelFetch1D( usampler2D tex, uint index ) {

	uint width = uint( textureSize( tex, 0 ).x );
	uvec2 uv;
	uv.x = index % width;
	uv.y = index / width;

	return texelFetch( tex, ivec2( uv ), 0 );

}

ivec4 iTexelFetch1D( isampler2D tex, uint index ) {

	uint width = uint( textureSize( tex, 0 ).x );
	uvec2 uv;
	uv.x = index % width;
	uv.y = index / width;

	return texelFetch( tex, ivec2( uv ), 0 );

}

vec4 texelFetch1D( sampler2D tex, uint index ) {

	uint width = uint( textureSize( tex, 0 ).x );
	uvec2 uv;
	uv.x = index % width;
	uv.y = index / width;

	return texelFetch( tex, ivec2( uv ), 0 );

}

vec4 textureSampleBarycoord( sampler2D tex, vec3 barycoord, uvec3 faceIndices ) {

	return
		barycoord.x * texelFetch1D( tex, faceIndices.x ) +
		barycoord.y * texelFetch1D( tex, faceIndices.y ) +
		barycoord.z * texelFetch1D( tex, faceIndices.z );

}

void ndcToCameraRay(
	vec2 coord, mat4 cameraWorld, mat4 invProjectionMatrix,
	out vec3 rayOrigin, out vec3 rayDirection
) {

	// get camera look direction and near plane for camera clipping
	vec4 lookDirection = cameraWorld * vec4( 0.0, 0.0, - 1.0, 0.0 );
	vec4 nearVector = invProjectionMatrix * vec4( 0.0, 0.0, - 1.0, 1.0 );
	float near = abs( nearVector.z / nearVector.w );

	// get the camera direction and position from camera matrices
	vec4 origin = cameraWorld * vec4( 0.0, 0.0, 0.0, 1.0 );
	vec4 direction = invProjectionMatrix * vec4( coord, 0.5, 1.0 );
	direction /= direction.w;
	direction = cameraWorld * direction - origin;

	// slide the origin along the ray until it sits at the near clip plane position
	origin.xyz += direction.xyz * near / dot( direction, lookDirection );

	rayOrigin = origin.xyz;
	rayDirection = direction.xyz;

}
`;var Vr=`

float dot2( vec3 v ) {

	return dot( v, v );

}

vec3 closestPointToTriangle( vec3 p, vec3 v0, vec3 v1, vec3 v2, out vec3 barycoord ) {

    vec3 v10 = v1 - v0;
    vec3 v21 = v2 - v1;
    vec3 v02 = v0 - v2;

	vec3 p0 = p - v0;
	vec3 p1 = p - v1;
	vec3 p2 = p - v2;

    vec3 nor = cross( v10, v02 );

    // method 2, in barycentric space
    vec3  q = cross( nor, p0 );
    float d = 1.0 / dot2( nor );
    float u = d * dot( q, v02 );
    float v = d * dot( q, v10 );
    float w = 1.0 - u - v;

	if( u < 0.0 ) {

		w = clamp( dot( p2, v02 ) / dot2( v02 ), 0.0, 1.0 );
		u = 0.0;
		v = 1.0 - w;

	} else if( v < 0.0 ) {

		u = clamp( dot( p0, v10 ) / dot2( v10 ), 0.0, 1.0 );
		v = 0.0;
		w = 1.0 - u;

	} else if( w < 0.0 ) {

		v = clamp( dot( p1, v21 ) / dot2( v21 ), 0.0, 1.0 );
		w = 0.0;
		u = 1.0-v;

	}

	barycoord = vec3( u, v, w );
    return u * v1 + v * v2 + w * v0;

}

float distanceToTriangles(
	// geometry info and triangle range
	sampler2D positionAttr, usampler2D indexAttr, uint offset, uint count,

	// point and cut off range
	vec3 point, float closestDistanceSquared,

	// outputs
	inout uvec4 faceIndices, inout vec3 faceNormal, inout vec3 barycoord, inout float side, inout vec3 outPoint
) {

	bool found = false;
	vec3 localBarycoord;
	for ( uint i = offset, l = offset + count; i < l; i ++ ) {

		uvec3 indices = uTexelFetch1D( indexAttr, i ).xyz;
		vec3 a = texelFetch1D( positionAttr, indices.x ).rgb;
		vec3 b = texelFetch1D( positionAttr, indices.y ).rgb;
		vec3 c = texelFetch1D( positionAttr, indices.z ).rgb;

		// get the closest point and barycoord
		vec3 closestPoint = closestPointToTriangle( point, a, b, c, localBarycoord );
		vec3 delta = point - closestPoint;
		float sqDist = dot2( delta );
		if ( sqDist < closestDistanceSquared ) {

			// set the output results
			closestDistanceSquared = sqDist;
			faceIndices = uvec4( indices.xyz, i );
			faceNormal = normalize( cross( a - b, b - c ) );
			barycoord = localBarycoord;
			outPoint = closestPoint;
			side = sign( dot( faceNormal, delta ) );

		}

	}

	return closestDistanceSquared;

}

float distanceSqToBounds( vec3 point, vec3 boundsMin, vec3 boundsMax ) {

	vec3 clampedPoint = clamp( point, boundsMin, boundsMax );
	vec3 delta = point - clampedPoint;
	return dot( delta, delta );

}

float distanceSqToBVHNodeBoundsPoint( vec3 point, sampler2D bvhBounds, uint currNodeIndex ) {

	uint cni2 = currNodeIndex * 2u;
	vec3 boundsMin = texelFetch1D( bvhBounds, cni2 ).xyz;
	vec3 boundsMax = texelFetch1D( bvhBounds, cni2 + 1u ).xyz;
	return distanceSqToBounds( point, boundsMin, boundsMax );

}

// use a macro to hide the fact that we need to expand the struct into separate fields
#define	bvhClosestPointToPoint(		bvh,		point, maxDistance, faceIndices, faceNormal, barycoord, side, outPoint	)	_bvhClosestPointToPoint(		bvh.position, bvh.index, bvh.bvhBounds, bvh.bvhContents,		point, maxDistance, faceIndices, faceNormal, barycoord, side, outPoint	)

float _bvhClosestPointToPoint(
	// bvh info
	sampler2D bvh_position, usampler2D bvh_index, sampler2D bvh_bvhBounds, usampler2D bvh_bvhContents,

	// point to check
	vec3 point, float maxDistance,

	// output variables
	inout uvec4 faceIndices, inout vec3 faceNormal, inout vec3 barycoord,
	inout float side, inout vec3 outPoint
 ) {

	// stack needs to be twice as long as the deepest tree we expect because
	// we push both the left and right child onto the stack every traversal
	int ptr = 0;
	uint stack[ BVH_STACK_DEPTH ];
	stack[ 0 ] = 0u;

	float closestDistanceSquared = maxDistance * maxDistance;
	bool found = false;
	while ( ptr > - 1 && ptr < BVH_STACK_DEPTH ) {

		uint currNodeIndex = stack[ ptr ];
		ptr --;

		// check if we intersect the current bounds
		float boundsHitDistance = distanceSqToBVHNodeBoundsPoint( point, bvh_bvhBounds, currNodeIndex );
		if ( boundsHitDistance > closestDistanceSquared ) {

			continue;

		}

		uvec2 boundsInfo = uTexelFetch1D( bvh_bvhContents, currNodeIndex ).xy;
		bool isLeaf = bool( boundsInfo.x & 0xffff0000u );
		if ( isLeaf ) {

			uint count = boundsInfo.x & 0x0000ffffu;
			uint offset = boundsInfo.y;
			closestDistanceSquared = distanceToTriangles(
				bvh_position, bvh_index, offset, count, point, closestDistanceSquared,

				// outputs
				faceIndices, faceNormal, barycoord, side, outPoint
			);

		} else {

			uint leftIndex = currNodeIndex + 1u;
			uint splitAxis = boundsInfo.x & 0x0000ffffu;
			uint rightIndex = boundsInfo.y;
			bool leftToRight = distanceSqToBVHNodeBoundsPoint( point, bvh_bvhBounds, leftIndex ) < distanceSqToBVHNodeBoundsPoint( point, bvh_bvhBounds, rightIndex );//rayDirection[ splitAxis ] >= 0.0;
			uint c1 = leftToRight ? leftIndex : rightIndex;
			uint c2 = leftToRight ? rightIndex : leftIndex;

			// set c2 in the stack so we traverse it later. We need to keep track of a pointer in
			// the stack while we traverse. The second pointer added is the one that will be
			// traversed first
			ptr ++;
			stack[ ptr ] = c2;
			ptr ++;
			stack[ ptr ] = c1;

		}

	}

	return sqrt( closestDistanceSquared );

}
`;var Ri=`

#ifndef TRI_INTERSECT_EPSILON
#define TRI_INTERSECT_EPSILON 1e-5
#endif

// Raycasting
bool intersectsBounds( vec3 rayOrigin, vec3 rayDirection, vec3 boundsMin, vec3 boundsMax, out float dist ) {

	vec3 invDir = 1.0 / rayDirection;

	// find intersection distances for each plane
	vec3 tMinPlane = invDir * ( boundsMin - rayOrigin );
	vec3 tMaxPlane = invDir * ( boundsMax - rayOrigin );

	// get the min and max distances from each intersection
	vec3 tMinHit = min( tMaxPlane, tMinPlane );
	vec3 tMaxHit = max( tMaxPlane, tMinPlane );

	// get the furthest hit distance
	vec2 t = max( tMinHit.xx, tMinHit.yz );
	float t0 = max( t.x, t.y );

	// get the minimum hit distance
	t = min( tMaxHit.xx, tMaxHit.yz );
	float t1 = min( t.x, t.y );

	// set distance to 0.0 if the ray starts inside the box
	dist = max( t0, 0.0 );

	return t1 >= dist;

}

bool intersectsTriangle(
	vec3 rayOrigin, vec3 rayDirection, vec3 a, vec3 b, vec3 c,
	out vec3 barycoord, out vec3 norm, out float dist, out float side
) {

	vec3 edge1 = b - a;
	vec3 edge2 = c - a;
	norm = cross( edge1, edge2 );

	float det = - dot( rayDirection, norm );
	float invdet = 1.0 / det;

	vec3 AO = rayOrigin - a;
	vec3 DAO = cross( AO, rayDirection );

	vec4 uvt;
	uvt.x = dot( edge2, DAO ) * invdet;
	uvt.y = - dot( edge1, DAO ) * invdet;
	uvt.z = dot( AO, norm ) * invdet;
	uvt.w = 1.0 - uvt.x - uvt.y;

	// set the hit information
	barycoord = uvt.wxy; // arranged in A, B, C order
	dist = uvt.z;
	side = sign( det );
	norm = side * normalize( norm );

	// add an epsilon to avoid misses between triangles
	uvt += vec4( TRI_INTERSECT_EPSILON );

	return all( greaterThanEqual( uvt, vec4( 0.0 ) ) );

}

bool intersectTriangles(
	// geometry info and triangle range
	sampler2D positionAttr, usampler2D indexAttr, uint offset, uint count,

	// ray
	vec3 rayOrigin, vec3 rayDirection,

	// outputs
	inout float minDistance, inout uvec4 faceIndices, inout vec3 faceNormal, inout vec3 barycoord,
	inout float side, inout float dist
) {

	bool found = false;
	vec3 localBarycoord, localNormal;
	float localDist, localSide;
	for ( uint i = offset, l = offset + count; i < l; i ++ ) {

		uvec3 indices = uTexelFetch1D( indexAttr, i ).xyz;
		vec3 a = texelFetch1D( positionAttr, indices.x ).rgb;
		vec3 b = texelFetch1D( positionAttr, indices.y ).rgb;
		vec3 c = texelFetch1D( positionAttr, indices.z ).rgb;

		if (
			intersectsTriangle( rayOrigin, rayDirection, a, b, c, localBarycoord, localNormal, localDist, localSide )
			&& localDist < minDistance
		) {

			found = true;
			minDistance = localDist;

			faceIndices = uvec4( indices.xyz, i );
			faceNormal = localNormal;

			side = localSide;
			barycoord = localBarycoord;
			dist = localDist;

		}

	}

	return found;

}

bool intersectsBVHNodeBounds( vec3 rayOrigin, vec3 rayDirection, sampler2D bvhBounds, uint currNodeIndex, out float dist ) {

	uint cni2 = currNodeIndex * 2u;
	vec3 boundsMin = texelFetch1D( bvhBounds, cni2 ).xyz;
	vec3 boundsMax = texelFetch1D( bvhBounds, cni2 + 1u ).xyz;
	return intersectsBounds( rayOrigin, rayDirection, boundsMin, boundsMax, dist );

}

// use a macro to hide the fact that we need to expand the struct into separate fields
#define	bvhIntersectFirstHit(		bvh,		rayOrigin, rayDirection, faceIndices, faceNormal, barycoord, side, dist	)	_bvhIntersectFirstHit(		bvh.position, bvh.index, bvh.bvhBounds, bvh.bvhContents,		rayOrigin, rayDirection, faceIndices, faceNormal, barycoord, side, dist	)

bool _bvhIntersectFirstHit(
	// bvh info
	sampler2D bvh_position, usampler2D bvh_index, sampler2D bvh_bvhBounds, usampler2D bvh_bvhContents,

	// ray
	vec3 rayOrigin, vec3 rayDirection,

	// output variables split into separate variables due to output precision
	inout uvec4 faceIndices, inout vec3 faceNormal, inout vec3 barycoord,
	inout float side, inout float dist
) {

	// stack needs to be twice as long as the deepest tree we expect because
	// we push both the left and right child onto the stack every traversal
	int ptr = 0;
	uint stack[ BVH_STACK_DEPTH ];
	stack[ 0 ] = 0u;

	float triangleDistance = INFINITY;
	bool found = false;
	while ( ptr > - 1 && ptr < BVH_STACK_DEPTH ) {

		uint currNodeIndex = stack[ ptr ];
		ptr --;

		// check if we intersect the current bounds
		float boundsHitDistance;
		if (
			! intersectsBVHNodeBounds( rayOrigin, rayDirection, bvh_bvhBounds, currNodeIndex, boundsHitDistance )
			|| boundsHitDistance > triangleDistance
		) {

			continue;

		}

		uvec2 boundsInfo = uTexelFetch1D( bvh_bvhContents, currNodeIndex ).xy;
		bool isLeaf = bool( boundsInfo.x & 0xffff0000u );

		if ( isLeaf ) {

			uint count = boundsInfo.x & 0x0000ffffu;
			uint offset = boundsInfo.y;

			found = intersectTriangles(
				bvh_position, bvh_index, offset, count,
				rayOrigin, rayDirection, triangleDistance,
				faceIndices, faceNormal, barycoord, side, dist
			) || found;

		} else {

			uint leftIndex = currNodeIndex + 1u;
			uint splitAxis = boundsInfo.x & 0x0000ffffu;
			uint rightIndex = boundsInfo.y;

			bool leftToRight = rayDirection[ splitAxis ] >= 0.0;
			uint c1 = leftToRight ? leftIndex : rightIndex;
			uint c2 = leftToRight ? rightIndex : leftIndex;

			// set c2 in the stack so we traverse it later. We need to keep track of a pointer in
			// the stack while we traverse. The second pointer added is the one that will be
			// traversed first
			ptr ++;
			stack[ ptr ] = c2;

			ptr ++;
			stack[ ptr ] = c1;

		}

	}

	return found;

}
`;var Wr=`
struct BVH {

	usampler2D index;
	sampler2D position;

	sampler2D bvhBounds;
	usampler2D bvhContents;

};
`;var Cu=`
	${Ii}
	${Ri}
`;import{PerspectiveCamera as sn}from"./three.module.min.js";var Qe=class extends sn{set bokehSize(e){this.fStop=this.getFocalLength()/e}get bokehSize(){return this.getFocalLength()/this.fStop}constructor(...e){super(...e),this.fStop=1.4,this.apertureBlades=0,this.apertureRotation=0,this.focusDistance=25,this.anamorphicRatio=1}copy(e,t){return super.copy(e,t),this.fStop=e.fStop,this.apertureBlades=e.apertureBlades,this.apertureRotation=e.apertureRotation,this.focusDistance=e.focusDistance,this.anamorphicRatio=e.anamorphicRatio,this}};var Ct=class{constructor(){this.bokehSize=0,this.apertureBlades=0,this.apertureRotation=0,this.focusDistance=10,this.anamorphicRatio=1}updateFrom(e){e instanceof Qe?(this.bokehSize=e.bokehSize,this.apertureBlades=e.apertureBlades,this.apertureRotation=e.apertureRotation,this.focusDistance=e.focusDistance,this.anamorphicRatio=e.anamorphicRatio):(this.bokehSize=0,this.apertureRotation=0,this.apertureBlades=0,this.focusDistance=10,this.anamorphicRatio=1)}};import{DataTexture as Ai,RedFormat as Gr,LinearFilter as Ce,DataUtils as ge,HalfFloatType as ue,Source as an,RepeatWrapping as Fi,RGBAFormat as cn,FloatType as ln,ClampToEdgeWrapping as un}from"./three.module.min.js";import{DataUtils as nn}from"./three.module.min.js";function Et(o){let e=new Uint16Array(o.length);for(let t=0,r=o.length;t<r;++t)e[t]=nn.toHalfFloat(o[t]);return e}function qr(o,e,t=0,r=o.length){let s=t,a=t+r-1;for(;s<a;){let i=s+a>>1;o[i]<e?s=i+1:a=i}return s-t}function fn(o,e,t){return .2126*o+.7152*e+.0722*t}function mn(o,e=ue){let t=o.clone();t.source=new an({...t.image});let{width:r,height:s,data:a}=t.image,i=a;if(t.type!==e){e===ue?i=new Uint16Array(a.length):i=new Float32Array(a.length);let c;a instanceof Int8Array||a instanceof Int16Array||a instanceof Int32Array?c=2**(8*a.BYTES_PER_ELEMENT-1)-1:c=2**(8*a.BYTES_PER_ELEMENT)-1;for(let l=0,d=a.length;l<d;l++){let f=a[l];t.type===ue&&(f=ge.fromHalfFloat(a[l])),t.type!==ln&&t.type!==ue&&(f/=c),e===ue&&(i[l]=ge.toHalfFloat(f))}t.image.data=i,t.type=e}if(t.flipY){let c=i;i=i.slice();for(let l=0;l<s;l++)for(let d=0;d<r;d++){let f=s-l-1,u=4*(l*r+d),n=4*(f*r+d);i[n+0]=c[u+0],i[n+1]=c[u+1],i[n+2]=c[u+2],i[n+3]=c[u+3]}t.flipY=!1,t.image.data=i}return t}var Bt=class{constructor(){let e=new Ai(Et(new Float32Array([0,0,0,0])),1,1);e.type=ue,e.format=cn,e.minFilter=Ce,e.magFilter=Ce,e.wrapS=Fi,e.wrapT=Fi,e.generateMipmaps=!1,e.needsUpdate=!0;let t=new Ai(Et(new Float32Array([0,1])),1,2);t.type=ue,t.format=Gr,t.minFilter=Ce,t.magFilter=Ce,t.generateMipmaps=!1,t.needsUpdate=!0;let r=new Ai(Et(new Float32Array([0,0,1,1])),2,2);r.type=ue,r.format=Gr,r.minFilter=Ce,r.magFilter=Ce,r.generateMipmaps=!1,r.needsUpdate=!0,this.map=e,this.marginalWeights=t,this.conditionalWeights=r,this.totalSum=0}dispose(){this.marginalWeights.dispose(),this.conditionalWeights.dispose(),this.map.dispose()}updateFrom(e){let t=mn(e);t.wrapS=Fi,t.wrapT=un;let{width:r,height:s,data:a}=t.image,i=new Float32Array(r*s),c=new Float32Array(r*s),l=new Float32Array(s),d=new Float32Array(s),f=0,u=0;for(let m=0;m<s;m++){let p=0;for(let v=0;v<r;v++){let x=m*r+v,b=ge.fromHalfFloat(a[4*x+0]),T=ge.fromHalfFloat(a[4*x+1]),w=ge.fromHalfFloat(a[4*x+2]),S=fn(b,T,w);p+=S,f+=S,i[x]=S,c[x]=p}if(p!==0)for(let v=m*r,x=m*r+r;v<x;v++)i[v]/=p,c[v]/=p;u+=p,l[m]=p,d[m]=u}if(u!==0)for(let m=0,p=l.length;m<p;m++)l[m]/=u,d[m]/=u;let n=new Uint16Array(s),h=new Uint16Array(r*s);for(let m=0;m<s;m++){let p=(m+1)/s,v=qr(d,p);n[m]=ge.toHalfFloat((v+.5)/s)}for(let m=0;m<s;m++)for(let p=0;p<r;p++){let v=m*r+p,x=(p+1)/r,b=qr(c,x,m*r,r);h[v]=ge.toHalfFloat((b+.5)/r)}this.dispose();let{marginalWeights:g,conditionalWeights:y}=this;g.image={width:s,height:1,data:n},g.needsUpdate=!0,y.image={width:r,height:s,data:h},y.needsUpdate=!0,this.totalSum=f,this.map=t}};import{DataTexture as dn,RGBAFormat as hn,ClampToEdgeWrapping as $r,FloatType as pn,Vector3 as Ke,Quaternion as gn,Matrix4 as vn,NearestFilter as Yr}from"./three.module.min.js";function Lt(o){let e=0;if(o.byteLength!==0){let t=new Uint8Array(o);for(let r=0;r<o.byteLength;r++){let s=t[r];e=(e<<5)-e+s,e|=0}}return e}var Pi=6,xn=0,yn=1,Tn=2,bn=3,wn=4,Q=new Ke,q=new Ke,jr=new vn,Ee=new gn,Xr=new Ke,Be=new Ke,Sn=new Ke(0,1,0),Nt=class{constructor(){let e=new dn(new Float32Array(4),1,1);e.format=hn,e.type=pn,e.wrapS=$r,e.wrapT=$r,e.generateMipmaps=!1,e.minFilter=Yr,e.magFilter=Yr,this.tex=e,this.count=0}updateFrom(e,t=[]){let r=this.tex,s=Math.max(e.length*Pi,1),a=Math.ceil(Math.sqrt(s));r.image.width!==a&&(r.dispose(),r.image.data=new Float32Array(a*a*4),r.image.width=a,r.image.height=a);let i=r.image.data;for(let l=0,d=e.length;l<d;l++){let f=e[l],u=l*Pi*4,n=0;for(let g=0;g<Pi*4;g++)i[u+g]=0;f.getWorldPosition(q),i[u+n++]=q.x,i[u+n++]=q.y,i[u+n++]=q.z;let h=xn;if(f.isRectAreaLight&&f.isCircular?h=yn:f.isSpotLight?h=Tn:f.isDirectionalLight?h=bn:f.isPointLight&&(h=wn),i[u+n++]=h,i[u+n++]=f.color.r,i[u+n++]=f.color.g,i[u+n++]=f.color.b,i[u+n++]=f.intensity,f.getWorldQuaternion(Ee),f.isRectAreaLight)Q.set(f.width,0,0).applyQuaternion(Ee),i[u+n++]=Q.x,i[u+n++]=Q.y,i[u+n++]=Q.z,n++,q.set(0,f.height,0).applyQuaternion(Ee),i[u+n++]=q.x,i[u+n++]=q.y,i[u+n++]=q.z,i[u+n++]=Q.cross(q).length()*(f.isCircular?Math.PI/4:1);else if(f.isSpotLight){let g=f.radius||0;Xr.setFromMatrixPosition(f.matrixWorld),Be.setFromMatrixPosition(f.target.matrixWorld),jr.lookAt(Xr,Be,Sn),Ee.setFromRotationMatrix(jr),Q.set(1,0,0).applyQuaternion(Ee),i[u+n++]=Q.x,i[u+n++]=Q.y,i[u+n++]=Q.z,n++,q.set(0,1,0).applyQuaternion(Ee),i[u+n++]=q.x,i[u+n++]=q.y,i[u+n++]=q.z,i[u+n++]=Math.PI*g*g,i[u+n++]=g,i[u+n++]=f.decay,i[u+n++]=f.distance,i[u+n++]=Math.cos(f.angle),i[u+n++]=Math.cos(f.angle*(1-f.penumbra)),i[u+n++]=f.iesMap?t.indexOf(f.iesMap):-1}else if(f.isPointLight){let g=Q.setFromMatrixPosition(f.matrixWorld);i[u+n++]=g.x,i[u+n++]=g.y,i[u+n++]=g.z,n++,n+=4,n+=1,i[u+n++]=f.decay,i[u+n++]=f.distance}else if(f.isDirectionalLight){let g=Q.setFromMatrixPosition(f.matrixWorld),y=q.setFromMatrixPosition(f.target.matrixWorld);Be.subVectors(g,y).normalize(),i[u+n++]=Be.x,i[u+n++]=Be.y,i[u+n++]=Be.z}}this.count=e.length;let c=Lt(i.buffer);return this.hash!==c?(this.hash=c,r.needsUpdate=!0,!0):!1}};import{DataArrayTexture as _n,FloatType as In,RGBAFormat as Rn}from"./three.module.min.js";function Qr(o,e,t,r,s){if(e>r)throw new Error;let a=o.length/e,i=o.constructor.BYTES_PER_ELEMENT*8,c=1;switch(o.constructor){case Uint8Array:case Uint16Array:case Uint32Array:c=2**i-1;break;case Int8Array:case Int16Array:case Int32Array:c=2**(i-1)-1;break}for(let l=0;l<a;l++){let d=4*l,f=e*l;for(let u=0;u<r;u++)t[s+d+u]=e>=u+1?o[f+u]/c:0}}var Ot=class extends _n{constructor(){super(),this._textures=[],this.type=In,this.format=Rn,this.internalFormat="RGBA32F"}updateAttribute(e,t){let r=this._textures[e];r.updateFrom(t);let s=r.image,a=this.image;if(s.width!==a.width||s.height!==a.height)throw new Error("FloatAttributeTextureArray: Attribute must be the same dimensions when updating single layer.");let{width:i,height:c,data:l}=a,f=i*c*4*e,u=t.itemSize;u===3&&(u=4),Qr(r.image.data,u,l,4,f),this.dispose(),this.needsUpdate=!0}setAttributes(e){let t=e[0].count,r=e.length;for(let u=0,n=r;u<n;u++)if(e[u].count!==t)throw new Error("FloatAttributeTextureArray: All attributes must have the same item count.");let s=this._textures;for(;s.length<r;){let u=new Me;s.push(u)}for(;s.length>r;)s.pop();for(let u=0,n=r;u<n;u++)s[u].updateFrom(e[u]);let i=s[0].image,c=this.image;(i.width!==c.width||i.height!==c.height||i.depth!==r)&&(c.width=i.width,c.height=i.height,c.depth=r,c.data=new Float32Array(c.width*c.height*c.depth*4));let{data:l,width:d,height:f}=c;for(let u=0,n=r;u<n;u++){let h=s[u],y=d*f*4*u,m=e[u].itemSize;m===3&&(m=4),Qr(h.image.data,m,l,4,y)}this.dispose(),this.needsUpdate=!0}};var zt=class extends Ot{updateNormalAttribute(e){this.updateAttribute(0,e)}updateTangentAttribute(e){this.updateAttribute(1,e)}updateUvAttribute(e){this.updateAttribute(2,e)}updateColorAttribute(e){this.updateAttribute(3,e)}updateFrom(e,t,r,s){this.setAttributes([e,t,r,s])}};import{DataTexture as Dn,RGBAFormat as Mn,ClampToEdgeWrapping as Kr,FloatType as Cn,FrontSide as En,BackSide as Bn,DoubleSide as Ln,NearestFilter as Zr}from"./three.module.min.js";function An(o,e){return o.uuid<e.uuid?1:o.uuid>e.uuid?-1:0}function Ht(o){return`${o.source.uuid}:${o.colorSpace}`}function Fn(o){let e=new Set,t=[];for(let r=0,s=o.length;r<s;r++){let a=o[r],i=Ht(a);e.has(i)||(e.add(i),t.push(a))}return t}function Pn(o){let e=new Set;for(let r=0,s=o.length;r<s;r++){let a=o[r];for(let i in a){let c=a[i];c&&c.isTexture&&e.add(c)}}let t=Array.from(e);return Fn(t).sort(An)}var eo=45,Jr=eo*4,Di=class{constructor(){this._features={}}isUsed(e){return e in this._features}setUsed(e,t=!0){t===!1?delete this._features[e]:this._features[e]=!0}reset(){this._features={}}},Ut=class extends Dn{constructor(){super(new Float32Array(4),1,1),this.format=Mn,this.type=Cn,this.wrapS=Kr,this.wrapT=Kr,this.minFilter=Zr,this.magFilter=Zr,this.generateMipmaps=!1,this.features=new Di}updateFrom(e,t){function r(g,y,m=-1){if(y in g&&g[y]){let p=Ht(g[y]);return u[p]}else return m}function s(g,y,m){return y in g?g[y]:m}function a(g,y,m,p){let v=g[y]&&g[y].isTexture?g[y]:null;if(v){v.matrixAutoUpdate&&v.updateMatrix();let x=v.matrix.elements,b=0;m[p+b++]=x[0],m[p+b++]=x[3],m[p+b++]=x[6],b++,m[p+b++]=x[1],m[p+b++]=x[4],m[p+b++]=x[7],b++}return 8}let i=0,c=e.length*eo,l=Math.ceil(Math.sqrt(c))||1,{image:d,features:f}=this,u={};for(let g=0,y=t.length;g<y;g++)u[Ht(t[g])]=g;d.width!==l&&(this.dispose(),d.data=new Float32Array(l*l*4),d.width=l,d.height=l);let n=d.data;f.reset();for(let g=0,y=e.length;g<y;g++){let m=e[g];if(m.isFogVolumeMaterial){f.setUsed("FOG");for(let x=0;x<Jr;x++)n[i+x]=0;n[i+0+0]=m.color.r,n[i+0+1]=m.color.g,n[i+0+2]=m.color.b,n[i+8+3]=s(m,"emissiveIntensity",0),n[i+12+0]=m.emissive.r,n[i+12+1]=m.emissive.g,n[i+12+2]=m.emissive.b,n[i+52+1]=m.density,n[i+52+3]=0,n[i+56+2]=4,i+=Jr;continue}n[i++]=m.color.r,n[i++]=m.color.g,n[i++]=m.color.b,n[i++]=r(m,"map"),n[i++]=s(m,"metalness",0),n[i++]=r(m,"metalnessMap"),n[i++]=s(m,"roughness",0),n[i++]=r(m,"roughnessMap"),n[i++]=s(m,"ior",1.5),n[i++]=s(m,"transmission",0),n[i++]=r(m,"transmissionMap"),n[i++]=s(m,"emissiveIntensity",0),"emissive"in m?(n[i++]=m.emissive.r,n[i++]=m.emissive.g,n[i++]=m.emissive.b):(n[i++]=0,n[i++]=0,n[i++]=0),n[i++]=r(m,"emissiveMap"),n[i++]=r(m,"normalMap"),"normalScale"in m?(n[i++]=m.normalScale.x,n[i++]=m.normalScale.y):(n[i++]=1,n[i++]=1),n[i++]=s(m,"clearcoat",0),n[i++]=r(m,"clearcoatMap"),n[i++]=s(m,"clearcoatRoughness",0),n[i++]=r(m,"clearcoatRoughnessMap"),n[i++]=r(m,"clearcoatNormalMap"),"clearcoatNormalScale"in m?(n[i++]=m.clearcoatNormalScale.x,n[i++]=m.clearcoatNormalScale.y):(n[i++]=1,n[i++]=1),i++,n[i++]=s(m,"sheen",0),"sheenColor"in m?(n[i++]=m.sheenColor.r,n[i++]=m.sheenColor.g,n[i++]=m.sheenColor.b):(n[i++]=0,n[i++]=0,n[i++]=0),n[i++]=r(m,"sheenColorMap"),n[i++]=s(m,"sheenRoughness",0),n[i++]=r(m,"sheenRoughnessMap"),n[i++]=r(m,"iridescenceMap"),n[i++]=r(m,"iridescenceThicknessMap"),n[i++]=s(m,"iridescence",0),n[i++]=s(m,"iridescenceIOR",1.3);let p=s(m,"iridescenceThicknessRange",[100,400]);n[i++]=p[0],n[i++]=p[1],"specularColor"in m?(n[i++]=m.specularColor.r,n[i++]=m.specularColor.g,n[i++]=m.specularColor.b):(n[i++]=1,n[i++]=1,n[i++]=1),n[i++]=r(m,"specularColorMap"),n[i++]=s(m,"specularIntensity",1),n[i++]=r(m,"specularIntensityMap");let v=s(m,"thickness",0)===0&&s(m,"attenuationDistance",1/0)===1/0;if(n[i++]=Number(v),i++,"attenuationColor"in m?(n[i++]=m.attenuationColor.r,n[i++]=m.attenuationColor.g,n[i++]=m.attenuationColor.b):(n[i++]=1,n[i++]=1,n[i++]=1),n[i++]=s(m,"attenuationDistance",1/0),n[i++]=r(m,"alphaMap"),n[i++]=m.opacity,n[i++]=m.alphaTest,!v&&m.transmission>0)n[i++]=0;else switch(m.side){case En:n[i++]=1;break;case Bn:n[i++]=-1;break;case Ln:n[i++]=0;break}n[i++]=Number(s(m,"matte",!1)),n[i++]=Number(s(m,"castShadow",!0)),n[i++]=Number(m.vertexColors)|Number(m.flatShading)<<1,n[i++]=Number(m.transparent),i+=a(m,"map",n,i),i+=a(m,"metalnessMap",n,i),i+=a(m,"roughnessMap",n,i),i+=a(m,"transmissionMap",n,i),i+=a(m,"emissiveMap",n,i),i+=a(m,"normalMap",n,i),i+=a(m,"clearcoatMap",n,i),i+=a(m,"clearcoatNormalMap",n,i),i+=a(m,"clearcoatRoughnessMap",n,i),i+=a(m,"sheenColorMap",n,i),i+=a(m,"sheenRoughnessMap",n,i),i+=a(m,"iridescenceMap",n,i),i+=a(m,"iridescenceThicknessMap",n,i),i+=a(m,"specularColorMap",n,i),i+=a(m,"specularIntensityMap",n,i)}let h=Lt(n.buffer);return this.hash!==h?(this.hash=h,this.needsUpdate=!0,!0):!1}};import{WebGLArrayRenderTarget as Nn,RGBAFormat as On,UnsignedByteType as zn,Color as Hn,RepeatWrapping as to,LinearFilter as io,NoToneMapping as Un,ShaderMaterial as kn}from"./three.module.min.js";var ro=new Hn;function Vn(o){return o?`${o.uuid}:${o.version}`:null}function Wn(o,e){for(let t in e)t in o&&(o[t]=e[t])}var Ze=class extends Nn{constructor(e,t,r){let s={format:On,type:zn,minFilter:io,magFilter:io,wrapS:to,wrapT:to,generateMipmaps:!1,...r};super(e,t,1,s),Wn(this.texture,s),this.texture.renderTarget=this,this.texture.setTextures=(...i)=>{this.setTextures(...i)},this.hashes=[null];let a=new $(new Mi);this.fsQuad=a}setTextures(e,t,r=this.width,s=this.height){let a=e.getRenderTarget(),i=e.toneMapping,c=e.getClearAlpha();e.getClearColor(ro);let l=t.length||1;(r!==this.width||s!==this.height||this.depth!==l)&&(this.setSize(r,s,l),this.hashes=new Array(l).fill(null)),e.setClearColor(0,0),e.toneMapping=Un;let d=this.fsQuad,f=this.hashes,u=!1;for(let n=0,h=l;n<h;n++){let g=t[n],y=Vn(g);g&&(f[n]!==y||g.isWebGLRenderTarget)&&(g.matrixAutoUpdate=!1,g.matrix.identity(),d.material.map=g,e.setRenderTarget(this,n),d.render(e),g.updateMatrix(),g.matrixAutoUpdate=!0,f[n]=y,u=!0)}return d.material.map=null,e.setClearColor(ro,c),e.setRenderTarget(a),e.toneMapping=i,u}dispose(){super.dispose(),this.fsQuad.dispose()}},Mi=class extends kn{get map(){return this.uniforms.map.value}set map(e){this.uniforms.map.value=e}constructor(){super({uniforms:{map:{value:null}},vertexShader:`
				varying vec2 vUv;
				void main() {

					vUv = uv;
					gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

				}
			`,fragmentShader:`
				uniform sampler2D map;
				varying vec2 vUv;
				void main() {

					gl_FragColor = texture2D( map, vUv );

				}
			`})}};import{DataTexture as qn,FloatType as $n,NearestFilter as oo,RGBAFormat as Yn}from"./three.module.min.js";function Gn(o,e=Math.random()){for(let t=o.length-1;t>0;t--){let r=Math.floor(e()*(t+1)),s=o[t];o[t]=o[r],o[r]=s}return o}var kt=class{constructor(e,t,r=Math.random){let s=e**t,a=new Uint16Array(s),i=s;for(let c=0;c<s;c++)a[c]=c;this.samples=new Float32Array(t),this.strataCount=e,this.reset=function(){for(let c=0;c<s;c++)a[c]=c;i=0},this.reshuffle=function(){i=0},this.next=function(){let{samples:c}=this;i>=a.length&&(Gn(a,r),this.reshuffle());let l=a[i++];for(let d=0;d<t;d++)c[d]=(l%e+r())/e,l=Math.floor(l/e);return c}}};var Vt=class{constructor(e,t,r=Math.random){let s=0;for(let l of t)s+=l;let a=new Float32Array(s),i=[],c=0;for(let l of t){let d=new kt(e,l,r);d.samples=new Float32Array(a.buffer,c,d.samples.length),c+=d.samples.length*4,i.push(d)}this.samples=a,this.strataCount=e,this.next=function(){for(let l of i)l.next();return a},this.reshuffle=function(){for(let l of i)l.reshuffle()},this.reset=function(){for(let l of i)l.reset()}}};var Ci=class{constructor(e=0){this.m=2147483648,this.a=1103515245,this.c=12345,this.seed=e}nextInt(){return this.seed=(this.a*this.seed+this.c)%this.m,this.seed}nextFloat(){return this.nextInt()/(this.m-1)}},Wt=class extends qn{constructor(e=1,t=1,r=8){super(new Float32Array(1),1,1,Yn,$n),this.minFilter=oo,this.magFilter=oo,this.strata=r,this.sampler=null,this.generator=new Ci,this.stableNoise=!1,this.random=()=>this.stableNoise?this.generator.nextFloat():Math.random(),this.init(e,t,r)}init(e=this.image.height,t=this.image.width,r=this.strata){let{image:s}=this;if(s.width===t&&s.height===e&&this.sampler!==null)return;let a=new Array(e*t).fill(4),i=new Vt(r,a,this.random);s.width=t,s.height=e,s.data=i.samples,this.sampler=i,this.dispose(),this.next()}next(){this.sampler.next(),this.needsUpdate=!0}reset(){this.sampler.reset(),this.generator.seed=0}};import{DataTexture as jn,FloatType as Xn,NearestFilter as ao,RGBAFormat as co,RGFormat as Qn,RedFormat as Kn}from"./three.module.min.js";function so(o,e=Math.random){for(let t=o.length-1;t>0;t--){let r=~~((e()-1e-6)*t),s=o[t];o[t]=o[r],o[r]=s}}function no(o,e){o.fill(0);for(let t=0;t<e;t++)o[t]=1}var Je=class{constructor(e){this.count=0,this.size=-1,this.sigma=-1,this.radius=-1,this.lookupTable=null,this.score=null,this.binaryPattern=null,this.resize(e),this.setSigma(1.5)}findVoid(){let{score:e,binaryPattern:t}=this,r=1/0,s=-1;for(let a=0,i=t.length;a<i;a++){if(t[a]!==0)continue;let c=e[a];c<r&&(r=c,s=a)}return s}findCluster(){let{score:e,binaryPattern:t}=this,r=-1/0,s=-1;for(let a=0,i=t.length;a<i;a++){if(t[a]!==1)continue;let c=e[a];c>r&&(r=c,s=a)}return s}setSigma(e){if(e===this.sigma)return;let t=~~(Math.sqrt(20*e**2)+1),r=2*t+1,s=new Float32Array(r*r),a=e*e;for(let i=-t;i<=t;i++)for(let c=-t;c<=t;c++){let l=(t+c)*r+i+t,d=i*i+c*c;s[l]=Math.E**(-d/(2*a))}this.lookupTable=s,this.sigma=e,this.radius=t}resize(e){this.size!==e&&(this.size=e,this.score=new Float32Array(e*e),this.binaryPattern=new Uint8Array(e*e))}invert(){let{binaryPattern:e,score:t,size:r}=this;t.fill(0);for(let s=0,a=e.length;s<a;s++)if(e[s]===0){let i=~~(s/r),c=s-i*r;this.updateScore(c,i,1),e[s]=1}else e[s]=0}updateScore(e,t,r){let{size:s,score:a,lookupTable:i}=this,c=this.radius,l=2*c+1;for(let d=-c;d<=c;d++)for(let f=-c;f<=c;f++){let u=(c+f)*l+d+c,n=i[u],h=e+d;h=h<0?s+h:h%s;let g=t+f;g=g<0?s+g:g%s;let y=g*s+h;a[y]+=r*n}}addPointIndex(e){this.binaryPattern[e]=1;let t=this.size,r=~~(e/t),s=e-r*t;this.updateScore(s,r,1),this.count++}removePointIndex(e){this.binaryPattern[e]=0;let t=this.size,r=~~(e/t),s=e-r*t;this.updateScore(s,r,-1),this.count--}copy(e){this.resize(e.size),this.score.set(e.score),this.binaryPattern.set(e.binaryPattern),this.setSigma(e.sigma),this.count=e.count}};var Gt=class{constructor(){this.random=Math.random,this.sigma=1.5,this.size=64,this.majorityPointsRatio=.1,this.samples=new Je(1),this.savedSamples=new Je(1)}generate(){let{samples:e,savedSamples:t,sigma:r,majorityPointsRatio:s,size:a}=this;e.resize(a),e.setSigma(r);let i=Math.floor(a*a*s),c=e.binaryPattern;no(c,i),so(c,this.random);for(let u=0,n=c.length;u<n;u++)c[u]===1&&e.addPointIndex(u);for(;;){let u=e.findCluster();e.removePointIndex(u);let n=e.findVoid();if(u===n){e.addPointIndex(u);break}e.addPointIndex(n)}let l=new Uint32Array(a*a);t.copy(e);let d;for(d=e.count-1;d>=0;){let u=e.findCluster();e.removePointIndex(u),l[u]=d,d--}let f=a*a;for(d=t.count;d<f/2;){let u=t.findVoid();t.addPointIndex(u),l[u]=d,d++}for(t.invert();d<f;){let u=t.findCluster();t.removePointIndex(u),l[u]=d,d++}return{data:l,maxValue:f}}};function Zn(o){return o>=3?4:o}function Jn(o){switch(o){case 1:return Kn;case 2:return Qn;default:return co}}var qt=class extends jn{constructor(e=64,t=1){super(new Float32Array(4),1,1,co,Xn),this.minFilter=ao,this.magFilter=ao,this.size=e,this.channels=t,this.update()}update(){let e=this.channels,t=this.size,r=new Gt;r.channels=e,r.size=t;let s=Zn(e),a=Jn(s);(this.image.width!==t||a!==this.format)&&(this.image.width=t,this.image.height=t,this.image.data=new Float32Array(t**2*s),this.format=a,this.dispose());let i=this.image.data;for(let c=0,l=e;c<l;c++){let d=r.generate(),f=d.data,u=d.maxValue;for(let n=0,h=f.length;n<h;n++){let g=f[n]/u;i[n*s+c]=g}}this.needsUpdate=!0}};var lo=`

	struct PhysicalCamera {

		float focusDistance;
		float anamorphicRatio;
		float bokehSize;
		int apertureBlades;
		float apertureRotation;

	};

`;var uo=`

	struct EquirectHdrInfo {

		sampler2D marginalWeights;
		sampler2D conditionalWeights;
		sampler2D map;

		float totalSum;

	};

`;var fo=`

	#define RECT_AREA_LIGHT_TYPE 0
	#define CIRC_AREA_LIGHT_TYPE 1
	#define SPOT_LIGHT_TYPE 2
	#define DIR_LIGHT_TYPE 3
	#define POINT_LIGHT_TYPE 4

	struct LightsInfo {

		sampler2D tex;
		uint count;

	};

	struct Light {

		vec3 position;
		int type;

		vec3 color;
		float intensity;

		vec3 u;
		vec3 v;
		float area;

		// spot light fields
		float radius;
		float near;
		float decay;
		float distance;
		float coneCos;
		float penumbraCos;
		int iesProfile;

	};

	Light readLightInfo( sampler2D tex, uint index ) {

		uint i = index * 6u;

		vec4 s0 = texelFetch1D( tex, i + 0u );
		vec4 s1 = texelFetch1D( tex, i + 1u );
		vec4 s2 = texelFetch1D( tex, i + 2u );
		vec4 s3 = texelFetch1D( tex, i + 3u );

		Light l;
		l.position = s0.rgb;
		l.type = int( round( s0.a ) );

		l.color = s1.rgb;
		l.intensity = s1.a;

		l.u = s2.rgb;
		l.v = s3.rgb;
		l.area = s3.a;

		if ( l.type == SPOT_LIGHT_TYPE || l.type == POINT_LIGHT_TYPE ) {

			vec4 s4 = texelFetch1D( tex, i + 4u );
			vec4 s5 = texelFetch1D( tex, i + 5u );
			l.radius = s4.r;
			l.decay = s4.g;
			l.distance = s4.b;
			l.coneCos = s4.a;

			l.penumbraCos = s5.r;
			l.iesProfile = int( round( s5.g ) );

		} else {

			l.radius = 0.0;
			l.decay = 0.0;
			l.distance = 0.0;

			l.coneCos = 0.0;
			l.penumbraCos = 0.0;
			l.iesProfile = - 1;

		}

		return l;

	}

`;var mo=`

	struct Material {

		vec3 color;
		int map;

		float metalness;
		int metalnessMap;

		float roughness;
		int roughnessMap;

		float ior;
		float transmission;
		int transmissionMap;

		float emissiveIntensity;
		vec3 emissive;
		int emissiveMap;

		int normalMap;
		vec2 normalScale;

		float clearcoat;
		int clearcoatMap;
		int clearcoatNormalMap;
		vec2 clearcoatNormalScale;
		float clearcoatRoughness;
		int clearcoatRoughnessMap;

		int iridescenceMap;
		int iridescenceThicknessMap;
		float iridescence;
		float iridescenceIor;
		float iridescenceThicknessMinimum;
		float iridescenceThicknessMaximum;

		vec3 specularColor;
		int specularColorMap;

		float specularIntensity;
		int specularIntensityMap;
		bool thinFilm;

		vec3 attenuationColor;
		float attenuationDistance;

		int alphaMap;

		bool castShadow;
		float opacity;
		float alphaTest;

		float side;
		bool matte;

		float sheen;
		vec3 sheenColor;
		int sheenColorMap;
		float sheenRoughness;
		int sheenRoughnessMap;

		bool vertexColors;
		bool flatShading;
		bool transparent;
		bool fogVolume;

		mat3 mapTransform;
		mat3 metalnessMapTransform;
		mat3 roughnessMapTransform;
		mat3 transmissionMapTransform;
		mat3 emissiveMapTransform;
		mat3 normalMapTransform;
		mat3 clearcoatMapTransform;
		mat3 clearcoatNormalMapTransform;
		mat3 clearcoatRoughnessMapTransform;
		mat3 sheenColorMapTransform;
		mat3 sheenRoughnessMapTransform;
		mat3 iridescenceMapTransform;
		mat3 iridescenceThicknessMapTransform;
		mat3 specularColorMapTransform;
		mat3 specularIntensityMapTransform;

	};

	mat3 readTextureTransform( sampler2D tex, uint index ) {

		mat3 textureTransform;

		vec4 row1 = texelFetch1D( tex, index );
		vec4 row2 = texelFetch1D( tex, index + 1u );

		textureTransform[0] = vec3(row1.r, row2.r, 0.0);
		textureTransform[1] = vec3(row1.g, row2.g, 0.0);
		textureTransform[2] = vec3(row1.b, row2.b, 1.0);

		return textureTransform;

	}

	Material readMaterialInfo( sampler2D tex, uint index ) {

		uint i = index * 45u;

		vec4 s0 = texelFetch1D( tex, i + 0u );
		vec4 s1 = texelFetch1D( tex, i + 1u );
		vec4 s2 = texelFetch1D( tex, i + 2u );
		vec4 s3 = texelFetch1D( tex, i + 3u );
		vec4 s4 = texelFetch1D( tex, i + 4u );
		vec4 s5 = texelFetch1D( tex, i + 5u );
		vec4 s6 = texelFetch1D( tex, i + 6u );
		vec4 s7 = texelFetch1D( tex, i + 7u );
		vec4 s8 = texelFetch1D( tex, i + 8u );
		vec4 s9 = texelFetch1D( tex, i + 9u );
		vec4 s10 = texelFetch1D( tex, i + 10u );
		vec4 s11 = texelFetch1D( tex, i + 11u );
		vec4 s12 = texelFetch1D( tex, i + 12u );
		vec4 s13 = texelFetch1D( tex, i + 13u );
		vec4 s14 = texelFetch1D( tex, i + 14u );

		Material m;
		m.color = s0.rgb;
		m.map = int( round( s0.a ) );

		m.metalness = s1.r;
		m.metalnessMap = int( round( s1.g ) );
		m.roughness = s1.b;
		m.roughnessMap = int( round( s1.a ) );

		m.ior = s2.r;
		m.transmission = s2.g;
		m.transmissionMap = int( round( s2.b ) );
		m.emissiveIntensity = s2.a;

		m.emissive = s3.rgb;
		m.emissiveMap = int( round( s3.a ) );

		m.normalMap = int( round( s4.r ) );
		m.normalScale = s4.gb;

		m.clearcoat = s4.a;
		m.clearcoatMap = int( round( s5.r ) );
		m.clearcoatRoughness = s5.g;
		m.clearcoatRoughnessMap = int( round( s5.b ) );
		m.clearcoatNormalMap = int( round( s5.a ) );
		m.clearcoatNormalScale = s6.rg;

		m.sheen = s6.a;
		m.sheenColor = s7.rgb;
		m.sheenColorMap = int( round( s7.a ) );
		m.sheenRoughness = s8.r;
		m.sheenRoughnessMap = int( round( s8.g ) );

		m.iridescenceMap = int( round( s8.b ) );
		m.iridescenceThicknessMap = int( round( s8.a ) );
		m.iridescence = s9.r;
		m.iridescenceIor = s9.g;
		m.iridescenceThicknessMinimum = s9.b;
		m.iridescenceThicknessMaximum = s9.a;

		m.specularColor = s10.rgb;
		m.specularColorMap = int( round( s10.a ) );

		m.specularIntensity = s11.r;
		m.specularIntensityMap = int( round( s11.g ) );
		m.thinFilm = bool( s11.b );

		m.attenuationColor = s12.rgb;
		m.attenuationDistance = s12.a;

		m.alphaMap = int( round( s13.r ) );

		m.opacity = s13.g;
		m.alphaTest = s13.b;
		m.side = s13.a;

		m.matte = bool( s14.r );
		m.castShadow = bool( s14.g );
		m.vertexColors = bool( int( s14.b ) & 1 );
		m.flatShading = bool( int( s14.b ) & 2 );
		m.fogVolume = bool( int( s14.b ) & 4 );
		m.transparent = bool( s14.a );

		uint firstTextureTransformIdx = i + 15u;

		// mat3( 1.0 ) is an identity matrix
		m.mapTransform = m.map == - 1 ? mat3( 1.0 ) : readTextureTransform( tex, firstTextureTransformIdx );
		m.metalnessMapTransform = m.metalnessMap == - 1 ? mat3( 1.0 ) : readTextureTransform( tex, firstTextureTransformIdx + 2u );
		m.roughnessMapTransform = m.roughnessMap == - 1 ? mat3( 1.0 ) : readTextureTransform( tex, firstTextureTransformIdx + 4u );
		m.transmissionMapTransform = m.transmissionMap == - 1 ? mat3( 1.0 ) : readTextureTransform( tex, firstTextureTransformIdx + 6u );
		m.emissiveMapTransform = m.emissiveMap == - 1 ? mat3( 1.0 ) : readTextureTransform( tex, firstTextureTransformIdx + 8u );
		m.normalMapTransform = m.normalMap == - 1 ? mat3( 1.0 ) : readTextureTransform( tex, firstTextureTransformIdx + 10u );
		m.clearcoatMapTransform = m.clearcoatMap == - 1 ? mat3( 1.0 ) : readTextureTransform( tex, firstTextureTransformIdx + 12u );
		m.clearcoatNormalMapTransform = m.clearcoatNormalMap == - 1 ? mat3( 1.0 ) : readTextureTransform( tex, firstTextureTransformIdx + 14u );
		m.clearcoatRoughnessMapTransform = m.clearcoatRoughnessMap == - 1 ? mat3( 1.0 ) : readTextureTransform( tex, firstTextureTransformIdx + 16u );
		m.sheenColorMapTransform = m.sheenColorMap == - 1 ? mat3( 1.0 ) : readTextureTransform( tex, firstTextureTransformIdx + 18u );
		m.sheenRoughnessMapTransform = m.sheenRoughnessMap == - 1 ? mat3( 1.0 ) : readTextureTransform( tex, firstTextureTransformIdx + 20u );
		m.iridescenceMapTransform = m.iridescenceMap == - 1 ? mat3( 1.0 ) : readTextureTransform( tex, firstTextureTransformIdx + 22u );
		m.iridescenceThicknessMapTransform = m.iridescenceThicknessMap == - 1 ? mat3( 1.0 ) : readTextureTransform( tex, firstTextureTransformIdx + 24u );
		m.specularColorMapTransform = m.specularColorMap == - 1 ? mat3( 1.0 ) : readTextureTransform( tex, firstTextureTransformIdx + 26u );
		m.specularIntensityMapTransform = m.specularIntensityMap == - 1 ? mat3( 1.0 ) : readTextureTransform( tex, firstTextureTransformIdx + 28u );

		return m;

	}

`;var ho=`

	struct SurfaceRecord {

		// surface type
		bool volumeParticle;

		// geometry
		vec3 faceNormal;
		bool frontFace;
		vec3 normal;
		mat3 normalBasis;
		mat3 normalInvBasis;

		// cached properties
		float eta;
		float f0;

		// material
		float roughness;
		float filteredRoughness;
		float metalness;
		vec3 color;
		vec3 emission;

		// transmission
		float ior;
		float transmission;
		bool thinFilm;
		vec3 attenuationColor;
		float attenuationDistance;

		// clearcoat
		vec3 clearcoatNormal;
		mat3 clearcoatBasis;
		mat3 clearcoatInvBasis;
		float clearcoat;
		float clearcoatRoughness;
		float filteredClearcoatRoughness;

		// sheen
		float sheen;
		vec3 sheenColor;
		float sheenRoughness;

		// iridescence
		float iridescence;
		float iridescenceIor;
		float iridescenceThickness;

		// specular
		vec3 specularColor;
		float specularIntensity;
	};

	struct ScatterRecord {
		float specularPdf;
		float pdf;
		vec3 direction;
		vec3 color;
	};

`;var po=`

	// samples the the given environment map in the given direction
	vec3 sampleEquirectColor( sampler2D envMap, vec3 direction ) {

		return texture2D( envMap, equirectDirectionToUv( direction ) ).rgb;

	}

	// gets the pdf of the given direction to sample
	float equirectDirectionPdf( vec3 direction ) {

		vec2 uv = equirectDirectionToUv( direction );
		float theta = uv.y * PI;
		float sinTheta = sin( theta );
		if ( sinTheta == 0.0 ) {

			return 0.0;

		}

		return 1.0 / ( 2.0 * PI * PI * sinTheta );

	}

	// samples the color given env map with CDF and returns the pdf of the direction
	float sampleEquirect( vec3 direction, inout vec3 color ) {

		float totalSum = envMapInfo.totalSum;
		if ( totalSum == 0.0 ) {

			color = vec3( 0.0 );
			return 1.0;

		}

		vec2 uv = equirectDirectionToUv( direction );
		color = texture2D( envMapInfo.map, uv ).rgb;

		float lum = luminance( color );
		ivec2 resolution = textureSize( envMapInfo.map, 0 );
		float pdf = lum / totalSum;

		return float( resolution.x * resolution.y ) * pdf * equirectDirectionPdf( direction );

	}

	// samples a direction of the envmap with color and retrieves pdf
	float sampleEquirectProbability( vec2 r, inout vec3 color, inout vec3 direction ) {

		// sample env map cdf
		float v = texture2D( envMapInfo.marginalWeights, vec2( r.x, 0.0 ) ).x;
		float u = texture2D( envMapInfo.conditionalWeights, vec2( r.y, v ) ).x;
		vec2 uv = vec2( u, v );

		vec3 derivedDirection = equirectUvToDirection( uv );
		direction = derivedDirection;
		color = texture2D( envMapInfo.map, uv ).rgb;

		float totalSum = envMapInfo.totalSum;
		float lum = luminance( color );
		ivec2 resolution = textureSize( envMapInfo.map, 0 );
		float pdf = lum / totalSum;

		return float( resolution.x * resolution.y ) * pdf * equirectDirectionPdf( direction );

	}
`;var go=`

	float getSpotAttenuation( const in float coneCosine, const in float penumbraCosine, const in float angleCosine ) {

		return smoothstep( coneCosine, penumbraCosine, angleCosine );

	}

	float getDistanceAttenuation( const in float lightDistance, const in float cutoffDistance, const in float decayExponent ) {

		// based upon Frostbite 3 Moving to Physically-based Rendering
		// page 32, equation 26: E[window1]
		float distanceFalloff = 1.0 / max( pow( lightDistance, decayExponent ), EPSILON );

		if ( cutoffDistance > 0.0 ) {

			distanceFalloff *= pow2( saturate( 1.0 - pow4( lightDistance / cutoffDistance ) ) );

		}

		return distanceFalloff;

	}

	float getPhotometricAttenuation( sampler2DArray iesProfiles, int iesProfile, vec3 posToLight, vec3 lightDir, vec3 u, vec3 v ) {

		float cosTheta = dot( posToLight, lightDir );
		float angle = acos( cosTheta ) / PI;

		return texture2D( iesProfiles, vec3( angle, 0.0, iesProfile ) ).r;

	}

	struct LightRecord {

		float dist;
		vec3 direction;
		float pdf;
		vec3 emission;
		int type;

	};

	bool intersectLightAtIndex( sampler2D lights, vec3 rayOrigin, vec3 rayDirection, uint l, inout LightRecord lightRec ) {

		bool didHit = false;
		Light light = readLightInfo( lights, l );

		vec3 u = light.u;
		vec3 v = light.v;

		// check for backface
		vec3 normal = normalize( cross( u, v ) );
		if ( dot( normal, rayDirection ) > 0.0 ) {

			u *= 1.0 / dot( u, u );
			v *= 1.0 / dot( v, v );

			float dist;

			// MIS / light intersection is not supported for punctual lights.
			if(
				( light.type == RECT_AREA_LIGHT_TYPE && intersectsRectangle( light.position, normal, u, v, rayOrigin, rayDirection, dist ) ) ||
				( light.type == CIRC_AREA_LIGHT_TYPE && intersectsCircle( light.position, normal, u, v, rayOrigin, rayDirection, dist ) )
			) {

				float cosTheta = dot( rayDirection, normal );
				didHit = true;
				lightRec.dist = dist;
				lightRec.pdf = ( dist * dist ) / ( light.area * cosTheta );
				lightRec.emission = light.color * light.intensity;
				lightRec.direction = rayDirection;
				lightRec.type = light.type;

			}

		}

		return didHit;

	}

	LightRecord randomAreaLightSample( Light light, vec3 rayOrigin, vec2 ruv ) {

		vec3 randomPos;
		if( light.type == RECT_AREA_LIGHT_TYPE ) {

			// rectangular area light
			randomPos = light.position + light.u * ( ruv.x - 0.5 ) + light.v * ( ruv.y - 0.5 );

		} else if( light.type == CIRC_AREA_LIGHT_TYPE ) {

			// circular area light
			float r = 0.5 * sqrt( ruv.x );
			float theta = ruv.y * 2.0 * PI;
			float x = r * cos( theta );
			float y = r * sin( theta );

			randomPos = light.position + light.u * x + light.v * y;

		}

		vec3 toLight = randomPos - rayOrigin;
		float lightDistSq = dot( toLight, toLight );
		float dist = sqrt( lightDistSq );
		vec3 direction = toLight / dist;
		vec3 lightNormal = normalize( cross( light.u, light.v ) );

		LightRecord lightRec;
		lightRec.type = light.type;
		lightRec.emission = light.color * light.intensity;
		lightRec.dist = dist;
		lightRec.direction = direction;

		// TODO: the denominator is potentially zero
		lightRec.pdf = lightDistSq / ( light.area * dot( direction, lightNormal ) );

		return lightRec;

	}

	LightRecord randomSpotLightSample( Light light, sampler2DArray iesProfiles, vec3 rayOrigin, vec2 ruv ) {

		float radius = light.radius * sqrt( ruv.x );
		float theta = ruv.y * 2.0 * PI;
		float x = radius * cos( theta );
		float y = radius * sin( theta );

		vec3 u = light.u;
		vec3 v = light.v;
		vec3 normal = normalize( cross( u, v ) );

		float angle = acos( light.coneCos );
		float angleTan = tan( angle );
		float startDistance = light.radius / max( angleTan, EPSILON );

		vec3 randomPos = light.position - normal * startDistance + u * x + v * y;
		vec3 toLight = randomPos - rayOrigin;
		float lightDistSq = dot( toLight, toLight );
		float dist = sqrt( lightDistSq );

		vec3 direction = toLight / max( dist, EPSILON );
		float cosTheta = dot( direction, normal );

		float spotAttenuation = light.iesProfile != - 1 ?
			getPhotometricAttenuation( iesProfiles, light.iesProfile, direction, normal, u, v ) :
			getSpotAttenuation( light.coneCos, light.penumbraCos, cosTheta );

		float distanceAttenuation = getDistanceAttenuation( dist, light.distance, light.decay );
		LightRecord lightRec;
		lightRec.type = light.type;
		lightRec.dist = dist;
		lightRec.direction = direction;
		lightRec.emission = light.color * light.intensity * distanceAttenuation * spotAttenuation;
		lightRec.pdf = 1.0;

		return lightRec;

	}

	LightRecord randomLightSample( sampler2D lights, sampler2DArray iesProfiles, uint lightCount, vec3 rayOrigin, vec3 ruv ) {

		LightRecord result;

		// pick a random light
		uint l = uint( ruv.x * float( lightCount ) );
		Light light = readLightInfo( lights, l );

		if ( light.type == SPOT_LIGHT_TYPE ) {

			result = randomSpotLightSample( light, iesProfiles, rayOrigin, ruv.yz );

		} else if ( light.type == POINT_LIGHT_TYPE ) {

			vec3 lightRay = light.u - rayOrigin;
			float lightDist = length( lightRay );
			float cutoffDistance = light.distance;
			float distanceFalloff = 1.0 / max( pow( lightDist, light.decay ), 0.01 );
			if ( cutoffDistance > 0.0 ) {

				distanceFalloff *= pow2( saturate( 1.0 - pow4( lightDist / cutoffDistance ) ) );

			}

			LightRecord rec;
			rec.direction = normalize( lightRay );
			rec.dist = length( lightRay );
			rec.pdf = 1.0;
			rec.emission = light.color * light.intensity * distanceFalloff;
			rec.type = light.type;
			result = rec;

		} else if ( light.type == DIR_LIGHT_TYPE ) {

			LightRecord rec;
			rec.dist = 1e10;
			rec.direction = light.u;
			rec.pdf = 1.0;
			rec.emission = light.color * light.intensity;
			rec.type = light.type;

			result = rec;

		} else {

			// sample the light
			result = randomAreaLightSample( light, rayOrigin, ruv.yz );

		}

		return result;

	}

`;var vo=`

	vec3 sampleHemisphere( vec3 n, vec2 uv ) {

		float sign = n.z == 0.0 ? 1.0 : sign( n.z );
		float a = - 1.0 / ( sign + n.z );
		float b = n.x * n.y * a;
		vec3 b1 = vec3( 1.0 + sign * n.x * n.x * a, sign * b, - sign * n.x );
		vec3 b2 = vec3( b, sign + n.y * n.y * a, - n.y );

		float r = sqrt( uv.x );
		float theta = 2.0 * PI * uv.y;
		float x = r * cos( theta );
		float y = r * sin( theta );
		return x * b1 + y * b2 + sqrt( 1.0 - uv.x ) * n;

	}

	vec2 sampleTriangle( vec2 a, vec2 b, vec2 c, vec2 r ) {

		// get the edges of the triangle and the diagonal across the
		// center of the parallelogram
		vec2 e1 = a - b;
		vec2 e2 = c - b;
		vec2 diag = normalize( e1 + e2 );

		// pick the point in the parallelogram
		if ( r.x + r.y > 1.0 ) {

			r = vec2( 1.0 ) - r;

		}

		return e1 * r.x + e2 * r.y;

	}

	vec2 sampleCircle( vec2 uv ) {

		float angle = 2.0 * PI * uv.x;
		float radius = sqrt( uv.y );
		return vec2( cos( angle ), sin( angle ) ) * radius;

	}

	vec3 sampleSphere( vec2 uv ) {

		float u = ( uv.x - 0.5 ) * 2.0;
		float t = uv.y * PI * 2.0;
		float f = sqrt( 1.0 - u * u );

		return vec3( f * cos( t ), f * sin( t ), u );

	}

	vec2 sampleRegularPolygon( int sides, vec3 uvw ) {

		sides = max( sides, 3 );

		vec3 r = uvw;
		float anglePerSegment = 2.0 * PI / float( sides );
		float segment = floor( float( sides ) * r.x );

		float angle1 = anglePerSegment * segment;
		float angle2 = angle1 + anglePerSegment;
		vec2 a = vec2( sin( angle1 ), cos( angle1 ) );
		vec2 b = vec2( 0.0, 0.0 );
		vec2 c = vec2( sin( angle2 ), cos( angle2 ) );

		return sampleTriangle( a, b, c, r.yz );

	}

	// samples an aperture shape with the given number of sides. 0 means circle
	vec2 sampleAperture( int blades, vec3 uvw ) {

		return blades == 0 ?
			sampleCircle( uvw.xy ) :
			sampleRegularPolygon( blades, uvw );

	}


`;var xo=`

	bool totalInternalReflection( float cosTheta, float eta ) {

		float sinTheta = sqrt( 1.0 - cosTheta * cosTheta );
		return eta * sinTheta > 1.0;

	}

	float schlickFresnel( float cosine, float f0 ) {

		return f0 + ( 1.0 - f0 ) * pow( 1.0 - cosine, 5.0 );

	}

	vec3 schlickFresnel( float cosine, vec3 f0 ) {

		return f0 + ( 1.0 - f0 ) * pow( 1.0 - cosine, 5.0 );

	}

	vec3 schlickFresnel( float cosine, vec3 f0, vec3 f90 ) {

		return f0 + ( f90 - f0 ) * pow( 1.0 - cosine, 5.0 );

	}

	float dielectricFresnel( float cosThetaI, float eta ) {

		float ni = eta;
		float nt = 1.0;

		// Check for total internal reflection
		float sinThetaISq = 1.0f - cosThetaI * cosThetaI;
		float sinThetaTSq = eta * eta * sinThetaISq;
		if( sinThetaTSq >= 1.0 ) {

			return 1.0;

		}

		float sinThetaT = sqrt( sinThetaTSq );

		float cosThetaT = sqrt( max( 0.0, 1.0f - sinThetaT * sinThetaT ) );
		float rParallel = ( ( nt * cosThetaI ) - ( ni * cosThetaT ) ) / ( ( nt * cosThetaI ) + ( ni * cosThetaT ) );
		float rPerpendicular = ( ( ni * cosThetaI ) - ( nt * cosThetaT ) ) / ( ( ni * cosThetaI ) + ( nt * cosThetaT ) );
		return ( rParallel * rParallel + rPerpendicular * rPerpendicular ) / 2.0;

	}

	float iorRatioToF0( float eta ) {

		return pow( ( 1.0 - eta ) / ( 1.0 + eta ), 2.0 );

	}

	vec3 evaluateFresnel( float cosTheta, float eta, vec3 f0, vec3 f90 ) {

		if ( totalInternalReflection( cosTheta, eta ) ) {

			return f90;

		}

		return schlickFresnel( cosTheta, f0, f90 );

	}

	// TODO: disney fresnel was removed and replaced with this fresnel function to better align with
	// the glTF but is causing blown out pixels. Should be revisited
	// float evaluateFresnelWeight( float cosTheta, float eta, float f0 ) {

	// 	if ( totalInternalReflection( cosTheta, eta ) ) {

	// 		return 1.0;

	// 	}

	// 	return schlickFresnel( cosTheta, f0 );

	// }

	float disneyFresnel( vec3 wo, vec3 wi, vec3 wh, float f0, float eta, float metalness ) {

		float dotHV = dot( wo, wh );
		if ( totalInternalReflection( dotHV, eta ) ) {

			return 1.0;

		}

		float dotHL = dot( wi, wh );
		float dielectricFresnel = dielectricFresnel( abs( dotHV ), eta );
		float metallicFresnel = schlickFresnel( dotHL, f0 );

		return mix( dielectricFresnel, metallicFresnel, metalness );

	}

`;var yo=`

	// Fast arccos approximation used to remove banding artifacts caused by numerical errors in acos.
	// This is a cubic Lagrange interpolating polynomial for x = [-1, -1/2, 0, 1/2, 1].
	float acosApprox( float x ) {

		x = clamp( x, -1.0, 1.0 );
		return ( - 0.69813170079773212 * x * x - 0.87266462599716477 ) * x + 1.5707963267948966;

	}

	// An acos with input values bound to the range [-1, 1].
	float acosSafe( float x ) {

		return acos( clamp( x, -1.0, 1.0 ) );

	}

	float saturateCos( float val ) {

		return clamp( val, 0.001, 1.0 );

	}

	float square( float t ) {

		return t * t;

	}

	vec2 square( vec2 t ) {

		return t * t;

	}

	vec3 square( vec3 t ) {

		return t * t;

	}

	vec4 square( vec4 t ) {

		return t * t;

	}

	vec2 rotateVector( vec2 v, float t ) {

		float ac = cos( t );
		float as = sin( t );
		return vec2(
			v.x * ac - v.y * as,
			v.x * as + v.y * ac
		);

	}

	// forms a basis with the normal vector as Z
	mat3 getBasisFromNormal( vec3 normal ) {

		vec3 other;
		if ( abs( normal.x ) > 0.5 ) {

			other = vec3( 0.0, 1.0, 0.0 );

		} else {

			other = vec3( 1.0, 0.0, 0.0 );

		}

		vec3 ortho = normalize( cross( normal, other ) );
		vec3 ortho2 = normalize( cross( normal, ortho ) );
		return mat3( ortho2, ortho, normal );

	}

`;var To=`

	// Finds the point where the ray intersects the plane defined by u and v and checks if this point
	// falls in the bounds of the rectangle on that same plane.
	bool intersectsRectangle( vec3 center, vec3 normal, vec3 u, vec3 v, vec3 rayOrigin, vec3 rayDirection, inout float dist ) {

		float t = dot( center - rayOrigin, normal ) / dot( rayDirection, normal );

		if ( t > EPSILON ) {

			vec3 p = rayOrigin + rayDirection * t;
			vec3 vi = p - center;

			// check if p falls inside the rectangle
			float a1 = dot( u, vi );
			if ( abs( a1 ) <= 0.5 ) {

				float a2 = dot( v, vi );
				if ( abs( a2 ) <= 0.5 ) {

					dist = t;
					return true;

				}

			}

		}

		return false;

	}

	// Finds the point where the ray intersects the plane defined by u and v and checks if this point
	// falls in the bounds of the circle on that same plane. See above URL for a description of the plane intersection algorithm.
	bool intersectsCircle( vec3 position, vec3 normal, vec3 u, vec3 v, vec3 rayOrigin, vec3 rayDirection, inout float dist ) {

		float t = dot( position - rayOrigin, normal ) / dot( rayDirection, normal );

		if ( t > EPSILON ) {

			vec3 hit = rayOrigin + rayDirection * t;
			vec3 vi = hit - position;

			float a1 = dot( u, vi );
			float a2 = dot( v, vi );

			if( length( vec2( a1, a2 ) ) <= 0.5 ) {

				dist = t;
				return true;

			}

		}

		return false;

	}

`;var bo=`

	// add texel fetch functions for texture arrays
	vec4 texelFetch1D( sampler2DArray tex, int layer, uint index ) {

		uint width = uint( textureSize( tex, 0 ).x );
		uvec2 uv;
		uv.x = index % width;
		uv.y = index / width;

		return texelFetch( tex, ivec3( uv, layer ), 0 );

	}

	vec4 textureSampleBarycoord( sampler2DArray tex, int layer, vec3 barycoord, uvec3 faceIndices ) {

		return
			barycoord.x * texelFetch1D( tex, layer, faceIndices.x ) +
			barycoord.y * texelFetch1D( tex, layer, faceIndices.y ) +
			barycoord.z * texelFetch1D( tex, layer, faceIndices.z );

	}

`;var $t=`

	// TODO: possibly this should be renamed something related to material or path tracing logic

	#ifndef RAY_OFFSET
	#define RAY_OFFSET 1e-4
	#endif

	// adjust the hit point by the surface normal by a factor of some offset and the
	// maximum component-wise value of the current point to accommodate floating point
	// error as values increase.
	vec3 stepRayOrigin( vec3 rayOrigin, vec3 rayDirection, vec3 offset, float dist ) {

		vec3 point = rayOrigin + rayDirection * dist;
		vec3 absPoint = abs( point );
		float maxPoint = max( absPoint.x, max( absPoint.y, absPoint.z ) );
		return point + offset * ( maxPoint + 1.0 ) * RAY_OFFSET;

	}

	vec3 transmissionAttenuation( float dist, vec3 attColor, float attDist ) {

		vec3 ot = - log( attColor ) / attDist;
		return exp( - ot * dist );

	}

	vec3 getHalfVector( vec3 wi, vec3 wo, float eta ) {

		// get the half vector - assuming if the light incident vector is on the other side
		// of the that it's transmissive.
		vec3 h;
		if ( wi.z > 0.0 ) {

			h = normalize( wi + wo );

		} else {

			// Scale by the ior ratio to retrieve the appropriate half vector
			// From Section 2.2 on computing the transmission half vector:
			h = normalize( wi + wo * eta );

		}

		h *= sign( h.z );
		return h;

	}

	vec3 getHalfVector( vec3 a, vec3 b ) {

		return normalize( a + b );

	}

	// The discrepancy between interpolated surface normal and geometry normal can cause issues when a ray
	// is cast that is on the top side of the geometry normal plane but below the surface normal plane. If
	// we find a ray like that we ignore it to avoid artifacts.
	// This function returns if the direction is on the same side of both planes.
	bool isDirectionValid( vec3 direction, vec3 surfaceNormal, vec3 geometryNormal ) {

		bool aboveSurfaceNormal = dot( direction, surfaceNormal ) > 0.0;
		bool aboveGeometryNormal = dot( direction, geometryNormal ) > 0.0;
		return aboveSurfaceNormal == aboveGeometryNormal;

	}

	// ray sampling x and z are swapped to align with expected background view
	vec2 equirectDirectionToUv( vec3 direction ) {

		// from Spherical.setFromCartesianCoords
		vec2 uv = vec2( atan( direction.z, direction.x ), acos( direction.y ) );
		uv /= vec2( 2.0 * PI, PI );

		// apply adjustments to get values in range [0, 1] and y right side up
		uv.x += 0.5;
		uv.y = 1.0 - uv.y;
		return uv;

	}

	vec3 equirectUvToDirection( vec2 uv ) {

		// undo above adjustments
		uv.x -= 0.5;
		uv.y = 1.0 - uv.y;

		// from Vector3.setFromSphericalCoords
		float theta = uv.x * 2.0 * PI;
		float phi = uv.y * PI;

		float sinPhi = sin( phi );

		return vec3( sinPhi * cos( theta ), cos( phi ), sinPhi * sin( theta ) );

	}

	// power heuristic for multiple importance sampling
	float misHeuristic( float a, float b ) {

		float aa = a * a;
		float bb = b * b;
		return aa / ( aa + bb );

	}

	// tentFilter from Peter Shirley's 'Realistic Ray Tracing (2nd Edition)' book, pg. 60
	// erichlof/THREE.js-PathTracing-Renderer/
	float tentFilter( float x ) {

		return x < 0.5 ? sqrt( 2.0 * x ) - 1.0 : 1.0 - sqrt( 2.0 - ( 2.0 * x ) );

	}
`;var Ei=`

	uvec4 WHITE_NOISE_SEED;

	void rng_initialize( vec2 p, int frame ) {

		// white noise seed
		WHITE_NOISE_SEED = uvec4( p, uint( frame ), uint( p.x ) + uint( p.y ) );

	}

	void pcg4d( inout uvec4 v ) {

		v = v * 1664525u + 1013904223u;
		v.x += v.y * v.w;
		v.y += v.z * v.x;
		v.z += v.x * v.y;
		v.w += v.y * v.z;
		v = v ^ ( v >> 16u );
		v.x += v.y*v.w;
		v.y += v.z*v.x;
		v.z += v.x*v.y;
		v.w += v.y*v.z;

	}

	// returns [ 0, 1 ]
	float pcgRand() {

		pcg4d( WHITE_NOISE_SEED );
		return float( WHITE_NOISE_SEED.x ) / float( 0xffffffffu );

	}

	vec2 pcgRand2() {

		pcg4d( WHITE_NOISE_SEED );
		return vec2( WHITE_NOISE_SEED.xy ) / float(0xffffffffu);

	}

	vec3 pcgRand3() {

		pcg4d( WHITE_NOISE_SEED );
		return vec3( WHITE_NOISE_SEED.xyz ) / float( 0xffffffffu );

	}

	vec4 pcgRand4() {

		pcg4d( WHITE_NOISE_SEED );
		return vec4( WHITE_NOISE_SEED ) / float( 0xffffffffu );

	}
`;var wo=`

	uniform sampler2D stratifiedTexture;
	uniform sampler2D stratifiedOffsetTexture;

	uint sobolPixelIndex = 0u;
	uint sobolPathIndex = 0u;
	uint sobolBounceIndex = 0u;
	vec4 pixelSeed = vec4( 0 );

	vec4 rand4( int v ) {

		ivec2 uv = ivec2( v, sobolBounceIndex );
		vec4 stratifiedSample = texelFetch( stratifiedTexture, uv, 0 );
		return fract( stratifiedSample + pixelSeed.r ); // blue noise + stratified samples

	}

	vec3 rand3( int v ) {

		return rand4( v ).xyz;

	}

	vec2 rand2( int v ) {

		return rand4( v ).xy;

	}

	float rand( int v ) {

		return rand4( v ).x;

	}

	void rng_initialize( vec2 screenCoord, int frame ) {

		// tile the small noise texture across the entire screen
		ivec2 noiseSize = ivec2( textureSize( stratifiedOffsetTexture, 0 ) );
		ivec2 pixel = ivec2( screenCoord.xy ) % noiseSize;
		vec2 pixelWidth = 1.0 / vec2( noiseSize );
		vec2 uv = vec2( pixel ) * pixelWidth + pixelWidth * 0.5;

		// note that using "texelFetch" here seems to break Android for some reason
		pixelSeed = texture( stratifiedOffsetTexture, uv );

	}

`;var So=`

	// diffuse
	float diffuseEval( vec3 wo, vec3 wi, vec3 wh, SurfaceRecord surf, inout vec3 color ) {

		float fl = schlickFresnel( wi.z, 0.0 );
		float fv = schlickFresnel( wo.z, 0.0 );

		float metalFactor = ( 1.0 - surf.metalness );
		float transFactor = ( 1.0 - surf.transmission );
		float rr = 0.5 + 2.0 * surf.roughness * fl * fl;
		float retro = rr * ( fl + fv + fl * fv * ( rr - 1.0f ) );
		float lambert = ( 1.0f - 0.5f * fl ) * ( 1.0f - 0.5f * fv );

		// TODO: subsurface approx?

		// float F = evaluateFresnelWeight( dot( wo, wh ), surf.eta, surf.f0 );
		float F = disneyFresnel( wo, wi, wh, surf.f0, surf.eta, surf.metalness );
		color = ( 1.0 - F ) * transFactor * metalFactor * wi.z * surf.color * ( retro + lambert ) / PI;

		return wi.z / PI;

	}

	vec3 diffuseDirection( vec3 wo, SurfaceRecord surf ) {

		vec3 lightDirection = sampleSphere( rand2( 11 ) );
		lightDirection.z += 1.0;
		lightDirection = normalize( lightDirection );

		return lightDirection;

	}

	// specular
	float specularEval( vec3 wo, vec3 wi, vec3 wh, SurfaceRecord surf, inout vec3 color ) {

		// if roughness is set to 0 then D === NaN which results in black pixels
		float metalness = surf.metalness;
		float roughness = surf.filteredRoughness;

		float eta = surf.eta;
		float f0 = surf.f0;

		vec3 f0Color = mix( f0 * surf.specularColor * surf.specularIntensity, surf.color, surf.metalness );
		vec3 f90Color = vec3( mix( surf.specularIntensity, 1.0, surf.metalness ) );
		vec3 F = evaluateFresnel( dot( wo, wh ), eta, f0Color, f90Color );

		vec3 iridescenceF = evalIridescence( 1.0, surf.iridescenceIor, dot( wi, wh ), surf.iridescenceThickness, f0Color );
		F = mix( F, iridescenceF,  surf.iridescence );

		// PDF
		float incidentTheta = acos( wo.z );
		float G = ggxShadowMaskG2( wi, wo, roughness );
		float D = ggxDistribution( wh, roughness );
		float G1 = ggxShadowMaskG1( incidentTheta, roughness );
		float ggxPdf = D * G1 * max( 0.0, abs( dot( wo, wh ) ) ) / abs ( wo.z );

		color = wi.z * F * G * D / ( 4.0 * abs( wi.z * wo.z ) );
		return ggxPdf / ( 4.0 * dot( wo, wh ) );

	}

	vec3 specularDirection( vec3 wo, SurfaceRecord surf ) {

		// sample ggx vndf distribution which gives a new normal
		float roughness = surf.filteredRoughness;
		vec3 halfVector = ggxDirection(
			wo,
			vec2( roughness ),
			rand2( 12 )
		);

		// apply to new ray by reflecting off the new normal
		return - reflect( wo, halfVector );

	}


	// transmission
	/*
	float transmissionEval( vec3 wo, vec3 wi, vec3 wh, SurfaceRecord surf, inout vec3 color ) {


		float filteredRoughness = surf.filteredRoughness;
		float eta = surf.eta;
		bool frontFace = surf.frontFace;
		bool thinFilm = surf.thinFilm;

		color = surf.transmission * surf.color;

		float denom = pow( eta * dot( wi, wh ) + dot( wo, wh ), 2.0 );
		return ggxPDF( wo, wh, filteredRoughness ) / denom;

	}

	vec3 transmissionDirection( vec3 wo, SurfaceRecord surf ) {

		float filteredRoughness = surf.filteredRoughness;
		float eta = surf.eta;
		bool frontFace = surf.frontFace;

		// sample ggx vndf distribution which gives a new normal
		vec3 halfVector = ggxDirection(
			wo,
			vec2( filteredRoughness ),
			rand2( 13 )
		);

		vec3 lightDirection = refract( normalize( - wo ), halfVector, eta );
		if ( surf.thinFilm ) {

			lightDirection = - refract( normalize( - lightDirection ), - vec3( 0.0, 0.0, 1.0 ), 1.0 / eta );

		}

		return normalize( lightDirection );

	}
	*/

	// TODO: This is just using a basic cosine-weighted specular distribution with an
	// incorrect PDF value at the moment. Update it to correctly use a GGX distribution
	float transmissionEval( vec3 wo, vec3 wi, vec3 wh, SurfaceRecord surf, inout vec3 color ) {

		color = surf.transmission * surf.color;

		// PDF
		// float F = evaluateFresnelWeight( dot( wo, wh ), surf.eta, surf.f0 );
		// float F = disneyFresnel( wo, wi, wh, surf.f0, surf.eta, surf.metalness );
		// if ( F >= 1.0 ) {

		// 	return 0.0;

		// }

		// return 1.0 / ( 1.0 - F );

		// reverted to previous to transmission. The above was causing black pixels
		float eta = surf.eta;
		float f0 = surf.f0;
		float cosTheta = min( wo.z, 1.0 );
		float sinTheta = sqrt( 1.0 - cosTheta * cosTheta );
		float reflectance = schlickFresnel( cosTheta, f0 );
		bool cannotRefract = eta * sinTheta > 1.0;
		if ( cannotRefract ) {

			return 0.0;

		}

		return 1.0 / ( 1.0 - reflectance );

	}

	vec3 transmissionDirection( vec3 wo, SurfaceRecord surf ) {

		float roughness = surf.filteredRoughness;
		float eta = surf.eta;
		vec3 halfVector = normalize( vec3( 0.0, 0.0, 1.0 ) + sampleSphere( rand2( 13 ) ) * roughness );
		vec3 lightDirection = refract( normalize( - wo ), halfVector, eta );

		if ( surf.thinFilm ) {

			lightDirection = - refract( normalize( - lightDirection ), - vec3( 0.0, 0.0, 1.0 ), 1.0 / eta );

		}
		return normalize( lightDirection );

	}

	// clearcoat
	float clearcoatEval( vec3 wo, vec3 wi, vec3 wh, SurfaceRecord surf, inout vec3 color ) {

		float ior = 1.5;
		float f0 = iorRatioToF0( ior );
		bool frontFace = surf.frontFace;
		float roughness = surf.filteredClearcoatRoughness;

		float eta = frontFace ? 1.0 / ior : ior;
		float G = ggxShadowMaskG2( wi, wo, roughness );
		float D = ggxDistribution( wh, roughness );
		float F = schlickFresnel( dot( wi, wh ), f0 );

		float fClearcoat = F * D * G / ( 4.0 * abs( wi.z * wo.z ) );
		color = color * ( 1.0 - surf.clearcoat * F ) + fClearcoat * surf.clearcoat * wi.z;

		// PDF
		return ggxPDF( wo, wh, roughness ) / ( 4.0 * dot( wi, wh ) );

	}

	vec3 clearcoatDirection( vec3 wo, SurfaceRecord surf ) {

		// sample ggx vndf distribution which gives a new normal
		float roughness = surf.filteredClearcoatRoughness;
		vec3 halfVector = ggxDirection(
			wo,
			vec2( roughness ),
			rand2( 14 )
		);

		// apply to new ray by reflecting off the new normal
		return - reflect( wo, halfVector );

	}

	// sheen
	vec3 sheenColor( vec3 wo, vec3 wi, vec3 wh, SurfaceRecord surf ) {

		float cosThetaO = saturateCos( wo.z );
		float cosThetaI = saturateCos( wi.z );
		float cosThetaH = wh.z;

		float D = velvetD( cosThetaH, surf.sheenRoughness );
		float G = velvetG( cosThetaO, cosThetaI, surf.sheenRoughness );

		vec3 color = surf.sheenColor;
		color *= D * G / ( 4.0 * abs( cosThetaO * cosThetaI ) );
		color *= wi.z;

		return color;

	}

	// bsdf
	void getLobeWeights(
		vec3 wo, vec3 wi, vec3 wh, vec3 clearcoatWo, SurfaceRecord surf,
		inout float diffuseWeight, inout float specularWeight, inout float transmissionWeight, inout float clearcoatWeight
	) {

		float metalness = surf.metalness;
		float transmission = surf.transmission;
		// float fEstimate = evaluateFresnelWeight( dot( wo, wh ), surf.eta, surf.f0 );
		float fEstimate = disneyFresnel( wo, wi, wh, surf.f0, surf.eta, surf.metalness );

		float transSpecularProb = mix( max( 0.25, fEstimate ), 1.0, metalness );
		float diffSpecularProb = 0.5 + 0.5 * metalness;

		diffuseWeight = ( 1.0 - transmission ) * ( 1.0 - diffSpecularProb );
		specularWeight = transmission * transSpecularProb + ( 1.0 - transmission ) * diffSpecularProb;
		transmissionWeight = transmission * ( 1.0 - transSpecularProb );
		clearcoatWeight = surf.clearcoat * schlickFresnel( clearcoatWo.z, 0.04 );

		float totalWeight = diffuseWeight + specularWeight + transmissionWeight + clearcoatWeight;
		diffuseWeight /= totalWeight;
		specularWeight /= totalWeight;
		transmissionWeight /= totalWeight;
		clearcoatWeight /= totalWeight;
	}

	float bsdfEval(
		vec3 wo, vec3 clearcoatWo, vec3 wi, vec3 clearcoatWi, SurfaceRecord surf,
		float diffuseWeight, float specularWeight, float transmissionWeight, float clearcoatWeight, inout float specularPdf, inout vec3 color
	) {

		float metalness = surf.metalness;
		float transmission = surf.transmission;

		float spdf = 0.0;
		float dpdf = 0.0;
		float tpdf = 0.0;
		float cpdf = 0.0;
		color = vec3( 0.0 );

		vec3 halfVector = getHalfVector( wi, wo, surf.eta );

		// diffuse
		if ( diffuseWeight > 0.0 && wi.z > 0.0 ) {

			dpdf = diffuseEval( wo, wi, halfVector, surf, color );
			color *= 1.0 - surf.transmission;

		}

		// ggx specular
		if ( specularWeight > 0.0 && wi.z > 0.0 ) {

			vec3 outColor;
			spdf = specularEval( wo, wi, getHalfVector( wi, wo ), surf, outColor );
			color += outColor;

		}

		// transmission
		if ( transmissionWeight > 0.0 && wi.z < 0.0 ) {

			tpdf = transmissionEval( wo, wi, halfVector, surf, color );

		}

		// sheen
		color *= mix( 1.0, sheenAlbedoScaling( wo, wi, surf ), surf.sheen );
		color += sheenColor( wo, wi, halfVector, surf ) * surf.sheen;

		// clearcoat
		if ( clearcoatWi.z >= 0.0 && clearcoatWeight > 0.0 ) {

			vec3 clearcoatHalfVector = getHalfVector( clearcoatWo, clearcoatWi );
			cpdf = clearcoatEval( clearcoatWo, clearcoatWi, clearcoatHalfVector, surf, color );

		}

		float pdf =
			dpdf * diffuseWeight
			+ spdf * specularWeight
			+ tpdf * transmissionWeight
			+ cpdf * clearcoatWeight;

		// retrieve specular rays for the shadows flag
		specularPdf = spdf * specularWeight + cpdf * clearcoatWeight;

		return pdf;

	}

	float bsdfResult( vec3 worldWo, vec3 worldWi, SurfaceRecord surf, inout vec3 color ) {

		if ( surf.volumeParticle ) {

			color = surf.color / ( 4.0 * PI );
			return 1.0 / ( 4.0 * PI );

		}

		vec3 wo = normalize( surf.normalInvBasis * worldWo );
		vec3 wi = normalize( surf.normalInvBasis * worldWi );

		vec3 clearcoatWo = normalize( surf.clearcoatInvBasis * worldWo );
		vec3 clearcoatWi = normalize( surf.clearcoatInvBasis * worldWi );

		vec3 wh = getHalfVector( wo, wi, surf.eta );
		float diffuseWeight;
		float specularWeight;
		float transmissionWeight;
		float clearcoatWeight;
		getLobeWeights( wo, wi, wh, clearcoatWo, surf, diffuseWeight, specularWeight, transmissionWeight, clearcoatWeight );

		float specularPdf;
		return bsdfEval( wo, clearcoatWo, wi, clearcoatWi, surf, diffuseWeight, specularWeight, transmissionWeight, clearcoatWeight, specularPdf, color );

	}

	ScatterRecord bsdfSample( vec3 worldWo, SurfaceRecord surf ) {

		if ( surf.volumeParticle ) {

			ScatterRecord sampleRec;
			sampleRec.specularPdf = 0.0;
			sampleRec.pdf = 1.0 / ( 4.0 * PI );
			sampleRec.direction = sampleSphere( rand2( 16 ) );
			sampleRec.color = surf.color / ( 4.0 * PI );
			return sampleRec;

		}

		vec3 wo = normalize( surf.normalInvBasis * worldWo );
		vec3 clearcoatWo = normalize( surf.clearcoatInvBasis * worldWo );
		mat3 normalBasis = surf.normalBasis;
		mat3 invBasis = surf.normalInvBasis;
		mat3 clearcoatNormalBasis = surf.clearcoatBasis;
		mat3 clearcoatInvBasis = surf.clearcoatInvBasis;

		float diffuseWeight;
		float specularWeight;
		float transmissionWeight;
		float clearcoatWeight;
		// using normal and basically-reflected ray since we don't have proper half vector here
		getLobeWeights( wo, wo, vec3( 0, 0, 1 ), clearcoatWo, surf, diffuseWeight, specularWeight, transmissionWeight, clearcoatWeight );

		float pdf[4];
		pdf[0] = diffuseWeight;
		pdf[1] = specularWeight;
		pdf[2] = transmissionWeight;
		pdf[3] = clearcoatWeight;

		float cdf[4];
		cdf[0] = pdf[0];
		cdf[1] = pdf[1] + cdf[0];
		cdf[2] = pdf[2] + cdf[1];
		cdf[3] = pdf[3] + cdf[2];

		if( cdf[3] != 0.0 ) {

			float invMaxCdf = 1.0 / cdf[3];
			cdf[0] *= invMaxCdf;
			cdf[1] *= invMaxCdf;
			cdf[2] *= invMaxCdf;
			cdf[3] *= invMaxCdf;

		} else {

			cdf[0] = 1.0;
			cdf[1] = 0.0;
			cdf[2] = 0.0;
			cdf[3] = 0.0;

		}

		vec3 wi;
		vec3 clearcoatWi;

		float r = rand( 15 );
		if ( r <= cdf[0] ) { // diffuse

			wi = diffuseDirection( wo, surf );
			clearcoatWi = normalize( clearcoatInvBasis * normalize( normalBasis * wi ) );

		} else if ( r <= cdf[1] ) { // specular

			wi = specularDirection( wo, surf );
			clearcoatWi = normalize( clearcoatInvBasis * normalize( normalBasis * wi ) );

		} else if ( r <= cdf[2] ) { // transmission / refraction

			wi = transmissionDirection( wo, surf );
			clearcoatWi = normalize( clearcoatInvBasis * normalize( normalBasis * wi ) );

		} else if ( r <= cdf[3] ) { // clearcoat

			clearcoatWi = clearcoatDirection( clearcoatWo, surf );
			wi = normalize( invBasis * normalize( clearcoatNormalBasis * clearcoatWi ) );

		}

		ScatterRecord result;
		result.pdf = bsdfEval( wo, clearcoatWo, wi, clearcoatWi, surf, diffuseWeight, specularWeight, transmissionWeight, clearcoatWeight, result.specularPdf, result.color );
		result.direction = normalize( surf.normalBasis * wi );

		return result;

	}

`;var _o=`

	// returns the hit distance given the material density
	float intersectFogVolume( Material material, float u ) {

		return material.opacity == 0.0 ? INFINITY : ( - 1.0 / material.opacity ) * log( u );

	}

	ScatterRecord sampleFogVolume( SurfaceRecord surf, vec2 uv ) {

		ScatterRecord sampleRec;
		sampleRec.specularPdf = 0.0;
		sampleRec.pdf = 1.0 / ( 2.0 * PI );
		sampleRec.direction = sampleSphere( uv );
		sampleRec.color = surf.color;
		return sampleRec;

	}

`;var Io=`

	// The GGX functions provide sampling and distribution information for normals as output so
	// in order to get probability of scatter direction the half vector must be computed and provided.

	// trowbridge-reitz === GGX === GTR

	vec3 ggxDirection( vec3 incidentDir, vec2 roughness, vec2 uv ) {

		// TODO: try GGXVNDF implementation from reference [2], here. Needs to update ggxDistribution
		// function below, as well

		// Implementation from reference [1]
		// stretch view
		vec3 V = normalize( vec3( roughness * incidentDir.xy, incidentDir.z ) );

		// orthonormal basis
		vec3 T1 = ( V.z < 0.9999 ) ? normalize( cross( V, vec3( 0.0, 0.0, 1.0 ) ) ) : vec3( 1.0, 0.0, 0.0 );
		vec3 T2 = cross( T1, V );

		// sample point with polar coordinates (r, phi)
		float a = 1.0 / ( 1.0 + V.z );
		float r = sqrt( uv.x );
		float phi = ( uv.y < a ) ? uv.y / a * PI : PI + ( uv.y - a ) / ( 1.0 - a ) * PI;
		float P1 = r * cos( phi );
		float P2 = r * sin( phi ) * ( ( uv.y < a ) ? 1.0 : V.z );

		// compute normal
		vec3 N = P1 * T1 + P2 * T2 + V * sqrt( max( 0.0, 1.0 - P1 * P1 - P2 * P2 ) );

		// unstretch
		N = normalize( vec3( roughness * N.xy, max( 0.0, N.z ) ) );

		return N;

	}

	// Below are PDF and related functions for use in a Monte Carlo path tracer
	// as specified in Appendix B of the following paper
	// See equation (34) from reference [0]
	float ggxLamda( float theta, float roughness ) {

		float tanTheta = tan( theta );
		float tanTheta2 = tanTheta * tanTheta;
		float alpha2 = roughness * roughness;

		float numerator = - 1.0 + sqrt( 1.0 + alpha2 * tanTheta2 );
		return numerator / 2.0;

	}

	// See equation (34) from reference [0]
	float ggxShadowMaskG1( float theta, float roughness ) {

		return 1.0 / ( 1.0 + ggxLamda( theta, roughness ) );

	}

	// See equation (125) from reference [4]
	float ggxShadowMaskG2( vec3 wi, vec3 wo, float roughness ) {

		float incidentTheta = acos( wi.z );
		float scatterTheta = acos( wo.z );
		return 1.0 / ( 1.0 + ggxLamda( incidentTheta, roughness ) + ggxLamda( scatterTheta, roughness ) );

	}

	// See equation (33) from reference [0]
	float ggxDistribution( vec3 halfVector, float roughness ) {

		float a2 = roughness * roughness;
		a2 = max( EPSILON, a2 );
		float cosTheta = halfVector.z;
		float cosTheta4 = pow( cosTheta, 4.0 );

		if ( cosTheta == 0.0 ) return 0.0;

		float theta = acosSafe( halfVector.z );
		float tanTheta = tan( theta );
		float tanTheta2 = pow( tanTheta, 2.0 );

		float denom = PI * cosTheta4 * pow( a2 + tanTheta2, 2.0 );
		return ( a2 / denom );

	}

	// See equation (3) from reference [2]
	float ggxPDF( vec3 wi, vec3 halfVector, float roughness ) {

		float incidentTheta = acos( wi.z );
		float D = ggxDistribution( halfVector, roughness );
		float G1 = ggxShadowMaskG1( incidentTheta, roughness );

		return D * G1 * max( 0.0, dot( wi, halfVector ) ) / wi.z;

	}

`;var Ro=`

	// XYZ to sRGB color space
	const mat3 XYZ_TO_REC709 = mat3(
		3.2404542, -0.9692660,  0.0556434,
		-1.5371385,  1.8760108, -0.2040259,
		-0.4985314,  0.0415560,  1.0572252
	);

	vec3 fresnel0ToIor( vec3 fresnel0 ) {

		vec3 sqrtF0 = sqrt( fresnel0 );
		return ( vec3( 1.0 ) + sqrtF0 ) / ( vec3( 1.0 ) - sqrtF0 );

	}

	// Conversion FO/IOR
	vec3 iorToFresnel0( vec3 transmittedIor, float incidentIor ) {

		return square( ( transmittedIor - vec3( incidentIor ) ) / ( transmittedIor + vec3( incidentIor ) ) );

	}

	// ior is a value between 1.0 and 3.0. 1.0 is air interface
	float iorToFresnel0( float transmittedIor, float incidentIor ) {

		return square( ( transmittedIor - incidentIor ) / ( transmittedIor + incidentIor ) );

	}

	vec3 evalSensitivity( float OPD, vec3 shift ) {

		float phase = 2.0 * PI * OPD * 1.0e-9;

		vec3 val = vec3( 5.4856e-13, 4.4201e-13, 5.2481e-13 );
		vec3 pos = vec3( 1.6810e+06, 1.7953e+06, 2.2084e+06 );
		vec3 var = vec3( 4.3278e+09, 9.3046e+09, 6.6121e+09 );

		vec3 xyz = val * sqrt( 2.0 * PI * var ) * cos( pos * phase + shift ) * exp( - square( phase ) * var );
		xyz.x += 9.7470e-14 * sqrt( 2.0 * PI * 4.5282e+09 ) * cos( 2.2399e+06 * phase + shift[ 0 ] ) * exp( - 4.5282e+09 * square( phase ) );
		xyz /= 1.0685e-7;

		vec3 srgb = XYZ_TO_REC709 * xyz;
		return srgb;

	}

	vec3 evalIridescence( float outsideIOR, float eta2, float cosTheta1, float thinFilmThickness, vec3 baseF0 ) {

		vec3 I;

		// Force iridescenceIor -> outsideIOR when thinFilmThickness -> 0.0
		float iridescenceIor = mix( outsideIOR, eta2, smoothstep( 0.0, 0.03, thinFilmThickness ) );

		// Evaluate the cosTheta on the base layer (Snell law)
		float sinTheta2Sq = square( outsideIOR / iridescenceIor ) * ( 1.0 - square( cosTheta1 ) );

		// Handle TIR:
		float cosTheta2Sq = 1.0 - sinTheta2Sq;
		if ( cosTheta2Sq < 0.0 ) {

			return vec3( 1.0 );

		}

		float cosTheta2 = sqrt( cosTheta2Sq );

		// First interface
		float R0 = iorToFresnel0( iridescenceIor, outsideIOR );
		float R12 = schlickFresnel( cosTheta1, R0 );
		float R21 = R12;
		float T121 = 1.0 - R12;
		float phi12 = 0.0;
		if ( iridescenceIor < outsideIOR ) {

			phi12 = PI;

		}

		float phi21 = PI - phi12;

		// Second interface
		vec3 baseIOR = fresnel0ToIor( clamp( baseF0, 0.0, 0.9999 ) ); // guard against 1.0
		vec3 R1 = iorToFresnel0( baseIOR, iridescenceIor );
		vec3 R23 = schlickFresnel( cosTheta2, R1 );
		vec3 phi23 = vec3( 0.0 );
		if ( baseIOR[0] < iridescenceIor ) {

			phi23[ 0 ] = PI;

		}

		if ( baseIOR[1] < iridescenceIor ) {

			phi23[ 1 ] = PI;

		}

		if ( baseIOR[2] < iridescenceIor ) {

			phi23[ 2 ] = PI;

		}

		// Phase shift
		float OPD = 2.0 * iridescenceIor * thinFilmThickness * cosTheta2;
		vec3 phi = vec3( phi21 ) + phi23;

		// Compound terms
		vec3 R123 = clamp( R12 * R23, 1e-5, 0.9999 );
		vec3 r123 = sqrt( R123 );
		vec3 Rs = square( T121 ) * R23 / ( vec3( 1.0 ) - R123 );

		// Reflectance term for m = 0 (DC term amplitude)
		vec3 C0 = R12 + Rs;
		I = C0;

		// Reflectance term for m > 0 (pairs of diracs)
		vec3 Cm = Rs - T121;
		for ( int m = 1; m <= 2; ++ m ) {

			Cm *= r123;
			vec3 Sm = 2.0 * evalSensitivity( float( m ) * OPD, float( m ) * phi );
			I += Cm * Sm;

		}

		// Since out of gamut colors might be produced, negative color values are clamped to 0.
		return max( I, vec3( 0.0 ) );

	}

`;var Ao=`

	float velvetD( float cosThetaH, float roughness ) {

		float alpha = max( roughness, 0.07 );
		alpha = alpha * alpha;

		float invAlpha = 1.0 / alpha;

		float sqrCosThetaH = cosThetaH * cosThetaH;
		float sinThetaH = max( 1.0 - sqrCosThetaH, 0.001 );

		return ( 2.0 + invAlpha ) * pow( sinThetaH, 0.5 * invAlpha ) / ( 2.0 * PI );

	}

	float velvetParamsInterpolate( int i, float oneMinusAlphaSquared ) {

		const float p0[5] = float[5]( 25.3245, 3.32435, 0.16801, -1.27393, -4.85967 );
		const float p1[5] = float[5]( 21.5473, 3.82987, 0.19823, -1.97760, -4.32054 );

		return mix( p1[i], p0[i], oneMinusAlphaSquared );

	}

	float velvetL( float x, float alpha ) {

		float oneMinusAlpha = 1.0 - alpha;
		float oneMinusAlphaSquared = oneMinusAlpha * oneMinusAlpha;

		float a = velvetParamsInterpolate( 0, oneMinusAlphaSquared );
		float b = velvetParamsInterpolate( 1, oneMinusAlphaSquared );
		float c = velvetParamsInterpolate( 2, oneMinusAlphaSquared );
		float d = velvetParamsInterpolate( 3, oneMinusAlphaSquared );
		float e = velvetParamsInterpolate( 4, oneMinusAlphaSquared );

		return a / ( 1.0 + b * pow( abs( x ), c ) ) + d * x + e;

	}

	float velvetLambda( float cosTheta, float alpha ) {

		return abs( cosTheta ) < 0.5 ? exp( velvetL( cosTheta, alpha ) ) : exp( 2.0 * velvetL( 0.5, alpha ) - velvetL( 1.0 - cosTheta, alpha ) );

	}

	float velvetG( float cosThetaO, float cosThetaI, float roughness ) {

		float alpha = max( roughness, 0.07 );
		alpha = alpha * alpha;

		return 1.0 / ( 1.0 + velvetLambda( cosThetaO, alpha ) + velvetLambda( cosThetaI, alpha ) );

	}

	float directionalAlbedoSheen( float cosTheta, float alpha ) {

		cosTheta = saturate( cosTheta );

		float c = 1.0 - cosTheta;
		float c3 = c * c * c;

		return 0.65584461 * c3 + 1.0 / ( 4.16526551 + exp( -7.97291361 * sqrt( alpha ) + 6.33516894 ) );

	}

	float sheenAlbedoScaling( vec3 wo, vec3 wi, SurfaceRecord surf ) {

		float alpha = max( surf.sheenRoughness, 0.07 );
		alpha = alpha * alpha;

		float maxSheenColor = max( max( surf.sheenColor.r, surf.sheenColor.g ), surf.sheenColor.b );

		float eWo = directionalAlbedoSheen( saturateCos( wo.z ), alpha );
		float eWi = directionalAlbedoSheen( saturateCos( wi.z ), alpha );

		return min( 1.0 - maxSheenColor * eWo, 1.0 - maxSheenColor * eWi );

	}

	float sheenAlbedoScaling( vec3 wo, SurfaceRecord surf ) {

		float alpha = max( surf.sheenRoughness, 0.07 );
		alpha = alpha * alpha;

		float maxSheenColor = max( max( surf.sheenColor.r, surf.sheenColor.g ), surf.sheenColor.b );

		float eWo = directionalAlbedoSheen( saturateCos( wo.z ), alpha );

		return 1.0 - maxSheenColor * eWo;

	}

`;var Fo=`

#ifndef FOG_CHECK_ITERATIONS
#define FOG_CHECK_ITERATIONS 30
#endif

// returns whether the given material is a fog material or not
bool isMaterialFogVolume( sampler2D materials, uint materialIndex ) {

	uint i = materialIndex * 45u;
	vec4 s14 = texelFetch1D( materials, i + 14u );
	return bool( int( s14.b ) & 4 );

}

// returns true if we're within the first fog volume we hit
bool bvhIntersectFogVolumeHit(
	vec3 rayOrigin, vec3 rayDirection,
	usampler2D materialIndexAttribute, sampler2D materials,
	inout Material material
) {

	material.fogVolume = false;

	for ( int i = 0; i < FOG_CHECK_ITERATIONS; i ++ ) {

		// find nearest hit
		uvec4 faceIndices = uvec4( 0u );
		vec3 faceNormal = vec3( 0.0, 0.0, 1.0 );
		vec3 barycoord = vec3( 0.0 );
		float side = 1.0;
		float dist = 0.0;
		bool hit = bvhIntersectFirstHit( bvh, rayOrigin, rayDirection, faceIndices, faceNormal, barycoord, side, dist );
		if ( hit ) {

			// if it's a fog volume return whether we hit the front or back face
			uint materialIndex = uTexelFetch1D( materialIndexAttribute, faceIndices.x ).r;
			if ( isMaterialFogVolume( materials, materialIndex ) ) {

				material = readMaterialInfo( materials, materialIndex );
				return side == - 1.0;

			} else {

				// move the ray forward
				rayOrigin = stepRayOrigin( rayOrigin, rayDirection, - faceNormal, dist );

			}

		} else {

			return false;

		}

	}

	return false;

}

`;var Po=`

	// step through multiple surface hits and accumulate color attenuation based on transmissive surfaces
	// returns true if a solid surface was hit
	bool attenuateHit(
		RenderState state,
		Ray ray, float rayDist,
		out vec3 color
	) {

		// store the original bounce index so we can reset it after
		uint originalBounceIndex = sobolBounceIndex;

		int traversals = state.traversals;
		int transmissiveTraversals = state.transmissiveTraversals;
		bool isShadowRay = state.isShadowRay;
		Material fogMaterial = state.fogMaterial;

		vec3 startPoint = ray.origin;

		// hit results
		SurfaceHit surfaceHit;

		color = vec3( 1.0 );

		bool result = true;
		for ( int i = 0; i < traversals; i ++ ) {

			sobolBounceIndex ++;

			int hitType = traceScene( ray, fogMaterial, surfaceHit );

			if ( hitType == FOG_HIT ) {

				result = true;
				break;

			} else if ( hitType == SURFACE_HIT ) {

				float totalDist = distance( startPoint, ray.origin + ray.direction * surfaceHit.dist );
				if ( totalDist > rayDist ) {

					result = false;
					break;

				}

				// TODO: attenuate the contribution based on the PDF of the resulting ray including refraction values
				// Should be able to work using the material BSDF functions which will take into account specularity, etc.
				// TODO: should we account for emissive surfaces here?

				uint materialIndex = uTexelFetch1D( materialIndexAttribute, surfaceHit.faceIndices.x ).r;
				Material material = readMaterialInfo( materials, materialIndex );

				// adjust the ray to the new surface
				bool isEntering = surfaceHit.side == 1.0;
				ray.origin = stepRayOrigin( ray.origin, ray.direction, - surfaceHit.faceNormal, surfaceHit.dist );

				#if FEATURE_FOG

				if ( material.fogVolume ) {

					fogMaterial = material;
					fogMaterial.fogVolume = surfaceHit.side == 1.0;
					i -= sign( transmissiveTraversals );
					transmissiveTraversals --;
					continue;

				}

				#endif

				if ( ! material.castShadow && isShadowRay ) {

					continue;

				}

				vec2 uv = textureSampleBarycoord( attributesArray, ATTR_UV, surfaceHit.barycoord, surfaceHit.faceIndices.xyz ).xy;
				vec4 vertexColor = textureSampleBarycoord( attributesArray, ATTR_COLOR, surfaceHit.barycoord, surfaceHit.faceIndices.xyz );

				// albedo
				vec4 albedo = vec4( material.color, material.opacity );
				if ( material.map != - 1 ) {

					vec3 uvPrime = material.mapTransform * vec3( uv, 1 );
					albedo *= texture2D( textures, vec3( uvPrime.xy, material.map ) );

				}

				if ( material.vertexColors ) {

					albedo *= vertexColor;

				}

				// alphaMap
				if ( material.alphaMap != - 1 ) {

					albedo.a *= texture2D( textures, vec3( uv, material.alphaMap ) ).x;

				}

				// transmission
				float transmission = material.transmission;
				if ( material.transmissionMap != - 1 ) {

					vec3 uvPrime = material.transmissionMapTransform * vec3( uv, 1 );
					transmission *= texture2D( textures, vec3( uvPrime.xy, material.transmissionMap ) ).r;

				}

				// metalness
				float metalness = material.metalness;
				if ( material.metalnessMap != - 1 ) {

					vec3 uvPrime = material.metalnessMapTransform * vec3( uv, 1 );
					metalness *= texture2D( textures, vec3( uvPrime.xy, material.metalnessMap ) ).b;

				}

				float alphaTest = material.alphaTest;
				bool useAlphaTest = alphaTest != 0.0;
				float transmissionFactor = ( 1.0 - metalness ) * transmission;
				if (
					transmissionFactor < rand( 9 ) && ! (
						// material sidedness
						material.side != 0.0 && surfaceHit.side == material.side

						// alpha test
						|| useAlphaTest && albedo.a < alphaTest

						// opacity
						|| material.transparent && ! useAlphaTest && albedo.a < rand( 10 )
					)
				) {

					result = true;
					break;

				}

				if ( surfaceHit.side == 1.0 && isEntering ) {

					// only attenuate by surface color on the way in
					color *= mix( vec3( 1.0 ), albedo.rgb, transmissionFactor );

				} else if ( surfaceHit.side == - 1.0 ) {

					// attenuate by medium once we hit the opposite side of the model
					color *= transmissionAttenuation( surfaceHit.dist, material.attenuationColor, material.attenuationDistance );

				}

				bool isTransmissiveRay = dot( ray.direction, surfaceHit.faceNormal * surfaceHit.side ) < 0.0;
				if ( ( isTransmissiveRay || isEntering ) && transmissiveTraversals > 0 ) {

					i -= sign( transmissiveTraversals );
					transmissiveTraversals --;

				}

			} else {

				result = false;
				break;

			}

		}

		// reset the bounce index
		sobolBounceIndex = originalBounceIndex;
		return result;

	}

`;var Do=`

	vec3 ndcToRayOrigin( vec2 coord ) {

		vec4 rayOrigin4 = cameraWorldMatrix * invProjectionMatrix * vec4( coord, - 1.0, 1.0 );
		return rayOrigin4.xyz / rayOrigin4.w;
	}

	Ray getCameraRay() {

		vec2 ssd = vec2( 1.0 ) / resolution;

		// Jitter the camera ray by finding a uv coordinate at a random sample
		// around this pixel's UV coordinate for AA
		vec2 ruv = rand2( 0 );
		vec2 jitteredUv = vUv + vec2( tentFilter( ruv.x ) * ssd.x, tentFilter( ruv.y ) * ssd.y );
		Ray ray;

		#if CAMERA_TYPE == 2

			// Equirectangular projection
			vec4 rayDirection4 = vec4( equirectUvToDirection( jitteredUv ), 0.0 );
			vec4 rayOrigin4 = vec4( 0.0, 0.0, 0.0, 1.0 );

			rayDirection4 = cameraWorldMatrix * rayDirection4;
			rayOrigin4 = cameraWorldMatrix * rayOrigin4;

			ray.direction = normalize( rayDirection4.xyz );
			ray.origin = rayOrigin4.xyz / rayOrigin4.w;

		#else

			// get [- 1, 1] normalized device coordinates
			vec2 ndc = 2.0 * jitteredUv - vec2( 1.0 );
			ray.origin = ndcToRayOrigin( ndc );

			#if CAMERA_TYPE == 1

				// Orthographic projection
				ray.direction = ( cameraWorldMatrix * vec4( 0.0, 0.0, - 1.0, 0.0 ) ).xyz;
				ray.direction = normalize( ray.direction );

			#else

				// Perspective projection
				ray.direction = normalize( mat3( cameraWorldMatrix ) * ( invProjectionMatrix * vec4( ndc, 0.0, 1.0 ) ).xyz );

			#endif

		#endif

		#if FEATURE_DOF
		{

			// depth of field
			vec3 focalPoint = ray.origin + normalize( ray.direction ) * physicalCamera.focusDistance;

			// get the aperture sample
			// if blades === 0 then we assume a circle
			vec3 shapeUVW= rand3( 1 );
			int blades = physicalCamera.apertureBlades;
			float anamorphicRatio = physicalCamera.anamorphicRatio;
			vec2 apertureSample = blades == 0 ? sampleCircle( shapeUVW.xy ) : sampleRegularPolygon( blades, shapeUVW );
			apertureSample *= physicalCamera.bokehSize * 0.5 * 1e-3;

			// rotate the aperture shape
			apertureSample =
				rotateVector( apertureSample, physicalCamera.apertureRotation ) *
				saturate( vec2( anamorphicRatio, 1.0 / anamorphicRatio ) );

			// create the new ray
			ray.origin += ( cameraWorldMatrix * vec4( apertureSample, 0.0, 0.0 ) ).xyz;
			ray.direction = focalPoint - ray.origin;

		}
		#endif

		ray.direction = normalize( ray.direction );

		return ray;

	}

`;var Mo=`

	vec3 directLightContribution( vec3 worldWo, SurfaceRecord surf, RenderState state, vec3 rayOrigin ) {

		vec3 result = vec3( 0.0 );

		// uniformly pick a light or environment map
		if( lightsDenom != 0.0 && rand( 5 ) < float( lights.count ) / lightsDenom ) {

			// sample a light or environment
			LightRecord lightRec = randomLightSample( lights.tex, iesProfiles, lights.count, rayOrigin, rand3( 6 ) );

			bool isSampleBelowSurface = ! surf.volumeParticle && dot( surf.faceNormal, lightRec.direction ) < 0.0;
			if ( isSampleBelowSurface ) {

				lightRec.pdf = 0.0;

			}

			// check if a ray could even reach the light area
			Ray lightRay;
			lightRay.origin = rayOrigin;
			lightRay.direction = lightRec.direction;
			vec3 attenuatedColor;
			if (
				lightRec.pdf > 0.0 &&
				isDirectionValid( lightRec.direction, surf.normal, surf.faceNormal ) &&
				! attenuateHit( state, lightRay, lightRec.dist, attenuatedColor )
			) {

				// get the material pdf
				vec3 sampleColor;
				float lightMaterialPdf = bsdfResult( worldWo, lightRec.direction, surf, sampleColor );
				bool isValidSampleColor = all( greaterThanEqual( sampleColor, vec3( 0.0 ) ) );
				if ( lightMaterialPdf > 0.0 && isValidSampleColor ) {

					// weight the direct light contribution
					float lightPdf = lightRec.pdf / lightsDenom;
					float misWeight = lightRec.type == SPOT_LIGHT_TYPE || lightRec.type == DIR_LIGHT_TYPE || lightRec.type == POINT_LIGHT_TYPE ? 1.0 : misHeuristic( lightPdf, lightMaterialPdf );
					result = attenuatedColor * lightRec.emission * state.throughputColor * sampleColor * misWeight / lightPdf;

				}

			}

		} else if ( envMapInfo.totalSum != 0.0 && environmentIntensity != 0.0 ) {

			// find a sample in the environment map to include in the contribution
			vec3 envColor, envDirection;
			float envPdf = sampleEquirectProbability( rand2( 7 ), envColor, envDirection );
			envDirection = invEnvRotation3x3 * envDirection;

			// this env sampling is not set up for transmissive sampling and yields overly bright
			// results so we ignore the sample in this case.
			// TODO: this should be improved but how? The env samples could traverse a few layers?
			bool isSampleBelowSurface = ! surf.volumeParticle && dot( surf.faceNormal, envDirection ) < 0.0;
			if ( isSampleBelowSurface ) {

				envPdf = 0.0;

			}

			// check if a ray could even reach the surface
			Ray envRay;
			envRay.origin = rayOrigin;
			envRay.direction = envDirection;
			vec3 attenuatedColor;
			if (
				envPdf > 0.0 &&
				isDirectionValid( envDirection, surf.normal, surf.faceNormal ) &&
				! attenuateHit( state, envRay, INFINITY, attenuatedColor )
			) {

				// get the material pdf
				vec3 sampleColor;
				float envMaterialPdf = bsdfResult( worldWo, envDirection, surf, sampleColor );
				bool isValidSampleColor = all( greaterThanEqual( sampleColor, vec3( 0.0 ) ) );
				if ( envMaterialPdf > 0.0 && isValidSampleColor ) {

					// weight the direct light contribution
					envPdf /= lightsDenom;
					float misWeight = misHeuristic( envPdf, envMaterialPdf );
					result = attenuatedColor * environmentIntensity * envColor * state.throughputColor * sampleColor * misWeight / envPdf;

				}

			}

		}

		// Function changed to have a single return statement to potentially help with crashes on Mac OS.
		// See issue #470
		return result;

	}

`;var Co=`

	#define SKIP_SURFACE 0
	#define HIT_SURFACE 1
	int getSurfaceRecord(
		Material material, SurfaceHit surfaceHit, sampler2DArray attributesArray,
		float accumulatedRoughness,
		inout SurfaceRecord surf
	) {

		if ( material.fogVolume ) {

			vec3 normal = vec3( 0, 0, 1 );

			SurfaceRecord fogSurface;
			fogSurface.volumeParticle = true;
			fogSurface.color = material.color;
			fogSurface.emission = material.emissiveIntensity * material.emissive;
			fogSurface.normal = normal;
			fogSurface.faceNormal = normal;
			fogSurface.clearcoatNormal = normal;

			surf = fogSurface;
			return HIT_SURFACE;

		}

		// uv coord for textures
		vec2 uv = textureSampleBarycoord( attributesArray, ATTR_UV, surfaceHit.barycoord, surfaceHit.faceIndices.xyz ).xy;
		vec4 vertexColor = textureSampleBarycoord( attributesArray, ATTR_COLOR, surfaceHit.barycoord, surfaceHit.faceIndices.xyz );

		// albedo
		vec4 albedo = vec4( material.color, material.opacity );
		if ( material.map != - 1 ) {

			vec3 uvPrime = material.mapTransform * vec3( uv, 1 );
			albedo *= texture2D( textures, vec3( uvPrime.xy, material.map ) );

		}

		if ( material.vertexColors ) {

			albedo *= vertexColor;

		}

		// alphaMap
		if ( material.alphaMap != - 1 ) {

			albedo.a *= texture2D( textures, vec3( uv, material.alphaMap ) ).x;

		}

		// possibly skip this sample if it's transparent, alpha test is enabled, or we hit the wrong material side
		// and it's single sided.
		// - alpha test is disabled when it === 0
		// - the material sidedness test is complicated because we want light to pass through the back side but still
		// be able to see the front side. This boolean checks if the side we hit is the front side on the first ray
		// and we're rendering the other then we skip it. Do the opposite on subsequent bounces to get incoming light.
		float alphaTest = material.alphaTest;
		bool useAlphaTest = alphaTest != 0.0;
		if (
			// material sidedness
			material.side != 0.0 && surfaceHit.side != material.side

			// alpha test
			|| useAlphaTest && albedo.a < alphaTest

			// opacity
			|| material.transparent && ! useAlphaTest && albedo.a < rand( 3 )
		) {

			return SKIP_SURFACE;

		}

		// fetch the interpolated smooth normal
		vec3 normal = normalize( textureSampleBarycoord(
			attributesArray,
			ATTR_NORMAL,
			surfaceHit.barycoord,
			surfaceHit.faceIndices.xyz
		).xyz );

		// roughness
		float roughness = material.roughness;
		if ( material.roughnessMap != - 1 ) {

			vec3 uvPrime = material.roughnessMapTransform * vec3( uv, 1 );
			roughness *= texture2D( textures, vec3( uvPrime.xy, material.roughnessMap ) ).g;

		}

		// metalness
		float metalness = material.metalness;
		if ( material.metalnessMap != - 1 ) {

			vec3 uvPrime = material.metalnessMapTransform * vec3( uv, 1 );
			metalness *= texture2D( textures, vec3( uvPrime.xy, material.metalnessMap ) ).b;

		}

		// emission
		vec3 emission = material.emissiveIntensity * material.emissive;
		if ( material.emissiveMap != - 1 ) {

			vec3 uvPrime = material.emissiveMapTransform * vec3( uv, 1 );
			emission *= texture2D( textures, vec3( uvPrime.xy, material.emissiveMap ) ).xyz;

		}

		// transmission
		float transmission = material.transmission;
		if ( material.transmissionMap != - 1 ) {

			vec3 uvPrime = material.transmissionMapTransform * vec3( uv, 1 );
			transmission *= texture2D( textures, vec3( uvPrime.xy, material.transmissionMap ) ).r;

		}

		// normal
		if ( material.flatShading ) {

			// if we're rendering a flat shaded object then use the face normals - the face normal
			// is provided based on the side the ray hits the mesh so flip it to align with the
			// interpolated vertex normals.
			normal = surfaceHit.faceNormal * surfaceHit.side;

		}

		vec3 baseNormal = normal;
		if ( material.normalMap != - 1 ) {

			vec4 tangentSample = textureSampleBarycoord(
				attributesArray,
				ATTR_TANGENT,
				surfaceHit.barycoord,
				surfaceHit.faceIndices.xyz
			);

			// some provided tangents can be malformed (0, 0, 0) causing the normal to be degenerate
			// resulting in NaNs and slow path tracing.
			if ( length( tangentSample.xyz ) > 0.0 ) {

				vec3 tangent = normalize( tangentSample.xyz );
				vec3 bitangent = normalize( cross( normal, tangent ) * tangentSample.w );
				mat3 vTBN = mat3( tangent, bitangent, normal );

				vec3 uvPrime = material.normalMapTransform * vec3( uv, 1 );
				vec3 texNormal = texture2D( textures, vec3( uvPrime.xy, material.normalMap ) ).xyz * 2.0 - 1.0;
				texNormal.xy *= material.normalScale;
				normal = vTBN * texNormal;

			}

		}

		normal *= surfaceHit.side;

		// clearcoat
		float clearcoat = material.clearcoat;
		if ( material.clearcoatMap != - 1 ) {

			vec3 uvPrime = material.clearcoatMapTransform * vec3( uv, 1 );
			clearcoat *= texture2D( textures, vec3( uvPrime.xy, material.clearcoatMap ) ).r;

		}

		// clearcoatRoughness
		float clearcoatRoughness = material.clearcoatRoughness;
		if ( material.clearcoatRoughnessMap != - 1 ) {

			vec3 uvPrime = material.clearcoatRoughnessMapTransform * vec3( uv, 1 );
			clearcoatRoughness *= texture2D( textures, vec3( uvPrime.xy, material.clearcoatRoughnessMap ) ).g;

		}

		// clearcoatNormal
		vec3 clearcoatNormal = baseNormal;
		if ( material.clearcoatNormalMap != - 1 ) {

			vec4 tangentSample = textureSampleBarycoord(
				attributesArray,
				ATTR_TANGENT,
				surfaceHit.barycoord,
				surfaceHit.faceIndices.xyz
			);

			// some provided tangents can be malformed (0, 0, 0) causing the normal to be degenerate
			// resulting in NaNs and slow path tracing.
			if ( length( tangentSample.xyz ) > 0.0 ) {

				vec3 tangent = normalize( tangentSample.xyz );
				vec3 bitangent = normalize( cross( clearcoatNormal, tangent ) * tangentSample.w );
				mat3 vTBN = mat3( tangent, bitangent, clearcoatNormal );

				vec3 uvPrime = material.clearcoatNormalMapTransform * vec3( uv, 1 );
				vec3 texNormal = texture2D( textures, vec3( uvPrime.xy, material.clearcoatNormalMap ) ).xyz * 2.0 - 1.0;
				texNormal.xy *= material.clearcoatNormalScale;
				clearcoatNormal = vTBN * texNormal;

			}

		}

		clearcoatNormal *= surfaceHit.side;

		// sheenColor
		vec3 sheenColor = material.sheenColor;
		if ( material.sheenColorMap != - 1 ) {

			vec3 uvPrime = material.sheenColorMapTransform * vec3( uv, 1 );
			sheenColor *= texture2D( textures, vec3( uvPrime.xy, material.sheenColorMap ) ).rgb;

		}

		// sheenRoughness
		float sheenRoughness = material.sheenRoughness;
		if ( material.sheenRoughnessMap != - 1 ) {

			vec3 uvPrime = material.sheenRoughnessMapTransform * vec3( uv, 1 );
			sheenRoughness *= texture2D( textures, vec3( uvPrime.xy, material.sheenRoughnessMap ) ).a;

		}

		// iridescence
		float iridescence = material.iridescence;
		if ( material.iridescenceMap != - 1 ) {

			vec3 uvPrime = material.iridescenceMapTransform * vec3( uv, 1 );
			iridescence *= texture2D( textures, vec3( uvPrime.xy, material.iridescenceMap ) ).r;

		}

		// iridescence thickness
		float iridescenceThickness = material.iridescenceThicknessMaximum;
		if ( material.iridescenceThicknessMap != - 1 ) {

			vec3 uvPrime = material.iridescenceThicknessMapTransform * vec3( uv, 1 );
			float iridescenceThicknessSampled = texture2D( textures, vec3( uvPrime.xy, material.iridescenceThicknessMap ) ).g;
			iridescenceThickness = mix( material.iridescenceThicknessMinimum, material.iridescenceThicknessMaximum, iridescenceThicknessSampled );

		}

		iridescence = iridescenceThickness == 0.0 ? 0.0 : iridescence;

		// specular color
		vec3 specularColor = material.specularColor;
		if ( material.specularColorMap != - 1 ) {

			vec3 uvPrime = material.specularColorMapTransform * vec3( uv, 1 );
			specularColor *= texture2D( textures, vec3( uvPrime.xy, material.specularColorMap ) ).rgb;

		}

		// specular intensity
		float specularIntensity = material.specularIntensity;
		if ( material.specularIntensityMap != - 1 ) {

			vec3 uvPrime = material.specularIntensityMapTransform * vec3( uv, 1 );
			specularIntensity *= texture2D( textures, vec3( uvPrime.xy, material.specularIntensityMap ) ).a;

		}

		surf.volumeParticle = false;

		surf.faceNormal = surfaceHit.faceNormal;
		surf.normal = normal;

		surf.metalness = metalness;
		surf.color = albedo.rgb;
		surf.emission = emission;

		surf.ior = material.ior;
		surf.transmission = transmission;
		surf.thinFilm = material.thinFilm;
		surf.attenuationColor = material.attenuationColor;
		surf.attenuationDistance = material.attenuationDistance;

		surf.clearcoatNormal = clearcoatNormal;
		surf.clearcoat = clearcoat;

		surf.sheen = material.sheen;
		surf.sheenColor = sheenColor;

		surf.iridescence = iridescence;
		surf.iridescenceIor = material.iridescenceIor;
		surf.iridescenceThickness = iridescenceThickness;

		surf.specularColor = specularColor;
		surf.specularIntensity = specularIntensity;

		// apply perceptual roughness factor from gltf. sheen perceptual roughness is
		// applied by its brdf function
		surf.roughness = roughness * roughness;
		surf.clearcoatRoughness = clearcoatRoughness * clearcoatRoughness;
		surf.sheenRoughness = sheenRoughness;

		// frontFace is used to determine transmissive properties and PDF. If no transmission is used
		// then we can just always assume this is a front face.
		surf.frontFace = surfaceHit.side == 1.0 || transmission == 0.0;
		surf.eta = material.thinFilm || surf.frontFace ? 1.0 / material.ior : material.ior;
		surf.f0 = iorRatioToF0( surf.eta );

		// Compute the filtered roughness value to use during specular reflection computations.
		// The accumulated roughness value is scaled by a user setting and a "magic value" of 5.0.
		// If we're exiting something transmissive then scale the factor down significantly so we can retain
		// sharp internal reflections
		surf.filteredRoughness = applyFilteredGlossy( surf.roughness, accumulatedRoughness );
		surf.filteredClearcoatRoughness = applyFilteredGlossy( surf.clearcoatRoughness, accumulatedRoughness );

		// get the normal frames
		surf.normalBasis = getBasisFromNormal( surf.normal );
		surf.normalInvBasis = inverse( surf.normalBasis );

		surf.clearcoatBasis = getBasisFromNormal( surf.clearcoatNormal );
		surf.clearcoatInvBasis = inverse( surf.clearcoatBasis );

		return HIT_SURFACE;

	}
`;var Eo=`

	struct Ray {

		vec3 origin;
		vec3 direction;

	};

	struct SurfaceHit {

		uvec4 faceIndices;
		vec3 barycoord;
		vec3 faceNormal;
		float side;
		float dist;

	};

	struct RenderState {

		bool firstRay;
		bool transmissiveRay;
		bool isShadowRay;
		float accumulatedRoughness;
		int transmissiveTraversals;
		int traversals;
		uint depth;
		vec3 throughputColor;
		Material fogMaterial;

	};

	RenderState initRenderState() {

		RenderState result;
		result.firstRay = true;
		result.transmissiveRay = true;
		result.isShadowRay = false;
		result.accumulatedRoughness = 0.0;
		result.transmissiveTraversals = 0;
		result.traversals = 0;
		result.throughputColor = vec3( 1.0 );
		result.depth = 0u;
		result.fogMaterial.fogVolume = false;
		return result;

	}

`;var Bo=`

	#define NO_HIT 0
	#define SURFACE_HIT 1
	#define LIGHT_HIT 2
	#define FOG_HIT 3

	// Passing the global variable 'lights' into this function caused shader program errors.
	// So global variables like 'lights' and 'bvh' were moved out of the function parameters.
	int traceScene(
		Ray ray, Material fogMaterial, inout SurfaceHit surfaceHit
	) {

		int result = NO_HIT;
		bool hit = bvhIntersectFirstHit( bvh, ray.origin, ray.direction, surfaceHit.faceIndices, surfaceHit.faceNormal, surfaceHit.barycoord, surfaceHit.side, surfaceHit.dist );

		#if FEATURE_FOG

		if ( fogMaterial.fogVolume ) {

			// offset the distance so we don't run into issues with particles on the same surface
			// as other objects
			float particleDist = intersectFogVolume( fogMaterial, rand( 1 ) );
			if ( particleDist + RAY_OFFSET < surfaceHit.dist ) {

				surfaceHit.side = 1.0;
				surfaceHit.faceNormal = normalize( - ray.direction );
				surfaceHit.dist = particleDist;
				return FOG_HIT;

			}

		}

		#endif

		if ( hit ) {

			result = SURFACE_HIT;

		}

		return result;

	}

`;var jt=class extends re{onBeforeRender(){this.setDefine("FEATURE_DOF",this.physicalCamera.bokehSize===0?0:1),this.setDefine("FEATURE_BACKGROUND_MAP",this.backgroundMap?1:0),this.setDefine("FEATURE_FOG",this.materials.features.isUsed("FOG")?1:0)}constructor(e){super({transparent:!0,depthWrite:!1,defines:{FEATURE_MIS:1,FEATURE_RUSSIAN_ROULETTE:1,FEATURE_DOF:1,FEATURE_BACKGROUND_MAP:0,FEATURE_FOG:1,RANDOM_TYPE:2,CAMERA_TYPE:0,DEBUG_MODE:0,ATTR_NORMAL:0,ATTR_TANGENT:1,ATTR_UV:2,ATTR_COLOR:3},uniforms:{resolution:{value:new ia},opacity:{value:1},bounces:{value:10},transmissiveBounces:{value:10},filterGlossyFactor:{value:0},physicalCamera:{value:new Ct},cameraWorldMatrix:{value:new Yt},invProjectionMatrix:{value:new Yt},bvh:{value:new Mt},attributesArray:{value:new zt},materialIndexAttribute:{value:new De},materials:{value:new Ut},textures:{value:new Ze().texture},lights:{value:new Nt},iesProfiles:{value:new Ze(360,180,{type:ta,wrapS:Lo,wrapT:Lo}).texture},environmentIntensity:{value:1},environmentRotation:{value:new Yt},envMapInfo:{value:new Bt},backgroundBlur:{value:0},backgroundMap:{value:null},backgroundAlpha:{value:1},backgroundIntensity:{value:1},backgroundRotation:{value:new Yt},seed:{value:0},sobolTexture:{value:null},stratifiedTexture:{value:new Wt},stratifiedOffsetTexture:{value:new qt(64,1)}},vertexShader:`

				varying vec2 vUv;
				void main() {

					vec4 mvPosition = vec4( position, 1.0 );
					mvPosition = modelViewMatrix * mvPosition;
					gl_Position = projectionMatrix * mvPosition;

					vUv = uv;

				}

			`,fragmentShader:`
				#define RAY_OFFSET 1e-4
				#define INFINITY 1e20

				precision highp isampler2D;
				precision highp usampler2D;
				precision highp sampler2DArray;
				vec4 envMapTexelToLinear( vec4 a ) { return a; }
				#include <common>

				// bvh intersection
				${pe.common_functions}
				${pe.bvh_struct_definitions}
				${pe.bvh_ray_functions}

				// uniform structs
				${lo}
				${fo}
				${uo}
				${mo}
				${ho}

				// random
				#if RANDOM_TYPE == 2 	// Stratified List

					${wo}

				#elif RANDOM_TYPE == 1 	// Sobol

					${Ei}
					${rt}
					${Gi}

					#define rand(v) sobol(v)
					#define rand2(v) sobol2(v)
					#define rand3(v) sobol3(v)
					#define rand4(v) sobol4(v)

				#else 					// PCG

				${Ei}

					// Using the sobol functions seems to break the the compiler on MacOS
					// - specifically the "sobolReverseBits" function.
					uint sobolPixelIndex = 0u;
					uint sobolPathIndex = 0u;
					uint sobolBounceIndex = 0u;

					#define rand(v) pcgRand()
					#define rand2(v) pcgRand2()
					#define rand3(v) pcgRand3()
					#define rand4(v) pcgRand4()

				#endif

				// common
				${bo}
				${xo}
				${$t}
				${yo}
				${To}

				// environment
				uniform EquirectHdrInfo envMapInfo;
				uniform mat4 environmentRotation;
				uniform float environmentIntensity;

				// lighting
				uniform sampler2DArray iesProfiles;
				uniform LightsInfo lights;

				// background
				uniform float backgroundBlur;
				uniform float backgroundAlpha;
				#if FEATURE_BACKGROUND_MAP

				uniform sampler2D backgroundMap;
				uniform mat4 backgroundRotation;
				uniform float backgroundIntensity;

				#endif

				// camera
				uniform mat4 cameraWorldMatrix;
				uniform mat4 invProjectionMatrix;
				#if FEATURE_DOF

				uniform PhysicalCamera physicalCamera;

				#endif

				// geometry
				uniform sampler2DArray attributesArray;
				uniform usampler2D materialIndexAttribute;
				uniform sampler2D materials;
				uniform sampler2DArray textures;
				uniform BVH bvh;

				// path tracer
				uniform int bounces;
				uniform int transmissiveBounces;
				uniform float filterGlossyFactor;
				uniform int seed;

				// image
				uniform vec2 resolution;
				uniform float opacity;

				varying vec2 vUv;

				// globals
				mat3 envRotation3x3;
				mat3 invEnvRotation3x3;
				float lightsDenom;

				// sampling
				${vo}
				${po}
				${go}

				${Fo}
				${Io}
				${Ao}
				${Ro}
				${_o}
				${So}

				float applyFilteredGlossy( float roughness, float accumulatedRoughness ) {

					return clamp(
						max(
							roughness,
							accumulatedRoughness * filterGlossyFactor * 5.0 ),
						0.0,
						1.0
					);

				}

				vec3 sampleBackground( vec3 direction, vec2 uv ) {

					vec3 sampleDir = sampleHemisphere( direction, uv ) * 0.5 * backgroundBlur;

					#if FEATURE_BACKGROUND_MAP

					sampleDir = normalize( mat3( backgroundRotation ) * direction + sampleDir );
					return backgroundIntensity * sampleEquirectColor( backgroundMap, sampleDir );

					#else

					sampleDir = normalize( envRotation3x3 * direction + sampleDir );
					return environmentIntensity * sampleEquirectColor( envMapInfo.map, sampleDir );

					#endif

				}

				${Eo}
				${Do}
				${Bo}
				${Po}
				${Mo}
				${Co}

				void main() {

					// init
					rng_initialize( gl_FragCoord.xy, seed );
					sobolPixelIndex = ( uint( gl_FragCoord.x ) << 16 ) | uint( gl_FragCoord.y );
					sobolPathIndex = uint( seed );

					// get camera ray
					Ray ray = getCameraRay();

					// inverse environment rotation
					envRotation3x3 = mat3( environmentRotation );
					invEnvRotation3x3 = inverse( envRotation3x3 );
					lightsDenom =
						( environmentIntensity == 0.0 || envMapInfo.totalSum == 0.0 ) && lights.count != 0u ?
							float( lights.count ) :
							float( lights.count + 1u );

					// final color
					gl_FragColor = vec4( 0, 0, 0, 1 );

					// surface results
					SurfaceHit surfaceHit;
					ScatterRecord scatterRec;

					// path tracing state
					RenderState state = initRenderState();
					state.transmissiveTraversals = transmissiveBounces;
					#if FEATURE_FOG

					state.fogMaterial.fogVolume = bvhIntersectFogVolumeHit(
						ray.origin, - ray.direction,
						materialIndexAttribute, materials,
						state.fogMaterial
					);

					#endif

					for ( int i = 0; i < bounces; i ++ ) {

						sobolBounceIndex ++;

						state.depth ++;
						state.traversals = bounces - i;
						state.firstRay = i == 0 && state.transmissiveTraversals == transmissiveBounces;

						int hitType = traceScene( ray, state.fogMaterial, surfaceHit );

						// check if we intersect any lights and accumulate the light contribution
						// TODO: we can add support for light surface rendering in the else condition if we
						// add the ability to toggle visibility of the the light
						if ( ! state.firstRay && ! state.transmissiveRay ) {

							LightRecord lightRec;
							float lightDist = hitType == NO_HIT ? INFINITY : surfaceHit.dist;
							for ( uint i = 0u; i < lights.count; i ++ ) {

								if (
									intersectLightAtIndex( lights.tex, ray.origin, ray.direction, i, lightRec ) &&
									lightRec.dist < lightDist
								) {

									#if FEATURE_MIS

									// weight the contribution
									// NOTE: Only area lights are supported for forward sampling and can be hit
									float misWeight = misHeuristic( scatterRec.pdf, lightRec.pdf / lightsDenom );
									gl_FragColor.rgb += lightRec.emission * state.throughputColor * misWeight;

									#else

									gl_FragColor.rgb += lightRec.emission * state.throughputColor;

									#endif

								}

							}

						}

						if ( hitType == NO_HIT ) {

							if ( state.firstRay || state.transmissiveRay ) {

								gl_FragColor.rgb += sampleBackground( ray.direction, rand2( 2 ) ) * state.throughputColor;
								gl_FragColor.a = backgroundAlpha;

							} else {

								#if FEATURE_MIS

								// get the PDF of the hit envmap point
								vec3 envColor;
								float envPdf = sampleEquirect( envRotation3x3 * ray.direction, envColor );
								envPdf /= lightsDenom;

								// and weight the contribution
								float misWeight = misHeuristic( scatterRec.pdf, envPdf );
								gl_FragColor.rgb += environmentIntensity * envColor * state.throughputColor * misWeight;

								#else

								gl_FragColor.rgb +=
									environmentIntensity *
									sampleEquirectColor( envMapInfo.map, envRotation3x3 * ray.direction ) *
									state.throughputColor;

								#endif

							}
							break;

						}

						uint materialIndex = uTexelFetch1D( materialIndexAttribute, surfaceHit.faceIndices.x ).r;
						Material material = readMaterialInfo( materials, materialIndex );

						#if FEATURE_FOG

						if ( hitType == FOG_HIT ) {

							material = state.fogMaterial;
							state.accumulatedRoughness += 0.2;

						} else if ( material.fogVolume ) {

							state.fogMaterial = material;
							state.fogMaterial.fogVolume = surfaceHit.side == 1.0;

							ray.origin = stepRayOrigin( ray.origin, ray.direction, - surfaceHit.faceNormal, surfaceHit.dist );

							i -= sign( state.transmissiveTraversals );
							state.transmissiveTraversals -= sign( state.transmissiveTraversals );
							continue;

						}

						#endif

						// early out if this is a matte material
						if ( material.matte && state.firstRay ) {

							gl_FragColor = vec4( 0.0 );
							break;

						}

						// if we've determined that this is a shadow ray and we've hit an item with no shadow casting
						// then skip it
						if ( ! material.castShadow && state.isShadowRay ) {

							ray.origin = stepRayOrigin( ray.origin, ray.direction, - surfaceHit.faceNormal, surfaceHit.dist );
							continue;

						}

						SurfaceRecord surf;
						if (
							getSurfaceRecord(
								material, surfaceHit, attributesArray, state.accumulatedRoughness,
								surf
							) == SKIP_SURFACE
						) {

							// only allow a limited number of transparency discards otherwise we could
							// crash the context with too long a loop.
							i -= sign( state.transmissiveTraversals );
							state.transmissiveTraversals -= sign( state.transmissiveTraversals );

							ray.origin = stepRayOrigin( ray.origin, ray.direction, - surfaceHit.faceNormal, surfaceHit.dist );
							continue;

						}

						scatterRec = bsdfSample( - ray.direction, surf );
						state.isShadowRay = scatterRec.specularPdf < rand( 4 );

						bool isBelowSurface = ! surf.volumeParticle && dot( scatterRec.direction, surf.faceNormal ) < 0.0;
						vec3 hitPoint = stepRayOrigin( ray.origin, ray.direction, isBelowSurface ? - surf.faceNormal : surf.faceNormal, surfaceHit.dist );

						// next event estimation
						#if FEATURE_MIS

						gl_FragColor.rgb += directLightContribution( - ray.direction, surf, state, hitPoint );

						#endif

						// accumulate a roughness value to offset diffuse, specular, diffuse rays that have high contribution
						// to a single pixel resulting in fireflies
						// TODO: handle transmissive surfaces
						if ( ! surf.volumeParticle && ! isBelowSurface ) {

							// determine if this is a rough normal or not by checking how far off straight up it is
							vec3 halfVector = normalize( - ray.direction + scatterRec.direction );
							state.accumulatedRoughness += max(
								sin( acosApprox( dot( halfVector, surf.normal ) ) ),
								sin( acosApprox( dot( halfVector, surf.clearcoatNormal ) ) )
							);

							state.transmissiveRay = false;

						}

						// accumulate emissive color
						gl_FragColor.rgb += ( surf.emission * state.throughputColor );

						// skip the sample if our PDF or ray is impossible
						if ( scatterRec.pdf <= 0.0 || ! isDirectionValid( scatterRec.direction, surf.normal, surf.faceNormal ) ) {

							break;

						}

						// if we're bouncing around the inside a transmissive material then decrement
						// perform this separate from a bounce
						bool isTransmissiveRay = ! surf.volumeParticle && dot( scatterRec.direction, surf.faceNormal * surfaceHit.side ) < 0.0;
						if ( ( isTransmissiveRay || isBelowSurface ) && state.transmissiveTraversals > 0 ) {

							state.transmissiveTraversals --;
							i --;

						}

						//

						// handle throughput color transformation
						// attenuate the throughput color by the medium color
						if ( ! surf.frontFace ) {

							state.throughputColor *= transmissionAttenuation( surfaceHit.dist, surf.attenuationColor, surf.attenuationDistance );

						}

						#if FEATURE_RUSSIAN_ROULETTE

						// russian roulette path termination
						uint minBounces = 3u;
						float depthProb = float( state.depth < minBounces );

						float rrProb = luminance( state.throughputColor * scatterRec.color / scatterRec.pdf );
						rrProb /= luminance( state.throughputColor );
						rrProb = sqrt( rrProb );
						rrProb = max( rrProb, depthProb );
						rrProb = min( rrProb, 1.0 );
						if ( rand( 8 ) > rrProb ) {

							break;

						}

						// perform sample clamping here to avoid bright pixels
						state.throughputColor *= min( 1.0 / rrProb, 20.0 );

						#endif

						// adjust the throughput and discard and exit if we find discard the sample if there are any NaNs
						state.throughputColor *= scatterRec.color / scatterRec.pdf;
						if ( any( isnan( state.throughputColor ) ) || any( isinf( state.throughputColor ) ) ) {

							break;

						}

						//

						// prepare for next ray
						ray.direction = scatterRec.direction;
						ray.origin = hitPoint;

					}

					gl_FragColor.a *= opacity;

					#if DEBUG_MODE == 1

					// output the number of rays checked in the path and number of
					// transmissive rays encountered.
					gl_FragColor.rgb = vec3(
						float( state.depth ),
						transmissiveBounces - state.transmissiveTraversals,
						0.0
					);
					gl_FragColor.a = 1.0;

					#endif

				}

			`}),this.setValues(e)}};function*aa(){let{_renderer:o,_fsQuad:e,_blendQuad:t,_primaryTarget:r,_blendTargets:s,_sobolTarget:a,_subframe:i,alpha:c,material:l}=this,d=new Oi,f=new Oi,u=t.material,[n,h]=s;for(;;){c?(u.opacity=this._opacityFactor/(this.samples+1),l.blending=sa,l.opacity=1):(l.opacity=this._opacityFactor/(this.samples+1),l.blending=na);let[g,y,m,p]=i,v=r.width,x=r.height;l.resolution.set(v*m,x*p),l.sobolTexture=a.texture,l.stratifiedTexture.init(20,l.bounces+l.transmissiveBounces+5),l.stratifiedTexture.next(),l.seed++;let b=this.tiles.x||1,T=this.tiles.y||1,w=b*T,S=Math.ceil(v*m),_=Math.ceil(x*p),I=Math.floor(g*v),A=Math.floor(y*x),F=Math.ceil(S/b),R=Math.ceil(_/T);for(let P=0;P<T;P++)for(let D=0;D<b;D++){let M=o.getRenderTarget(),N=o.autoClear,K=o.getScissorTest();o.getScissor(d),o.getViewport(f);let ee=D,ie=P;if(!this.stableTiles){let Xt=this._currentTile%(b*T);ee=Xt%b,ie=~~(Xt/b),this._currentTile=Xt+1}let ki=T-ie-1;r.scissor.set(I+ee*F,A+ki*R,Math.min(F,S-ee*F),Math.min(R,_-ki*R)),r.viewport.set(I,A,S,_),o.setRenderTarget(r),o.setScissorTest(!0),o.autoClear=!1,e.render(o),o.setViewport(f),o.setScissor(d),o.setScissorTest(K),o.setRenderTarget(M),o.autoClear=N,c&&(u.target1=n.texture,u.target2=r.texture,o.setRenderTarget(h),t.render(o),o.setRenderTarget(M)),this.samples+=1/w,D===b-1&&P===T-1&&(this.samples=Math.round(this.samples)),yield}[n,h]=[h,n]}}var No=new ra,zi=class{get material(){return this._fsQuad.material}set material(e){this._fsQuad.material.removeEventListener("recompilation",this._compileFunction),e.addEventListener("recompilation",this._compileFunction),this._fsQuad.material=e}get target(){return this._alpha?this._blendTargets[1]:this._primaryTarget}set alpha(e){this._alpha!==e&&(e||(this._blendTargets[0].dispose(),this._blendTargets[1].dispose()),this._alpha=e,this.reset())}get alpha(){return this._alpha}get isCompiling(){return!!this._compilePromise}constructor(e){this.camera=null,this.tiles=new oa(3,3),this.stableNoise=!1,this.stableTiles=!0,this.samples=0,this._subframe=new Oi(0,0,1,1),this._opacityFactor=1,this._renderer=e,this._alpha=!1,this._fsQuad=new $(new jt),this._blendQuad=new $(new et),this._task=null,this._currentTile=0,this._compilePromise=null,this._sobolTarget=new ot().generate(e),this._primaryTarget=new Ni(1,1,{format:Bi,type:Li,magFilter:Le,minFilter:Le}),this._blendTargets=[new Ni(1,1,{format:Bi,type:Li,magFilter:Le,minFilter:Le}),new Ni(1,1,{format:Bi,type:Li,magFilter:Le,minFilter:Le})],this._compileFunction=()=>{let t=this.compileMaterial(this._fsQuad._mesh);t.then(()=>{this._compilePromise===t&&(this._compilePromise=null)}),this._compilePromise=t},this.material.addEventListener("recompilation",this._compileFunction)}compileMaterial(){return this._renderer.compileAsync(this._fsQuad._mesh)}setCamera(e){let{material:t}=this;t.cameraWorldMatrix.copy(e.matrixWorld),t.invProjectionMatrix.copy(e.projectionMatrixInverse),t.physicalCamera.updateFrom(e);let r=0;e.projectionMatrix.elements[15]>0&&(r=1),e.isEquirectCamera&&(r=2),t.setDefine("CAMERA_TYPE",r),this.camera=e}setSize(e,t){e=Math.ceil(e),t=Math.ceil(t),!(this._primaryTarget.width===e&&this._primaryTarget.height===t)&&(this._primaryTarget.setSize(e,t),this._blendTargets[0].setSize(e,t),this._blendTargets[1].setSize(e,t),this.reset())}getSize(e){e.x=this._primaryTarget.width,e.y=this._primaryTarget.height}dispose(){this._primaryTarget.dispose(),this._blendTargets[0].dispose(),this._blendTargets[1].dispose(),this._sobolTarget.dispose(),this._fsQuad.dispose(),this._blendQuad.dispose(),this._task=null}reset(){let{_renderer:e,_primaryTarget:t,_blendTargets:r}=this,s=e.getRenderTarget(),a=e.getClearAlpha();e.getClearColor(No),e.setRenderTarget(t),e.setClearColor(0,0),e.clearColor(),e.setRenderTarget(r[0]),e.setClearColor(0,0),e.clearColor(),e.setRenderTarget(r[1]),e.setClearColor(0,0),e.clearColor(),e.setClearColor(No,a),e.setRenderTarget(s),this.samples=0,this._task=null,this.material.stratifiedTexture.stableNoise=this.stableNoise,this.stableNoise&&(this.material.seed=0,this.material.stratifiedTexture.reset())}update(){this.material.onBeforeRender(),!this.isCompiling&&(this._task||(this._task=aa.call(this)),this._task.next())}};import{DataTexture as ca,DataUtils as la,EquirectangularReflectionMapping as ua,FloatType as fa,HalfFloatType as ma,LinearFilter as da,LinearMipMapLinearFilter as ha,RGBAFormat as pa,RepeatWrapping as Oo,ShaderMaterial as ga,WebGLRenderTarget as va}from"./three.module.min.js";var Hi=class extends ga{constructor(){super({uniforms:{envMap:{value:null},flipEnvMap:{value:-1}},vertexShader:`
				varying vec2 vUv;
				void main() {

					vUv = uv;
					gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

				}`,fragmentShader:`
				#define ENVMAP_TYPE_CUBE_UV

				uniform samplerCube envMap;
				uniform float flipEnvMap;
				varying vec2 vUv;

				#include <common>
				#include <cube_uv_reflection_fragment>

				${$t}

				void main() {

					vec3 rayDirection = equirectUvToDirection( vUv );
					rayDirection.x *= flipEnvMap;
					gl_FragColor = textureCube( envMap, rayDirection );

				}`}),this.depthWrite=!1,this.depthTest=!1}},Ui=class{constructor(e){this._renderer=e,this._quad=new $(new Hi)}generate(e,t=null,r=null){if(!e.isCubeTexture)throw new Error("CubeToEquirectMaterial: Source can only be cube textures.");let s=e.images[0],a=this._renderer,i=this._quad;t===null&&(t=4*s.height),r===null&&(r=2*s.height);let c=new va(t,r,{type:fa,colorSpace:s.colorSpace}),l=s.height,d=Math.log2(l)-2,f=1/l,u=1/(3*Math.max(Math.pow(2,d),112));i.material.defines.CUBEUV_MAX_MIP=`${d}.0`,i.material.defines.CUBEUV_TEXEL_WIDTH=u,i.material.defines.CUBEUV_TEXEL_HEIGHT=f,i.material.uniforms.envMap.value=e,i.material.uniforms.flipEnvMap.value=e.isRenderTargetTexture?1:-1,i.material.needsUpdate=!0;let n=a.getRenderTarget(),h=a.autoClear;a.autoClear=!0,a.setRenderTarget(c),i.render(a),a.setRenderTarget(n),a.autoClear=h;let g=new Uint16Array(t*r*4),y=new Float32Array(t*r*4);a.readRenderTargetPixels(c,0,0,t,r,y),c.dispose();for(let p=0,v=y.length;p<v;p++)g[p]=la.toHalfFloat(y[p]);let m=new ca(g,t,r,pa,ma);return m.minFilter=ha,m.magFilter=da,m.wrapS=Oo,m.wrapT=Oo,m.mapping=ua,m.needsUpdate=!0,m}dispose(){this._quad.dispose()}};export{Ne as CENTER,Ui as CubeToEquirectGenerator,$ as FullScreenQuad,Rt as MeshBVH,zi as PathTracingRenderer,Qe as PhysicalCamera,Pn as getTextures};
