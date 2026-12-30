import { BoxGeometry, BufferAttribute, BufferGeometry, CatmullRomCurve3, CircleGeometry, ConeGeometry, CylinderGeometry, DoubleSide, Float32BufferAttribute, Group, Line, LineBasicMaterial, Mesh, MeshStandardMaterial, PlaneGeometry, TorusGeometry, TubeGeometry, Vector3 } from 'three';
import type { Arrow } from '../bowRules';
import { airs, farHills, Grass, Heaven, Meadow, picture, trailLand, woodPicture, Woods, type Land } from './nature';
import { clamp, ease, mixTo, World, type WorldLook } from './stage';

const RADIUS = .82, HIGH = 1.45;
/** The range lies along the trail land at a place where the path runs nearly straight. */
const FROM = 57;
export interface BowView { /** How far the string is drawn, from 0 to 1. */ draw: number; slips: number; tired: number }
/** A first-person archery range: the bow is in your hands, the target is as far away as you choose. */
export class BowWorld extends World {
  view: BowView = { draw: 0, slips: 0, tired: 0 };
  private sky: Heaven; private grass: Grass; private woods: Woods; private flags: Mesh[] = []; private bow = new Group(); private string: Line; private nocked: Group; private flying: { group: Group; from: Vector3; to: Vector3; age: number; long: number; stuck: boolean; quiver: number }[] = []; private stuck: Group[] = []; private target = new Group(); private flex: Mesh; private limbs: BufferAttribute; private limbRest: Float32Array;
  private pull = 0; private watch = 0; private watching = false; private wide = 1; private ground: number; private z: number; private stand: Vector3; private middle: Vector3; private metres: number; private wobble = 0; private boss!: Mesh;
  constructor(look: WorldLook, metres: number) {
    super(look); const { scene } = this, air = look.dark ? airs.dusk : airs.evening; this.metres = metres; this.z = trailLand.path(FROM);
    const flat: Land = trailLand; this.ground = flat.height(FROM, this.z); this.sky = new Heaven(scene, look.dark ? air : { ...airs.day, sunAt: [-.5, .42, -.55], sun: '#ffe2b0', low: '#f1e6d2', sunPower: 3.6 }, { shadow: 12, map: look.light ? 1024 : 2048 }); this.sky.follow(FROM + metres * .5, 0, this.z);
    const meadow = new Meadow(scene, look.dark, look.light); meadow.follow(FROM + 50, this.z); this.grass = new Grass(scene, look.light ? 9000 : 24000, look.dark, [70, 40]); this.woods = new Woods(scene, flat, { count: look.light ? 60 : 110, dark: look.dark, light: look.light, near: 10, reach: 60, from: FROM - 20, length: 150 }); for (const hill of farHills(scene, look.dark ? ['#4a456e', '#33335a', '#23264a'] : ['#b3c4cf', '#8fabb6', '#739488'])) hill.position.set(FROM, 0, this.z);
    const at = FROM + metres, tz = trailLand.path(at), ty = flat.height(at, tz); this.stand = new Vector3(FROM, this.ground + 1.62, this.z); this.middle = new Vector3(at, ty + HIGH, tz);
    this.buildTarget(look); this.target.position.copy(this.middle); this.target.lookAt(this.stand.x, this.middle.y + .1, this.stand.z); scene.add(this.target);
    const cloth = [look.silk, look.accent, '#f6f1e4'], post = new MeshStandardMaterial({ map: woodPicture('#8c6b48', '#3c2917'), roughness: .9 });
    for (let index = 0; index < 8; index++) { const share = (index >> 1) / 3.4, side = index % 2 ? 1 : -1, x = FROM + 5 + share * (metres - 4), z = trailLand.path(x) + side * (3.4 + share * .6), pole = new Mesh(new CylinderGeometry(.03, .04, 2.7, 8), post); pole.position.set(x, flat.height(x, z) + 1.35, z); pole.castShadow = true; const flag = new Mesh(new PlaneGeometry(.95, .5, 14, 4), new MeshStandardMaterial({ color: cloth[(index + (index >> 1)) % 3]!, side: DoubleSide, roughness: .8 })); flag.position.set(x + .48, flat.height(x, z) + 2.4, z); flag.castShadow = true; flag.userData.rest = Float32Array.from((flag.geometry.getAttribute('position') as BufferAttribute).array); scene.add(pole, flag); this.flags.push(flag); }
    // The bow: a recurve whose limbs bend as the string comes back.
    const wood = new MeshStandardMaterial({ map: woodPicture('#7c3f1f', '#2a1208', [1, 6]), roughness: .35 }), curve = new CatmullRomCurve3([[.1, .86, 0], [.03, .8, 0], [-.1, .62, 0], [-.055, .3, 0], [0, .1, 0], [.012, 0, 0], [0, -.1, 0], [-.055, -.3, 0], [-.1, -.62, 0], [.03, -.8, 0], [.1, -.86, 0]].map(([x, y, z]) => new Vector3(x, y, z))), tube = new TubeGeometry(curve, 90, .019, 10);
    this.flex = new Mesh(tube, wood); this.flex.castShadow = true; this.limbs = tube.getAttribute('position') as BufferAttribute; this.limbRest = Float32Array.from(this.limbs.array); const grip = new Mesh(new CylinderGeometry(.027, .027, .17, 14), new MeshStandardMaterial({ color: '#2a1a12', roughness: .95 })); grip.position.set(.008, -.035, 0); const wraps = [.12, -.14].map(y => { const ring = new Mesh(new TorusGeometry(.021, .006, 8, 20), new MeshStandardMaterial({ color: look.silk, roughness: .5 })); ring.position.set(-.004, y, 0); ring.rotation.x = Math.PI / 2; return ring; });
    const cord = new BufferGeometry(); cord.setAttribute('position', new Float32BufferAttribute(new Array(9).fill(0), 3)); this.string = new Line(cord, new LineBasicMaterial({ color: '#f4eedf' })); this.string.frustumCulled = false; this.nocked = this.arrow(look); this.bow.add(this.flex, grip, ...wraps, this.string, this.nocked); scene.add(this.bow); this.exposure = look.dark ? 1.5 : .92; this.reflective = true;
  }
  private arrow(look: WorldLook) {
    const { silk, accent } = look, group = new Group(), shaft = new Mesh(new CylinderGeometry(.0045, .0045, .78, 8), new MeshStandardMaterial({ color: '#d9b67c', roughness: .6 })), tip = new Mesh(new ConeGeometry(.008, .05, 8), new MeshStandardMaterial({ color: '#aab2b8', metalness: .9, roughness: .25 })); shaft.rotation.z = -Math.PI / 2; shaft.position.x = .39; tip.rotation.z = -Math.PI / 2; tip.position.x = .8; shaft.castShadow = true; group.add(shaft, tip);
    for (let index = 0; index < 3; index++) { const fletch = new BufferGeometry(); fletch.setAttribute('position', new Float32BufferAttribute([.03, 0, 0, .15, 0, 0, .045, .032, 0, .1, .024, 0], 3)); fletch.setIndex([0, 1, 2, 2, 1, 3]); fletch.computeVertexNormals(); const vane = new Mesh(fletch, new MeshStandardMaterial({ color: index ? silk : accent, side: DoubleSide, roughness: .8 })); vane.rotation.x = index * Math.PI * 2 / 3; group.add(vane); }
    return group;
  }
  private buildTarget(look: WorldLook) {
    const face = picture(1024, 1024, (c, random) => { c.fillStyle = '#f3ecdb'; c.fillRect(0, 0, 1024, 1024); const rings = ['#f7f2e6', '#f7f2e6', '#262626', '#262626', '#3a8fc4', '#3a8fc4', '#d23b3b', '#d23b3b', '#f4c62e', '#f4c62e']; rings.forEach((colour, index) => { c.beginPath(); c.arc(512, 512, 512 * (1 - index / 10) * .985, 0, 7); c.fillStyle = colour; c.fill(); c.lineWidth = 2.5; c.strokeStyle = index === 2 || index === 3 ? '#ddd' : '#222'; c.stroke(); }); c.beginPath(); c.arc(512, 512, 24, 0, 7); c.strokeStyle = '#222'; c.lineWidth = 2; c.stroke(); for (let i = 0; i < 9000; i++) { c.fillStyle = random() < .5 ? '#00000010' : '#ffffff14'; c.fillRect(random() * 1024, random() * 1024, 2, 2); } });
    const straw = new MeshStandardMaterial({ map: picture(256, 256, (c, random) => { c.fillStyle = '#c9a259'; c.fillRect(0, 0, 256, 256); for (let i = 0; i < 1500; i++) { c.strokeStyle = random() < .5 ? '#8f6c30' : '#ecd08a'; c.globalAlpha = .5; const x = random() * 256, y = random() * 256; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 6 + random() * 22, y + (random() - .5) * 5); c.stroke(); } }, [6, 1]), roughness: 1 }), wood = new MeshStandardMaterial({ map: woodPicture('#7a5a3a', '#35220f'), roughness: .9 });
    this.boss = new Mesh(new CylinderGeometry(RADIUS + .08, RADIUS + .08, .24, 64), straw); this.boss.rotation.x = Math.PI / 2; this.boss.position.z = -.125; const paper = new Mesh(new CircleGeometry(RADIUS, 72), new MeshStandardMaterial({ map: face, roughness: .85 })); paper.position.z = .004; paper.receiveShadow = true; this.target.add(this.boss, paper);
    for (const side of [-1, 1]) { const leg = new Mesh(new BoxGeometry(.09, 2.75, .09), wood); leg.position.set(side * .55, -.28, -.3); leg.rotation.z = side * .16; this.target.add(leg); } const prop = new Mesh(new BoxGeometry(.08, 2.6, .08), wood); prop.position.set(0, -.3, -.75); prop.rotation.x = .36; const shelf = new Mesh(new BoxGeometry(1.7, .09, .3), wood); shelf.position.set(0, -.93, -.16); this.target.add(prop, shelf); this.target.traverse(part => { part.castShadow = true; part.receiveShadow = true; }); look;
  }
  resize(aspect: number) { this.wide = aspect; this.camera.fov = aspect > 1.2 ? 40 : 52; }
  shoot(result: Arrow) {
    const group = this.arrow(this.look), side = new Vector3(1, 0, 0).applyQuaternion(this.target.quaternion), up = new Vector3(0, 1, 0).applyQuaternion(this.target.quaternion), away = result.rings ? 1 : 1.25, to = this.middle.clone().addScaledVector(side, result.x * RADIUS * away).addScaledVector(up, (result.rings ? result.y : Math.abs(result.y) * .6 + .7) * RADIUS * away);
    if (!result.rings) to.x += 14; const from = this.nocked.getWorldPosition(new Vector3()); group.position.copy(from); this.scene.add(group); this.flying.push({ group, from, to, age: 0, long: .42 + this.metres * .0075, stuck: false, quiver: 0 }); this.pull = 0; this.watching = true; this.watch = 0;
  }
  /** Back to the bow at once, when someone starts the next line. */
  ready() { this.watching = false; }
  reset() { for (const row of [...this.flying.map(item => item.group), ...this.stuck]) this.scene.remove(row); this.flying = []; this.stuck = []; this.watching = false; this.pull = 0; }
  onStrike: () => void = () => {};
  update(dt: number, time: number) {
    const { camera, bow, view } = this; this.sky.update(time); this.grass.update(time, FROM + 30, this.z); this.woods.update(time, FROM, 400);
    for (const flag of this.flags) { const at = flag.geometry.getAttribute('position') as BufferAttribute, rest = flag.userData.rest as Float32Array; for (let index = 0; index < at.count; index++) { const share = rest[index * 3]! / .95 + .5; at.setZ(index, Math.sin(time * 5 + share * 5 + flag.position.x) * .1 * share); at.setY(index, rest[index * 3 + 1]! - share * share * .1); } at.needsUpdate = true; flag.geometry.computeVertexNormals(); }
    this.pull = mixTo(this.pull, view.draw, 11, dt); this.wobble = mixTo(this.wobble, clamp(view.slips * .16 + view.tired * .3), 5, dt);
    for (const row of this.flying) {
      if (row.stuck) { row.quiver = mixTo(row.quiver, 0, 5, dt); row.group.rotation.z += Math.sin(time * 90) * row.quiver * .02; continue; }
      row.age += dt / row.long; const share = Math.min(1, row.age), lift = this.metres * .018, at = new Vector3().lerpVectors(row.from, row.to, share); at.y += Math.sin(Math.PI * share) * lift; const next = new Vector3().lerpVectors(row.from, row.to, Math.min(1, share + .02)); next.y += Math.sin(Math.PI * Math.min(1, share + .02)) * lift;
      if (share < 1) row.group.quaternion.setFromUnitVectors(_x, next.sub(at).normalize()); row.group.position.copy(at); if (share < 1) row.group.position.addScaledVector(_x.clone().applyQuaternion(row.group.quaternion), -.7); else { row.stuck = true; row.quiver = 1; row.group.position.addScaledVector(_x.clone().applyQuaternion(row.group.quaternion), -.74); this.stuck.push(row.group); this.watch = 0; this.onStrike(); }
    }
    this.flying = this.flying.filter(row => !(row.stuck && row.quiver < .02));
    const inAir = this.flying.find(row => !row.stuck); if (this.watching && !inAir) { this.watch += dt; if (this.watch > 1.5) this.watching = false; }
    // First person, with a slow breath and a tremble that grows with every slip.
    const breath = this.look.calm ? 0 : 1, aim = this.middle.clone(), shake = this.wobble * breath; aim.y += Math.sin(time * 1.3) * .03 * breath + this.metres * .012 + Math.sin(time * 9) * shake * .05; aim.z += Math.sin(time * .9) * .035 * breath + Math.cos(time * 7.3) * shake * .06;
    const zoom = this.watching ? ease(inAir ? clamp(inAir.age * 1.3) : 1) : 0; this.zoom = mixTo(this.zoom, zoom, this.watching ? 7 : 9, dt); const close = this.middle.clone().sub(this.stand).normalize(), near = this.middle.clone().addScaledVector(close, this.wide > 1.2 ? -3.4 : -4.4); near.z += .55; near.y += .22;
    camera.position.lerpVectors(this.stand, near, this.zoom); aim.lerp(this.middle, this.zoom); camera.lookAt(aim); camera.updateMatrixWorld();
    // The bow hangs in front of the eyes, a little to the right.
    const back = this.pull * .4, tall = this.wide > 1.2 ? 0 : -.04; bow.visible = this.zoom < .5; bow.quaternion.copy(camera.quaternion); bow.position.set(this.wide > 1.2 ? .17 : .09, -.09 + tall - this.zoom * .8, -.98).applyMatrix4(camera.matrixWorld); bow.rotateY(Math.PI / 2 + .075); bow.rotateX(-.16 + Math.sin(time * 9) * shake * .012); bow.scale.setScalar(this.wide > 1.2 ? .72 : .62);
    for (let index = 0; index < this.limbs.count; index++) { const x = this.limbRest[index * 3]!, y = this.limbRest[index * 3 + 1]!, bend = clamp((Math.abs(y) - .12) / .74) ** 2; this.limbs.setXYZ(index, x - bend * back * .5, y - Math.sign(y) * bend * back * .2, this.limbRest[index * 3 + 2]!); } this.limbs.needsUpdate = true;
    const tipX = .1 - back * .5, tipY = .86 - back * .2, nock = -.13 - back * .95, cord = this.string.geometry.getAttribute('position') as BufferAttribute; cord.setXYZ(0, tipX, tipY, 0); cord.setXYZ(1, nock, .04, 0); cord.setXYZ(2, tipX, -tipY, 0); cord.needsUpdate = true; this.nocked.position.set(nock, .04, .022); this.nocked.visible = !this.watching;
  }
  private zoom = 0;
}
const _x = new Vector3(1, 0, 0);
