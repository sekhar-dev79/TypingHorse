import { BoxGeometry, BufferGeometry, CylinderGeometry, Group, IcosahedronGeometry, Mesh, MeshPhysicalMaterial, MeshStandardMaterial, TorusGeometry, Vector3, type Object3D } from 'three';
import type { GameSound } from '../../../core/SoundEngine';
import type { Hurdle } from '../rideRules';
import { Horse3D, coats, type Coat, type HorseGait } from './horse';
import { airs, farHills, Grass, Heaven, Meadow, picture, roughen, trailLand, woodPicture, Woods } from './nature';
import { Specks } from './specks';
import { clamp, dice, ease, mixTo, World, type WorldLook } from './stage';

interface Flying { part: Object3D; speed: Vector3; spin: Vector3 }
const homes = new WeakMap<Object3D, { at: Vector3; turn: Vector3 }>();
/** Fences, each built so that its top can come off. */
export class Fences {
  private wood: MeshStandardMaterial; private white: MeshStandardMaterial; private silk: MeshStandardMaterial; private lead: MeshStandardMaterial; private hedge: MeshStandardMaterial; private stone: MeshStandardMaterial; private gold = new MeshPhysicalMaterial({ color: '#f2b632', metalness: 1, roughness: .22, clearcoat: .6, emissive: '#7a4d00', emissiveIntensity: .35 });
  constructor(look: WorldLook) {
    const dim = look.dark ? '#8d99bd' : '#ffffff';
    this.wood = new MeshStandardMaterial({ map: woodPicture('#8a6a48', '#3d2a18', [1, 1]), roughness: .9, color: dim }); this.white = new MeshStandardMaterial({ map: woodPicture('#efece4', '#b9b2a2'), roughness: .55, color: dim }); this.silk = new MeshStandardMaterial({ color: look.silk, roughness: .5 }); this.lead = new MeshStandardMaterial({ color: look.accent, roughness: .5 });
    this.hedge = new MeshStandardMaterial({ map: picture(256, 256, (c, r) => { c.fillStyle = '#24401a'; c.fillRect(0, 0, 256, 256); for (let i = 0; i < 2600; i++) { c.fillStyle = ['#1c3514', '#3a5f22', '#527c2c', '#6f9738'][Math.floor(r() * 4)]!; c.beginPath(); c.ellipse(r() * 256, r() * 256, 3 + r() * 5, 1.6 + r() * 2, r() * 6, 0, 7); c.fill(); } }, [3, 1]), roughness: 1, color: dim });
    this.stone = new MeshStandardMaterial({ map: picture(512, 256, (c, r) => { c.fillStyle = '#4b463f'; c.fillRect(0, 0, 512, 256); for (let row = 0; row < 5; row++) for (let x = -(row % 2) * 40; x < 512;) { const wide = 55 + r() * 65; c.fillStyle = ['#8f887c', '#a39b8d', '#7d776d', '#b0a898'][Math.floor(r() * 4)]!; c.beginPath(); c.roundRect(x + 3, row * 51 + 3, wide - 6, 45, 12); c.fill(); for (let i = 0; i < 26; i++) { c.fillStyle = r() < .5 ? '#0002' : '#fff2'; c.fillRect(x + 6 + r() * (wide - 12), row * 51 + 6 + r() * 38, 3, 2); } x += wide; } }, [1, 1]), roughness: .95, color: dim });
  }
  private add(group: Group, geometry: BufferGeometry, material: MeshStandardMaterial, x: number, y: number, z: number, loose = false, turn: readonly [number, number, number] = [0, 0, 0]) {
    const part = new Mesh(geometry, material); part.position.set(x, y, z); part.rotation.set(...turn); part.castShadow = true; part.receiveShadow = true; group.add(part); part.userData.loose = loose; homes.set(part, { at: part.position.clone(), turn: new Vector3(...turn) }); return part;
  }
  /** `kind` 0 rails, 1 logs, 2 hedge, 3 wall. The horse jumps along x, so the fence runs along z. */
  build(kind: number, width: number): Group {
    const group = new Group(), half = width / 2, across: [number, number, number] = [Math.PI / 2, 0, 0];
    if (kind === 0) {
      const rail = new CylinderGeometry(.055, .055, width, 12);
      for (const [index, y] of [.42, .74, 1.06].entries()) { this.add(group, rail, index % 2 ? this.silk : this.white, 0, y, 0, true, across); for (const z of [-.3, .3]) this.add(group, new CylinderGeometry(.058, .058, width * .16, 12), index % 2 ? this.white : this.silk, 0, y, z * width, true, across); }
      for (const side of [-1, 1]) { const z = side * (half + .12); for (const x of [-.24, .24]) this.add(group, new BoxGeometry(.09, 1.42, .09), this.white, x, .71, z); for (const y of [.3, .75, 1.2]) this.add(group, new BoxGeometry(.52, .09, .05), this.lead, 0, y, z); this.add(group, new BoxGeometry(.16, .16, .16), this.silk, 0, 1.44, z); }
    } else if (kind === 1) {
      const log = roughen(new CylinderGeometry(.2, .22, width, 14, 6), .04, 5); for (const [x, y] of [[-.21, .2], [.21, .2], [0, .56]] as const) this.add(group, log, this.wood, x, y, 0, y > .5, across); this.add(group, roughen(new CylinderGeometry(.15, .17, width * .96, 12, 6), .04, 7), this.wood, 0, .9, 0, true, across);
      for (const side of [-1, 1]) this.add(group, new CylinderGeometry(.09, .11, 1.25, 9), this.wood, 0, .6, side * (half + .08));
    } else if (kind === 2) {
      this.add(group, roughen(new BoxGeometry(.72, .92, width, 8, 8, 24), .07, 6), this.hedge, 0, .44, 0); this.add(group, new CylinderGeometry(.055, .055, width, 12), this.white, 0, 1.08, 0, true, across);
      for (const side of [-1, 1]) { this.add(group, new BoxGeometry(.14, 1.35, .14), this.white, 0, .67, side * (half + .1)); this.add(group, new IcosahedronGeometry(.13, 2), this.silk, 0, 1.42, side * (half + .1)); }
    } else {
      this.add(group, new BoxGeometry(.46, .82, width), this.stone, 0, .41, 0); const pieces = 5; for (let index = 0; index < pieces; index++) this.add(group, new BoxGeometry(.56, .17, width / pieces - .03), this.lead, 0, .91, (index - (pieces - 1) / 2) * width / pieces, true);
      for (const side of [-1, 1]) { this.add(group, new BoxGeometry(.56, 1.2, .42), this.stone, 0, .6, side * (half + .2)); this.add(group, new IcosahedronGeometry(.2, 3), this.stone, 0, 1.36, side * (half + .2)); }
    }
    return group;
  }
  shoe(): Mesh { const mesh = new Mesh(new TorusGeometry(.34, .085, 14, 40, Math.PI * 1.55), this.gold); mesh.geometry.rotateZ(-Math.PI * .275); mesh.castShadow = true; return mesh; }
}
export const standUp = (group: Group) => group.traverse(part => { const home = homes.get(part); if (home) { part.position.copy(home.at); part.rotation.set(home.turn.x, home.turn.y, home.turn.z); } });
export function knockDown(group: Group, speed: number, random: () => number): Flying[] {
  return group.children.filter(part => part.userData.loose).map(part => ({ part, speed: new Vector3(speed * (.35 + random() * .4), 1.6 + random() * 2.4, (random() - .5) * 2.6), spin: new Vector3((random() - .5) * 5, (random() - .5) * 5, (random() - .5) * 7) }));
}
export function fly(pieces: Flying[], dt: number, floor = .1) {
  for (const { part, speed, spin } of pieces) { if (speed.lengthSq() < .001) continue; speed.y -= 9.8 * dt; part.position.addScaledVector(speed, dt); part.rotation.x += spin.x * dt; part.rotation.y += spin.y * dt; part.rotation.z += spin.z * dt; if (part.position.y < floor && speed.y < 0) { part.position.y = floor; speed.y *= -.34; speed.x *= .55; speed.z *= .55; spin.multiplyScalar(.45); if (Math.abs(speed.y) < .5) { speed.set(0, 0, 0); spin.set(0, 0, 0); } } }
}

export interface RideView { at: number; speed: number; side: number; hurdles: Hurdle[]; stumble: number }
interface Standing { id: number; group: Group; at: number; width: number; kind: number; flying: Flying[] }

/** The endless trail: horse, fences, woods and weather. */
export class RideWorld extends World {
  view: RideView = { at: 0, speed: 7, side: 0, hurdles: [], stumble: 0 };
  sound: (name: GameSound, pitch?: number, level?: number) => void = () => {};
  readonly horse: Horse3D; private sky: Heaven; private meadow: Meadow; private grass: Grass; private woods: Woods; private hills: Mesh[]; private fences: Fences; private dust = new Specks(150); private glow = new Specks(120, true);
  private standing = new Map<string, Standing>(); private spare: Standing[] = []; private shoes = new Map<number, Mesh>(); private random = dice(5);
  private last = 0; private z = 0; private air = 0; private far = 0; private focus = new Vector3(); private wide = 1; private started = false;
  constructor(look: WorldLook, coat: Coat = coats[0]!) {
    super(look); const air = look.dark ? airs.night : airs.day, { scene } = this;
    this.sky = new Heaven(scene, air, { shadow: 17, map: look.light ? 1024 : 2048 }); this.meadow = new Meadow(scene, look.dark, look.light); this.grass = new Grass(scene, look.light ? 9000 : 26000, look.dark); this.woods = new Woods(scene, trailLand, { count: look.light ? 70 : 130, dark: look.dark, light: look.light });
    this.hills = farHills(scene, look.dark ? ['#22345c', '#182746', '#101c33'] : ['#a9c3d6', '#86a9bd', '#6d9488']); this.fences = new Fences(look); this.horse = new Horse3D(coat, { cloth: look.silk, trim: look.accent }); scene.add(this.horse.group, this.dust.points, this.glow.points); this.exposure = look.dark ? 1.55 : .95; this.reflective = true;
  }
  resize(aspect: number) { this.wide = aspect; this.camera.fov = aspect > 1.3 ? 48 : aspect > .9 ? 56 : 66; }
  private jumpAt(x: number) { for (const hurdle of this.view.hurdles) { const s = (x - hurdle.at + 2.9) / 5.8; if (s >= 0 && s <= 1 && hurdle.state === 'cleared') return s; } return -1; }
  private place(hurdle: Hurdle) {
    hurdle.choices.forEach((choice, way) => {
      const key = `${hurdle.id}-${way}`; if (this.standing.has(key)) return;
      const width = hurdle.choices.length > 1 ? 3 : 4.2, kind = (hurdle.id * 7 + way * 2 + (hurdle.id >> 2)) % 4, index = this.spare.findIndex(row => row.kind === kind && row.width === width), row = index >= 0 ? this.spare.splice(index, 1)[0]! : { id: 0, group: this.fences.build(kind, width), at: 0, width, kind, flying: [] };
      standUp(row.group); row.flying = []; row.id = hurdle.id; row.at = hurdle.at; const z = trailLand.path(hurdle.at) + choice.side; row.group.position.set(hurdle.at, trailLand.height(hurdle.at, z), z); row.group.rotation.y = -Math.atan(this.slope(hurdle.at)); this.scene.add(row.group); this.standing.set(key, row);
      if (choice.bonus) { const shoe = this.fences.shoe(); shoe.position.set(hurdle.at, 2.25, z); this.scene.add(shoe); this.shoes.set(hurdle.id, shoe); }
    });
  }
  private slope(x: number) { return (trailLand.path(x + .5) - trailLand.path(x - .5)); }
  crash(hurdle: Hurdle) { const row = this.standing.get(`${hurdle.id}-${hurdle.picked ?? 0}`); if (row) row.flying = knockDown(row.group, this.view.speed, this.random); this.sound('crash'); }
  reset() { for (const row of this.standing.values()) { this.scene.remove(row.group); this.spare.push(row); } this.standing.clear(); for (const shoe of this.shoes.values()) this.scene.remove(shoe); this.shoes.clear(); this.anchors.clear(); this.last = this.view.at; this.started = false; }
  update(dt: number, time: number) {
    const { view, horse, camera } = this, moved = Math.max(0, view.at - this.last); this.last = view.at;
    for (const hurdle of view.hurdles) this.place(hurdle);
    for (const [key, row] of this.standing) { fly(row.flying, dt); if (row.at < view.at - 24) { this.scene.remove(row.group); this.standing.delete(key); this.spare.push(row); } }
    // The horse
    const part = this.jumpAt(view.at), up = part >= 0 ? Math.sin(Math.PI * part) : 0, climb = part >= 0 ? Math.cos(Math.PI * part) : 0;
    this.far = mixTo(this.far, view.side, 3.4, dt); const x = view.at, z = trailLand.path(x) + this.far, slope = this.slope(x), drift = (z - this.z) / Math.max(.001, moved); this.z = z;
    const gait: HorseGait = view.speed < .4 ? 'stand' : view.speed < 5.5 ? 'trot' : view.speed < 9.2 ? 'canter' : 'gallop';
    horse.group.position.set(x, trailLand.height(x, z) + up * 1.32, z); horse.group.rotation.y = mixTo(horse.group.rotation.y, -Math.atan(Math.abs(drift) < 1 ? drift : slope), 8, dt); horse.update(dt, moved, gait, { air: up, climb, turn: slope * 1.4 });
    if (view.stumble > .5) horse.group.rotation.z = -Math.sin((1.1 - view.stumble) / .6 * Math.PI) * .13; else horse.group.rotation.z = mixTo(horse.group.rotation.z, 0, 8, dt);
    const dim: [number, number, number] = this.look.dark ? [.2, .22, .3] : [.66, .55, .42];
    for (const foot of horse.landed) { this.sound('hoof', .85 + this.random() * .4, .5); if (!this.look.calm) this.dust.add(x + foot.x, horse.group.position.y + .06, z + foot.z, -1.2 - this.random(), .5 + this.random() * .7, (this.random() - .5) * 1.2, .75, .16 + this.random() * .1, dim); }
    if (this.air > .05 && up <= .05) { this.sound('land'); for (let index = 0; index < 14; index++) this.dust.add(x + this.random() * 1.2, horse.group.position.y + .06, z + (this.random() - .5) * .7, (this.random() - .5) * 3, .8 + this.random(), (this.random() - .5) * 3, .9, .2, dim); }
    this.air = up;
    for (const [id, shoe] of this.shoes) { shoe.rotation.y = time * 2.6; const hurdle = view.hurdles.find(row => row.id === id); if (hurdle?.state === 'cleared' && hurdle.choices[hurdle.picked ?? 0]!.bonus && x > shoe.position.x - .9) { for (let index = 0; index < 34; index++) { const turn = this.random() * 6.3, speed = 1 + this.random() * 3; this.glow.add(shoe.position.x, shoe.position.y, shoe.position.z, view.speed * .8 + Math.cos(turn) * speed, Math.sin(turn) * speed, (this.random() - .5) * 4, .8, .22, [1, .72, .2], 3); } this.sound('chime', 1.2); this.scene.remove(shoe); this.shoes.delete(id); } else if (shoe.position.x < x - 20) { this.scene.remove(shoe); this.shoes.delete(id); } }
    if (this.look.dark && this.random() < dt * 9) this.glow.add(x + 4 + this.random() * 26, .4 + this.random() * 2, z + (this.random() - .5) * 18, (this.random() - .5) * .5, (this.random() - .3) * .4, (this.random() - .5) * .5, 2.6, .09, [.75, 1, .35]);
    this.dust.update(dt); this.glow.update(dt);
    // The camera rides along behind and to one side, and looks where the trail goes.
    const back = this.wide > 1.3 ? 6.6 : 8.2, high = this.wide > 1.3 ? 2.95 : 3.7, ahead = 9.5, lead = trailLand.path(x + ahead) + this.far * .5, tail = trailLand.path(x - back) + this.far * .55, bump = this.look.calm ? 0 : Math.sin(horse.phase * Math.PI * 2) * .025 * clamp(view.speed / 10);
    const cz = tail + 2.35, cy = Math.max(trailLand.height(x - back, cz) + 1.6, high) + up * .42 + bump, snap = this.started ? 6 : 1000;
    camera.position.set(x - back, mixTo(camera.position.y, cy, snap, dt || .016), mixTo(camera.position.z, cz, snap, dt || .016)); this.focus.set(x + ahead, mixTo(this.focus.y, 1.25 + up * .3, snap, dt || .016), mixTo(this.focus.z, lead, snap, dt || .016)); camera.lookAt(this.focus); this.started = true;
    this.sky.update(time); this.sky.follow(x + 5, 0, z); this.meadow.follow(x + 60, z); this.grass.update(time, x + 22, z); this.woods.update(time, x); for (const hill of this.hills) hill.position.set(x, 0, 0);
    for (const anchor of this.anchors.values()) anchor.shown = false;
    let shown = 0;
    for (const hurdle of view.hurdles) { if (hurdle.at < x - 1 || (hurdle.state !== 'ahead' && hurdle.state !== 'ready') || shown > 1) continue; shown++; hurdle.choices.forEach((choice, way) => { const hz = trailLand.path(hurdle.at) + choice.side, away = hurdle.at - x; this.anchor(`${hurdle.id}-${way}`, hurdle.at, 1.95 + ease((away - 6) / 40) * 1.1 + (shown - 1) * 1.6, hz * 1 + (hurdle.choices.length > 1 ? Math.sign(choice.side) * clamp(away - 7, 0, 60) * .075 : 0), shown === 1 ? 1 : .8, true); }); }
  }
}
