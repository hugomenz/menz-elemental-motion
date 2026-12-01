import * as THREE from 'three/webgpu';
import { abs, color, exp, float, mix, mx_noise_float, smoothstep, uniform, uv, vec3 } from 'three/tsl';

/** Combustion occupies a porous plume above the control; no rectangular edge mask. */
export function createFireLayer(geometry: THREE.PlaneGeometry, time: ReturnType<typeof uniform<'float'>>, intensity: ReturnType<typeof uniform<'float'>>) {
  const size = uniform(new THREE.Vector2(100, 230));
  const anchorSize = uniform(new THREE.Vector2(100, 50));
  const hover = uniform(0);
  const hoverX = uniform(0);
  const burst = uniform(0);
  const burstX = uniform(0);
  const p = uv().mul(size).sub(size.mul(0.5));
  const half = anchorSize.mul(0.5);
  // Stage coordinates point down. Positive time in noise Y advects contours upward.
  const rise = p.y.mul(-1).sub(half.y).add(88);
  const broad = mx_noise_float(vec3(p.x.mul(0.036), p.y.mul(0.027).add(time.mul(0.73)), time.mul(0.17)));
  const fine = mx_noise_float(vec3(p.x.mul(0.12).add(9), p.y.mul(0.082).add(time.mul(1.35)), time.mul(0.35)));
  const eddy = broad.mul(0.7).add(fine.mul(0.3));
  const drift = p.x.add(broad.mul(17)).add(fine.mul(6));
  const hoverLocal = exp(abs(p.x.sub(hoverX)).mul(-0.027)).mul(hover);
  const burstLocal = exp(abs(p.x.sub(burstX)).mul(-0.03)).mul(burst);
  const height = float(54).add(broad.mul(27)).add(fine.mul(16)).add(hoverLocal.mul(30)).add(burstLocal.mul(67));
  const flame = smoothstep(-16, 10, rise)
    .mul(smoothstep(height.add(19), height.sub(5), rise))
    .mul(smoothstep(half.x.add(32), half.x.sub(9), abs(drift)))
    .mul(smoothstep(-0.53, 0.21, eddy));
  const footGlow = exp(abs(rise).mul(-0.052))
    .mul(smoothstep(half.x.add(32), half.x.sub(4), abs(drift)))
    .mul(smoothstep(-22, 8, rise)).mul(0.18);
  const heat = flame.add(footGlow).clamp(0, 1).mul(intensity);
  const core = smoothstep(0.25, 0.77, heat).mul(smoothstep(54, 2, rise));
  const white = smoothstep(0.71, 0.96, heat).mul(smoothstep(20, -3, rise));
  const fireMaterial = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
  fireMaterial.colorNode = mix(mix(color(0x9e260c), color(0xf75d17), heat), color(0xffcc66), core)
    .add(color(0xfff1cc).mul(white.mul(0.55)));
  fireMaterial.opacityNode = heat.mul(0.86);
  const fire = new THREE.Mesh(geometry, fireMaterial);
  fire.position.z = 0.1;

  const smokeNoise = mx_noise_float(vec3(p.x.mul(0.028).add(13), p.y.mul(0.021).add(time.mul(0.55)), time.mul(0.14)));
  const smokeFine = mx_noise_float(vec3(p.x.mul(0.075), p.y.mul(0.045).add(time.mul(0.92)), time.mul(0.29)));
  const smokeDrift = p.x.add(smokeNoise.mul(28)).add(rise.mul(0.11));
  const smoke = smoothstep(14, 54, rise)
    .mul(smoothstep(213, 74, rise))
    .mul(smoothstep(half.x.add(43).add(rise.mul(0.19)), half.x.sub(8).add(rise.mul(0.1)), abs(smokeDrift)))
    .mul(smoothstep(-0.32, 0.48, smokeNoise.mul(0.75).add(smokeFine.mul(0.25))));
  const smokeMaterial = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide });
  smokeMaterial.colorNode = mix(color(0x343936), color(0xa6a7a0), smokeFine.mul(0.5).add(0.5));
  smokeMaterial.opacityNode = smoke.mul(0.39).mul(intensity);
  const smokeMesh = new THREE.Mesh(geometry, smokeMaterial);
  smokeMesh.position.z = 0.2;

  return { fire, smoke: smokeMesh, materials: [fireMaterial, smokeMaterial], size, anchorSize, hover, hoverX, burst, burstX };
}
