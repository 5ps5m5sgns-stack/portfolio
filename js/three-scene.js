// Three.js hero — atmospheric shader + orbit rings + bloom + mouse parallax
import * as THREE from 'three';
import { EffectComposer }  from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass }      from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';

const canvas = document.getElementById('hero-canvas');
if (!canvas) throw new Error('no canvas');

// ── RENDERER ─────────────────────────────────────────────────
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(canvas.offsetWidth, canvas.offsetHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.4;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene  = new THREE.Scene();
const W = canvas.offsetWidth, H = canvas.offsetHeight;
const camera = new THREE.PerspectiveCamera(58, W / H, 0.1, 100);
camera.position.z = 5.5;

const GOLD  = 0xc9a96e;
const clock = new THREE.Clock();

// ── ATMOSPHERIC SHADER PLANE ─────────────────────────────────
// FBM noise creates a living, breathing gold-indigo nebula behind the crystal
const atmMat = new THREE.ShaderMaterial({
  vertexShader: `
    varying vec2 vUv;
    void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }
  `,
  fragmentShader: `
    uniform float uT;
    uniform vec2  uM;
    varying vec2  vUv;

    float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
    float n(vec2 p){
      vec2 i=floor(p), f=fract(p);
      float a=h(i),b=h(i+vec2(1,0)),c=h(i+vec2(0,1)),d=h(i+vec2(1,1));
      vec2 u=f*f*(3.-2.*f);
      return mix(a,b,u.x)+(c-a)*u.y*(1.-u.x)+(d-b)*u.x*u.y;
    }
    float fbm(vec2 p){
      float v=0.,a=.5;
      for(int i=0;i<4;i++){ v+=a*n(p); p=p*2.1+vec2(.7,.3); a*=.45; }
      return v;
    }

    void main(){
      vec2 uv=vUv, m=uM*.12;
      float warp = fbm(uv*1.8 - m + uT*.04);
      float f    = fbm(uv*2.2 + m + warp*.7 + uT*.03);

      float dist = length(uv - .5);
      float rim  = pow(1.-smoothstep(0.,.82,dist), 2.2);

      vec3 gold  = vec3(.788,.663,.431);
      vec3 indigo= vec3(.11,.09,.26);
      vec3 col   = mix(gold, indigo, sin(uT*.065)*.5+.5) * f * rim * .28;

      gl_FragColor = vec4(col, f*rim*.42);
    }
  `,
  uniforms: { uT:{value:0}, uM:{value:new THREE.Vector2()} },
  transparent: true,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
});
scene.add(new THREE.Mesh(new THREE.PlaneGeometry(14,14), atmMat));

// ── WIREFRAME ICOSAHEDRA ─────────────────────────────────────
const mkWire = (geo, op) => new THREE.Mesh(
  geo,
  new THREE.MeshBasicMaterial({ color: GOLD, wireframe: true, transparent: true, opacity: op })
);
const meshOuter = mkWire(new THREE.IcosahedronGeometry(2.4, 1), 0.50);
const meshMid   = mkWire(new THREE.IcosahedronGeometry(1.65, 0), 0.26);
const meshInner = mkWire(new THREE.OctahedronGeometry(0.95),      0.20);

// ── ORBIT RINGS ──────────────────────────────────────────────
const mkRing = (r, rx, rz) => {
  const m = new THREE.Mesh(
    new THREE.TorusGeometry(r, 0.007, 2, 180),
    new THREE.MeshBasicMaterial({ color: GOLD, transparent: true, opacity: 0.28 })
  );
  m.rotation.x = rx;
  m.rotation.z = rz;
  return m;
};
const ring1 = mkRing(2.9, Math.PI*.30, 0.10);
const ring2 = mkRing(3.3, Math.PI*.10, Math.PI*.40);
const ring3 = mkRing(2.6, Math.PI*.55, Math.PI*.20);

const group = new THREE.Group();
group.add(meshOuter, meshMid, meshInner, ring1, ring2, ring3);
scene.add(group);

// ── PARTICLES — soft circular glow ───────────────────────────
const COUNT = 520;
const pos   = new Float32Array(COUNT * 3);
const szArr = new Float32Array(COUNT);
for (let i = 0; i < COUNT; i++) {
  const r  = 3.8 + Math.random() * 5.5;
  const th = Math.random() * Math.PI * 2;
  const ph = Math.acos(2 * Math.random() - 1);
  pos[i*3]   = r * Math.sin(ph) * Math.cos(th);
  pos[i*3+1] = r * Math.sin(ph) * Math.sin(th);
  pos[i*3+2] = r * Math.cos(ph) * 0.45;
  szArr[i]   = Math.random() * 0.032 + 0.008;
}
const pGeo = new THREE.BufferGeometry();
pGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
pGeo.setAttribute('aSize',    new THREE.BufferAttribute(szArr, 1));

const pMat = new THREE.ShaderMaterial({
  vertexShader: `
    attribute float aSize;
    varying float vA;
    void main(){
      vA = aSize * 26.;
      vec4 mv = modelViewMatrix * vec4(position, 1.);
      gl_PointSize = aSize * (380. / -mv.z);
      gl_Position  = projectionMatrix * mv;
    }
  `,
  fragmentShader: `
    uniform vec3 uC;
    varying float vA;
    void main(){
      float d = length(gl_PointCoord - .5) * 2.;
      float a = (1. - smoothstep(0., 1., d)) * clamp(vA, .07, .55);
      gl_FragColor = vec4(uC, a);
    }
  `,
  uniforms: { uC: {value: new THREE.Color(GOLD)} },
  transparent: true,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
});
scene.add(new THREE.Points(pGeo, pMat));

// ── BLOOM ────────────────────────────────────────────────────
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(W, H), 1.25, 0.52, 0.07);
composer.addPass(bloom);

// ── MOUSE ────────────────────────────────────────────────────
let mx = 0, my = 0, tx = 0, ty = 0;
document.addEventListener('mousemove', e => {
  mx = (e.clientX / window.innerWidth  - .5) * 2;
  my = -(e.clientY / window.innerHeight - .5) * 2;
});

// ── ANIMATE ──────────────────────────────────────────────────
function tick() {
  requestAnimationFrame(tick);
  const t = clock.getElapsedTime();

  tx += (mx * .35 - tx) * .030;
  ty += (my * .28 - ty) * .030;

  meshOuter.rotation.y =  t * .060 + tx;
  meshOuter.rotation.x =  t * .035 + ty;
  meshMid.rotation.y   = -t * .100 + tx * 1.15;
  meshMid.rotation.x   = -t * .070 + ty * 1.15;
  meshInner.rotation.y =  t * .175 + tx * 1.40;
  meshInner.rotation.z =  t * .120;

  ring1.rotation.z += .0018;
  ring2.rotation.y += .0014;
  ring3.rotation.x += .0010;

  // Living pulse on outer shell opacity
  const pulse = Math.sin(t * 1.75) * .09 + .50;
  meshOuter.material.opacity = pulse;
  meshMid.material.opacity   = pulse * .52;

  group.position.x = tx * .18;
  group.position.y = ty * .14;

  atmMat.uniforms.uT.value = t;
  atmMat.uniforms.uM.value.set(mx, my);

  composer.render();
}
tick();

// ── RESIZE ───────────────────────────────────────────────────
window.addEventListener('resize', () => {
  const cw = canvas.offsetWidth, ch = canvas.offsetHeight;
  camera.aspect = cw / ch;
  camera.updateProjectionMatrix();
  renderer.setSize(cw, ch);
  composer.setSize(cw, ch);
  bloom.resolution.set(cw, ch);
});
