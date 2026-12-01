import * as THREE from 'three/webgpu';
import {
  abs, color, dFdx, dFdy, dot, exp, float, fract, length, max, min, mix,
  mx_noise_float, normalize, pow, sin, smoothstep, uniform, uv, vec2, vec3,
} from 'three/tsl';

const roundedMask = (size: ReturnType<typeof uniform<'vec2'>>, radius = 9) => {
  const p = uv().mul(size).sub(size.mul(0.5));
  const q = abs(p).sub(size.mul(0.5).sub(radius));
  const d = length(max(q, vec2(0, 0))).add(min(max(q.x, q.y), 0)).sub(radius);
  return smoothstep(1.5, -1.5, d);
};

export function createWaterLayer(geometry: THREE.PlaneGeometry) {
  const size = uniform(new THREE.Vector2(100, 100));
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
  const grid = abs(fract(refracted.mul(vec2(10, 7))).sub(0.5));
  const tileLine = smoothstep(0.452, 0.485, max(grid.x, grid.y));
  const tile = mix(color(0x678e95), color(0x345962), tileLine);
  const wetness = impacts.map((impact) => {
    const r = length(pixel.sub(impact.xy));
    const age = time.sub(impact.z);
    return exp(r.mul(-0.027).sub(age.mul(0.24))).mul(smoothstep(0, 0.1, age)).mul(impact.w);
  }).reduce((sum, mark) => sum.add(mark), float(0)).clamp(0, 1);
  const light = max(dot(normal, normalize(vec3(-0.28, 0.36, 0.89))), 0);
  const highlight = pow(light, 21).mul(0.88).add(pow(light, 4).mul(0.18));
  const causticA = mx_noise_float(vec3(refracted.mul(vec2(7, 5)).add(vec2(time.mul(0.1), time.mul(-0.06))), time.mul(0.1)));
  const causticB = mx_noise_float(vec3(refracted.mul(vec2(9, 6)).add(vec2(time.mul(-0.05), time.mul(0.07))), time.mul(0.07)));
  const caustic = smoothstep(0.018, 0.002, abs(causticA.sub(causticB))).mul(0.07);
  const crest = height.abs().mul(0.2).add(length(normal.xy).mul(0.12));
  const edgeDistance = min(min(pixel.x, size.x.sub(pixel.x)), min(pixel.y, size.y.sub(pixel.y)));
  const meniscus = smoothstep(13, 1, edgeDistance).mul(0.23);
  const colorNode = tile.mul(float(0.62).add(light.mul(0.34))).mul(float(1).sub(wetness.mul(0.5)))
    .add(color(0xa9edf2).mul(highlight.mul(0.5).add(caustic).add(crest).mul(intensity)))
    .add(color(0x99dce5).mul(meniscus))
    .add(color(0x2d98ac).mul(height.abs().mul(0.13)));
  const material = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide });
  material.colorNode = colorNode;
  material.opacityNode = roundedMask(size).mul(0.94);
  const mesh = new THREE.Mesh(geometry, material);
  return { mesh, material, size, time, intensity, impacts };
}

export function createLightLayer(geometry: THREE.PlaneGeometry, baseColor: number) {
  const size = uniform(new THREE.Vector2(100, 100));
  const origin = uniform(new THREE.Vector2());
  const source = uniform(new THREE.Vector2(0, 0));
  const time = uniform(0);
  const pulseTime = uniform(-100);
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
  const illumination = float(0.18).add(diffuse.mul(falloff).mul(2.2).mul(intensity)).add(pulse.mul(0.27));
  const specular = pow(diffuse, 18).mul(falloff).mul(intensity).mul(0.75);
  const material = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide });
  material.colorNode = color(baseColor).mul(illumination.add(grain)).add(color(0xfff0cc).mul(specular));
  material.opacityNode = roundedMask(size).mul(0.97);
  const mesh = new THREE.Mesh(geometry, material);
  return { mesh, material, size, origin, source, time, pulseTime, intensity };
}

export function createLightSource(geometry: THREE.PlaneGeometry) {
  const intensity = uniform(0.8);
  const radius = length(uv().sub(0.5));
  const glow = exp(radius.mul(-13)).mul(intensity);
  const core = smoothstep(0.06, 0, radius);
  const material = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
  material.colorNode = mix(color(0xe4b775), color(0xfff9df), core);
  material.opacityNode = glow.mul(0.42).add(core.mul(0.8));
  const mesh = new THREE.Mesh(geometry, material);
  mesh.scale.set(150, 150, 1);
  mesh.position.z = 0.5;
  return { mesh, material, intensity };
}
