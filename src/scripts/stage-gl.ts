// The covers are drawn by one WebGL canvas behind the whole stage (the CSS cards above it keep the chips, hover and
// clicks, with their faces see-through). Each card is a grid of quads, the way the reference (pacomepertant.com)
// draws its project planes: its own px are carried through the card's exact transform (`m`, the matrix the card gets
// as its CSS transform) and projected the way CSS projects the stage, so the WebGL plate lands precisely on the CSS
// card. Before that the plate's middle bulges out along its normal (bend, px); after it, in the spiral, the column
// leans right with height (warpK · y²) and the plate's middle sways with the scroll speed (swirl, px). A depth buffer
// sorts and cuts the plates where they meet, so a plate stays bent at any angle, edge-on included, and nothing tears.
const VERT = `attribute vec2 p;uniform mat4 m;uniform vec2 box;uniform float bend;uniform float warpK;uniform float swirl;
uniform float cy;uniform float persp;uniform vec2 axis;uniform vec2 view;varying vec2 vUv;varying float vFace;
void main(){vUv=p*.5+.5;
vec4 w=m*vec4(vUv.x*box.x,(1.-vUv.y)*box.y,bend*cos(1.5708*p.x),1.);
vFace=dot(normalize((m*vec4(0.,0.,1.,0.)).xyz),normalize(vec3(0.,0.,persp)-w.xyz));
w.x+=warpK*(w.y*w.y-cy*cy)+swirl*cos(1.5708*p.y);
float d=(persp-w.z)/persp;
vec2 s=axis+w.xy/d;
gl_Position=vec4((s.x/view.x*2.-1.)*d,(1.-s.y/view.y*2.)*d,clamp(-w.z/8000.,-1.,1.)*d,d);}`;
// same falloff as cappen.com/works: uv is pulled toward the cursor by 1/(1+(d/r)^4 * k). Corners are rounded here
// (8px, --r-card). A plate turning its back to the eye blurs in gradually, by how far it faces away (vFace: the
// cosine between its normal and the line to the camera, through perspective), lightly: a 5×5 tent of reads 0.75% of
// the card apart. Seen from behind the cover reads mirrored, as a real sheet would, with no flip to jump at 90°
const BLUR = `for(int i=-2;i<=2;i++)for(int j=-2;j<=2;j++)bl+=texture2D(t,st+vec2(float(i),float(j))*.0075).rgb*(3.-abs(float(i)))*(3.-abs(float(j)));c=mix(c,bl/81.,b);`;
const BLUR_LIGHT = `for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)bl+=texture2D(t,st+vec2(float(i),float(j))*.0115,2.5).rgb*(2.-abs(float(i)))*(2.-abs(float(j)));c=mix(c,bl/16.,b);`;
const FRAG = `precision highp float;uniform sampler2D t;uniform vec2 mo;uniform vec2 ratio;uniform float k;uniform float z;uniform vec2 box;
uniform float op;varying vec2 vUv;varying float vFace;
void main(){vec2 q=abs(vUv-.5)*box-box*.5+8.;float a=clamp(8.5-length(max(q,0.)),0.,1.)*op;if(a<.004)discard;
vec2 uv=vUv-mo;float d=length(uv)/.8;uv*=1./(1.+pow(d,4.)*k);uv+=mo;
uv=(uv-.5)*z+.5;uv=vec2(uv.x*ratio.x+(1.-ratio.x)*.5,uv.y*ratio.y+(1.-ratio.y)*.5);
vec2 st=vec2(uv.x,1.-uv.y);vec3 c=texture2D(t,st).rgb;
float b=smoothstep(.25,-.35,vFace);
if(b>.002){vec3 bl=vec3(0.);${BLUR}}
gl_FragColor=vec4(c*a,a);}`;
// a super case's aura (the case's `glow`), the light a winner stands in: a golden rim hugging the card, rays fanning up
// from just under its middle, and sparks rising through them. It is a bigger sheet drawn through the card's own
// matrix (pad: px past the card's left, top, right, bottom), bent, leaned and swayed like the plate (a flat sheet
// left a gap under a plate seen from behind, whose middle bulges away from the eye), just before the plate
// itself, outside the depth test (a farther plate cutting into it would show its edge): the plate and every plate
// drawn after it, nearer the eye, cover it. It runs 16px in under the card at full strength, so no seam can open. vL: px from the card's centre
const AURA_VERT = `attribute vec2 p;uniform mat4 m;uniform vec2 box;uniform vec4 pad;uniform float bend;uniform float warpK;uniform float swirl;
uniform float cy;uniform float persp;uniform vec2 axis;uniform vec2 view;varying vec2 vL;
void main(){vec2 uv=p*.5+.5;
vec2 l=vec2(mix(-pad.x,box.x+pad.z,uv.x),mix(box.y+pad.w,-pad.y,uv.y));vL=l-box*.5;
vec4 w=m*vec4(l,bend*cos(1.5708*clamp(vL.x/box.x*2.,-1.,1.)),1.);
w.x+=warpK*(w.y*w.y-cy*cy)+swirl*cos(1.5708*clamp(vL.y/box.y*2.,-1.,1.));
float d=(persp-w.z)/persp;
vec2 s=axis+w.xy/d;
gl_Position=vec4((s.x/view.x*2.-1.)*d,(1.-s.y/view.y*2.)*d,clamp(-w.z/8000.,-1.,1.)*d,d);}`;
// amt: 0..~1.4 (hover brightens it); t: seconds; dark: 1 on the dark theme, where the light adds up instead of tinting
// (gold on a light page only tints, so there it is drawn 1.6× as strong and more opaque)
const AURA_FRAG = `precision highp float;uniform vec2 box;uniform vec4 pad;uniform float amt;uniform float t;uniform float dark;varying vec2 vL;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float spark(vec2 q,float sc,float sp,float th){vec2 g=q/sc+vec2(0.,t*sp);vec2 c=floor(g);vec2 f=fract(g)-.5;float r=h(c);
vec2 o=vec2(h(c+3.1),h(c+7.7))-.5;float d=length(f-o*.6);
return step(th,r)*smoothstep(.16,0.,d)*(.55+.45*sin(t*(2.+r*4.)+r*40.));}
void main(){float s=min(box.x,box.y);
vec2 q=abs(vL)-box*.5+8.;float sd=length(max(q,0.))+min(max(q.x,q.y),0.)-8.;
if(sd<-16.)discard;
float e=max(sd,0.)/s;
float halo=exp(-e*14.)*.75+exp(-e*4.)*.25;
vec2 o=vL-vec2(0.,box.y*.3);float a=atan(o.x,-o.y);
float cone=smoothstep(1.,.1,abs(a));
float r=pow(.5+.5*sin(a*9.+t*.45),3.)*.6+pow(.5+.5*sin(a*23.-t*.8+1.7),4.)*.5+pow(.5+.5*sin(a*41.+t*1.3+.4),6.)*.35;
float up=smoothstep(.0,-.4,vL.y/box.y);
float rays=r*cone*exp(-e*1.6)*(.35+.65*up)*(.85+.15*sin(t*1.7));
float beam=smoothstep(box.x*.55,box.x*.1,abs(vL.x))*up*exp(-e*1.4)*.25;
float sp=(spark(vL,s*.07,1.1,.86)+spark(vL+31.,s*.045,1.7,.9)*.8)*exp(-e*2.)*step(.0,sd);
float core=clamp(halo*.8+beam*.6+sp,0.,1.);
vec3 gold=mix(vec3(1.,.62,.1),vec3(1.,.84,.32),core);
gold=mix(gold,vec3(1.,.97,.82),clamp(sp+halo*.5-.3,0.,1.)*dark);
vec2 rim=vec2(box.x*.5+(vL.x<0.?pad.x:pad.z),box.y*.5+(vL.y<0.?pad.y:pad.w));
float fade=smoothstep(1.,.35,length(vL/rim));
float i=clamp((halo*.6+rays*.3+beam+sp*.7)*amt*fade*mix(1.6,1.,dark),0.,1.);
gl_FragColor=vec4(gold*i,i*mix(.7,.25,dark));}`;

/** One plate to draw this frame: the card's transform, its size, cover and the deformation (see VERT / FRAG). */
export interface Plate {
  tex: WebGLTexture;
  aspect: number; // cover's natural width / height
  m: Float32Array; // the card's transform (column-major), without the back-side mirror
  w: number;
  h: number;
  z: number; // depth of its centre, for back-to-front order
  bend: number;
  warpK: number;
  swirl: number;
  cy: number; // its centre's y in the world (px from the axis), the lean's zero
  op: number;
  warp: number; // hover distortion amount and where (card uv)
  u: number;
  v: number;
  glow: number; // a super case's aura (see AURA_FRAG): 0 = none, 1 at rest, more under the cursor
}

export interface StageGL {
  texture(src: HTMLImageElement | HTMLVideoElement | ImageBitmap): WebGLTexture | null;
  /** A video cover's texture takes the frame the video shows now (same size as the one it was made from). */
  refresh(tex: WebGLTexture, video: HTMLVideoElement): void;
  /** The canvas was resized, which clears it: it needs a draw even when nothing moved. */
  readonly stale: boolean;
  /** The browser took the context away (GPU reset, memory): nothing draws any more. */
  readonly lost: boolean;
  /** ay: the axis' y in the stage (px); it sits mid-width. t: seconds, for the auras' light; dark: the dark theme */
  draw(plates: Plate[], persp: number, ay: number, t?: number, dark?: boolean): void;
  dispose(): void;
}

/** light: phones, where a plate's back is blurred with 9 reads a pixel instead of 25, off smaller mipmaps so no dots show */
export function createStageGL(stage: HTMLElement, light = false): StageGL | null {
  const canvas = document.createElement('canvas');
  canvas.className = 'stage-gl';
  canvas.setAttribute('aria-hidden', 'true');
  const gl = canvas.getContext('webgl', { antialias: true, alpha: true, premultipliedAlpha: true });
  if (!gl) return null;
  const sh = (type: number, src: string) => {
    const o = gl.createShader(type)!;
    gl.shaderSource(o, src);
    gl.compileShader(o);
    return o;
  };
  // both programs read the same quad grid, at the same attribute slot
  const program = (v: string, f: string) => {
    const o = gl.createProgram()!;
    gl.attachShader(o, sh(gl.VERTEX_SHADER, v));
    gl.attachShader(o, sh(gl.FRAGMENT_SHADER, f));
    gl.bindAttribLocation(o, 0, 'p');
    gl.linkProgram(o);
    return o;
  };
  const pr = program(VERT, light ? FRAG.replace(BLUR, BLUR_LIGHT) : FRAG);
  const ar = program(AURA_VERT, AURA_FRAG);
  gl.useProgram(pr);
  // a grid of quads over the card (see VERT)
  const cols = 16;
  const rows = 18;
  const pts: number[] = [];
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) pts.push((i / cols) * 2 - 1, (j / rows) * 2 - 1);
  const ids: number[] = [];
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++) {
      const a = j * (cols + 1) + i;
      const b = a + cols + 1;
      ids.push(a, a + 1, b, a + 1, b + 1, b);
    }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(pts), gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ids), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.enable(gl.DEPTH_TEST);
  gl.depthFunc(gl.LEQUAL);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.clearColor(0, 0, 0, 0);
  const U = (n: string) => gl.getUniformLocation(pr, n);
  const u = {
    m: U('m'), box: U('box'), bend: U('bend'), warpK: U('warpK'), swirl: U('swirl'), cy: U('cy'), persp: U('persp'),
    axis: U('axis'), view: U('view'), mo: U('mo'), ratio: U('ratio'), k: U('k'), z: U('z'), op: U('op'),
  };
  const A = (n: string) => gl.getUniformLocation(ar, n);
  const ua = {
    m: A('m'), box: A('box'), pad: A('pad'), bend: A('bend'), warpK: A('warpK'), swirl: A('swirl'), cy: A('cy'), persp: A('persp'),
    axis: A('axis'), view: A('view'), amt: A('amt'), t: A('t'), dark: A('dark'),
  };
  const texs: WebGLTexture[] = [];
  let vw = 0;
  let vh = 0;
  let stale = true;
  const fit = () => {
    const w = stage.clientWidth;
    const h = stage.clientHeight;
    if (!w || !h) return; // off the page (Work is parked)
    vw = w;
    vh = h;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cw = Math.round(w * dpr);
    const ch = Math.round(h * dpr);
    if (canvas.width === cw && canvas.height === ch) return; // back on the page at the same size: keep the frame
    canvas.width = cw;
    canvas.height = ch;
    gl.viewport(0, 0, canvas.width, canvas.height);
    stale = true;
  };
  const ro = new ResizeObserver(fit);
  ro.observe(stage);
  stage.prepend(canvas); // under the cards: their chips and hover stay on top
  fit();
  return {
    texture(src) {
      const tex = gl.createTexture();
      if (!tex) return null;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, src);
      const mips = light && src instanceof ImageBitmap && src.width === 1024 && src.height === 1024;
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
      if (mips) gl.generateMipmap(gl.TEXTURE_2D);
      texs.push(tex);
      return tex;
    },
    refresh(tex, video) {
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGB, gl.UNSIGNED_BYTE, video);
    },
    get stale() {
      return stale;
    },
    get lost() {
      return gl.isContextLost();
    },
    draw(plates, persp, ay, t = 0, dark = false) {
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      if (!vw) return;
      stale = false;
      if (plates.some((pl) => pl.glow > 0)) {
        gl.useProgram(ar);
        gl.uniform1f(ua.persp, persp);
        gl.uniform2f(ua.axis, vw / 2, ay);
        gl.uniform2f(ua.view, vw, vh);
        gl.uniform1f(ua.t, t);
        gl.uniform1f(ua.dark, dark ? 1 : 0);
        gl.useProgram(pr);
      }
      gl.uniform1f(u.persp, persp);
      gl.uniform2f(u.axis, vw / 2, ay);
      gl.uniform2f(u.view, vw, vh);
      plates.sort((a, b) => a.z - b.z); // back to front, for the soft edges and the fades
      for (const pl of plates) {
        // its aura first, under it (see AURA_VERT): no depth test, so the plate and the nearer ones simply paint over it
        if (pl.glow > 0) {
          gl.useProgram(ar);
          gl.disable(gl.DEPTH_TEST);
          gl.uniformMatrix4fv(ua.m, false, pl.m);
          gl.uniform2f(ua.box, pl.w, pl.h);
          gl.uniform4f(ua.pad, pl.w * 0.5, pl.h * 1.1, pl.w * 0.5, pl.h * 0.4);
          gl.uniform1f(ua.bend, pl.bend);
          gl.uniform1f(ua.warpK, pl.warpK);
          gl.uniform1f(ua.swirl, pl.swirl);
          gl.uniform1f(ua.cy, pl.cy);
          gl.uniform1f(ua.amt, pl.glow * pl.op);
          gl.drawElements(gl.TRIANGLES, ids.length, gl.UNSIGNED_SHORT, 0);
          gl.enable(gl.DEPTH_TEST);
          gl.useProgram(pr);
        }
        gl.bindTexture(gl.TEXTURE_2D, pl.tex);
        gl.uniformMatrix4fv(u.m, false, pl.m);
        gl.uniform2f(u.box, pl.w, pl.h);
        gl.uniform1f(u.bend, pl.bend);
        gl.uniform1f(u.warpK, pl.warpK);
        gl.uniform1f(u.swirl, pl.swirl);
        gl.uniform1f(u.cy, pl.cy);
        gl.uniform1f(u.op, pl.op);
        const ca = pl.w / pl.h;
        gl.uniform2f(u.ratio, Math.min(ca / pl.aspect, 1), Math.min(pl.aspect / ca, 1));
        gl.uniform2f(u.mo, pl.u, pl.v);
        gl.uniform1f(u.k, pl.warp);
        gl.uniform1f(u.z, 1 - 0.14 * pl.warp); // slight push-in so stretched edges never show the border
        gl.drawElements(gl.TRIANGLES, ids.length, gl.UNSIGNED_SHORT, 0);
      }
    },
    // browsers cap live WebGL contexts: free ours when the Work page is torn down
    dispose() {
      ro.disconnect();
      texs.forEach((t) => gl.deleteTexture(t));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      canvas.remove();
    },
  };
}
