import { Bone, BufferAttribute, BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Group, Mesh, MeshPhysicalMaterial, MeshStandardMaterial, Skeleton, SkinnedMesh, SphereGeometry, Uint16BufferAttribute, Vector3, type IUniform } from 'three';
import { field, meshFrom, type Limb } from './solid';

/**
 * A horse built from scratch: blended muscle shapes for the body, bones inside it, and real
 * footfall patterns for each gait. It faces +x, its feet are at y = 0, and a unit is a metre.
 */
export type HorseGait = 'stand' | 'walk' | 'trot' | 'canter' | 'gallop';
export interface Coat { id: string; label: string; coat: string; points: string; mane: string; socks: string }
export const coats: Coat[] = [
  { id: 'bay', label: 'Bay', coat: '#7a3f1c', points: '#1a100b', mane: '#120b08', socks: '#1a100b' }, { id: 'chestnut', label: 'Chestnut', coat: '#8f4517', points: '#7a3a14', mane: '#a35a24', socks: '#e9dfd2' },
  { id: 'grey', label: 'Grey', coat: '#a9abad', points: '#4c4e52', mane: '#d9d9d6', socks: '#5a5c60' }, { id: 'palomino', label: 'Palomino', coat: '#c08a43', points: '#b98a4a', mane: '#f0e2c4', socks: '#f0e6d4' }, { id: 'black', label: 'Black', coat: '#17151a', points: '#0d0c0f', mane: '#0b0a0c', socks: '#e6e1da' },
];

const body: Limb[] = [
  { from: [-.42, 1.2, 0], to: [.36, 1.17, 0], r1: .3, r2: .315, blend: .02 }, { from: [-.1, 1.1, 0], to: [.25, 1.08, 0], r1: .27, r2: .27, blend: .12 },
  { from: [-.62, 1.27, .1], to: [-.5, 1.2, .12], r1: .22, r2: .24, blend: .14 }, { from: [-.72, 1.32, 0], to: [-.4, 1.36, 0], r1: .13, r2: .16, blend: .14 },
  { from: [.3, 1.45, 0], to: [.02, 1.36, 0], r1: .085, r2: .11, blend: .16 }, { from: [.52, 1.2, .07], to: [.5, 1.08, .08], r1: .19, r2: .15, blend: .14 },
  { from: [.46, 1.34, 0], to: [.78, 1.7, 0], r1: .23, r2: .15, blend: .14 }, { from: [.78, 1.7, 0], to: [1, 1.95, 0], r1: .145, r2: .105, blend: .08 }, { from: [.42, 1.5, 0], to: [.9, 1.98, 0], r1: .07, r2: .06, blend: .12 },
  { from: [1.02, 1.99, 0], to: [1.2, 1.86, 0], r1: .112, r2: .095, blend: .08 }, { from: [1.06, 1.9, .035], to: [1.14, 1.84, .03], r1: .085, r2: .07, blend: .06 },
  { from: [1.2, 1.87, 0], to: [1.4, 1.69, 0], r1: .082, r2: .062, blend: .07 }, { from: [1.41, 1.68, .018], to: [1.44, 1.63, .018], r1: .054, r2: .046, blend: .04 }, { from: [1.36, 1.64, 0], to: [1.4, 1.6, 0], r1: .036, r2: .032, blend: .03 },
  { from: [1.12, 2.0, .062], to: [1.16, 1.98, .064], r1: .036, r2: .034, blend: .05 },
  { from: [.99, 2.08, .052], to: [1.0, 2.18, .062], r1: .036, r2: .024, blend: .02 }, { from: [1.0, 2.18, .062], to: [1.012, 2.235, .056], r1: .024, r2: .004, blend: .01 },
  // Forelegs
  { from: [.4, 1.26, .15], to: [.5, 1.05, .16], r1: .15, r2: .13, blend: .12 }, { from: [.46, 1.04, .155], to: [.42, .9, .155], r1: .115, r2: .085, blend: .1 }, { from: [.42, .9, .155], to: [.43, .58, .15], r1: .083, r2: .047, blend: .05 },
  { from: [.435, .57, .15], to: [.437, .5, .15], r1: .055, r2: .046, blend: .03 }, { from: [.43, .5, .15], to: [.425, .2, .15], r1: .037, r2: .034, blend: .02 }, { from: [.422, .18, .15], to: [.426, .165, .15], r1: .045, r2: .043, blend: .02 },
  { from: [.43, .16, .15], to: [.465, .08, .15], r1: .035, r2: .043, blend: .02 }, { from: [.468, .06, .15], to: [.478, .045, .15], r1: .056, r2: .062, blend: .015 },
  // Hind legs
  { from: [-.6, 1.16, .15], to: [-.5, .96, .155], r1: .2, r2: .135, blend: .14 }, { from: [-.5, .95, .15], to: [-.68, .68, .145], r1: .118, r2: .062, blend: .08 }, { from: [-.7, .7, .145], to: [-.76, .6, .145], r1: .05, r2: .048, blend: .04 },
  { from: [-.755, .58, .145], to: [-.735, .52, .145], r1: .056, r2: .047, blend: .03 }, { from: [-.735, .52, .145], to: [-.71, .2, .145], r1: .042, r2: .036, blend: .02 }, { from: [-.708, .18, .145], to: [-.704, .165, .145], r1: .047, r2: .045, blend: .02 },
  { from: [-.7, .16, .145], to: [-.665, .08, .145], r1: .036, r2: .044, blend: .02 }, { from: [-.662, .06, .145], to: [-.652, .045, .145], r1: .056, r2: .062, blend: .015 },
];

type Point = readonly [number, number, number];
interface BoneSpec { name: string; parent: string | null; at: Point; /** The stretch of body this bone carries. */ to: Point; reach?: number }
const leg = (side: 1 | -1): BoneSpec[] => { const s = side > 0 ? 'L' : 'R', f = .15 * side, h = .145 * side; return [
  { name: `F1${s}`, parent: 'chest', at: [.44, 1.16, f], to: [.43, .62, f], reach: .8 }, { name: `F2${s}`, parent: `F1${s}`, at: [.435, .55, f], to: [.425, .22, f] }, { name: `F3${s}`, parent: `F2${s}`, at: [.424, .175, f], to: [.478, .03, f] },
  { name: `H1${s}`, parent: 'hips', at: [-.58, 1.2, h], to: [-.52, .98, h], reach: .85 }, { name: `H2${s}`, parent: `H1${s}`, at: [-.5, .95, h], to: [-.74, .62, h] }, { name: `H3${s}`, parent: `H2${s}`, at: [-.755, .585, h], to: [-.71, .22, h] }, { name: `H4${s}`, parent: `H3${s}`, at: [-.706, .175, h], to: [-.652, .03, h] },
]; };
const skeleton: BoneSpec[] = [
  { name: 'root', parent: null, at: [-.1, 1.22, 0], to: [-.05, 1.2, 0], reach: .9 }, { name: 'hips', parent: 'root', at: [-.2, 1.22, 0], to: [-.66, 1.26, 0], reach: 1.25 }, { name: 'chest', parent: 'root', at: [0, 1.22, 0], to: [.46, 1.24, 0], reach: 1.25 },
  { name: 'neck', parent: 'chest', at: [.52, 1.4, 0], to: [.8, 1.74, 0], reach: 1.1 }, { name: 'poll', parent: 'neck', at: [.82, 1.74, 0], to: [.98, 1.92, 0] }, { name: 'head', parent: 'poll', at: [1.02, 1.97, 0], to: [1.42, 1.66, 0], reach: 1.1 }, ...leg(1), ...leg(-1),
];

const away = (p: Vector3, a: Point, b: Point) => { const ab = new Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), ap = new Vector3(p.x - a[0], p.y - a[1], p.z - a[2]); return ap.addScaledVector(ab, -Math.max(0, Math.min(1, ap.dot(ab) / ab.lengthSq()))).length(); };

/** Mesh and bone weights, worked out once and shared by every horse on the page. */
let shared: BufferGeometry | null = null;
function bodyGeometry(): BufferGeometry {
  if (shared) return shared;
  const geometry = meshFrom(field(body), [-1.02, -.03, -.42], [1.56, 2.3, .42], .024), positions = geometry.getAttribute('position') as BufferAttribute;
  const picks = new Uint16Array(positions.count * 4), weights = new Float32Array(positions.count * 4), p = new Vector3();
  for (let vertex = 0; vertex < positions.count; vertex++) {
    p.fromBufferAttribute(positions, vertex);
    const near = skeleton.map((bone, index) => {
      const wrongSide = Math.abs(bone.at[2]) > .1 && Math.sign(bone.at[2]) !== Math.sign(p.z) && Math.abs(p.z) > .012;
      return { index, weight: wrongSide ? 0 : ((bone.reach ?? 1) / (away(p, bone.at, bone.to) + .035)) ** 5 };
    }).sort((a, b) => b.weight - a.weight).slice(0, 4), sum = near.reduce((total, row) => total + row.weight, 0);
    near.forEach((row, slot) => { picks[vertex * 4 + slot] = row.index; weights[vertex * 4 + slot] = row.weight / sum; });
  }
  geometry.setAttribute('skinIndex', new Uint16BufferAttribute(picks, 4)); geometry.setAttribute('skinWeight', new Float32BufferAttribute(weights, 4));
  return shared = geometry;
}

/** Locks of hair: thin ribbons that taper, with a number along them so the wind can move the ends. */
function hair(roots: { at: Vector3; fall: Vector3; out: Vector3; length: number; width: number; /** How far it stands off to lie over what is under it. */ drape?: number }[], segments = 7): BufferGeometry {
  const points: number[] = [], along: number[] = [], faces: number[] = [], normals: number[] = [];
  roots.forEach(({ at, fall, out, length, width, drape }, lock) => {
    const first = points.length / 3, side = new Vector3().crossVectors(fall, out).normalize(), twist = Math.sin(lock * 12.9) * .7;
    const across = side.clone().applyAxisAngle(fall.clone().normalize(), twist);
    for (let step = 0; step <= segments; step++) {
      const share = step / segments, middle = at.clone().addScaledVector(out, drape ? Math.sqrt(share) * drape : Math.sin(share * Math.PI * .6) * length * .22).addScaledVector(fall, share * length), wide = width * (1 - share ** 2.4) * (.55 + Math.sin(Math.min(1, share * 3) * Math.PI / 2) * .45);
      for (const edge of [-1, 1]) { points.push(middle.x + across.x * edge * wide, middle.y + across.y * edge * wide, middle.z + across.z * edge * wide); along.push(share); normals.push(out.x + across.x * edge * .5, out.y + across.y * edge * .5, out.z + across.z * edge * .5); }
      if (step) { const k = first + step * 2; faces.push(k - 2, k - 1, k, k - 1, k + 1, k); }
    }
  });
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(points, 3)); geometry.setAttribute('normal', new Float32BufferAttribute(normals, 3)); geometry.setAttribute('along', new Float32BufferAttribute(along, 1)); geometry.setIndex(faces);
  return geometry;
}
const noisy = (seed: number) => { const value = Math.sin(seed * 127.1) * 43758.5453; return value - Math.floor(value); };

interface Stride { /** When each foot lands, as a share of the stride. */ feet: { FL: number; FR: number; HL: number; HR: number }; stance: number; reach: number; fold: number; bob: number; pitch: number; length: number; nod: number }
/** Metres covered per stride and the order the feet land in, from how horses really move. */
const strides: Record<Exclude<HorseGait, 'stand'>, Stride> = {
  walk: { feet: { HL: 0, FL: .25, HR: .5, FR: .75 }, stance: .62, reach: .36, fold: .75, bob: .012, pitch: .012, length: 1.8, nod: .07 }, trot: { feet: { HL: 0, FR: .02, HR: .5, FL: .52 }, stance: .4, reach: .46, fold: 1.25, bob: .045, pitch: .015, length: 2.8, nod: .03 },
  canter: { feet: { HR: 0, HL: .28, FR: .3, FL: .56 }, stance: .33, reach: .55, fold: 1.45, bob: .06, pitch: .085, length: 3.7, nod: .1 }, gallop: { feet: { HR: 0, HL: .12, FR: .38, FL: .52 }, stance: .24, reach: .74, fold: 1.75, bob: .075, pitch: .1, length: 6, nod: .15 },
};
const smooth = (value: number) => value * value * (3 - 2 * value), wrap = (value: number) => value - Math.floor(value);

export class Horse3D {
  readonly group = new Group();
  /** How far through a stride it is, from 0 to 1. */
  phase = 0;
  /** Feet that came down in the last update, as places in the scene relative to the horse. */
  readonly landed: { x: number; z: number }[] = [];
  private bones: Record<string, Bone> = {};
  private rest: Record<string, Vector3> = {};
  private wind: IUniform<number> = { value: 0 }; private lift: IUniform<number> = { value: 0 }; private flow: IUniform<number> = { value: 0 };
  private paint: Record<'uCoat' | 'uPoints' | 'uSocks' | 'uCloth' | 'uTrim', IUniform<Color>>; private maneMaterial: MeshStandardMaterial;
  private clothOn: IUniform<number>;
  private amount = 0;
  private lean = 0;

  constructor(coat: Coat, { cloth = '#f29bbe', trim = '#0f6b4c', tack = true }: { cloth?: string; trim?: string; tack?: boolean } = {}) {
    this.paint = { uCoat: { value: new Color(coat.coat) }, uPoints: { value: new Color(coat.points) }, uSocks: { value: new Color(coat.socks) }, uCloth: { value: new Color(cloth) }, uTrim: { value: new Color(trim) } };
    this.clothOn = { value: tack ? 1 : 0 };
    const material = new MeshPhysicalMaterial({ roughness: .58, sheen: .3, sheenRoughness: .5, sheenColor: new Color('#ffcf9c'), envMapIntensity: .7 });
    // Colours are painted by where a point is on the resting horse, so edges stay sharp at any distance.
    material.onBeforeCompile = shader => {
      Object.assign(shader.uniforms, this.paint, { uTack: this.clothOn });
      shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRest;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRest = position;');
      shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vRest; uniform vec3 uCoat, uPoints, uSocks, uCloth, uTrim; uniform float uTack; float vCloth;
float grain(vec3 p) { return fract(sin(dot(floor(p), vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
float cloud(vec3 p) { vec3 f = fract(p), i = floor(p); f = f * f * (3. - 2. * f); return mix(mix(mix(grain(i), grain(i + vec3(1,0,0)), f.x), mix(grain(i + vec3(0,1,0)), grain(i + vec3(1,1,0)), f.x), f.y), mix(mix(grain(i + vec3(0,0,1)), grain(i + vec3(1,0,1)), f.x), mix(grain(i + vec3(0,1,1)), grain(i + vec3(1,1,1)), f.x), f.y), f.z); }`)
        .replace('#include <color_fragment>', `#include <color_fragment>
{ float y = vRest.y, x = vRest.x, side = abs(vRest.z); vCloth = 0.;
  float legs = (x < .7) ? smoothstep(.86, .58, y) : 0.;
  vec3 tone = mix(uCoat, uCoat * .62, smoothstep(1.05, .84, y) * .55); tone = mix(tone, uCoat * 1.22, smoothstep(1.3, 1.52, y) * .3);
  tone *= .9 + .2 * cloud(vRest * vec3(7., 9., 9.)); tone *= .96 + .08 * grain(vRest * vec3(90., 260., 90.));
  tone = mix(tone, uPoints, legs);
  bool sockLeg = (x < 0.) || (vRest.z > 0.); if (sockLeg && x < .7) tone = mix(tone, uSocks, smoothstep(.36, .33, y + .012 * cloud(vRest * 30.)));
  float muzzle = smoothstep(1.33, 1.44, x); tone = mix(tone, uPoints * .8, muzzle * .85);
  float blaze = smoothstep(.026, .018, side) * step(1.08, x) * smoothstep(-.02, .015, y - (3.03 - x)); tone = mix(tone, vec3(.9, .87, .82), blaze * (1. - muzzle));
  if (y < .085 && x < .7) tone = vec3(.1, .085, .07) * (1. + .5 * sin(y * 420.) * .2);
  tone = mix(tone, vec3(.02), smoothstep(.018, .012, length(vec2(x - 1.452, y - 1.672))) * step(.012, side));
  if (uTack > .5 && x > -.3 && x < .27) { float drop = .93 + .08 * smoothstep(-.12, -.28, x); float edge = min(min(x + .3, .27 - x), y - drop); if (y > drop) { vCloth = 1.; tone = mix(uCloth, uTrim, step(edge, .035)); tone *= .9 + .1 * grain(vRest * 160.); } if (abs(x - .1) < .035 && y < drop) { vCloth = 1.; tone = uTrim * .7; } }
  diffuseColor.rgb = tone; }`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(roughness, .92, vCloth);');
    };
    const mesh = new SkinnedMesh(bodyGeometry(), material), list: Bone[] = [];
    for (const spec of skeleton) {
      const bone = new Bone(), parent = skeleton.find(other => other.name === spec.parent), at = new Vector3(...spec.at);
      bone.position.copy(parent ? at.sub(new Vector3(...parent.at)) : at); bone.name = spec.name; this.bones[spec.name] = bone; this.rest[spec.name] = bone.position.clone(); list.push(bone);
      if (spec.parent) this.bones[spec.parent]!.add(bone);
    }
    mesh.add(this.bones.root!); mesh.bind(new Skeleton(list)); mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = false;
    this.group.add(mesh);

    this.maneMaterial = new MeshStandardMaterial({ color: coat.mane, roughness: .62, side: DoubleSide });
    this.maneMaterial.onBeforeCompile = shader => {
      Object.assign(shader.uniforms, { uWind: this.wind, uLift: this.lift, uFlow: this.flow });
      shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute float along; uniform float uWind, uLift, uFlow;').replace('#include <begin_vertex>', `#include <begin_vertex>
float loose = pow(along, 1.5); transformed.x -= loose * uFlow * (1. + .25 * sin(uWind * 9. + position.y * 7. + position.z * 11.)); transformed.y += loose * (uLift + uFlow * .72) + loose * uFlow * .16 * sin(uWind * 11. - position.x * 9.); transformed.z += loose * .07 * sin(uWind * 6.3 + position.x * 13. + position.y * 5.) * (.35 + uFlow * 2.);`);
    };
    const v = (x: number, y: number, z: number) => new Vector3(x, y, z), neckAt = v(...skeleton.find(bone => bone.name === 'neck')!.at), pollAt = v(...skeleton.find(bone => bone.name === 'poll')!.at), hipsAt = v(...skeleton.find(bone => bone.name === 'hips')!.at);
    const crest = (share: number) => v(.36 + share * .53, 1.585 + share * .475 - Math.sin(share * Math.PI) * .006, 0);
    const locks = (from: number, to: number, count: number, base: Vector3) => Array.from({ length: count }, (_, index) => { const share = from + (to - from) * index / count, r = noisy(index + from * 90), side = index % 5 ? 1 : -1; return { at: crest(share).add(v(0, -.004, side * .008)).sub(base), fall: v(-.3 + r * .24, -.95, 0).normalize(), out: v(-.04, .16, side).normalize(), length: .24 + r * .13, width: .024 + r * .014, drape: .205 - share * .07 + noisy(index * 11) * .02 }; });
    const add = (name: string, geometry: BufferGeometry) => { const part = new Mesh(geometry, this.maneMaterial); part.castShadow = true; part.frustumCulled = false; this.bones[name]!.add(part); };
    add('neck', hair(locks(0, .62, 96, neckAt))); add('poll', hair(locks(.6, 1, 60, pollAt)));
    const headAt = v(...skeleton.find(bone => bone.name === 'head')!.at);
    add('head', hair(Array.from({ length: 16 }, (_, index) => ({ at: v(1.0 + noisy(index) * .03, 2.1, (index / 15 - .5) * .07).sub(headAt), fall: v(.72, -.62, (noisy(index * 3) - .5) * .4).normalize(), out: v(.5, .8, 0).normalize(), length: .15 + noisy(index * 7) * .07, width: .014 }))));
    add('hips', hair(Array.from({ length: 90 }, (_, index) => { const r = noisy(index), turn = index * 2.4, wide = .018 + r * .03; return { at: v(-.86 + r * .02, 1.37 - r * .06, Math.cos(turn) * wide).sub(hipsAt), fall: v(-.2 - noisy(index * 5) * .16, -.95, Math.cos(turn) * .13).normalize(), out: v(-1, .25, Math.cos(turn) * .3).normalize(), length: .58 + noisy(index * 3) * .28, width: .017 + r * .012 }; }), 10));
    const eye = new MeshPhysicalMaterial({ color: '#120a06', roughness: .06, clearcoat: 1 }), ball = new SphereGeometry(.026, 14, 10);
    for (const side of [-1, 1]) { const ring = new Mesh(ball, eye); ring.position.set(1.148, 1.965, side * .083).sub(headAt); this.bones.head!.add(ring); }
  }

  paintCoat(coat: Coat) { this.paint.uCoat.value.set(coat.coat); this.paint.uPoints.value.set(coat.points); this.paint.uSocks.value.set(coat.socks); this.maneMaterial.color.set(coat.mane); }

  /**
   * Moves on by some metres and seconds. `air` is 0 on the ground and 1 in the middle of a jump;
   * `climb` is how steeply it is going up (positive) or coming down.
   */
  update(dt: number, metres: number, gait: HorseGait, { air = 0, climb = 0, turn = 0 }: { air?: number; climb?: number; turn?: number } = {}) {
    const { bones, rest } = this, moving = gait !== 'stand', stride = strides[moving ? gait : 'walk'];
    this.amount += ((moving ? 1 : 0) - this.amount) * Math.min(1, dt * 5);
    this.landed.length = 0;
    if (moving && air < .05) {
      const step = metres / stride.length, before = this.phase; this.phase = wrap(before + step);
      for (const [foot, lands] of Object.entries(stride.feet)) if (step > 0 && wrap(lands - before) <= step && step < 1) this.landed.push({ x: foot[0] === 'F' ? .8 : -.4, z: foot[1] === 'L' ? .15 : -.15 });
    }
    this.wind.value += dt; const speed = metres / Math.max(.001, dt);
    this.flow.value += (Math.min(.36, speed * .03) - this.flow.value) * Math.min(1, dt * 3); this.lift.value += ((air ? -climb * .16 : 0) - this.lift.value) * Math.min(1, dt * 6);
    this.lean += (turn - this.lean) * Math.min(1, dt * 5);
    const a = this.amount, jump = smooth(Math.min(1, air)), ground = 1 - jump, set = (name: string, angle: number) => { bones[name]!.rotation.z = angle; }, breathe = Math.sin(this.wind.value * 1.7) * .012 * (1 - a);

    for (const side of ['L', 'R'] as const) for (const end of ['F', 'H'] as const) {
      const p = wrap(this.phase - stride.feet[`${end}${side}`]), stance = stride.stance, planted = p < stance, s = planted ? p / stance : (p - stance) / (1 - stance);
      const front = end === 'F', forward = stride.reach * (front ? .92 : .8), back = stride.reach * (front ? .82 : 1);
      const swing = (planted ? forward - (forward + back) * s : -back + (forward + back) * smooth(s)) * a, fold = planted ? 0 : Math.sin(Math.PI * Math.min(1, s * 1.12)) ** 1.3 * stride.fold * a, lag = side === 'L' ? .1 : 0;
      if (front) {
        const tuck = jump * Math.max(0, Math.min(1, 1.15 - Math.max(0, -climb) * 1.5));
        set(`F1${side}`, swing * ground + tuck * (.95 - lag) + (jump - tuck) * .62 + fold * .18 * ground);
        set(`F2${side}`, -fold * ground * 1.02 - tuck * (1.9 - lag)); set(`F3${side}`, (planted ? .32 * Math.sin(Math.PI * s) * a : -fold * .55) * ground - tuck * .7);
      } else {
        const kick = jump * Math.max(0, Math.min(1, .3 + Math.max(0, -climb) * 1.6 + (climb > 0 ? 0 : .25)));
        set(`H1${side}`, (swing * .78 + fold * .26) * ground + jump * (-.5 + kick * .75 - lag)); set(`H2${side}`, (-fold * .62 + swing * -.06) * ground - jump * (.12 + kick * .95));
        set(`H3${side}`, (fold * .74 - (planted ? (s - .5) * .3 * a : 0)) * ground + jump * (-.1 + kick * .95)); set(`H4${side}`, (planted ? .34 * Math.sin(Math.PI * s) * a : -fold * .7) * ground - jump * .6);
      }
    }
    const beat = this.phase * Math.PI * 2, twice = gait === 'trot' || gait === 'walk', bob = Math.sin(beat * (twice ? 2 : 1) + (gait === 'gallop' ? .4 : 0)) * stride.bob * a * ground, pitch = Math.sin(beat + 1.9) * stride.pitch * a * ground;
    const round = Math.sin(beat + .5) * stride.pitch * .9 * a * ground + jump * .1;
    bones.root!.position.set(rest.root!.x, rest.root!.y + bob + breathe * .4 - .03 * a * (gait === 'gallop' ? 1 : .4), 0); bones.root!.rotation.set(this.lean * .22, -this.lean * .1, pitch + climb * .62 * jump);
    set('hips', -round * .7); set('chest', round * .4 + breathe);
    const nod = Math.sin(beat * (gait === 'walk' ? 2 : 1) + 2.6) * stride.nod * a * ground, stretch = gait === 'gallop' ? .34 : gait === 'canter' ? .16 : 0;
    set('neck', -stretch * a * ground + nod * .7 - pitch * .7 - jump * (.18 + climb * .3)); set('poll', -.05 * stretch * a + nod * .3 - jump * .1 + breathe); set('head', stretch * .75 * a * ground - nod * .6 + jump * .24 + breathe * 2);
    bones.neck!.rotation.y = this.lean * -.25; bones.head!.rotation.y = this.lean * -.12;
  }
  dispose() { this.group.traverse(part => { if (part instanceof Mesh && part.geometry !== shared) part.geometry.dispose(); }); this.maneMaterial.dispose(); }
}
