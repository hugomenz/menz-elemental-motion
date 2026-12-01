import * as THREE from 'three/webgpu';
import {
  abs, color, dFdx, dFdy, dot, exp, float, fract, length, max, min, mix,
  mx_noise_float, normalize, pow, sin, smoothstep, uniform, uv, vec2, vec3,
} from 'three/tsl';

const roundedMask = (size: ReturnType<typeof uniform<'vec2'>>, radius: ReturnType<typeof uniform<'float'>>) => {
  const p = uv().mul(size).sub(size.mul(0.5));
  const q = abs(p).sub(size.mul(0.5).sub(radius));
  const d = length(max(q, vec2(0, 0))).add(min(max(q.x, q.y), 0)).sub(radius);
  return smoothstep(1.5, -1.5, d);
};

export function createWaterLayer(geometry: THREE.PlaneGeometry) {
  const size = uniform(new THREE.Vector2(100, 100));
  const radius = uniform(9);
  const time = uniform(0);
  const intensity = uniform(0.8);
  const impacts = [0, 1, 2, 3].map(() => uniform(new THREE.Vector4(-1000, -1000, -100, 0)));
  const pixel = uv().mul(size);
  const waves = impacts.map((impact) => {
    const r = length(pixel.sub(impact.xy));
    const age = time.sub(impact.z);
    const advancingFront = smoothstep(age.mul(94).add(18), age.mul(94).sub(12), r);
    return sin(r.mul(0.19).sub(age.mul(8.5)))
      .mul(exp(r.mul(-0.008).sub(age.mul(0.42))))
      .mul(smoothstep(0, 0.09, age)).mul(advancingFront).mul(impact.w);
  });
  const current = mx_noise_float(vec3(uv().mul(vec2(5, 3)), time.mul(0.13))).mul(0.035);
  const height = waves.reduce((sum, wave) => sum.add(wave), current);
  const normal = normalize(vec3(dFdx(height).mul(-10), dFdy(height).mul(-10), 1));
  const refracted = uv().add(normal.xy.mul(0.045));
  const bodyNoise = mx_noise_float(vec3(refracted.mul(vec2(5, 3)), time.mul(0.11)));
  const body = mix(color(0x173d49), color(0x5599a5), bodyNoise.mul(0.5).add(0.5));
  const wetness = impacts.map((impact) => {
    const r = length(pixel.sub(impact.xy));
    const age = time.sub(impact.z);
    return exp(r.mul(-0.027).sub(age.mul(0.24))).mul(smoothstep(0, 0.1, age)).mul(impact.w);
  }).reduce((sum, mark) => sum.add(mark), float(0)).clamp(0, 1);
  const light = max(dot(normal, normalize(vec3(-0.28, 0.36, 0.89))), 0);
  const highlight = pow(light, 21).mul(1.3).add(pow(light, 4).mul(0.27));
  const causticA = mx_noise_float(vec3(refracted.mul(vec2(7, 5)).add(vec2(time.mul(0.1), time.mul(-0.06))), time.mul(0.1)));
  const causticB = mx_noise_float(vec3(refracted.mul(vec2(9, 6)).add(vec2(time.mul(-0.05), time.mul(0.07))), time.mul(0.07)));
  const caustic = smoothstep(0.025, 0.002, abs(causticA.sub(causticB))).mul(0.16);
  const crest = height.abs().mul(0.25).add(length(normal.xy).mul(0.17));
  const edgeDistance = min(min(pixel.x, size.x.sub(pixel.x)), min(pixel.y, size.y.sub(pixel.y)));
  const meniscus = smoothstep(13, 1, edgeDistance).mul(0.23);
  const colorNode = body.mul(float(0.67).add(light.mul(0.35))).mul(float(1).sub(wetness.mul(0.46)))
    .add(color(0xa9edf2).mul(highlight.mul(0.68).add(caustic).add(crest).mul(intensity)))
    .add(color(0x99dce5).mul(meniscus))
    .add(color(0x2d98ac).mul(height.abs().mul(0.13)));
  const material = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide });
  material.colorNode = colorNode;
  material.opacityNode = roundedMask(size, radius).mul(0.94);
  const mesh = new THREE.Mesh(geometry, material);
  return { mesh, material, size, radius, time, intensity, impacts };
}

export function createLightLayer(geometry: THREE.PlaneGeometry, baseColor: number) {
  const size = uniform(new THREE.Vector2(100, 100));
  const radius = uniform(9);
  const origin = uniform(new THREE.Vector2());
  const source = uniform(new THREE.Vector2(0, 0));
  const time = uniform(0);
  const pulseTime = uniform(-100);
  const flash = uniform(0);
  const flashOrigin = uniform(new THREE.Vector2());
  const intensity = uniform(0.8);
  const pixel = origin.add(uv().mul(size));
  const vector = source.sub(pixel);
  const distance = length(vector);
  const normal = normalize(vec3(
    smoothstep(0.13, 0, uv().x).sub(smoothstep(0.87, 1, uv().x)).mul(0.55),
    smoothstep(0.13, 0, uv().y).sub(smoothstep(0.87, 1, uv().y)).mul(0.55),
    1,
  ));
  const direction = normalize(vec3(vector.mul(0.013), 1));
  const diffuse = max(dot(normal, direction), 0);
  const falloff = float(1).div(float(1).add(distance.div(115).pow(2)));
  const age = time.sub(pulseTime);
  const pulse = sin(distance.mul(0.05).sub(age.mul(12))).mul(exp(age.mul(-2)))
    .mul(smoothstep(0, 0.08, age)).mul(smoothstep(age.mul(180).add(22), age.mul(180).sub(22), distance));
  const grain = mx_noise_float(vec3(uv().mul(vec2(18, 8)), float(0))).mul(0.035);
  const flashFalloff = exp(length(pixel.sub(flashOrigin)).mul(-0.0065)).mul(flash);
  const illumination = float(0.18).add(diffuse.mul(falloff).mul(2.2).mul(intensity))
    .add(pulse.mul(0.27)).add(flashFalloff.mul(2.8));
  const specular = pow(diffuse, 18).mul(falloff).mul(intensity).mul(0.75);
  const material = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide });
  material.colorNode = color(baseColor).mul(illumination.add(grain))
    .add(color(0xfff0cc).mul(specular.add(flashFalloff.mul(0.7))));
  material.opacityNode = roundedMask(size, radius).mul(0.97);
  const mesh = new THREE.Mesh(geometry, material);
  return { mesh, material, size, radius, origin, source, time, pulseTime, intensity, flash, flashOrigin };
}

export function createLightSource(geometry: THREE.PlaneGeometry) {
  const intensity = uniform(0.8);
  const flash = uniform(0);
  const radius = length(uv().sub(0.5));
  const glow = exp(radius.mul(-7.3)).mul(intensity.add(flash.mul(2.2)));
  const core = smoothstep(0.06, 0, radius);
  const material = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
  material.colorNode = mix(color(0xe4b775), color(0xfff9df), core);
  material.opacityNode = glow.mul(0.42).add(core.mul(0.8));
  const mesh = new THREE.Mesh(geometry, material);
  mesh.scale.set(430, 430, 1);
  mesh.position.z = 0.5;
  return { mesh, material, intensity, flash };
}

/** A click displaces the water outside the control as a short expanding wave. */
export function createWaterSplash(geometry: THREE.PlaneGeometry) {
  const age = uniform(100);
  const intensity = uniform(0.8);
  const p = uv().sub(0.5).mul(340);
  const distance = length(p);
  const front = age.mul(155).add(12);
  const ring = exp(abs(distance.sub(front)).mul(-0.16))
    .mul(smoothstep(0, 0.04, age)).mul(exp(age.mul(-1.35)));
  const foam = mx_noise_float(vec3(p.mul(0.06), age.mul(0.45)));
  const brokenEdge = smoothstep(-0.42, 0.19, foam).mul(ring);
  const material = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
  material.colorNode = mix(color(0x2d99b4), color(0xd3fcff), brokenEdge);
  material.opacityNode = ring.mul(0.35).add(brokenEdge.mul(0.85)).mul(intensity).clamp(0, 1);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.scale.set(340, 340, 1);
  mesh.position.z = 0.4;
  return { mesh, material, age, intensity };
}

/** Thin streams escape the bottom edge and carry beads under gravity. */
export function createWaterDrips(geometry: THREE.PlaneGeometry) {
  const size = uniform(new THREE.Vector2(100, 150));
  const anchorSize = uniform(new THREE.Vector2(100, 50));
  const time = uniform(0);
  const intensity = uniform(0.8);
  const p = uv().mul(size).sub(size.mul(0.5));
  const down = p.y.sub(anchorSize.y.mul(0.5)).add(25);
  const lane = abs(sin(p.x.mul(0.084).add(sin(p.x.mul(0.026)).mul(1.3))));
  const stream = smoothstep(0.12, 0.015, lane);
  const reach = float(29).add(sin(p.x.mul(0.09)).mul(14)).add(sin(p.x.mul(0.031).add(3)).mul(11));
  const travel = fract(time.mul(0.34).add(p.x.mul(0.018))).mul(reach.add(11));
  const bead = exp(abs(down.sub(travel)).mul(-0.2)).mul(stream);
  const envelope = smoothstep(-3, 5, down)
    .mul(smoothstep(reach.add(12), reach.sub(2), down))
    .mul(smoothstep(anchorSize.x.mul(0.5).add(8), anchorSize.x.mul(0.5).sub(8), abs(p.x)));
  const material = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
  material.colorNode = mix(color(0x348fa3), color(0xc9f7ff), bead);
  material.opacityNode = envelope.mul(stream.mul(0.31).add(bead.mul(0.58))).mul(intensity).clamp(0, 1);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.z = 0.15;
  return { mesh, material, size, anchorSize, time, intensity };
}

/** Lens bloom belongs to the illumination event, not to the page chrome. */
export function createLightFlash(geometry: THREE.PlaneGeometry) {
  const strength = uniform(0);
  const p = uv().sub(0.5).mul(470);
  const distance = length(p);
  const halo = exp(distance.mul(-0.014));
  const beamX = exp(abs(p.y).mul(-0.082)).mul(exp(abs(p.x).mul(-0.009)));
  const beamY = exp(abs(p.x).mul(-0.082)).mul(exp(abs(p.y).mul(-0.009)));
  const material = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
  material.colorNode = mix(color(0xffd57f), color(0xfff9e1), halo);
  material.opacityNode = halo.mul(0.9).add(beamX.add(beamY).mul(0.46)).mul(strength).clamp(0, 1);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.scale.set(470, 470, 1);
  mesh.position.z = 0.7;
  return { mesh, material, strength };
}
