import { BackSide, BufferAttribute, BufferGeometry, CanvasTexture, Color, CylinderGeometry, DirectionalLight, DoubleSide, FogExp2, Float32BufferAttribute, HemisphereLight, IcosahedronGeometry, InstancedBufferAttribute, InstancedBufferGeometry, InstancedMesh, Matrix4, Mesh, MeshStandardMaterial, Object3D, PlaneGeometry, Quaternion, RepeatWrapping, ShaderMaterial, SphereGeometry, SRGBColorSpace, Vector3, type IUniform, type Scene } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { dice } from './stage';

export interface Air { top: string; mid: string; low: string; sun: string; sunAt: readonly [number, number, number]; sunPower: number; fill: string; ground: string; fillPower: number; fog: number; stars: number; clouds: number; cloud: string }
export const airs: Record<'day' | 'night' | 'evening' | 'sea' | 'dusk', Air> = {
  day: { top: '#2f7fc4', mid: '#8fc3e6', low: '#dfeaf0', sun: '#fff1d0', sunAt: [-.42, .6, -.52], sunPower: 3.3, fill: '#cfe6ff', ground: '#6d7f45', fillPower: 1.25, fog: .0075, stars: 0, clouds: .62, cloud: '#ffffff' },
  night: { top: '#050b1e', mid: '#14264a', low: '#38507c', sun: '#b9d0ff', sunAt: [-.4, .55, -.5], sunPower: 1.75, fill: '#6b86c4', ground: '#1c2c2a', fillPower: .95, fog: .0095, stars: 1, clouds: .4, cloud: '#46598a' },
  evening: { top: '#33508f', mid: '#d08a78', low: '#ffd39a', sun: '#ffc27d', sunAt: [.8, .24, -.42], sunPower: 3.5, fill: '#b9a7cf', ground: '#6a5a3d', fillPower: 1.05, fog: .006, stars: .12, clouds: .66, cloud: '#ffcfae' },
  sea: { top: '#1c74c4', mid: '#7cc4ea', low: '#e6f2f4', sun: '#fff3d6', sunAt: [.5, .55, -.45], sunPower: 3.4, fill: '#d2ecff', ground: '#4b8a92', fillPower: 1.3, fog: .0026, stars: 0, clouds: .6, cloud: '#ffffff' },
  dusk: { top: '#0b1230', mid: '#3b3a6b', low: '#c77f70', sun: '#ffb27a', sunAt: [-.55, .2, -.7], sunPower: 1.5, fill: '#7f7fb8', ground: '#22253a', fillPower: .9, fog: .008, stars: .8, clouds: .5, cloud: '#8a6a8e' },
};
const noiseGlsl = `
float hash21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash21(i), hash21(i + vec2(1, 0)), f.x), mix(hash21(i + vec2(0, 1)), hash21(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p) { float v = 0., a = .5; for (int i = 0; i < 5; i++) { v += a * noise2(p); p = p * 2.03 + 17.3; a *= .5; } return v; }`;

/** Sky, sun or moon, clouds that drift, stars, haze and the light that belongs to them. */
export class Heaven {
  readonly dome: Mesh<SphereGeometry, ShaderMaterial>; readonly sun: DirectionalLight; readonly fill: HemisphereLight;
  private direction: Vector3;
  constructor(scene: Scene, air: Air, { shadow = 26, map = 2048, far = 900 } = {}) {
    this.direction = new Vector3(...air.sunAt).normalize();
    const colour = (value: string) => ({ value: new Color(value) });
    this.dome = new Mesh(new SphereGeometry(far, 48, 24), new ShaderMaterial({
      side: BackSide, depthWrite: false, fog: false,
      uniforms: { uTop: colour(air.top), uMid: colour(air.mid), uLow: colour(air.low), uSun: colour(air.sun), uCloud: colour(air.cloud), uAt: { value: this.direction }, uTime: { value: 0 }, uStars: { value: air.stars }, uClouds: { value: air.clouds } },
      vertexShader: 'varying vec3 vWay; void main() { vWay = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `varying vec3 vWay; uniform vec3 uTop, uMid, uLow, uSun, uCloud, uAt; uniform float uTime, uStars, uClouds; ${noiseGlsl}
void main() { vec3 way = normalize(vWay); float h = max(way.y, 0.), near = max(dot(way, uAt), 0.);
  vec3 tone = mix(uLow, uMid, smoothstep(0., .22, h)); tone = mix(tone, uTop, smoothstep(.14, .75, h));
  if (uStars > 0.) { vec2 grid = vec2(atan(way.z, way.x) * 60., way.y * 90.); vec2 cell = floor(grid); float pick = hash21(cell); float star = smoothstep(.986, 1., pick) * smoothstep(.36, .0, length(fract(grid) - .5 - (vec2(hash21(cell + 3.1), hash21(cell + 7.7)) - .5) * .5)); tone += star * uStars * smoothstep(.04, .3, h) * (.7 + .3 * sin(uTime * 2. + pick * 900.)) * 1.5; }
  tone += uSun * (pow(near, 900.) * 6. + pow(near, 60.) * .3 + pow(near, 7.) * .14);
  if (way.y > .015) { vec2 p = way.xz / (way.y + .13) * 1.15 + uTime * .006; float cover = fbm(p + fbm(p * 1.7) * .5), body = smoothstep(1. - uClouds, 1.12 - uClouds * .45, cover) * smoothstep(.015, .16, way.y);
    float lit = smoothstep(-.1, .45, cover - fbm(p + uAt.xz * .16 + .3) + .16); tone = mix(tone, mix(uCloud * .74 + uMid * .12, uCloud * 1.05 + uSun * .06, lit), body * .88); }
  gl_FragColor = vec4(tone, 1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`,
    }));
    this.dome.renderOrder = -10; this.dome.frustumCulled = false; scene.add(this.dome);
    scene.fog = new FogExp2(new Color(air.low).lerp(new Color(air.mid), .35), air.fog);
    this.fill = new HemisphereLight(air.fill, air.ground, air.fillPower); scene.add(this.fill);
    this.sun = new DirectionalLight(air.sun, air.sunPower); this.sun.castShadow = true; this.sun.shadow.mapSize.set(map, map); this.sun.shadow.bias = -.0006; this.sun.shadow.normalBias = .03;
    Object.assign(this.sun.shadow.camera, { left: -shadow, right: shadow, top: shadow, bottom: -shadow, near: 1, far: 160 }); scene.add(this.sun, this.sun.target);
    this.follow(0, 0, 0);
  }
  /** Keeps the sky and the shadows around the place that matters. */
  follow(x: number, y: number, z: number) { this.dome.position.set(x, 0, z); this.sun.target.position.set(x, y, z); this.sun.position.set(x, y, z).addScaledVector(this.direction, 70); }
  update(time: number) { this.dome.material.uniforms.uTime!.value = time; }
}

/** The lie of the land, as one formula that both the page and the graphics card work out. */
export interface Land { height: (x: number, z: number) => number; path: (x: number) => number }
export const trailLand: Land = {
  path: x => Math.sin(x * .011) * 9 + Math.sin(x * .027 + 1.3) * 3.2,
  height(x, z) { const off = Math.abs(z - this.path(x)), rise = Math.min(1, Math.max(0, (off - 5) / 34)); return rise * rise * (Math.sin(x * .021 + z * .013) * 3.4 + Math.sin(z * .047 - x * .012) * 2.6 + 4.6 + Math.sin(x * .09 + z * .07) * .5) + Math.sin(x * .13) * Math.sin(z * .17) * .06; },
};
const landGlsl = `
float pathAt(float x) { return sin(x * .011) * 9. + sin(x * .027 + 1.3) * 3.2; }
float landAt(vec2 p) { float off = abs(p.y - pathAt(p.x)), rise = clamp((off - 5.) / 34., 0., 1.); return rise * rise * (sin(p.x * .021 + p.y * .013) * 3.4 + sin(p.y * .047 - p.x * .012) * 2.6 + 4.6 + sin(p.x * .09 + p.y * .07) * .5) + sin(p.x * .13) * sin(p.y * .17) * .06; }`;

/** Rolling meadow with a worn trail through it. It moves along with the camera, so it never ends. */
export class Meadow {
  readonly mesh: Mesh; private step: number;
  constructor(scene: Scene, dark: boolean, light: boolean) {
    const size = 260, cells = light ? 130 : 200; this.step = size / cells;
    const geometry = new PlaneGeometry(size, size, cells, cells); geometry.rotateX(-Math.PI / 2);
    const material = new MeshStandardMaterial({ roughness: 1, envMapIntensity: .25 });
    material.onBeforeCompile = shader => {
      shader.uniforms.uDim = { value: dark ? .55 : 1 };
      shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>\nvarying vec2 vPlace;${landGlsl}`)
        .replace('#include <beginnormal_vertex>', 'vec2 place = (modelMatrix * vec4(position, 1.)).xz; vPlace = place; float e = .7; vec3 objectNormal = normalize(vec3(landAt(place - vec2(e, 0.)) - landAt(place + vec2(e, 0.)), 2. * e, landAt(place - vec2(0., e)) - landAt(place + vec2(0., e))));')
        .replace('#include <begin_vertex>', 'vec3 transformed = position; transformed.y += landAt(vPlace);');
      shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vPlace; uniform float uDim; ${noiseGlsl} float pathAt(float x) { return sin(x * .011) * 9. + sin(x * .027 + 1.3) * 3.2; }`)
        .replace('#include <color_fragment>', `float wide = fbm(vPlace * .06), fine = fbm(vPlace * 1.4), grain2 = noise2(vPlace * 24.);
vec3 grass = mix(vec3(.09, .17, .035), vec3(.23, .30, .07), wide); grass = mix(grass, vec3(.33, .31, .1), smoothstep(.55, .8, fbm(vPlace * .021 + 4.)) * .55); grass *= .72 + fine * .55;
float off = abs(vPlace.y - pathAt(vPlace.x)) + (fbm(vPlace * .8) - .5) * 1.5; vec3 soil = mix(vec3(.24, .155, .085), vec3(.42, .29, .175), fine) * (.78 + grain2 * .4);
float worn = smoothstep(2.5, 1.7, off); diffuseColor.rgb = mix(grass, soil, worn) * uDim;`);
    };
    this.mesh = new Mesh(geometry, material); this.mesh.receiveShadow = true; this.mesh.frustumCulled = false; scene.add(this.mesh);
  }
  follow(x: number, z: number) { this.mesh.position.set(Math.round(x / this.step) * this.step, 0, Math.round(z / this.step) * this.step); }
}

/** Thousands of blades that bend in the wind. One draw call: each blade wraps around to stay near the camera. */
export class Grass {
  readonly mesh: Mesh<InstancedBufferGeometry, MeshStandardMaterial>; private time: IUniform<number> = { value: 0 }; private centre: IUniform<Vector3> = { value: new Vector3() };
  constructor(scene: Scene, count: number, dark: boolean, [long, wide]: readonly [number, number] = [64, 44]) {
    const blade = new InstancedBufferGeometry(), random = dice(7);
    blade.setAttribute('position', new Float32BufferAttribute([-.5, 0, 0, .5, 0, 0, -.36, .5, 0, .36, .5, 0, 0, 1, 0], 3)); blade.setAttribute('normal', new Float32BufferAttribute([0, 1, .3, 0, 1, .3, 0, 1, .3, 0, 1, .3, 0, 1, .3], 3)); blade.setIndex([0, 1, 2, 2, 1, 3, 2, 3, 4]);
    const seeds = new Float32Array(count * 4); for (let index = 0; index < count; index++) seeds.set([random() * long, random() * wide, random(), random()], index * 4);
    blade.setAttribute('seed', new InstancedBufferAttribute(seeds, 4)); blade.instanceCount = count;
    const material = new MeshStandardMaterial({ roughness: .85, side: DoubleSide, envMapIntensity: .3 });
    material.onBeforeCompile = shader => {
      Object.assign(shader.uniforms, { uTime: this.time, uCentre: this.centre, uArea: { value: new Vector3(long, wide, dark ? .5 : 1) } });
      shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>\nattribute vec4 seed; uniform float uTime; uniform vec3 uCentre, uArea; varying vec3 vTone; ${noiseGlsl}${landGlsl}`)
        .replace('#include <begin_vertex>', `vec2 spot = mod(seed.xy - uCentre.xz, uArea.xy) - uArea.xy * .5 + uCentre.xz; float off = abs(spot.y - pathAt(spot.x));
vec2 cellId = floor(spot * 4.); float patchy = noise2(spot * .35), flower = step(.965, seed.w) * step(.45, patchy);
float tall = (.13 + seed.z * .24) * (.55 + patchy * .9) * smoothstep(1.7, 3.1, off + (seed.w - .5)); tall += flower * .14 * smoothstep(2., 3., off);
float edge = smoothstep(uArea.x * .5, uArea.x * .36, abs(spot.x - uCentre.x)) * smoothstep(uArea.y * .5, uArea.y * .38, abs(spot.y - uCentre.z)); tall *= edge;
float turn = seed.w * 6.283, c = cos(turn), s = sin(turn), wide = mix(.03, .055, seed.z) * (1. + flower * position.y * 1.6); vec3 blade = vec3(position.x * wide * c, position.y * tall, position.x * wide * s);
float gust = noise2(spot * .12 + vec2(uTime * .9, uTime * .3)), bend = position.y * position.y * tall * (.35 + gust * .95 + .12 * sin(uTime * 5. + seed.w * 40.)); blade.x -= bend * .9; blade.z += bend * (seed.z - .5) * .9; blade.y -= bend * bend * .6;
vec3 transformed = vec3(spot.x + blade.x, landAt(spot) + blade.y, spot.y + blade.z);
vec3 low = vec3(.11, .19, .04), high = mix(vec3(.3, .44, .09), vec3(.56, .54, .2), seed.z * .8 * patchy); vTone = mix(low, high, position.y * position.y * .8 + .2);
vec3 petal = seed.z < .33 ? vec3(.95, .62, .75) : seed.z < .66 ? vec3(.98, .93, .8) : vec3(.95, .75, .2); vTone = mix(vTone, petal, flower * smoothstep(.45, .75, position.y)) * uArea.z;`);
      shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vTone;').replace('#include <color_fragment>', 'diffuseColor.rgb = vTone;').replace('#include <normal_fragment_begin>', 'float faceDirection = 1.; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;');
    };
    this.mesh = new Mesh(blade, material); this.mesh.frustumCulled = false; this.mesh.receiveShadow = true; scene.add(this.mesh);
  }
  update(time: number, x: number, z: number) { this.time.value = time; this.centre.value.set(x, 0, z); }
}

/** A small picture drawn in the browser, used as the surface of something. */
export function picture(width: number, height: number, draw: (context: CanvasRenderingContext2D, random: () => number) => void, repeat?: readonly [number, number], seed = 3): CanvasTexture {
  const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height; draw(canvas.getContext('2d')!, dice(seed));
  const texture = new CanvasTexture(canvas); texture.colorSpace = SRGBColorSpace; texture.anisotropy = 4;
  if (repeat) { texture.wrapS = texture.wrapT = RepeatWrapping; texture.repeat.set(...repeat); }
  return texture;
}
export const woodPicture = (base: string, dark: string, repeat?: readonly [number, number]) => picture(256, 256, (c, random) => { c.fillStyle = base; c.fillRect(0, 0, 256, 256); for (let i = 0; i < 90; i++) { c.strokeStyle = dark; c.globalAlpha = .08 + random() * .28; c.lineWidth = .6 + random() * 2.2; const y = random() * 256, wave = random() * 9; c.beginPath(); c.moveTo(0, y); for (let x = 0; x <= 256; x += 16) c.lineTo(x, y + Math.sin(x * .03 + i) * wave); c.stroke(); } for (let i = 0; i < 4; i++) { c.globalAlpha = .4; c.beginPath(); c.ellipse(random() * 256, random() * 256, 11, 5, 0, 0, 7); c.stroke(); } }, repeat);
const leaves = (dark: string, middle: string, bright: string, slim: boolean) => picture(128, 128, (c, random) => {
  for (let i = 0; i < (slim ? 46 : 34); i++) { const x = 20 + random() * 88, y = 20 + random() * 88, long = slim ? 15 + random() * 11 : 11 + random() * 9, turn = random() * 6.3; c.save(); c.translate(x, y); c.rotate(turn); c.fillStyle = [dark, middle, middle, bright][Math.floor(random() * 4)]!; c.beginPath(); c.ellipse(0, 0, long, slim ? 2.4 : long * .46, 0, 0, 7); c.fill(); c.restore(); }
});
/** A crown of leaf cards whose light falls as if it were one round mass. */
function crown(cards: number, blobs: readonly (readonly [number, number, number, number])[], card: number, seed: number): BufferGeometry {
  const random = dice(seed), positions: number[] = [], normals: number[] = [], uvs: number[] = [], faces: number[] = [], way = new Vector3(), a = new Vector3(), b = new Vector3(), at = new Vector3();
  for (let index = 0; index < cards; index++) {
    const [bx, by, bz, radius] = blobs[index % blobs.length]!; way.set(random() - .5, random() - .42, random() - .5).normalize(); at.copy(way).multiplyScalar(radius * (.72 + random() * .34)).add(new Vector3(bx, by, bz));
    a.set(random() - .5, random() - .5, random() - .5).cross(way).normalize(); b.copy(way).cross(a).normalize().applyAxisAngle(a, (random() - .5) * 1.5); const size = card * (.7 + random() * .6), first = positions.length / 3;
    for (const [u, v] of [[0, 0], [1, 0], [0, 1], [1, 1]] as const) { positions.push(at.x + (a.x * (u - .5) + b.x * (v - .5)) * size, at.y + (a.y * (u - .5) + b.y * (v - .5)) * size, at.z + (a.z * (u - .5) + b.z * (v - .5)) * size); normals.push(way.x, way.y + .25, way.z); uvs.push(u, v); }
    faces.push(first, first + 1, first + 2, first + 2, first + 1, first + 3);
  }
  const geometry = new BufferGeometry(); geometry.setAttribute('position', new Float32BufferAttribute(positions, 3)); geometry.setAttribute('normal', new Float32BufferAttribute(normals, 3)); geometry.setAttribute('uv', new Float32BufferAttribute(uvs, 2)); geometry.setIndex(faces); return geometry;
}
/** Moves every point a little, so nothing made of simple shapes looks machine made. */
export function roughen(geometry: BufferGeometry, amount: number, scale: number, seed = 1): BufferGeometry {
  const at = geometry.getAttribute('position') as BufferAttribute, p = new Vector3();
  for (let index = 0; index < at.count; index++) { p.fromBufferAttribute(at, index); const wave = Math.sin(p.x * scale + seed) + Math.sin(p.y * scale * 1.3 + seed * 2.1) + Math.sin(p.z * scale * .9 + seed * 3.7) + .5 * Math.sin((p.x + p.y - p.z) * scale * 2.3 + seed); p.multiplyScalar(1 + wave * amount * .3); at.setXYZ(index, p.x, p.y, p.z); }
  geometry.computeVertexNormals(); return geometry;
}
const trunk = (height: number, radius: number) => { const main = new CylinderGeometry(radius * .45, radius, height, 8, 5); main.translate(0, height / 2, 0); const at = main.getAttribute('position') as BufferAttribute; for (let index = 0; index < at.count; index++) { const y = at.getY(index); at.setX(index, at.getX(index) + Math.sin(y * .9) * .09); if (y < .1) { at.setX(index, at.getX(index) * 1.5); at.setZ(index, at.getZ(index) * 1.5); } } main.computeVertexNormals(); return main; };
const branch = (from: Vector3, to: Vector3, radius: number) => { const way = to.clone().sub(from), limb = new CylinderGeometry(radius * .4, radius, way.length(), 5); limb.applyMatrix4(new Matrix4().compose(from.clone().addScaledVector(way, .5), new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), way.clone().normalize()), new Vector3(1, 1, 1))); return limb; };

/** Things that stand along the way. When the camera has passed one, it is put down again further on. */
export class Woods {
  private kinds: { meshes: InstancedMesh[]; count: number }[] = []; private marker = new Object3D(); private spots: { kind: number; slot: number; x: number }[] = []; private random = dice(23); private wind: IUniform<number> = { value: 0 };
  constructor(scene: Scene, private land: Land, { count, dark, light, near = 8, reach = 74, from = -40, length = 210, beyond = false }: { count: number; dark: boolean; light: boolean; near?: number; reach?: number; from?: number; length?: number; /** Only on the far side, so that nothing stands in front of the camera. */ beyond?: boolean }) {
    this.near = near; this.beyond = beyond; this.reach = reach; this.length = length;
    const bark = new MeshStandardMaterial({ map: woodPicture('#5d4a38', '#2a1f16', [2, 3]), roughness: 1, color: dark ? '#6d7690' : '#ffffff' }), birch = new MeshStandardMaterial({ map: picture(128, 256, (c, r) => { c.fillStyle = '#e3ded3'; c.fillRect(0, 0, 128, 256); c.fillStyle = '#2b2723'; for (let i = 0; i < 46; i++) { c.globalAlpha = .4 + r() * .5; c.fillRect(r() * 128, r() * 256, 6 + r() * 26, 1 + r() * 4); } }, [1, 2]), roughness: .9, color: dark ? '#7f8ab0' : '#ffffff' });
    const leaf = (texture: CanvasTexture, tint: string) => { const material = new MeshStandardMaterial({ map: texture, alphaTest: .42, side: DoubleSide, roughness: .85, color: new Color(tint).multiplyScalar(dark ? .5 : 1), envMapIntensity: .3 }); material.onBeforeCompile = shader => { shader.uniforms.uWind = this.wind; shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nuniform float uWind;').replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat sway = sin(uWind * 1.7 + position.x * 1.3 + position.y) * .06 + sin(uWind * 4.1 + position.z * 3.) * .025; transformed.x += sway * position.y * .22; transformed.z += sway * .6;'); shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection = 1.; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;'); }; return material; };
    const v = (x: number, y: number, z: number) => new Vector3(x, y, z), dense = light ? .55 : 1;
    const oakWood = mergeGeometries([trunk(3.6, .3), branch(v(.1, 2, 0), v(1.5, 3.7, .3), .13), branch(v(.1, 2.3, 0), v(-1.3, 3.9, -.5), .12), branch(v(0, 2.6, 0), v(.2, 4.4, 1.2), .1)])!;
    const kinds: [BufferGeometry, MeshStandardMaterial, BufferGeometry, MeshStandardMaterial, number][] = [
      [oakWood, bark, crown(Math.round(300 * dense), [[0, 4.9, 0, 1.6], [1.4, 4.2, .4, 1.15], [-1.35, 4.3, -.5, 1.2], [.2, 4.3, 1.3, 1.05], [-.2, 4.2, -1.3, 1.05]], 1.05, 4), leaf(leaves('#2c4a17', '#4c7426', '#7e9d3a', false), '#ffffff'), .42],
      [trunk(6, .12), birch, crown(Math.round(190 * dense), [[0, 5.4, 0, 1.05], [.3, 4.3, .2, .95], [-.25, 6.3, 0, .75]], .85, 9), leaf(leaves('#58731f', '#86a033', '#c0c352', false), '#ffffff'), .24],
      [trunk(5.6, .17), bark, crown(Math.round(260 * dense), Array.from({ length: 9 }, (_, i) => [0, 1.5 + i * .62, 0, 1.45 * (1 - i / 10)] as const), .95, 12), leaf(leaves('#12291c', '#1e4129', '#365f39', true), '#ffffff'), .34],
    ];
    const shares = kinds.map(kind => Math.max(2, Math.round(count * kind[4])));
    kinds.forEach(([wood, woodMaterial, leafs, leafMaterial], kind) => {
      const meshes = [new InstancedMesh(wood, woodMaterial, shares[kind]!), new InstancedMesh(leafs, leafMaterial, shares[kind]!)]; for (const mesh of meshes) { mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = false; scene.add(mesh); } this.kinds.push({ meshes, count: shares[kind]! });
      for (let slot = 0; slot < shares[kind]!; slot++) { const spot = { kind, slot, x: from + this.random() * length }; this.spots.push(spot); this.put(spot); }
    });
    // Stones and bushes lie closer to the path.
    const stone = new InstancedMesh(roughen(new IcosahedronGeometry(1, 3), .34, 2.6), new MeshStandardMaterial({ color: dark ? '#4c566e' : '#8d8a80', roughness: .95 }), 26), bush = new InstancedMesh(crown(Math.round(90 * dense), [[0, .4, 0, .62], [.5, .3, .2, .45], [-.45, .3, -.1, .45]], .55, 31), leaf(leaves('#33551c', '#557f2c', '#8dab45', false), '#ffffff'), 34);
    for (const mesh of [stone, bush]) { mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = false; scene.add(mesh); const kind = this.kinds.push({ meshes: [mesh], count: mesh.count }) - 1; for (let slot = 0; slot < mesh.count; slot++) { const spot = { kind, slot, x: from + this.random() * length }; this.spots.push(spot); this.put(spot); } }
  }
  private near: number; private reach: number; private length: number; private beyond: boolean;
  private put({ kind, slot, x }: { kind: number; slot: number; x: number }) {
    const { random, marker, land } = this, small = kind > 2, side = random() < .5 || this.beyond ? -1 : 1, off = small ? 3.6 + random() ** 1.5 * 22 : this.near + random() ** 1.7 * (this.reach - this.near), z = land.path(x) + side * off, size = kind === 3 ? .16 + random() ** 2 * .75 : kind === 4 ? .7 + random() * .9 : .8 + random() * .65;
    marker.position.set(x, land.height(x, z) - (kind === 3 ? size * .35 : .06), z); marker.rotation.set(0, random() * 6.3, small ? 0 : (random() - .5) * .07); marker.scale.set(size, size * (small ? .75 + random() * .3 : .9 + random() * .25), size); marker.updateMatrix();
    for (const mesh of this.kinds[kind]!.meshes) { mesh.setMatrixAt(slot, marker.matrix); mesh.instanceMatrix.needsUpdate = true; }
  }
  update(time: number, x: number, behind = 26) { this.wind.value = time; for (const spot of this.spots) if (spot.x < x - behind) { spot.x += this.length; this.put(spot); } }
}

/** Far hills. They keep their distance, as far hills do. */
export function farHills(scene: Scene, colours: readonly string[], radius = 420, height = 60, floor = -8): Mesh[] {
  return colours.map((colour, ring) => {
    const around = 220, positions: number[] = [], faces: number[] = [], far = radius * (1 - ring * .2);
    for (let index = 0; index <= around; index++) { const turn = index / around * Math.PI * 2, rise = height * (1 - ring * .34) * (.42 + .34 * Math.sin(turn * 5 + ring * 2) + .2 * Math.sin(turn * 13 + ring) + .1 * Math.abs(Math.sin(turn * 29 + ring * 5)) + .05 * Math.sin(turn * 61)); positions.push(Math.cos(turn) * far, floor, Math.sin(turn) * far, Math.cos(turn) * far, floor + Math.max(4, rise), Math.sin(turn) * far); if (index) { const k = index * 2; faces.push(k - 2, k - 1, k, k, k - 1, k + 1); } }
    const geometry = new BufferGeometry(); geometry.setAttribute('position', new Float32BufferAttribute(positions, 3)); geometry.setIndex(faces); geometry.computeVertexNormals();
    const mesh = new Mesh(geometry, new MeshStandardMaterial({ color: colour, side: DoubleSide, roughness: 1, fog: false, envMapIntensity: 0 })); mesh.renderOrder = -9 + ring; mesh.frustumCulled = false; scene.add(mesh); return mesh;
  });
}

