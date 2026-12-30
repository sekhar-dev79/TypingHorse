import { ACESFilmicToneMapping, Color, PCFShadowMap, PerspectiveCamera, PMREMGenerator, Scene, SRGBColorSpace, Vector3, WebGLRenderer, type Material, type Mesh, type Object3D, type Texture } from 'three';
import type { Scenery } from '../../../core/settings';

export interface WorldLook { /** Night colours, for the dark themes. */ dark: boolean; /** Less camera movement, for people who asked their device for it. */ calm: boolean; /** Fewer leaves, blades and sparks. */ light: boolean; accent: string; silk: string }
/** A place in the scene that a piece of HTML follows. */
export interface Anchor { at: Vector3; scale: number; shown: boolean; /** Kept inside the picture, so a word can always be read. */ keep?: boolean; /** Hangs under its place instead of standing on it. */ under?: boolean }

/** One 3D scene. The game decides what happens; a world only shows it. */
export abstract class World {
  readonly scene = new Scene();
  readonly camera = new PerspectiveCamera(50, 1, .1, 1600);
  readonly anchors = new Map<string, Anchor>();
  exposure = 1;
  constructor(readonly look: WorldLook) {}
  abstract update(dt: number, time: number): void;
  /** Called when the picture changes shape. Narrow screens usually need the camera further back. */
  resize(_aspect: number): void {}
  anchor(id: string, x: number, y: number, z: number, scale = 1, keep = false, under = false) {
    const known = this.anchors.get(id);
    if (known) { known.at.set(x, y, z); known.scale = scale; known.shown = true; known.keep = keep; known.under = under; } else this.anchors.set(id, { at: new Vector3(x, y, z), scale, shown: true, keep, under });
  }
  /** Lights the scene with its own sky, which is what makes metal and wet things look real. */
  reflect(renderer: WebGLRenderer) { const maker = new PMREMGenerator(renderer), sky = maker.fromScene(this.scene, 0, .1, 1200); this.scene.environment = sky.texture; maker.dispose(); }
  /** Set by worlds that want `reflect` once everything stands. */
  reflective = false;
  dispose(): void {
    this.scene.traverse((part: Object3D) => {
      const mesh = part as Mesh; mesh.geometry?.dispose();
      for (const material of [mesh.material ?? []].flat() as Material[]) { for (const value of Object.values(material)) if (value && (value as Texture).isTexture) (value as Texture).dispose(); material.dispose(); }
    });
    this.scene.environment?.dispose();
  }
}

export const canDraw3D = (() => { let answer: boolean | null = null; return () => { if (answer === null) { try { const context = document.createElement('canvas').getContext('webgl2'); answer = !!context; context?.getExtension('WEBGL_lose_context')?.loseContext(); } catch { answer = false; } } return answer; }; })();

const spot = new Vector3();
/** Draws a world on a canvas and keeps it smooth by giving up sharpness before speed. */
export class Stage {
  private renderer: WebGLRenderer;
  private ratio: number;
  private frames = 0; private spent = 0; private time = 0;
  private width = 1; private height = 1;
  constructor(private canvas: HTMLCanvasElement, private world: World, private overlay: HTMLElement, private scenery: Scenery) {
    this.renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.outputColorSpace = SRGBColorSpace; this.renderer.toneMapping = ACESFilmicToneMapping; this.renderer.toneMappingExposure = world.exposure;
    this.renderer.shadowMap.enabled = scenery !== 'light'; this.renderer.shadowMap.type = PCFShadowMap;
    this.ratio = Math.min(window.devicePixelRatio || 1, scenery === 'light' ? 1 : 2);
    if (world.reflective) world.reflect(this.renderer);
    this.resize();
  }
  resize() {
    const { clientWidth, clientHeight } = this.canvas; this.width = Math.max(1, clientWidth); this.height = Math.max(1, clientHeight);
    this.renderer.setPixelRatio(this.ratio); this.renderer.setSize(this.width, this.height, false);
    this.world.camera.aspect = this.width / this.height; this.world.resize(this.world.camera.aspect); this.world.camera.updateProjectionMatrix();
  }
  /** One frame. `real` is how long the last one took on the clock, in seconds. */
  draw(dt: number, real = 0) {
    this.time += dt; this.world.update(dt, this.time); this.renderer.render(this.world.scene, this.world.camera); this.place();
    if (this.scenery !== 'auto' || !real) return;
    this.spent += real;
    if (++this.frames < 45) return;
    const average = this.spent / this.frames; this.frames = 0; this.spent = 0;
    if (average > 1 / 42 && this.ratio > .55) { this.ratio = Math.max(.55, this.ratio * .78); this.resize(); }
  }
  /** Moves the HTML labels to where their places in the scene are now. */
  private place() {
    const labels = this.overlay.getElementsByClassName('scene-label') as HTMLCollectionOf<HTMLElement>, taken: { x: number; y: number; half: number; tall: number }[] = [];
    for (const label of labels) {
      const anchor = this.world.anchors.get(label.dataset.anchor ?? ''); if (!anchor?.shown) { label.style.visibility = 'hidden'; continue; }
      spot.copy(anchor.at).project(this.world.camera);
      if (spot.z > 1) { label.style.visibility = 'hidden'; continue; }
      let x = (spot.x * .5 + .5) * this.width, y = (.5 - spot.y * .5) * this.height + (anchor.under ? label.offsetHeight * anchor.scale : 0);
      if (anchor.keep) {
        const half = label.offsetWidth / 2 * anchor.scale + 5, tall = label.offsetHeight * anchor.scale + 8; x = Math.max(half, Math.min(this.width - half, x)); y = Math.max(tall, Math.min(this.height - 12, y));
        // Words never cover each other: the later one moves up.
        for (let tries = 0; tries < 6; tries++) { const hit = taken.find(box => Math.abs(box.x - x) < box.half + half && y > box.y - box.tall && y - tall < box.y); if (!hit) break; y = hit.y - hit.tall; }
        taken.push({ x, y, half, tall });
      }
      label.style.visibility = 'visible'; label.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -100%) scale(${anchor.scale.toFixed(3)})`;
    }
  }
  dispose() { this.world.dispose(); this.renderer.dispose(); this.renderer.forceContextLoss(); }
}

/** A colour with its lightness and strength nudged, for natural variety. */
export const shade = (colour: string, light = 0, strength = 0, turn = 0) => new Color(colour).offsetHSL(turn, strength, light);
/** The same random row every time, so a scene does not change between visits. */
export function dice(seed = 1) { let state = seed >>> 0 || 1; return () => { state = state + 0x6d2b79f5 >>> 0; let value = state; value = Math.imul(value ^ value >>> 15, value | 1); value ^= value + Math.imul(value ^ value >>> 7, value | 61); return ((value ^ value >>> 14) >>> 0) / 4294967296; }; }
export const mixTo = (from: number, to: number, speed: number, dt: number) => from + (to - from) * (1 - Math.exp(-speed * dt));
export const clamp = (value: number, low = 0, high = 1) => Math.max(low, Math.min(high, value));
export const ease = (value: number) => { const v = clamp(value); return v * v * (3 - 2 * v); };
