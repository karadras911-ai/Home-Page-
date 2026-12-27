import * as THREE from 'three';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import {
  drawScannerHudCanvas,
  HUD_CANVAS_H,
  HUD_CANVAS_W,
} from './scannerHudCanvas';
import {
  computeParallaxAngles,
  computeStudioCameraZ,
  createAnodizedRoughnessBuffer,
  createPaperFiberBumpBuffer,
  evalScanBeamState,
  SCANNER_3D_SPEC,
  STUDIO_CAMERA_FOV_DEG,
} from './threeScannerMath';

export interface ThreeScannerSceneHandle {
  setHover: (hovered: boolean) => void;
  setDragging: (dragging: boolean) => void;
  setPointerNormalized: (nx: number, ny: number) => void;
  resize: (width: number, height: number) => void;
  dispose: () => void;
}

/**
 * Builds a rounded-rectangle `THREE.Path` or `THREE.Shape`.
 * Uses explicit winding (`ccw = true` for outer shapes, `ccw = false` for holes)
 * so ExtrudeGeometry bevel normals always slope cleanly.
 */
function buildRoundedPath<T extends THREE.Path>(
  path: T,
  w: number,
  h: number,
  r: number,
  ccw: boolean
): T {
  const hw = w * 0.5;
  const hh = h * 0.5;
  const cr = Math.min(r, hw * 0.45, hh * 0.45);

  if (ccw) {
    path.moveTo(-hw + cr, -hh);
    path.lineTo(hw - cr, -hh);
    path.quadraticCurveTo(hw, -hh, hw, -hh + cr);
    path.lineTo(hw, hh - cr);
    path.quadraticCurveTo(hw, hh, hw - cr, hh);
    path.lineTo(-hw + cr, hh);
    path.quadraticCurveTo(-hw, hh, -hw, hh - cr);
    path.lineTo(-hw, -hh + cr);
    path.quadraticCurveTo(-hw, -hh, -hw + cr, -hh);
  } else {
    path.moveTo(-hw + cr, -hh);
    path.lineTo(-hw, -hh + cr);
    path.quadraticCurveTo(-hw, -hh, -hw + cr, -hh);
    // Explicit clockwise loop
    path.moveTo(-hw + cr, -hh);
    path.quadraticCurveTo(-hw, -hh, -hw, -hh + cr);
    path.lineTo(-hw, hh - cr);
    path.quadraticCurveTo(-hw, hh, -hw + cr, hh);
    path.lineTo(hw - cr, hh);
    path.quadraticCurveTo(hw, hh, hw, hh - cr);
    path.lineTo(hw, -hh + cr);
    path.quadraticCurveTo(hw, -hh, hw - cr, -hh);
    path.lineTo(-hw + cr, -hh);
  }
  path.closePath();
  return path;
}

function createRoundedRectShape(w: number, h: number, r: number): THREE.Shape {
  return buildRoundedPath(new THREE.Shape(), w, h, r, true);
}

function createRoundedRectHole(w: number, h: number, r: number): THREE.Path {
  const p = new THREE.Path();
  const hw = w * 0.5;
  const hh = h * 0.5;
  const cr = Math.min(r, hw * 0.45, hh * 0.45);
  p.moveTo(-hw + cr, -hh);
  p.quadraticCurveTo(-hw, -hh, -hw, -hh + cr);
  p.lineTo(-hw, hh - cr);
  p.quadraticCurveTo(-hw, hh, -hw + cr, hh);
  p.lineTo(hw - cr, hh);
  p.quadraticCurveTo(hw, hh, hw, hh - cr);
  p.lineTo(hw, -hh + cr);
  p.quadraticCurveTo(hw, -hh, hw - cr, -hh);
  p.lineTo(-hw + cr, -hh);
  p.closePath();
  return p;
}

function detectSoftwareWebGL(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl =
      (probe.getContext('webgl2') as WebGL2RenderingContext | null) ||
      (probe.getContext('webgl') as WebGLRenderingContext | null);
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

/**
 * Generates a procedural dark studio environment map via PMREMGenerator
 * featuring 3 softboxes (primary top-left key, bottom-right lavender rim, overhead strip).
 */
function createProceduralStudioEnv(renderer: THREE.WebGLRenderer): THREE.Texture {
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x0a071a);

  const disposableGeos: THREE.BufferGeometry[] = [];
  const disposableMats: THREE.Material[] = [];

  const addSoftbox = (
    w: number,
    h: number,
    pos: [number, number, number],
    colorRgb: [number, number, number]
  ) => {
    const geo = new THREE.PlaneGeometry(w, h);
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(colorRgb[0], colorRgb[1], colorRgb[2]),
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(pos[0], pos[1], pos[2]);
    mesh.lookAt(0, 0, 0);
    envScene.add(mesh);
    disposableGeos.push(geo);
    disposableMats.push(mat);
  };

  // 1. Primary top-left cool studio softbox
  addSoftbox(7.0, 4.6, [-4.4, 4.2, 5.4], [2.4, 2.35, 3.0]);
  // 2. Bottom-right soft lavender rim/fill softbox
  addSoftbox(5.8, 3.8, [5.0, -3.4, 4.4], [0.95, 0.72, 1.85]);
  // 3. Overhead contour strip light (catches top bevels & glass diagonal highlight)
  addSoftbox(9.2, 1.6, [0.0, 5.8, 2.6], [1.65, 1.75, 2.35]);
  // 4. Subtle frontal obsidian-amethyst fill
  addSoftbox(11.0, 7.0, [0.0, 0.2, 7.8], [0.24, 0.18, 0.48]);

  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const envRT = pmrem.fromScene(envScene, 0.035);
  pmrem.dispose();

  disposableGeos.forEach((g) => g.dispose());
  disposableMats.forEach((m) => m.dispose());

  return envRT.texture;
}

/**
 * Generates a soft procedural contact-shadow + cyan/violet optical edge-bounce overlay
 * seated onto the glossy white paper pedestal beneath the protruding scanner chassis.
 */
function createPaperShadowAndBounceTexture(): THREE.CanvasTexture {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, w, h);

  // Soft directional top-left cast shadow falling downward-right from scanner onto white paper
  ctx.save();
  ctx.filter = 'blur(20px)';
  ctx.fillStyle = 'rgba(10, 6, 28, 0.52)';
  ctx.beginPath();
  ctx.roundRect(w * 0.075, h * 0.095, w * 0.885, h * 0.865, 42);
  ctx.fill();
  ctx.restore();

  // Tight perimeter contact occlusion hugging the chassis footprint (~91% of paper flat top)
  ctx.save();
  ctx.filter = 'blur(7px)';
  ctx.fillStyle = 'rgba(8, 4, 22, 0.62)';
  ctx.beginPath();
  ctx.roundRect(w * 0.048, h * 0.060, w * 0.904, h * 0.880, 36);
  ctx.fill();
  ctx.restore();

  // Subtle cyan optical bounce on the left glossy paper margin
  const cyanBounce = ctx.createRadialGradient(w * 0.06, h * 0.5, 4, w * 0.06, h * 0.5, w * 0.14);
  cyanBounce.addColorStop(0, 'rgba(56, 189, 248, 0.36)');
  cyanBounce.addColorStop(0.55, 'rgba(56, 189, 248, 0.12)');
  cyanBounce.addColorStop(1, 'rgba(56, 189, 248, 0)');
  ctx.fillStyle = cyanBounce;
  ctx.fillRect(0, 0, w * 0.25, h);

  // Subtle violet optical bounce on the right glossy paper margin
  const violetBounce = ctx.createRadialGradient(w * 0.94, h * 0.5, 4, w * 0.94, h * 0.5, w * 0.14);
  violetBounce.addColorStop(0, 'rgba(168, 85, 247, 0.38)');
  violetBounce.addColorStop(0.55, 'rgba(168, 85, 247, 0.13)');
  violetBounce.addColorStop(1, 'rgba(168, 85, 247, 0)');
  ctx.fillStyle = violetBounce;
  ctx.fillRect(w * 0.75, 0, w * 0.25, h);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function mountThreeScannerScene(
  container: HTMLElement,
  onContextLost?: () => void
): ThreeScannerSceneHandle | null {
  const isSoftwareGl = detectSoftwareWebGL();

  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
  } catch {
    return null;
  }

  const initW = Math.max(200, container.clientWidth || 620);
  const initH = Math.max(140, container.clientHeight || 320);
  const initAspect = initW / initH;

  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(initW, initH);
  renderer.shadowMap.enabled = !isSoftwareGl;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const canvas = renderer.domElement;
  canvas.dataset.testid = 'three-scanner-canvas';
  canvas.style.display = 'block';
  canvas.style.width = '100%';
  canvas.style.height = '100%';
  container.appendChild(canvas);

  const scene = new THREE.Scene();
  const envTexture = createProceduralStudioEnv(renderer);
  scene.environment = envTexture;

  const camera = new THREE.PerspectiveCamera(STUDIO_CAMERA_FOV_DEG, initAspect, 0.1, 40);
  let baseCameraZ = computeStudioCameraZ(initAspect);
  camera.position.set(0, 0, baseCameraZ);
  camera.lookAt(0, 0, 0);

  // Tracked disposables
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const texs: THREE.Texture[] = [];

  const maxAniso = renderer.capabilities.getMaxAnisotropy();

  // Procedural roughnessMap (anodized obsidian) & bumpMap (coated paper fibers)
  const roughData = createAnodizedRoughnessBuffer(256);
  const roughTex = new THREE.DataTexture(roughData, 256, 256, THREE.RGBAFormat);
  roughTex.wrapS = THREE.RepeatWrapping;
  roughTex.wrapT = THREE.RepeatWrapping;
  roughTex.repeat.set(4, 3);
  roughTex.anisotropy = maxAniso;
  roughTex.needsUpdate = true;
  texs.push(roughTex);

  const fiberData = createPaperFiberBumpBuffer(256);
  const paperBumpTex = new THREE.DataTexture(fiberData, 256, 256, THREE.RGBAFormat);
  paperBumpTex.wrapS = THREE.RepeatWrapping;
  paperBumpTex.wrapT = THREE.RepeatWrapping;
  paperBumpTex.repeat.set(3, 2);
  paperBumpTex.anisotropy = maxAniso;
  paperBumpTex.needsUpdate = true;
  texs.push(paperBumpTex);

  const s = SCANNER_3D_SPEC;

  // 1. Monolithic Dark Obsidian Slab (#140f29) with carved 45° beveled recess
  const slabShape = createRoundedRectShape(12.0, 8.0, 0.1);
  slabShape.holes.push(createRoundedRectHole(s.recessW, s.recessH, s.recessRadius));
  const slabDepth = 0.55;
  const slabGeo = new THREE.ExtrudeGeometry(slabShape, {
    depth: slabDepth,
    bevelEnabled: true,
    bevelSegments: s.bevelSegments,
    steps: 1,
    bevelSize: s.recessBevelSize,
    bevelThickness: s.recessBevelThickness,
    curveSegments: 18,
  });
  geos.push(slabGeo);

  const slabMat = new THREE.MeshPhysicalMaterial({
    color: 0x140f29,
    metalness: 0.74,
    roughness: 0.34,
    roughnessMap: roughTex,
    envMapIntensity: 0.72,
    transparent: true,
    depthWrite: true,
  });
  // Feathered outer edge blend right beyond the carved bevel lip so it melts into PbrBackdrop
  slabMat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vSlabPos;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSlabPos = position;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vSlabPos;')
      .replace(
        '#include <dithering_fragment>',
        `#include <dithering_fragment>
        float fadeX = smoothstep(3.04, 3.36, abs(vSlabPos.x));
        float fadeY = smoothstep(1.80, 2.08, abs(vSlabPos.y));
        float edgeMask = 1.0 - max(fadeX, fadeY);
        if (edgeMask <= 0.002) discard;
        gl_FragColor.a *= edgeMask;`
      );
  };
  mats.push(slabMat);

  const slabMesh = new THREE.Mesh(slabGeo, slabMat);
  slabMesh.position.z = -(slabDepth + s.recessBevelThickness); // Front slab face sits at z = 0
  slabMesh.receiveShadow = true;
  scene.add(slabMesh);

  // Recessed dark cavity floor at z = -0.44 (bounded strictly inside recess perimeter)
  const recessFloorGeo = new THREE.PlaneGeometry(s.recessW - 0.10, s.recessH - 0.10);
  geos.push(recessFloorGeo);
  const recessFloorMat = new THREE.MeshStandardMaterial({
    color: 0x05030e,
    metalness: 0.35,
    roughness: 0.65,
  });
  mats.push(recessFloorMat);
  const recessFloor = new THREE.Mesh(recessFloorGeo, recessFloorMat);
  recessFloor.position.z = -0.44;
  recessFloor.receiveShadow = true;
  scene.add(recessFloor);

  // 2. Volumetric Coated Glossy White Paper Pedestal seated inside the carved recess
  const pedShape = createRoundedRectShape(s.pedestalW, s.pedestalH, s.pedestalRadius);
  const pedGeo = new THREE.ExtrudeGeometry(pedShape, {
    depth: s.pedestalDepth,
    bevelEnabled: true,
    bevelSegments: s.bevelSegments,
    steps: 1,
    bevelSize: s.pedestalBevelSize,
    bevelThickness: s.pedestalBevelThickness,
    curveSegments: 18,
  });
  geos.push(pedGeo);

  const pedMat = new THREE.MeshPhysicalMaterial({
    color: 0xf8faff,
    metalness: 0.0,
    roughness: 0.14,
    clearcoat: 0.85,
    clearcoatRoughness: 0.12,
    sheen: 0.3,
    sheenRoughness: 0.35,
    sheenColor: new THREE.Color(0xffffff),
    bumpMap: paperBumpTex,
    bumpScale: 0.002,
    envMapIntensity: 1.12,
  });
  mats.push(pedMat);

  const pedestalMesh = new THREE.Mesh(pedGeo, pedMat);
  // Bottom at -0.435 (on recess floor), top glossy surface at -0.075
  pedestalMesh.position.z = -0.335;
  pedestalMesh.castShadow = true;
  pedestalMesh.receiveShadow = true;
  scene.add(pedestalMesh);

  // Contact occlusion + cyan/violet optical spill layer seated cleanly onto the white paper face
  const pedShadowTex = createPaperShadowAndBounceTexture();
  texs.push(pedShadowTex);
  const pedShadowGeo = new THREE.PlaneGeometry(s.pedestalW - 0.06, s.pedestalH - 0.06);
  geos.push(pedShadowGeo);
  const pedShadowMat = new THREE.MeshBasicMaterial({
    map: pedShadowTex,
    transparent: true,
    depthWrite: false,
  });
  mats.push(pedShadowMat);
  const pedShadowMesh = new THREE.Mesh(pedShadowGeo, pedShadowMat);
  pedShadowMesh.position.z = -0.073;
  pedShadowMesh.renderOrder = 0;
  scene.add(pedShadowMesh);

  // 3. Protruding Anodized Violet-Obsidian Scanner Group
  const scannerGroup = new THREE.Group();
  scene.add(scannerGroup);

  const chassisShape = createRoundedRectShape(
    s.scannerOuterW,
    s.scannerOuterH,
    s.scannerOuterRadius
  );
  chassisShape.holes.push(
    createRoundedRectHole(s.scannerInnerW, s.scannerInnerH, s.scannerInnerRadius)
  );

  const chassisGeo = new THREE.ExtrudeGeometry(chassisShape, {
    depth: s.scannerDepth,
    bevelEnabled: true,
    bevelSegments: s.bevelSegments,
    steps: 1,
    bevelSize: s.scannerBevelSize,
    bevelThickness: s.scannerBevelThickness,
    curveSegments: 18,
  });
  geos.push(chassisGeo);

  const chassisMat = new THREE.MeshPhysicalMaterial({
    color: 0x2a1e5c,
    metalness: 0.72,
    roughness: 0.25,
    roughnessMap: roughTex,
    clearcoat: 0.42,
    clearcoatRoughness: 0.2,
    envMapIntensity: 1.25,
  });
  mats.push(chassisMat);

  const chassisMesh = new THREE.Mesh(chassisGeo, chassisMat);
  // Bottom at -0.075 (flush on white glossy paper), front outer bezel protruding to +0.375
  chassisMesh.position.z = 0.02;
  chassisMesh.castShadow = true;
  chassisMesh.receiveShadow = true;
  scannerGroup.add(chassisMesh);

  // Inner optical chamber floor at z = +0.06
  const wellFloorGeo = new THREE.PlaneGeometry(s.scannerInnerW, s.scannerInnerH);
  geos.push(wellFloorGeo);
  const wellFloorMat = new THREE.MeshStandardMaterial({
    color: 0x040714,
    metalness: 0.25,
    roughness: 0.45,
  });
  mats.push(wellFloorMat);
  const wellFloor = new THREE.Mesh(wellFloorGeo, wellFloorMat);
  wellFloor.position.z = 0.06;
  wellFloor.receiveShadow = true;
  scannerGroup.add(wellFloor);

  // 4. Dynamic 2048x1024 CanvasTexture HUD placed physically UNDER the glass pane
  const hudCanvas = document.createElement('canvas');
  hudCanvas.width = HUD_CANVAS_W;
  hudCanvas.height = HUD_CANVAS_H;
  const hudCtx = hudCanvas.getContext('2d');

  const hudTexture = new THREE.CanvasTexture(hudCanvas);
  hudTexture.colorSpace = THREE.SRGBColorSpace;
  hudTexture.anisotropy = maxAniso;
  hudTexture.minFilter = THREE.LinearMipmapLinearFilter;
  hudTexture.magFilter = THREE.LinearFilter;
  texs.push(hudTexture);

  const hudGeo = new THREE.PlaneGeometry(s.hudW, s.hudH);
  geos.push(hudGeo);
  const hudMat = new THREE.MeshBasicMaterial({
    map: hudTexture,
    transparent: true,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
    toneMapped: false,
  });
  mats.push(hudMat);

  const hudMesh = new THREE.Mesh(hudGeo, hudMat);
  hudMesh.position.z = 0.085;
  hudMesh.renderOrder = 1;
  scannerGroup.add(hudMesh);

  // Glowing 3D optical laser beam gliding right above the HUD (under the refractive glass)
  const beamGeo = new THREE.PlaneGeometry(0.036, s.hudH * 0.96);
  geos.push(beamGeo);
  const beamMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(1.25, 1.85, 2.35),
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
  mats.push(beamMat);
  const beamMesh = new THREE.Mesh(beamGeo, beamMat);
  beamMesh.position.set(-s.hudW * 0.45, 0, 0.105);
  beamMesh.renderOrder = 2;
  scannerGroup.add(beamMesh);

  // 5. Physical Refractive Optical Glass Slab (MeshPhysicalMaterial)
  const glassShape = createRoundedRectShape(s.glassW, s.glassH, 0.05);
  const glassGeo = new THREE.ExtrudeGeometry(glassShape, {
    depth: 0.036,
    bevelEnabled: true,
    bevelSegments: 4,
    steps: 1,
    bevelSize: 0.014,
    bevelThickness: 0.014,
    curveSegments: 12,
  });
  geos.push(glassGeo);

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    metalness: 0.0,
    roughness: 0.06,
    transmission: isSoftwareGl ? 0 : 0.92,
    ior: 1.52,
    thickness: 0.5,
    attenuationColor: new THREE.Color(0x1a1535),
    attenuationDistance: 0.8,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    envMapIntensity: isSoftwareGl ? 1.55 : 1.25,
    transparent: isSoftwareGl,
    opacity: isSoftwareGl ? 0.09 : 1.0,
    depthWrite: !isSoftwareGl,
  });
  mats.push(glassMat);

  const glassMesh = new THREE.Mesh(glassGeo, glassMat);
  glassMesh.position.z = 0.16;
  glassMesh.renderOrder = 3;
  scannerGroup.add(glassMesh);

  // 6. Left Cyan (#38bdf8) & Right Violet (#a855f7) Emitter Cylinders + RectAreaLights
  const tubeGeo = new THREE.CylinderGeometry(0.028, 0.028, 1.26, 24);
  geos.push(tubeGeo);

  const cyanTubeMat = new THREE.MeshStandardMaterial({
    color: 0xe0f7ff,
    emissive: 0x38bdf8,
    emissiveIntensity: 3.0,
    roughness: 0.15,
    metalness: 0.1,
    toneMapped: false,
  });
  const violetTubeMat = new THREE.MeshStandardMaterial({
    color: 0xf5e8ff,
    emissive: 0xa855f7,
    emissiveIntensity: 3.0,
    roughness: 0.15,
    metalness: 0.1,
    toneMapped: false,
  });
  mats.push(cyanTubeMat, violetTubeMat);

  // Positioned cleanly on the exposed 45° inner bevel ledges beside the optical glass
  const leftTube = new THREE.Mesh(tubeGeo, cyanTubeMat);
  leftTube.position.set(-1.81, 0, 0.285);
  scannerGroup.add(leftTube);

  const rightTube = new THREE.Mesh(tubeGeo, violetTubeMat);
  rightTube.position.set(1.81, 0, 0.285);
  scannerGroup.add(rightTube);

  if (!isSoftwareGl) {
    RectAreaLightUniformsLib.init();
    const leftRectLight = new THREE.RectAreaLight(0x38bdf8, 10.2, 0.22, 1.26);
    leftRectLight.position.set(-1.86, 0, 0.30);
    leftRectLight.lookAt(-0.35, 0, -0.075);
    scene.add(leftRectLight);

    const rightRectLight = new THREE.RectAreaLight(0xa855f7, 10.2, 0.22, 1.26);
    rightRectLight.position.set(1.86, 0, 0.30);
    rightRectLight.lookAt(0.35, 0, -0.075);
    scene.add(rightRectLight);
  } else {
    // Soft chamber bounce fills on software WebGL (kept clear of outer slab lip to prevent hotspots)
    const leftBounce = new THREE.PointLight(0x38bdf8, 0.72, 2.2, 2.0);
    leftBounce.position.set(-1.90, 0, 0.26);
    scene.add(leftBounce);

    const rightBounce = new THREE.PointLight(0xa855f7, 0.72, 2.2, 2.0);
    rightBounce.position.set(1.90, 0, 0.26);
    scene.add(rightBounce);
  }

  // 7. Balanced Studio Lighting Rig (top-left warm/neutral key + cool hemisphere + lavender rim)
  const hemiLight = new THREE.HemisphereLight(0xdcd6ff, 0x160e2e, 0.52);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xf6f4ff, 2.1);
  keyLight.position.set(-4.2, 4.4, 7.2);
  if (!isSoftwareGl) {
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 16;
    keyLight.shadow.camera.left = -3.8;
    keyLight.shadow.camera.right = 3.8;
    keyLight.shadow.camera.top = 2.5;
    keyLight.shadow.camera.bottom = -2.5;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
  }
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0xa088ff, 0.85);
  rimLight.position.set(4.5, -2.8, 4.8);
  scene.add(rimLight);

  // 8. Post-Processing (EffectComposer + UnrealBloomPass with threshold: 0.9 on GPU)
  let composer: EffectComposer | null = null;
  let bloomPass: UnrealBloomPass | null = null;
  let composerTarget: THREE.WebGLRenderTarget | null = null;
  if (!isSoftwareGl) {
    const pixelRatio = renderer.getPixelRatio();
    composerTarget = new THREE.WebGLRenderTarget(
      Math.max(1, Math.round(initW * pixelRatio)),
      Math.max(1, Math.round(initH * pixelRatio)),
      {
        type: THREE.HalfFloatType,
        samples: renderer.capabilities.isWebGL2 ? 4 : 0,
      }
    );
    composer = new EffectComposer(renderer, composerTarget);
    composer.setPixelRatio(pixelRatio);
    composer.setSize(initW, initH);
    composer.addPass(new RenderPass(scene, camera));
    bloomPass = new UnrealBloomPass(
      new THREE.Vector2(initW, initH),
      0.38, // subtle optical glow around emitters & scan beam
      0.36,
      0.9 // strict threshold: never blooms glossy white paper
    );
    composer.addPass(bloomPass);
    composer.addPass(new OutputPass());
    renderer.compile(scene, camera);
  }

  // Mutable animation & interaction state
  let hovered = false;
  let dragging = false;
  let targetYaw = 0;
  let targetPitch = 0;
  let currentYaw = 0;
  let currentPitch = 0;
  let disposed = false;
  let frameId = 0;
  let lastHudRedraw = -1;
  let hudDirty = true;

  const reduceMotion =
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const startMs = performance.now();
  let prevFrameMs = startMs;

  const redrawHud = (elapsedSec: number) => {
    if (!hudCtx) return;
    drawScannerHudCanvas(hudCtx, { hovered, dragging, elapsedSec });
    hudTexture.needsUpdate = true;
    hudDirty = false;
  };

  // Trigger clean redraw once Manrope & JetBrains Mono fonts settle
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    document.fonts.ready.then(() => {
      if (!disposed) {
        hudDirty = true;
      }
    });
  }

  // Initial synchronous HUD draw
  redrawHud(0);

  const renderOnce = () => {
    if (composer && !isSoftwareGl) {
      composer.render();
    } else {
      renderer.render(scene, camera);
    }
  };

  const afterDraw = (cb: () => void) => {
    const gl = renderer.getContext() as WebGL2RenderingContext;
    if (typeof gl.fenceSync !== 'function') {
      frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
      if (state === gl.UNSIGNALED) {
        frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        frameId = window.setTimeout(cb, 80);
      }
    };
    frameId = window.setTimeout(poll, 5);
  };

  const tick = () => {
    if (disposed) return;

    const now = performance.now();
    const dt = Math.min(0.1, (now - prevFrameMs) * 0.001);
    prevFrameMs = now;
    const elapsedSec = reduceMotion ? 1.8 : (now - startMs) * 0.001;

    // Smooth ±1.5° camera micro-parallax
    currentYaw = THREE.MathUtils.damp(currentYaw, targetYaw, 6.5, dt);
    currentPitch = THREE.MathUtils.damp(currentPitch, targetPitch, 6.5, dt);

    camera.position.x = Math.sin(currentYaw) * baseCameraZ;
    camera.position.y = Math.sin(currentPitch) * baseCameraZ;
    camera.position.z = Math.cos(currentYaw) * Math.cos(currentPitch) * baseCameraZ;
    camera.lookAt(0, 0, 0);

    // Sync 3D optical laser filament with the 8s scan loop
    const beamState = evalScanBeamState(elapsedSec);
    beamMesh.position.x = (-0.5 + beamState.progress) * (s.hudW * 0.90);
    beamMat.opacity = beamState.opacity * (dragging ? 0.95 : 0.78);

    // Subtle emissive lift on hover/drag
    const tubeBoost = dragging ? 3.6 : hovered ? 3.3 : 3.0;
    cyanTubeMat.emissiveIntensity = tubeBoost;
    violetTubeMat.emissiveIntensity = tubeBoost;

    // Redraw dynamic CanvasTexture HUD at ~24fps (or immediately when hover/drag changes)
    const hudInterval = isSoftwareGl ? 0.16 : 0.04;
    if (hudDirty || (!reduceMotion && now * 0.001 - lastHudRedraw >= hudInterval)) {
      redrawHud(elapsedSec);
      lastHudRedraw = now * 0.001;
    }

    if (!document.hidden) {
      renderOnce();
    }

    if (isSoftwareGl) {
      afterDraw(tick);
    } else {
      frameId = window.requestAnimationFrame(tick);
    }
  };

  // First draw immediately so there is zero blank flash
  renderOnce();
  if (!reduceMotion) {
    if (isSoftwareGl) afterDraw(tick);
    else frameId = window.requestAnimationFrame(tick);
  }

  const handleContextLost = (e: Event) => {
    e.preventDefault();
    if (frameId) {
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
    }
    onContextLost?.();
  };
  canvas.addEventListener('webglcontextlost', handleContextLost, false);

  return {
    setHover(nextHovered: boolean) {
      if (hovered !== nextHovered) {
        hovered = nextHovered;
        hudDirty = true;
        if (reduceMotion) {
          redrawHud(1.8);
          renderOnce();
        }
      }
    },
    setDragging(nextDragging: boolean) {
      if (dragging !== nextDragging) {
        dragging = nextDragging;
        hudDirty = true;
        if (reduceMotion) {
          redrawHud(1.8);
          renderOnce();
        }
      }
    },
    setPointerNormalized(nx: number, ny: number) {
      const angles = computeParallaxAngles(nx, ny);
      targetYaw = angles.yawRad;
      targetPitch = angles.pitchRad;
    },
    resize(width: number, height: number) {
      if (disposed || width < 10 || height < 10) return;
      const aspect = width / height;
      baseCameraZ = computeStudioCameraZ(aspect);
      camera.aspect = aspect;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
      if (composer) {
        composer.setSize(width, height);
      }
      if (bloomPass) {
        bloomPass.resolution.set(width, height);
      }
      renderOnce();
    },
    dispose() {
      disposed = true;
      if (frameId) {
        window.cancelAnimationFrame(frameId);
        window.clearTimeout(frameId);
      }
      canvas.removeEventListener('webglcontextlost', handleContextLost);
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
      texs.forEach((t) => t.dispose());
      envTexture.dispose();
      composer?.dispose();
      composerTarget?.dispose();
      renderer.dispose();
      if (canvas.parentElement === container) {
        container.removeChild(canvas);
      }
    },
  };
}
