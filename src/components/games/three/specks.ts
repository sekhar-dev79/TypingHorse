import { AdditiveBlending, BufferAttribute, BufferGeometry, NormalBlending, Points, ShaderMaterial, Sprite, SpriteMaterial, type CanvasTexture } from 'three';
import { picture } from './nature';

/** Soft specks: dust, sparks, petals, snow. One draw call. */
export class Specks {
  readonly points: Points<BufferGeometry, ShaderMaterial>; private next = 0; private life: Float32Array; private speed: Float32Array; private size: Float32Array; private at: Float32Array; private tint: Float32Array; private fall: Float32Array;
  constructor(private count: number, glow = false) {
    this.at = new Float32Array(count * 3); this.speed = new Float32Array(count * 3); this.life = new Float32Array(count * 2); this.size = new Float32Array(count); this.tint = new Float32Array(count * 3); this.fall = new Float32Array(count);
    const geometry = new BufferGeometry(); geometry.setAttribute('position', new BufferAttribute(this.at, 3)); geometry.setAttribute('life', new BufferAttribute(this.life, 2)); geometry.setAttribute('size', new BufferAttribute(this.size, 1)); geometry.setAttribute('tint', new BufferAttribute(this.tint, 3));
    this.points = new Points(geometry, new ShaderMaterial({ transparent: true, depthWrite: false, blending: glow ? AdditiveBlending : NormalBlending, uniforms: { uScale: { value: 600 }, uGrow: { value: glow ? 0 : 1.6 } },
      vertexShader: 'attribute vec2 life; attribute float size; attribute vec3 tint; uniform float uScale, uGrow; varying float vLeft; varying vec3 vTint; void main() { vLeft = life.y > 0. ? clamp(life.x / life.y, 0., 1.) : 0.; vTint = tint; vec4 at = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * at; gl_PointSize = vLeft > 0. ? size * (1. + (1. - vLeft) * uGrow) * uScale / -at.z : 0.; }',
      fragmentShader: `varying float vLeft; varying vec3 vTint; void main() { float d = length(gl_PointCoord - .5) * 2.; float a = ${glow ? 'pow(max(0., 1. - d), 2.2) * vLeft * 1.4' : 'smoothstep(1., .1, d) * vLeft * .42'}; if (a < .004) discard; gl_FragColor = vec4(vTint, a);
#include <colorspace_fragment>
}` }));
    this.points.frustumCulled = false;
  }
  add(x: number, y: number, z: number, vx: number, vy: number, vz: number, seconds: number, size: number, tint: readonly [number, number, number], fall = 0) {
    const index = this.next = (this.next + 1) % this.count; this.at.set([x, y, z], index * 3); this.speed.set([vx, vy, vz], index * 3); this.life.set([seconds, seconds], index * 2); this.size[index] = size; this.tint.set(tint, index * 3); this.fall[index] = fall;
  }
  update(dt: number) {
    for (let index = 0; index < this.count; index++) { if (this.life[index * 2]! <= 0) continue; this.life[index * 2]! -= dt; this.speed[index * 3 + 1]! -= this.fall[index]! * dt; for (let axis = 0; axis < 3; axis++) this.at[index * 3 + axis]! += this.speed[index * 3 + axis]! * dt; }
    for (const name of ['position', 'life', 'size', 'tint']) this.points.geometry.getAttribute(name).needsUpdate = true;
  }
}

let halo: CanvasTexture | null = null;
/** A soft light that always faces the camera. It stands in for the glare of something bright. */
export function glare(colour: string, size: number, strength = 1): Sprite {
  halo ??= picture(128, 128, c => { const g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.18, 'rgba(255,255,255,.55)'); g.addColorStop(.45, 'rgba(255,255,255,.14)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); });
  const sprite = new Sprite(new SpriteMaterial({ map: halo.clone(), color: colour, blending: AdditiveBlending, transparent: true, depthWrite: false, opacity: strength, fog: false })); sprite.scale.setScalar(size); return sprite;
}
