// 描画の土台。低い解像度で3Dを描き、輪郭・光のにじみを足して、整数倍に拡大する
import * as T from 'three';
export const NL = 14; // 動く光の数
const V3 = (...a) => new T.Vector3(...a), V4 = (...a) => new T.Vector4(...a);
export const LAYER = { GROUND: 1, CAST: 2, NOREF: 3 }; // 0=通常 1=地面(映り込みに出さない) 2=影を落とす 3=映り込みに出さない
export const U = {
  uSun: { value: V3(-.45, .8, -.38).normalize() }, uSunC: { value: new T.Color(.62, .72, 1.25) }, uSky: { value: new T.Color(.17, .16, .42) }, uGnd: { value: new T.Color(.20, .07, .22) },
  uShM: { value: new T.Matrix4() }, uSh: { value: null }, uShOn: { value: 1 }, uLP: { value: Array.from({ length: NL }, () => V4(0, 0, 0, 1)) }, uLC: { value: Array.from({ length: NL }, () => V3(0, 0, 0)) },
  uFogC: { value: new T.Color(.10, .045, .20) }, uFog: { value: V4(30, 190, .92, 0) }, uTime: { value: 0 }, uLM: { value: null }, uLMs: { value: 1 / 160 }, uClip: { value: 0 },
};
const COMMON = `
uniform vec3 uSun,uSunC,uSky,uGnd,uFogC;uniform vec4 uFog,uLP[${NL}];uniform vec3 uLC[${NL}];uniform sampler2D uSh,uLM;uniform mat4 uShM;uniform float uShOn,uTime,uLMs,uClip;
float shadow(vec3 w,vec3 n){if(uShOn<.5)return 1.;vec4 p=uShM*vec4(w+n*.12,1.);vec3 q=p.xyz*.5+.5;if(q.x<0.||q.y<0.||q.x>1.||q.y>1.)return 1.;vec2 ts=1./vec2(textureSize(uSh,0));float s=0.;for(int i=0;i<4;i++){vec2 o=vec2(float(i&1)-.5,float(i>>1)-.5);s+=step(q.z-.0009,texture2D(uSh,q.xy+o*ts).r);}return s*.25;}
vec3 lights(vec3 w,vec3 n){vec3 a=vec3(0.);for(int i=0;i<${NL};i++){vec3 d=uLP[i].xyz-w;float r=uLP[i].w,k=1.-dot(d,d)/(r*r);if(k<=0.)continue;float nl=max(0.,dot(normalize(d),n)*.75+.25);a+=uLC[i]*k*k*nl;}return a/(1.+.30*max(a.r,max(a.g,a.b)));}
vec3 neon(vec3 w,vec3 n){vec4 l=texture2D(uLM,w.xz*uLMs+.5+n.xz*.012);float h=exp(-max(0.,w.y-1.)*.16);return l.rgb*l.rgb*4.*(.55+.45*abs(n.y))*h;}
vec3 fog(vec3 c,vec3 w){float d=distance(w,cameraPosition);float f=clamp((d-uFog.x)/(uFog.y-uFog.x),0.,1.);f=1.-exp(-f*2.2);f*=uFog.z*mix(1.,.55,clamp(w.y/70.,0.,1.));vec3 g=mix(uFogC*1.5+vec3(.05,.0,.05),uFogC*vec3(.55,.8,1.15),clamp(w.y/60.,0.,1.));return mix(c,g,f);}
float bay(vec2 p){ivec2 i=ivec2(mod(p,4.));int m[16]=int[16](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5);return(float(m[i.x+i.y*4])+.5)/16.;}
`;
// 世界の物体用の材質。opt: map(テクスチャ) inst(個体色) id(輪郭線の対象) dither(半透明を点描で) glow(発光倍率)
export function mat(opt = {}) {
  const u = { ...U, uFlash: { value: V4(1, 1, 1, 0) }, uId: { value: opt.id || 0 }, uA: { value: 1 }, uGlow: { value: opt.glow ?? 1 }, uTint: { value: new T.Color(1, 1, 1) }, uRim: { value: opt.rim ?? 0 }, uMap: { value: opt.map || null }, uScr: { value: V3(0, 0, 0) }, uWob: { value: 0 } };
  const m = new T.ShaderMaterial({
    glslVersion: T.GLSL3, uniforms: u, side: opt.side ?? T.FrontSide, defines: { ...(opt.map ? { TEX: 1 } : {}), ...(opt.inst ? { ICOL: 1 } : {}), ...(opt.dither ? { DITH: 1 } : {}), ...(opt.holo ? { HOLO: 1 } : {}), ...(opt.near ? { NEAR: opt.near.toFixed(2) } : {}) },
    vertexShader: `
      ${opt.map ? '' : 'in vec4 acol;'}
      #ifdef ICOL
      in vec4 icol;
      #endif
      uniform float uWob,uTime;
      out vec4 vC;out vec3 vN,vW;out vec2 vUv;out float vK;
      void main(){vUv=uv;vK=0.;
      #ifdef TEX
        vC=vec4(1.);
      #else
        vC=acol;
      #endif
        vec4 p=vec4(position,1.);vec3 n=normal;
      #ifdef USE_INSTANCING
        p=instanceMatrix*p;n=mat3(instanceMatrix)*n;
      #endif
      #ifdef ICOL
        vC=icol;
      #endif
        vec4 w=modelMatrix*p;vN=normalize(mat3(modelMatrix)*n);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader: `precision highp float;precision highp int;
      #define texture2D texture
      ${COMMON}
      uniform vec4 uFlash;uniform float uId,uA,uGlow,uRim;uniform vec3 uTint,uScr;uniform sampler2D uMap;
      in vec4 vC;in vec3 vN,vW;in vec2 vUv;in float vK;out vec4 o;
      void main(){
        if(uClip>.5&&vW.y<.02)discard;
      #ifdef NEAR
        // 目の前に来た看板や置物は点描で透かす
        if(uClip<.5){float nd=distance(vW,cameraPosition);if(bay(gl_FragCoord.xy*.5)>smoothstep(NEAR*.3,NEAR,nd))discard;}
      #endif
        vec4 c=vC;
      #ifdef TEX
        c=texture2D(uMap,vUv+uScr.xy);
        if(uScr.z>0.&&c.a<.02)discard;
      #endif
      #ifdef DITH
        if(bay(gl_FragCoord.xy*.5)>uA)discard;
      #endif
      #ifdef HOLO
        float ln=step(.35,fract(vW.y*1.6-uTime*.8));if(bay(gl_FragCoord.xy*.5)>uA*(.45+.55*ln))discard;
      #endif
        vec3 N=normalize(vN),alb=c.rgb*c.rgb*uTint;float em=c.a*uGlow;
        float nl=max(0.,dot(N,uSun))*shadow(vW,N);nl=floor(nl*4.+.55)/4.;
        vec3 amb=mix(uGnd,uSky,N.y*.5+.5);
        vec3 V=normalize(cameraPosition-vW);
        vec3 L=amb+uSunC*nl+neon(vW,N)+lights(vW,N);
        vec3 col=alb*L;
        if(uRim>0.){float r=pow(1.-max(0.,dot(N,V)),2.5);col+=uRim*r*(vec3(.35,.45,1.)*.35+neon(vW+N,N)*.5);vec3 H=normalize(V+uSun);float sp=pow(max(0.,dot(N,H)),24.);col+=uRim*floor(sp*3.+.4)/3.*vec3(.5,.55,.8)*.5*(alb+.12);}
        col=mix(col,alb*(1.+em*5.5),clamp(em*3.,0.,1.));
        col=mix(col,uFlash.rgb,uFlash.a);
        col=fog(col,vW);if(any(isnan(col))||any(isinf(col)))col=vec3(0.);
        o=vec4(min(col,vec3(40.)),uId);}`,
  });
  return m;
}
const FS = (frag, uniforms, extra = {}) => new T.ShaderMaterial({ glslVersion: T.GLSL3, uniforms, depthTest: false, depthWrite: false, vertexShader: 'out vec2 v;void main(){v=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'precision highp float;precision highp int;in vec2 v;out vec4 o;\n' + frag, ...extra });

export class View {
  constructor(canvas) {
    this.canvas = canvas;
    const R = this.R = new T.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance', stencil: false }); R.autoClear = false; R.outputColorSpace = T.LinearSRGBColorSpace; R.setPixelRatio(1); R.info.autoReset = false;
    T.ColorManagement.enabled = false;
    this.scene = new T.Scene(); this.scene.matrixWorldAutoUpdate = true;
    this.cam = new T.PerspectiveCamera(58, 16 / 9, .3, 420); for (const l of [0, 1, 2, 3]) this.cam.layers.enable(l);
    this.rcam = new T.PerspectiveCamera(); this.rcam.matrixWorldAutoUpdate = false; this.rcam.layers.set(0);
    this.scam = new T.OrthographicCamera(-46, 46, 46, -46, 1, 220); this.scam.layers.set(LAYER.CAST);
    this.shadowRT = this.rt(1024, 1024, { depth: true, type: T.UnsignedByteType }); U.uSh.value = this.shadowRT.depthTexture;
    this.shMat = new T.MeshBasicMaterial({ colorWrite: false, side: T.DoubleSide });
    this.ss = 2; this.focus = V3(0, 0, 0); this.shk = 0; this.fx = { ca: 0, flash: V4(1, 1, 1, 0), vig: 1, sat: 1, dark: 0, speed: 0 };
    const tri = this.tri = new T.Mesh(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3))); tri.frustumCulled = false;
    this.qs = new T.Scene(); this.qs.add(tri); this.qc = new T.Camera();
    this.uiTex = null; this.mkPasses(); this.zoom = 0;
  }
  rt(w, h, o = {}) { const r = new T.WebGLRenderTarget(w, h, { type: o.type ?? T.HalfFloatType, format: T.RGBAFormat, minFilter: o.lin ? T.LinearFilter : T.NearestFilter, magFilter: o.lin ? T.LinearFilter : T.NearestFilter, depthBuffer: !!o.depth, generateMipmaps: false }); if (o.depth) { r.depthTexture = new T.DepthTexture(w, h, T.UnsignedIntType); } return r; }
  mkPasses() {
    const S = v => ({ value: v });
    // 2x2 をまとめて1ドットに。車などの輪郭は背景との境目を暗い線にする
    this.pDown = FS(`uniform sampler2D c,d;uniform vec2 nf;uniform int ss;uniform float ol;
      float lin(float z){return nf.x*nf.y/(nf.y-z*(nf.y-nf.x));}
      void main(){ivec2 p=ivec2(gl_FragCoord.xy)*ss;vec3 a=vec3(0.);float w=0.;
        for(int y=0;y<ss;y++)for(int x=0;x<ss;x++){vec3 s=texelFetch(c,p+ivec2(x,y),0).rgb;float k=1./(1.+max(s.r,max(s.g,s.b)));a+=s*k;w+=k;}a/=w;
        ivec2 sz=textureSize(c,0)-1;float id=texelFetch(c,p,0).a,z=lin(texelFetch(d,p,0).r);
        if(ol>0.){float e=0.;ivec2 D[4]=ivec2[4](ivec2(1,0),ivec2(-1,0),ivec2(0,1),ivec2(0,-1));
          for(int i=0;i<4;i++){ivec2 q=clamp(p+D[i]*ss,ivec2(0),sz);float i2=texelFetch(c,q,0).a,z2=lin(texelFetch(d,q,0).r);
            if(i2>.01&&(id<.01||abs(i2-id)>.01)&&z2<z+.05)e=1.; // 自分は外側、隣が物体 → 外側に線
            else if(id>.01&&abs(i2-id)<.01&&z-z2>max(.55,z*.05))e=max(e,.55);}
          a=mix(a,vec3(.010,.006,.022),e*ol);}
        o=vec4(a,1.);}`, { c: S(null), d: S(null), nf: S(new T.Vector2()), ss: S(2), ol: S(.92) });
    this.pThr = FS(`uniform sampler2D c;uniform vec2 t;void main(){vec3 a=vec3(0.);for(int i=0;i<4;i++){vec3 s=texture(c,v+vec2(float(i&1)-.5,float(i>>1)-.5)*t*2.).rgb;a+=min(s,vec3(14.));}a*=.25;float l=max(a.r,max(a.g,a.b));o=vec4(a*smoothstep(1.1,3.2,l),1.);}`, { c: S(null), t: S(new T.Vector2()) });
    this.pBlurD = FS(`uniform sampler2D c;uniform vec2 t;void main(){vec3 a=texture(c,v).rgb*4.;a+=texture(c,v+t).rgb+texture(c,v-t).rgb+texture(c,v+vec2(t.x,-t.y)).rgb+texture(c,v-vec2(t.x,-t.y)).rgb;o=vec4(a/8.,1.);}`, { c: S(null), t: S(new T.Vector2()) });
    this.pBlurU = FS(`uniform sampler2D c;uniform vec2 t;uniform float k;void main(){vec3 a=vec3(0.);a+=texture(c,v+vec2(-2.*t.x,0.)).rgb+texture(c,v+vec2(2.*t.x,0.)).rgb+texture(c,v+vec2(0.,2.*t.y)).rgb+texture(c,v-vec2(0.,2.*t.y)).rgb;a+=2.*(texture(c,v+t).rgb+texture(c,v-t).rgb+texture(c,v+vec2(t.x,-t.y)).rgb+texture(c,v-vec2(t.x,-t.y)).rgb);o=vec4(a/12.*k,1.);}`, { c: S(null), t: S(new T.Vector2()), k: S(1) }, { blending: T.AdditiveBlending, transparent: true });
    this.pOut = FS(`uniform sampler2D c,b,ui;uniform float s,ca,sat,vig,dark,time,speed,uiOn,bl;uniform vec4 flash;uniform vec2 lo;
      vec3 tm(vec3 x){x*=.98;return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
      vec3 px(ivec2 p){p=clamp(p,ivec2(0),ivec2(lo)-1);return texelFetch(c,p,0).rgb+texture(b,(vec2(p)+.5)/lo).rgb*bl;}
      void main(){vec2 fp=floor(gl_FragCoord.xy/s);ivec2 p=ivec2(fp);vec2 q=(fp+.5)/lo-.5;vec3 a;
        if(ca>.01){vec2 d=q*ca;a=vec3(px(p+ivec2(round(d*lo*.02))).r,px(p).g,px(p-ivec2(round(d*lo*.02))).b);}else a=px(p);
        // 集中線（加速時）
        if(speed>.01){float an=atan(q.y,q.x*1.6),r=length(q*vec2(1.6,1.));float sg=an*96.;float h=fract(sin(floor(sg)*91.7+floor(time*20.)*7.3)*4375.5);float l=step(.80,h)*step(abs(fract(sg)-.5),.42*smoothstep(.45,1.05,r))*smoothstep(.40+.45*fract(h*17.),1.05,r)*speed;a+=vec3(.6,.8,1.)*l*.7;}
        a=mix(a,flash.rgb*1.6,flash.a);a=tm(a);a=pow(a,vec3(1./2.2));
        float g=dot(a,vec3(.3,.55,.15));a=mix(vec3(g),a,sat);a=mix(a,a*vec3(.80,.72,1.08),(1.-g)*.35);
        float r=length(q*vec2(1.25,1.15));a*=1.-vig*smoothstep(.42,.98,r)*.62;a*=1.-dark;
        if(uiOn>.5){vec4 u=texelFetch(ui,ivec2(p.x,int(lo.y)-1-p.y),0);a=a*(1.-u.a)+u.rgb;}
        o=vec4(a,1.);}`, { c: S(null), b: S(null), ui: S(null), s: S(3), ca: S(0), sat: S(1.12), vig: S(1), dark: S(0), time: S(0), speed: S(0), uiOn: S(0), bl: S(.36), flash: S(V4(1, 1, 1, 0)), lo: S(new T.Vector2()) });
  }
  // 画面いっぱいになる整数倍率を選ぶ
  resize(cssW, cssH, dpr = 1) {
    const pw = Math.max(320, Math.round(cssW * dpr)), ph = Math.max(200, Math.round(cssH * dpr)); let s = Math.max(1, Math.floor(ph / 300)); s = Math.max(1, Math.min(s, Math.floor(pw / 480) || 1)); if (this.zoom) s = this.zoom;
    const W = Math.ceil(pw / s), H = Math.ceil(ph / s); this.canvas.width = pw; this.canvas.height = ph; this.canvas.style.width = cssW + 'px'; this.canvas.style.height = cssH + 'px'; this.R.setSize(pw, ph, false); this.pw = pw; this.ph = ph; this.s = s; if (W === this.W && H === this.H && this.ssNow === this.ss) return; this.W = W; this.H = H; this.ssNow = this.ss;
    for (const r of [this.main, this.lo, this.ref, ...(this.bl || [])]) { r?.depthTexture?.dispose(); r?.dispose(); }
    this.main = this.rt(W * this.ss, H * this.ss, { depth: true }); this.lo = this.rt(W, H, { lin: true }); this.ref = this.rt(W, H, { depth: true, lin: true }); this.bl = []; let w = W, h = H; for (let i = 0; i < 5; i++) { w = Math.max(2, Math.ceil(w / 2)); h = Math.max(2, Math.ceil(h / 2)); this.bl.push(this.rt(w, h, { lin: true })); }
    this.cam.aspect = W / H; this.cam.updateProjectionMatrix(); this.onsize?.(W, H, s);
  }
  // 縦長の画面では左右が切れないように画角を広げる
  setFov(f) { const a = this.cam.aspect; this.cam.fov = a < 1.5 ? Math.min(100, Math.atan(Math.tan(f * Math.PI / 360) * 1.5 / a) * 360 / Math.PI) : f; this.cam.updateProjectionMatrix(); }
  pass(m, rt) { this.tri.material = m; this.R.setRenderTarget(rt); this.R.render(this.qs, this.qc); }
  render() {
    const { R, scene, cam } = this; R.info.reset(); cam.updateMatrixWorld();
    U.uClip.value = 0;
    // 影。カメラの前方を中心に、ドット単位で固定して揺れを防ぐ
    { const s = this.scam, sun = U.uSun.value, tx = 92 / 1024; s.position.copy(sun).multiplyScalar(110); s.lookAt(0, 0, 0); s.updateMatrixWorld(); const f = this.focus.clone().applyMatrix4(s.matrixWorldInverse); f.x = Math.round(f.x / tx) * tx; f.y = Math.round(f.y / tx) * tx; const c = V3(f.x, f.y, -110).applyMatrix4(s.matrixWorld); s.position.copy(c).addScaledVector(sun, 110); s.updateMatrixWorld(); U.uShM.value.multiplyMatrices(s.projectionMatrix, s.matrixWorldInverse);
      scene.overrideMaterial = this.shMat; R.setRenderTarget(this.shadowRT); R.clear(); if (U.uShOn.value) R.render(scene, s); scene.overrideMaterial = null; }
    // 濡れた路面への映り込み。上下を反転した世界を描き、クリップ空間でも反転して面の向きを保つ
    if (this.refOn !== false) { const r = this.rcam, M = new T.Matrix4().makeScale(1, -1, 1); r.projectionMatrix.copy(cam.projectionMatrix); const e = r.projectionMatrix.elements; for (const i of [1, 5, 9, 13]) e[i] *= -1; r.projectionMatrixInverse.copy(r.projectionMatrix).invert(); r.matrixWorldInverse.multiplyMatrices(cam.matrixWorldInverse, M); r.matrixWorld.copy(r.matrixWorldInverse).invert(); U.uClip.value = 1; const sh = U.uShOn.value; U.uShOn.value = 0; R.setRenderTarget(this.ref); R.setClearColor(0x05030c, 1); R.clear(); R.render(scene, r); U.uClip.value = 0; U.uShOn.value = sh; }
    U.uRef && (U.uRef.value = this.ref.texture); if (U.uRes) U.uRes.value.set(this.W * this.ss, this.H * this.ss);
    R.setRenderTarget(this.main); R.setClearColor(0x05030c, 0); R.clear(); R.render(scene, cam);
    const d = this.pDown.uniforms; d.c.value = this.main.texture; d.d.value = this.main.depthTexture; d.nf.value.set(cam.near, cam.far); d.ss.value = this.ss; this.pass(this.pDown, this.lo);
    const t = this.pThr.uniforms; t.c.value = this.lo.texture; t.t.value.set(1 / this.W, 1 / this.H); this.pass(this.pThr, this.bl[0]);
    for (let i = 1; i < 5; i++) { const b = this.pBlurD.uniforms; b.c.value = this.bl[i - 1].texture; b.t.value.set(1 / this.bl[i - 1].width, 1 / this.bl[i - 1].height); this.pass(this.pBlurD, this.bl[i]); }
    for (let i = 4; i > 0; i--) { const b = this.pBlurU.uniforms; b.c.value = this.bl[i].texture; b.t.value.set(.5 / this.bl[i].width, .5 / this.bl[i].height); b.k.value = i === 4 ? 1.3 : 1.0; this.pass(this.pBlurU, this.bl[i - 1]); }
    const o = this.pOut.uniforms, f = this.fx; o.c.value = this.lo.texture; o.b.value = this.bl[0].texture; o.s.value = this.s; o.lo.value.set(this.W, this.H); o.ca.value = f.ca; o.flash.value.copy(f.flash); o.sat.value = 1.12 * f.sat; o.vig.value = f.vig; o.dark.value = f.dark; o.speed.value = f.speed; o.time.value = U.uTime.value; o.uiOn.value = this.uiTex ? 1 : 0; o.ui.value = this.uiTex; this.pass(this.pOut, null);
  }
}
