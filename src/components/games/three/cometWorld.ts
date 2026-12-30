import { AdditiveBlending, BackSide, BufferAttribute, BufferGeometry, CapsuleGeometry, Color, ConeGeometry, CylinderGeometry, DirectionalLight, DoubleSide, ExtrudeGeometry, FrontSide, Group, HemisphereLight, IcosahedronGeometry, LatheGeometry, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, PointLight, RingGeometry, Shape, ShaderMaterial, SphereGeometry, Vector2, Vector3 } from 'three';
import type { Rock } from '../cometRules';
import { glare, Specks } from './specks';
import { clamp, dice, mixTo, World, type WorldLook } from './stage';

const noise3 = `
float h31(vec3 p) { p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float n3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(h31(i), h31(i + vec3(1,0,0)), f.x), mix(h31(i + vec3(0,1,0)), h31(i + vec3(1,1,0)), f.x), f.y), mix(mix(h31(i + vec3(0,0,1)), h31(i + vec3(1,0,1)), f.x), mix(h31(i + vec3(0,1,1)), h31(i + vec3(1,1,1)), f.x), f.y), f.z); }
float fb(vec3 p) { float v = 0., a = .5; for (int i = 0; i < 6; i++) { v += a * n3(p); p = p * 2.07 + 11.7; a *= .5; } return v; }`;

/** A boulder with craters. Four of them are enough for a whole storm. */
function boulder(seed: number, detail: number): BufferGeometry {
  const geometry = new IcosahedronGeometry(1, detail), at = geometry.getAttribute('position') as BufferAttribute, random = dice(seed), p = new Vector3();
  const bowls = Array.from({ length: 13 }, () => ({ way: new Vector3(random() - .5, random() - .5, random() - .5).normalize(), size: .16 + random() ** 2 * .42 })), stretch = new Vector3(.8 + random() * .5, .75 + random() * .35, .8 + random() * .45);
  const wave = (v: Vector3, s: number, k: number) => Math.sin(v.x * s + k) * Math.sin(v.y * s * 1.1 + k * 2) * Math.sin(v.z * s * .9 + k * 3);
  for (let index = 0; index < at.count; index++) {
    p.fromBufferAttribute(at, index).normalize(); let high = 1 + wave(p, 2.3, seed) * .3 + wave(p, 5.1, seed * 2) * .15 + wave(p, 11, seed * 3) * .06 + wave(p, 23, seed) * .025;
    for (const bowl of bowls) { const away = Math.acos(clamp(p.dot(bowl.way), -1, 1)) / bowl.size; if (away < 1.35) high += away < 1 ? -.17 * bowl.size * 2 * (1 - away * away) + .02 : .05 * bowl.size * 2 * (1 - (away - 1) / .35); }
    p.multiplyScalar(high).multiply(stretch); at.setXYZ(index, p.x, p.y, p.z);
  }
  geometry.computeVertexNormals(); return geometry;
}

interface Floating { group: Group; body: Mesh; words: number; heat: Mesh<SphereGeometry, ShaderMaterial>; spin: Vector3; at: Vector3 }
interface Chunk { mesh: Mesh; speed: Vector3; spin: Vector3; life: number }
interface Bolt { mesh: Mesh; from: Vector3; to: Vector3; age: number; rock: number }

export interface WatchView { rocks: readonly Rock[]; target: number | null; shields: number }
export class CometWorld extends World {
  view: WatchView = { rocks: [], target: null, shields: 4 };
  private planet: Mesh<SphereGeometry, ShaderMaterial>; private sky: Mesh<SphereGeometry, ShaderMaterial>; private ship = new Group(); private jets: ReturnType<typeof glare>[] = []; private shapes: BufferGeometry[]; private stone: MeshStandardMaterial; private ember: MeshStandardMaterial;
  private floating = new Map<number, Floating>(); private chunks: Chunk[] = []; private bolts: Bolt[] = []; private boltShape = new CapsuleGeometry(.07, 1.7, 4, 8); private boltLook = new MeshBasicMaterial({ color: '#d9ffe9', blending: AdditiveBlending, transparent: true, fog: false }); private flashes: { sprite: ReturnType<typeof glare>; age: number; size: number; long: number }[] = []; private rings: { mesh: Mesh<RingGeometry, MeshBasicMaterial>; age: number }[] = [];
  private sparks = new Specks(520, true); private smoke = new Specks(90); private burst = new PointLight('#ffb36b', 0, 90, 1.6); private dome: Mesh<SphereGeometry, ShaderMaterial>; private random = dice(17); private shake = 0; private wide = 1; private aim = new Vector3(0, 2, -60); private side = 1;
  constructor(look: WorldLook) {
    super(look); const { scene } = this, sunAt = new Vector3(-.62, .42, .5).normalize(), detail = look.light ? 14 : 26;
    this.sky = new Mesh(new SphereGeometry(900, 48, 32), new ShaderMaterial({ side: BackSide, depthWrite: false, uniforms: { uTime: { value: 0 } }, vertexShader: 'varying vec3 vWay; void main() { vWay = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `varying vec3 vWay; uniform float uTime; ${noise3}
void main() { vec3 way = normalize(vWay); float band = 1. - abs(dot(way, normalize(vec3(.42, .82, .12)))); band = pow(band, 5.); float gas = fb(way * 2.4 + fb(way * 3.1) * .9), dust = fb(way * 6. + 9.);
vec3 tone = vec3(.004, .007, .018) + band * gas * vec3(.12, .14, .26) * 1.1; tone += smoothstep(.52, .85, gas) * vec3(.26, .07, .22) * .55 * (.4 + band); tone += smoothstep(.55, .9, fb(way * 1.9 + 31.)) * vec3(.02, .2, .2) * .5; tone *= 1. - band * smoothstep(.45, .7, dust) * .75;
for (int layer = 0; layer < 3; layer++) { float s = 90. + float(layer) * 85.; vec3 p = way * s, c = floor(p); float pick = h31(c + float(layer) * 19.); vec3 d = fract(p) - .5 - (vec3(h31(c + 1.), h31(c + 2.), h31(c + 3.)) - .5) * .6; float star = smoothstep(.988 - band * .03, 1., pick) * smoothstep(.3, .0, length(d)); tone += star * mix(vec3(.7, .82, 1.), vec3(1., .86, .7), h31(c + 7.)) * (1.7 - float(layer) * .4) * (.8 + .2 * sin(uTime * 3. + pick * 700.)); }
gl_FragColor = vec4(tone, 1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` })); this.sky.frustumCulled = false; scene.add(this.sky);
    this.planet = new Mesh(new SphereGeometry(90, 128, 96), new ShaderMaterial({ uniforms: { uTime: { value: 0 }, uSun: { value: sunAt } }, vertexShader: 'varying vec3 vAt, vFace, vEye; void main() { vAt = normalize(position); vFace = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.); vEye = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `varying vec3 vAt, vFace, vEye; uniform float uTime; uniform vec3 uSun; ${noise3}
void main() { vec3 n = normalize(vFace), p = vAt; float land = fb(p * 3.1 + 5.) + fb(p * 9.) * .22 - .62, day = dot(n, uSun), lit = smoothstep(-.12, .35, day);
vec3 sea = mix(vec3(.01, .06, .16), vec3(.03, .2, .32), smoothstep(-.18, 0., land)), ground = mix(vec3(.1, .2, .05), vec3(.36, .27, .13), smoothstep(.02, .2, land + fb(p * 14.) * .12 - .05)); ground = mix(ground, vec3(.85), smoothstep(.86, .95, abs(p.x) + fb(p * 8.) * .12));
float coast = smoothstep(-.006, .008, land); vec3 tone = mix(sea, ground, coast) * (.03 + lit * 1.15); vec3 halfway = normalize(uSun + vEye); tone += (1. - coast) * pow(max(dot(n, halfway), 0.), 60.) * vec3(1., .85, .6) * .9 * lit;
float cities = smoothstep(.72, .9, n3(p * 60.)) * smoothstep(.5, .7, fb(p * 12. + 3.)) * coast * (1. - lit); tone += cities * vec3(1., .72, .32) * 1.4;
vec3 q = p + vec3(uTime * .0016, 0., 0.); float cloud = smoothstep(.56, .84, fb(q * 11. + fb(q * 23.) * .8) + (fb(q * 4.) - .5) * .45); tone = mix(tone, vec3(.02 + lit * .78), cloud * .82);
float rim = pow(1. - max(dot(n, vEye), 0.), 2.6); tone += rim * vec3(.25, .6, 1.) * (.12 + lit * .8);
gl_FragColor = vec4(tone, 1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` })); this.planet.position.set(0, -99, -34); this.planet.rotation.set(.5, 0, .3); scene.add(this.planet);
    const air = new Mesh(new SphereGeometry(93.6, 96, 64), new ShaderMaterial({ side: BackSide, transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms: { uSun: { value: sunAt } }, vertexShader: 'varying vec3 vFace, vEye; void main() { vFace = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.); vEye = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader: 'varying vec3 vFace, vEye; uniform vec3 uSun; void main() { float edge = pow(clamp(dot(normalize(vFace), -vEye) * 2.6, 0., 1.), 2.2); gl_FragColor = vec4(vec3(.22, .55, 1.) * edge * (.25 + .9 * smoothstep(-.3, .6, dot(normalize(vFace), uSun))), 1.); }' })); air.position.copy(this.planet.position); scene.add(air);
    // The shield over the planet only shows when something meets it.
    this.dome = new Mesh(new SphereGeometry(96.5, 96, 64), new ShaderMaterial({ transparent: true, depthWrite: false, side: DoubleSide, blending: AdditiveBlending, uniforms: { uHit: { value: new Vector3(0, 1, 0) }, uAge: { value: 9 }, uTone: { value: new Color(look.accent).lerp(new Color('#7df0ff'), .5) } }, vertexShader: 'varying vec3 vAt; void main() { vAt = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: `varying vec3 vAt; uniform vec3 uHit, uTone; uniform float uAge; void main() { float d = acos(clamp(dot(vAt, uHit), -1., 1.)) * 6.; vec2 g = vAt.xz * 90.; vec2 h = abs(fract(vec2(g.x, g.y + .5 * floor(g.x))) - .5); float cell = smoothstep(.36, .5, max(h.x, h.y)); float wave = exp(-pow((d - uAge * 3.4) * 2.2, 2.)); gl_FragColor = vec4(uTone * (wave * (.4 + cell) + exp(-d * 2.4) * .8) * max(0., 1. - uAge * .75), 1.); }` })); this.dome.position.copy(this.planet.position); scene.add(this.dome);
    const sun = new DirectionalLight('#fff0dc', 4.2); sun.position.copy(sunAt).multiplyScalar(50); scene.add(sun, new HemisphereLight('#3f5b8c', '#16305a', 1.2), this.burst); const star = glare('#ffe2b8', 150, .9); star.position.set(-380, 210, -640); scene.add(star);
    this.shapes = [3, 8, 21, 34].map(seed => boulder(seed, detail)); this.stone = new MeshStandardMaterial({ color: '#8a7f76', roughness: .95, metalness: .08 });
    this.stone.onBeforeCompile = shader => { shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRaw;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRaw = position;'); shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vRaw; ${noise3}`).replace('#include <color_fragment>', 'float m = fb(vRaw * 3.4), f2 = fb(vRaw * 17.); diffuseColor.rgb *= mix(vec3(.55, .5, .48), vec3(1.35, 1.2, 1.05), m) * (.65 + f2 * .7); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.42, .2, .11), smoothstep(.56, .72, fb(vRaw * 2.1 + 7.)) * .6);').replace('#include <normal_fragment_maps>', 'vec3 bump = vec3(n3(vRaw * 26.), n3(vRaw * 26. + 9.), n3(vRaw * 26. + 17.)) - .5; normal = normalize(normal + bump * .55);'); };
    this.ember = new MeshStandardMaterial({ color: '#4a3a34', emissive: '#ff5a1a', emissiveIntensity: .9, roughness: .9 });
    this.buildShip(look); scene.add(this.ship, this.sparks.points, this.smoke.points); this.camera.position.set(0, 4.4, 15); this.exposure = 1.1;
  }
  private buildShip({ accent, silk }: WorldLook) {
    const hull = new MeshPhysicalMaterial({ color: '#e9edf0', metalness: .35, roughness: .32, clearcoat: .7 }), trim = new MeshPhysicalMaterial({ color: accent, metalness: .3, roughness: .35, clearcoat: .6 }), pink = new MeshPhysicalMaterial({ color: silk, metalness: .2, roughness: .4 }), dark = new MeshStandardMaterial({ color: '#20262c', metalness: .8, roughness: .35 }), glass = new MeshPhysicalMaterial({ color: '#0d2b3a', metalness: .1, roughness: .04, clearcoat: 1, envMapIntensity: 2 });
    const add = (geometry: BufferGeometry, material: MeshStandardMaterial, x = 0, y = 0, z = 0, turn: readonly [number, number, number] = [0, 0, 0]) => { const mesh = new Mesh(geometry, material); mesh.position.set(x, y, z); mesh.rotation.set(...turn); this.ship.add(mesh); return mesh; };
    add(new LatheGeometry([[0, 2.3], [.1, 2.1], [.24, 1.5], [.36, .7], [.44, -.2], [.42, -1], [.34, -1.6], [.28, -1.75], [0, -1.75]].map(([r, y]) => new Vector2(r, y)), 32), hull, 0, 0, 0, [-Math.PI / 2, 0, 0]); const cabin = add(new SphereGeometry(.27, 24, 16), glass, 0, .3, -.4); cabin.scale.set(.8, .75, 2.1);
    const wing = new Shape(); wing.moveTo(0, -.75); wing.lineTo(2.35, .85); wing.lineTo(2.35, 1.35); wing.lineTo(.2, 1.15); wing.closePath(); const plate = new ExtrudeGeometry(wing, { depth: .07, bevelEnabled: true, bevelSize: .03, bevelThickness: .03, bevelSegments: 2 });
    for (const side of [-1, 1]) { const flat = add(plate, hull, side * .2, -.08, .1, [Math.PI / 2, 0, 0]); flat.scale.x = side; flat.rotation.z = 0; add(new CapsuleGeometry(.1, 1.7, 6, 14), trim, side * 2.5, -.06, .95, [Math.PI / 2, 0, 0]); add(new CylinderGeometry(.035, .035, 1.2, 10), dark, side * 2.5, -.06, -.4, [Math.PI / 2, 0, 0]); add(new CylinderGeometry(.21, .26, 1.5, 20), trim, side * .52, -.02, 1.05, [Math.PI / 2, 0, 0]); add(new CylinderGeometry(.2, .15, .28, 20), dark, side * .52, -.02, 1.9, [Math.PI / 2, 0, 0]); const jet = glare('#8fe8ff', 1.5, .9); jet.position.set(side * .52, -.02, 2.15); this.ship.add(jet); this.jets.push(jet); }
    add(new ConeGeometry(.09, .9, 4), pink, 0, .62, 1.15, [.5, 0, 0]); add(new CylinderGeometry(.451, .451, .12, 32), pink, 0, 0, .55, [Math.PI / 2, 0, 0]); this.ship.position.set(0, -.6, 5.4); this.ship.scale.setScalar(.85);
  }
  resize(aspect: number) { this.wide = aspect; this.camera.fov = aspect > 1.2 ? 46 : 62; }
  private where(rock: Rock, out = new Vector3()) { const near = 1 - rock.left / rock.total, depth = near * near * .35 + near * .65, spread = Math.min(1, this.wide / 1.7), wide = (27 * (1 - depth) + 9.5 * depth) * spread; return out.set(rock.x * wide, (rock.big ? 8 : 3 + rock.y * 14) * (1 - depth) + (rock.big ? 3.2 : 1.6 + rock.y * 3.4) * depth, -84 * (1 - depth) - 6 * depth); }
  private flash(at: Vector3, size: number, colour: string, long = .4) { const sprite = glare(colour, size, 1); sprite.position.copy(at); this.scene.add(sprite); this.flashes.push({ sprite, age: 0, size, long }); }
  fire(rock: Rock) {
    const mesh = new Mesh(this.boltShape, this.boltLook), from = new Vector3(this.side * 2.1, -.1, -1.1).applyMatrix4(this.ship.matrixWorld); this.side *= -1; const to = this.floating.get(rock.id)?.at.clone() ?? this.where(rock);
    mesh.position.copy(from); this.scene.add(mesh); this.bolts.push({ mesh, from, to, age: 0, rock: rock.id }); this.flash(from, 1.6, '#9dffd0', .12);
  }
  explode(rock: Rock, hit = false) {
    const row = this.floating.get(rock.id), at = row?.at.clone() ?? this.where(rock), size = rock.big ? 3.4 : 1.6; if (row) { this.scene.remove(row.group); this.floating.delete(rock.id); }
    this.flash(at, size * 11, hit ? '#7de6ff' : '#ffb25e', .5); this.flash(at, size * 5, '#fff4dd', .22); this.burst.position.copy(at); this.burst.intensity = 900 * size;
    for (let index = 0; index < (rock.big ? 90 : 46); index++) { const way = new Vector3(this.random() - .5, this.random() - .5, this.random() - .5).normalize(), speed = (4 + this.random() * 15) * Math.sqrt(size); this.sparks.add(at.x, at.y, at.z, way.x * speed, way.y * speed, way.z * speed + 6, .5 + this.random() * .8, .35 + this.random() * .5, this.random() < .3 ? [1, .92, .7] : [1, .45 + this.random() * .3, .12]); }
    for (let index = 0; index < 8; index++) this.smoke.add(at.x, at.y, at.z, (this.random() - .5) * 5, (this.random() - .5) * 5, (this.random() - .5) * 5, 1.4, size * 1.5, [.26, .22, .22]);
    for (let index = 0; index < (rock.big ? 16 : 9); index++) { const mesh = new Mesh(this.shapes[index % 4]!, index % 3 ? this.stone : this.ember); mesh.position.copy(at); mesh.scale.setScalar(size * (.12 + this.random() * .26)); this.scene.add(mesh); this.chunks.push({ mesh, life: 2.2, speed: new Vector3(this.random() - .5, this.random() - .4, this.random() - .3).normalize().multiplyScalar(5 + this.random() * 13), spin: new Vector3(this.random() * 7, this.random() * 7, this.random() * 7) }); }
    const ring = new Mesh(new RingGeometry(.86, 1, 64), new MeshBasicMaterial({ color: hit ? '#8feaff' : '#ffd9a0', transparent: true, blending: AdditiveBlending, side: DoubleSide, depthWrite: false })); ring.position.copy(at); ring.lookAt(this.camera.position); this.scene.add(ring); this.rings.push({ mesh: ring, age: 0 });
    if (hit) { this.dome.material.uniforms.uHit!.value.copy(at).sub(this.dome.position).normalize(); this.dome.material.uniforms.uAge!.value = 0; } if (!this.look.calm) this.shake = Math.max(this.shake, hit ? .8 : rock.big ? .5 : .16);
  }
  reset() { for (const row of this.floating.values()) this.scene.remove(row.group); this.floating.clear(); this.anchors.clear(); }
  update(dt: number, time: number) {
    const { view, camera } = this; this.sky.material.uniforms.uTime!.value = time; this.sky.rotation.y = time * .0015; this.planet.material.uniforms.uTime!.value = time; this.planet.rotation.y = time * .006; this.dome.material.uniforms.uAge!.value += dt;
    for (const anchor of this.anchors.values()) anchor.shown = false;
    for (const [id, row] of this.floating) if (!view.rocks.some(rock => rock.id === id)) { this.scene.remove(row.group); this.floating.delete(id); }
    const order = [...view.rocks].sort((a, b) => Number(b.id === view.target) - Number(a.id === view.target) || a.left - b.left);
    for (const rock of order) {
      let row = this.floating.get(rock.id);
      if (!row) {
        const group = new Group(), body = new Mesh(this.shapes[rock.shape]!, this.stone), heat = new Mesh(new SphereGeometry(1.28, 24, 18), new ShaderMaterial({ transparent: true, depthWrite: false, side: FrontSide, blending: AdditiveBlending, uniforms: { uNear: { value: 0 } }, vertexShader: 'varying vec3 vN, vE; void main() { vN = normalize(normalMatrix * normal); vec4 at = modelViewMatrix * vec4(position, 1.); vE = normalize(-at.xyz); gl_Position = projectionMatrix * at; }', fragmentShader: 'varying vec3 vN, vE; uniform float uNear; void main() { float rim = pow(1. - max(dot(vN, vE), 0.), 1.7) * smoothstep(1., .55, 1. - max(dot(vN, vE), 0.)); gl_FragColor = vec4(vec3(1., .38, .1) * rim * uNear * 1.6, 1.); }' }));
        group.add(body, heat); group.scale.setScalar(rock.big ? 4.2 : 1.75 + (rock.shape % 3) * .3); this.scene.add(group); row = { group, body, heat, words: 0, at: new Vector3(), spin: new Vector3(this.random() - .5, this.random() - .5, this.random() - .5).multiplyScalar(rock.big ? .5 : 1.4) }; this.floating.set(rock.id, row);
      }
      this.where(rock, row.at); row.group.position.lerp(row.at, dt ? 1 - Math.exp(-14 * dt) : 1); row.body.rotation.x += row.spin.x * dt; row.body.rotation.y += row.spin.y * dt; row.body.rotation.z += row.spin.z * dt; const near = 1 - rock.left / rock.total; row.heat.material.uniforms.uNear!.value = clamp((near - .35) * 1.6);
      if (row.words !== rock.part) { row.words = rock.part; row.group.position.z -= 6; row.group.scale.multiplyScalar(.82); this.flash(row.at, 12, '#ffb25e', .35); }
      const size = rock.big ? 3.6 : 1.8; if (this.random() < dt * 34) this.sparks.add(row.at.x + (this.random() - .5) * size, row.at.y + (this.random() - .5) * size, row.at.z - size * .6, 0, 0, -9, .9, .3 + near * .5, near > .5 ? [1, .42, .12] : [.45, .62, 1]);
      this.anchor(String(rock.id), row.group.position.x, row.group.position.y - size * (rock.big ? 1.2 : 1.25), row.group.position.z, rock.id === view.target ? 1.05 : clamp(.78 + near * .3, .78, 1), true, true);
    }
    const target = view.rocks.find(rock => rock.id === view.target), sway = Math.sin(time * .8); this.where(target ?? { left: 1, total: 1, x: sway * .2, y: .4, big: false } as Rock, _spot); this.aim.lerp(_spot, 1 - Math.exp(-9 * dt)); this.ship.lookAt(this.aim.x * 2 - this.ship.position.x, this.aim.y, this.aim.z * -1 + 10.8); this.ship.rotation.set(clamp((this.aim.y - 2) * .018, -.2, .32), clamp(-this.aim.x * .016, -.5, .5), clamp(-this.aim.x * .02, -.5, .5)); this.ship.position.set(mixTo(this.ship.position.x, this.aim.x * .07, 3, dt), -.6 + sway * .07, 5.4); this.ship.updateMatrixWorld();
    for (const jet of this.jets) jet.scale.setScalar(1.35 + Math.sin(time * 40 + jet.position.x) * .16);
    this.bolts = this.bolts.filter(bolt => { bolt.age += dt / .13; const to = this.floating.get(bolt.rock)?.group.position ?? bolt.to; bolt.mesh.position.lerpVectors(bolt.from, to, Math.min(1, bolt.age)); bolt.mesh.quaternion.setFromUnitVectors(_up, _way.subVectors(to, bolt.from).normalize()); if (bolt.age < 1) return true; this.scene.remove(bolt.mesh); this.flash(to.clone(), 3.4, '#c9ffe2', .16); for (let index = 0; index < 5; index++) this.sparks.add(to.x, to.y, to.z + 1, (this.random() - .5) * 9, (this.random() - .5) * 9, 5, .35, .3, [.6, 1, .8]); return false; });
    this.chunks = this.chunks.filter(chunk => { chunk.life -= dt; chunk.mesh.position.addScaledVector(chunk.speed, dt); chunk.mesh.rotation.x += chunk.spin.x * dt; chunk.mesh.rotation.y += chunk.spin.y * dt; if (chunk.life < .5) chunk.mesh.scale.multiplyScalar(1 - dt * 5); if (chunk.life > 0) return true; this.scene.remove(chunk.mesh); return false; });
    this.flashes = this.flashes.filter(row => { row.age += dt / row.long; row.sprite.material.opacity = Math.max(0, 1 - row.age) ** 1.6; row.sprite.scale.setScalar(row.size * (.6 + row.age * .5)); if (row.age < 1) return true; this.scene.remove(row.sprite); row.sprite.material.map?.dispose(); row.sprite.material.dispose(); return false; });
    this.rings = this.rings.filter(row => { row.age += dt * 1.7; row.mesh.scale.setScalar(1 + row.age * 9); row.mesh.material.opacity = Math.max(0, 1 - row.age) * .8; if (row.age < 1) return true; this.scene.remove(row.mesh); row.mesh.geometry.dispose(); row.mesh.material.dispose(); return false; });
    this.burst.intensity = mixTo(this.burst.intensity, 0, 7, dt); this.sparks.update(dt); this.smoke.update(dt); this.shake = mixTo(this.shake, 0, 4, dt);
    const wobble = this.shake; camera.position.set(this.aim.x * .035 + (this.random() - .5) * wobble, (this.wide > 1.2 ? 2.7 : 3.8) + (this.random() - .5) * wobble, this.wide > 1.2 ? 16.5 : 18); camera.lookAt(this.aim.x * .05, this.wide > 1.2 ? 1.5 : 3.5, -30);
  }
}
const _spot = new Vector3(), _way = new Vector3(), _up = new Vector3(0, 1, 0);
