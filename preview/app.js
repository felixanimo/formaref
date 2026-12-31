import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { OBJLoader } from "three/addons/loaders/OBJLoader.js";

// Curated high-craft open-licensed studio models (pruned weak/low-detail meshes)
const MODEL_LIBRARY = [
  // Sculpted Heads (verified artist-grade anatomy & planes)
  { id: "bust_male", category: "HEAD", label: "Male Bust", file: "./models/bust_male.glb", source: "Blender CC0 / MIT", headZone: { chinFrac: 0.36, crownFrac: 0.99, halfWFrac: 0.25 } },
  { id: "bust_female", category: "HEAD", label: "Female Bust", file: "./models/bust_female.glb", source: "Blender CC0 / MIT", headZone: { chinFrac: 0.35, crownFrac: 0.99, halfWFrac: 0.25 } },
  { id: "asaro", category: "HEAD", label: "Asaro Planar", file: "./models/asaro_planar_head.glb", source: "CC BY-SA 4.0", headZone: { chinFrac: 0.24, crownFrac: 0.99, halfWFrac: 0.45 } },
  { id: "real_scan", category: "HEAD", label: "Realistic Scan", file: "./models/realistic_head.glb", source: "Lee Perry-Smith (CC-BY)", headZone: { chinFrac: 0.16, crownFrac: 0.98, halfWFrac: 0.38 } },

  // Rigged Articulated Studio Bodies (universal world-space skeletal posing)
  { id: "mannequin", category: "BODY", label: "Male Mannequin", file: "./models/mannequin_body.glb", source: "Xbot (52-bone rig)" },
  { id: "female_mannequin", category: "BODY", label: "Female Mannequin", file: "./models/female_mannequin.glb", source: "Ybot (52-bone rig)" },
  { id: "anime_body", category: "BODY", label: "Anime Figure", file: "./models/anime_character.vrm", source: "VRM 1.0 Humanoid Rig" },
];

const SHADING_MODES = ["Clay", "Planar", "Toon", "Original"];

const DEFAULT_HEAD_SCULPT = {
  craniumSize: 0,
  faceLength: 0,
  jawWidth: 0,
  chinLength: 0,
  cheekbones: 0,
  browRidge: 0,
  noseProjection: 0,
  noseWidth: 0,
  eyeDepth: 0,
  lipFullness: 0,
  neckWidth: 0,
};

const HEAD_SCULPT_PRESETS = [
  { label: "Masculine", values: { craniumSize: 0.05, faceLength: 0.15, jawWidth: 0.55, chinLength: 0.25, cheekbones: 0.2, browRidge: 0.6, noseProjection: 0.35, noseWidth: 0.25, eyeDepth: 0.35, lipFullness: -0.1, neckWidth: 0.45 } },
  { label: "Feminine", values: { craniumSize: 0.05, faceLength: -0.1, jawWidth: -0.45, chinLength: -0.15, cheekbones: 0.35, browRidge: -0.45, noseProjection: -0.2, noseWidth: -0.35, eyeDepth: -0.1, lipFullness: 0.35, neckWidth: -0.35 } },
  { label: "Anime", values: { craniumSize: 0.45, faceLength: -0.35, jawWidth: -0.65, chinLength: 0.25, cheekbones: -0.25, browRidge: -0.5, noseProjection: -0.55, noseWidth: -0.55, eyeDepth: -0.2, lipFullness: -0.4, neckWidth: -0.45 } },
  { label: "Child", values: { craniumSize: 0.55, faceLength: -0.55, jawWidth: -0.35, chinLength: -0.55, cheekbones: 0.2, browRidge: -0.55, noseProjection: -0.5, noseWidth: -0.2, eyeDepth: -0.25, lipFullness: 0.15, neckWidth: -0.4 } },
  { label: "Heroic", values: { craniumSize: 0.1, faceLength: 0.25, jawWidth: 0.65, chinLength: 0.4, cheekbones: 0.55, browRidge: 0.7, noseProjection: 0.3, noseWidth: 0.1, eyeDepth: 0.55, lipFullness: 0.05, neckWidth: 0.55 } },
];

// Pose angles in clean universal character coordinates:
// armDrop: 0 = T-pose horizontal, 65 = relaxed down at side
// shoulderSwing: + = swing forward, - = swing back
// elbow: + = anatomical forward bend
// hipSwing: + = lift thigh forward, - = swing thigh back
// knee: + = anatomical backward bend
const POSES = [
  { label: "A-Pose", yaw: 20, pose: { headYaw: 0, headPitch: 0, headRoll: 0, chestYaw: 0, chestPitch: 0, chestRoll: 0, leftArmDrop: 62, leftShoulderSwing: 2, leftElbow: 10, rightArmDrop: 62, rightShoulderSwing: 2, rightElbow: 10, leftHipSwing: 0, leftHipOut: 4, leftKnee: 4, rightHipSwing: 0, rightHipOut: 4, rightKnee: 4 } },
  { label: "T-Pose", yaw: 18, pose: { headYaw: 0, headPitch: 0, headRoll: 0, chestYaw: 0, chestPitch: 0, chestRoll: 0, leftArmDrop: 0, leftShoulderSwing: 0, leftElbow: 0, rightArmDrop: 0, rightShoulderSwing: 0, rightElbow: 0, leftHipSwing: 0, leftHipOut: 0, leftKnee: 0, rightHipSwing: 0, rightHipOut: 0, rightKnee: 0 } },
  { label: "Contrapposto", yaw: 24, pose: { headYaw: -14, headPitch: 4, headRoll: -6, chestYaw: 12, chestPitch: 2, chestRoll: 6, leftArmDrop: 72, leftShoulderSwing: -4, leftElbow: 18, rightArmDrop: 70, rightShoulderSwing: 10, rightElbow: 28, leftHipSwing: -4, leftHipOut: 2, leftKnee: 4, rightHipSwing: 16, rightHipOut: 9, rightKnee: 26 } },
  { label: "Heroic 3/4", yaw: 34, pose: { headYaw: -22, headPitch: -5, headRoll: 0, chestYaw: 18, chestPitch: -5, chestRoll: 0, leftArmDrop: 64, leftShoulderSwing: -14, leftElbow: 24, rightArmDrop: 62, rightShoulderSwing: 20, rightElbow: 36, leftHipSwing: -12, leftHipOut: 10, leftKnee: 10, rightHipSwing: 18, rightHipOut: 12, rightKnee: 18 } },
  { label: "Action", yaw: 40, pose: { headYaw: -24, headPitch: 8, headRoll: 0, chestYaw: 24, chestPitch: 14, chestRoll: -6, leftArmDrop: 38, leftShoulderSwing: 48, leftElbow: 70, rightArmDrop: 52, rightShoulderSwing: -28, rightElbow: 42, leftHipSwing: 42, leftHipOut: 8, leftKnee: 52, rightHipSwing: -26, rightHipOut: 10, rightKnee: 24 } },
  { label: "Seated", yaw: 36, pose: { headYaw: 10, headPitch: 6, headRoll: 0, chestYaw: 0, chestPitch: 8, chestRoll: 0, leftArmDrop: 68, leftShoulderSwing: 22, leftElbow: 48, rightArmDrop: 68, rightShoulderSwing: 18, rightElbow: 44, leftHipSwing: 86, leftHipOut: 8, leftKnee: 88, rightHipSwing: 82, rightHipOut: 10, rightKnee: 84 } },
];

const LIGHT_PRESETS = [
  { label: "Rembrandt", az: 46, el: 36, key: 2.2, fill: 0.45, warm: 0.25, rim: true },
  { label: "Butterfly", az: 0, el: 54, key: 2.1, fill: 0.55, warm: 0.2, rim: true },
  { label: "Side Split", az: 88, el: 10, key: 2.4, fill: 0.22, warm: 0.15, rim: true },
  { label: "Top Dramatic", az: 14, el: 78, key: 2.4, fill: 0.28, warm: 0.1, rim: false },
  { label: "Under Light", az: 18, el: -42, key: 2.1, fill: 0.30, warm: 0.45, rim: true },
  { label: "Back Rim", az: 148, el: 28, key: 2.6, fill: 0.35, warm: 0.35, rim: true },
];

const CAMERA_ANGLES = [
  { label: "Front", yaw: 0, pitch: 0, roll: 0 },
  { label: "3/4 View", yaw: 28, pitch: -4, roll: 0 },
  { label: "Profile", yaw: 90, pitch: 0, roll: 0 },
  { label: "Low (3-Pt)", yaw: 26, pitch: 32, roll: 0, fov: 62, persp: "THREE_POINT" },
  { label: "High (3-Pt)", yaw: 28, pitch: -34, roll: 0, fov: 60, persp: "THREE_POINT" },
  { label: "Dutch Action", yaw: 34, pitch: 20, roll: -12, fov: 64, persp: "THREE_POINT" },
];

const state = {
  category: "HEAD",
  activeModelId: "bust_male",
  shadingIndex: 0,
  perspectiveMode: "THREE_POINT",
  showGuides: true,
  showPerspectiveLines: true,
  showGrid: true,
  showLightGizmo: true,
  rimLight: true,
  lightDragMode: false,
  pipFloating: false,
  yaw: 24,
  pitch: -4,
  roll: 0,
  distance: 3.0,
  panX: 0.16,
  panY: 0,
  fov: 40,
  lightAzimuth: 46,
  lightElevation: 36,
  keyIntensity: 2.2,
  fillIntensity: 0.45,
  lightWarmth: 0.25, // -1 Cool .. +1 Warm
  proportions: {
    ageRatio: 1.0,
    widthScale: 1.0,
    heightScale: 1.0,
    headScale: 1.0,
  },
  headSculpt: { ...DEFAULT_HEAD_SCULPT },
  pose: { ...POSES[0].pose },
};

// ---------- Three.js Studio Setup ----------
const glCanvas = document.getElementById("gl-canvas");
const guideCanvas = document.getElementById("guide-canvas");
const guideCtx = guideCanvas.getContext("2d");

const renderer = new THREE.WebGLRenderer({
  canvas: glCanvas,
  antialias: true,
  preserveDrawingBuffer: true,
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.02;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x111214);

const perspCamera = new THREE.PerspectiveCamera(40, 1, 0.05, 60);
const orthoCamera = new THREE.OrthographicCamera(-2, 2, 2, -2, 0.05, 60);

// Studio 3-point artist lighting
const hemiLight = new THREE.HemisphereLight(0xd8d6d2, 0x1a202d, 0.45);
scene.add(hemiLight);

const keyLight = new THREE.DirectionalLight(0xfff1df, 2.2);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(1024, 1024);
keyLight.shadow.bias = -0.0005;
scene.add(keyLight);

const fillLight = new THREE.DirectionalLight(0x7ca2d6, 0.45);
scene.add(fillLight);

const rimLight = new THREE.DirectionalLight(0xf2be8d, 0.85);
scene.add(rimLight);

// Visible, Directly-Draggable 3D Key Light Source Gizmo (Sun Orb + Halo + Direction Ray)
const lightGizmoGroup = new THREE.Group();
const sunCoreMat = new THREE.MeshBasicMaterial({ color: 0xffd28a });
const sunOrb = new THREE.Mesh(new THREE.SphereGeometry(0.075, 20, 20), sunCoreMat);
const sunHalo = new THREE.Mesh(
  new THREE.RingGeometry(0.105, 0.122, 32),
  new THREE.MeshBasicMaterial({ color: 0xd98a4e, side: THREE.DoubleSide, transparent: true, opacity: 0.78 })
);
const sunHitSphere = new THREE.Mesh(
  new THREE.SphereGeometry(0.24, 12, 12),
  new THREE.MeshBasicMaterial({ visible: false })
);
const lightRayGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0, 0)]);
const lightRayMat = new THREE.LineDashedMaterial({ color: 0xd98a4e, dashSize: 0.09, gapSize: 0.07, transparent: true, opacity: 0.65 });
const lightRay = new THREE.Line(lightRayGeo, lightRayMat);

const sunAnchor = new THREE.Group();
sunAnchor.add(sunOrb, sunHalo, sunHitSphere);
lightGizmoGroup.add(sunAnchor, lightRay);
scene.add(lightGizmoGroup);

const raycaster = new THREE.Raycaster();

// Floor Grid
const floorGrid = new THREE.GridHelper(6, 16, 0x3b404b, 0x22252c);
floorGrid.position.y = -1.0;
scene.add(floorGrid);

// Model root + Loomis 3D construction guides
const modelPivot = new THREE.Group();
scene.add(modelPivot);

const loomisGuides = buildLoomisGuidesGroup();
modelPivot.add(loomisGuides);

function buildLoomisGuidesGroup() {
  const g = new THREE.Group();
  const mat = new THREE.LineBasicMaterial({ color: 0xd98a4e, transparent: true, opacity: 0.72 });
  const mkLoop = (pts) => new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts), mat);
  const segs = 48;
  const centerPts = [];
  for (let i = 0; i < segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    centerPts.push(new THREE.Vector3(0, Math.cos(a) * 0.76, Math.sin(a) * 0.68));
  }
  g.add(mkLoop(centerPts));
  for (const [y, rx, rz] of [[0.14, 0.56, 0.68], [-0.14, 0.52, 0.64]]) {
    const ring = [];
    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      ring.push(new THREE.Vector3(Math.sin(a) * rx, y, Math.cos(a) * rz));
    }
    g.add(mkLoop(ring));
  }
  return g;
}

// Reusable Artist Materials
function makeToonGradient() {
  const data = new Uint8Array([72, 72, 72, 255, 162, 162, 162, 255, 245, 245, 245, 255]);
  const tex = new THREE.DataTexture(data, 3, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.needsUpdate = true;
  return tex;
}
const clayMaterial = new THREE.MeshStandardMaterial({ color: 0xd6cfc5, roughness: 0.74, metalness: 0.02 });
const planarMaterial = new THREE.MeshStandardMaterial({ color: 0xd8d1c7, roughness: 0.78, metalness: 0.02, flatShading: true });
const toonMaterial = new THREE.MeshToonMaterial({ color: 0xddd6cb, gradientMap: makeToonGradient() });

// Active Model State
const gltfLoader = new GLTFLoader();
const objLoader = new OBJLoader();

let activeRoot = null;
let activeMeta = null;
let rigBones = {};
let boneRestQuats = new Map();
let boneRestScales = new Map();
let restArmDropDeg = { left: 0, right: 0 };
let morphMeshes = [];
let sculptableMeshes = [];
let activeHeadFrame = null;

const gauss = (x, c, w) => {
  const d = (x - c) / w;
  return Math.exp(-d * d);
};
const smoothstep = (e0, e1, x) => {
  const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};

function detectRigBones(root) {
  const found = {};
  const bones = [];
  root.traverse((obj) => {
    if (obj.isBone) bones.push(obj);
  });

  const pick = (patterns) => {
    for (const pat of patterns) {
      const match = bones.find((b) => pat.test(b.name));
      if (match) return match;
    }
    return null;
  };

  // Prioritize exact Mixamo / VRM humanoid bone names (avoiding J_Roll / J_Aim / J_Sec helper bones!)
  found.hips = pick([/^mixamorig:?hips$/i, /^j_bip_c_hips$/i, /^hips$/i, /^pelvis$/i]);
  found.spine = pick([/^mixamorig:?spine$/i, /^j_bip_c_spine$/i, /^spine$/i]);
  found.chest = pick([/^mixamorig:?spine2$/i, /^j_bip_c_upperchest$/i, /^j_bip_c_chest$/i, /^upperchest$/i, /^chest$/i, /^mixamorig:?spine1$/i]);
  found.neck = pick([/^mixamorig:?neck$/i, /^j_bip_c_neck$/i, /^neck$/i]);
  found.head = pick([/^mixamorig:?head$/i, /^j_bip_c_head$/i, /^head$/i]);

  found.lUpperArm = pick([/^mixamorig:?leftarm$/i, /^j_bip_l_upperarm$/i, /^leftupperarm$/i, /^upperarm_l$/i]);
  found.lForeArm = pick([/^mixamorig:?leftforearm$/i, /^j_bip_l_lowerarm$/i, /^leftlowerarm$/i, /^forearm_l$/i]);
  found.rUpperArm = pick([/^mixamorig:?rightarm$/i, /^j_bip_r_upperarm$/i, /^rightupperarm$/i, /^upperarm_r$/i]);
  found.rForeArm = pick([/^mixamorig:?rightforearm$/i, /^j_bip_r_lowerarm$/i, /^rightlowerarm$/i, /^forearm_r$/i]);

  // VRM 1.0 Aim/Sleeve constraint helper bones (siblings of UpperArm so sleeves follow arms cleanly)
  found.lSleeveAim = pick([/^j_aim_l_topsupperarm$/i]);
  found.rSleeveAim = pick([/^j_aim_r_topsupperarm$/i]);
  found.lShoulderAim = pick([/^j_aim_l_shoulder$/i]);
  found.rShoulderAim = pick([/^j_aim_r_shoulder$/i]);

  found.lUpLeg = pick([/^mixamorig:?leftupleg$/i, /^j_bip_l_upperleg$/i, /^leftupperleg$/i, /^thigh_l$/i]);
  found.lLeg = pick([/^mixamorig:?leftleg$/i, /^j_bip_l_lowerleg$/i, /^leftlowerleg$/i, /^calf_l$/i]);
  found.rUpLeg = pick([/^mixamorig:?rightupleg$/i, /^j_bip_r_upperleg$/i, /^rightupperleg$/i, /^thigh_r$/i]);
  found.rLeg = pick([/^mixamorig:?rightleg$/i, /^j_bip_r_lowerleg$/i, /^rightlowerleg$/i, /^calf_r$/i]);

  boneRestQuats = new Map();
  boneRestScales = new Map();
  for (const b of Object.values(found)) {
    if (b) {
      boneRestQuats.set(b, b.quaternion.clone());
      boneRestScales.set(b, b.scale.clone());
    }
  }
  return found;
}

function storeOriginalMaterials(root) {
  root.traverse((obj) => {
    if (obj.isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
      if (!obj.userData.origMaterial) {
        obj.userData.origMaterial = obj.material;
      }
      if (!obj.geometry.attributes.normal) {
        obj.geometry.computeVertexNormals();
      }
    }
  });
}

function applyShadingMode() {
  if (!activeRoot) return;
  const mode = SHADING_MODES[state.shadingIndex];
  activeRoot.traverse((obj) => {
    if (!obj.isMesh) return;
    if (mode === "Original" && obj.userData.origMaterial) {
      obj.material = obj.userData.origMaterial;
    } else if (mode === "Planar") {
      obj.material = planarMaterial;
    } else if (mode === "Toon") {
      obj.material = toonMaterial;
    } else {
      obj.material = clayMaterial;
    }
  });
  document.getElementById("btn-shade").textContent = mode;
  requestRender();
}

function prepareSculptableMeshes(wrapper, meta) {
  sculptableMeshes = [];
  activeHeadFrame = null;
  if (meta.category !== "HEAD") return;

  wrapper.updateMatrixWorld(true);
  const fullBox = new THREE.Box3().setFromObject(wrapper);
  const fullSize = new THREE.Vector3();
  const fullCenter = new THREE.Vector3();
  fullBox.getSize(fullSize);
  fullBox.getCenter(fullCenter);

  const hz = meta.headZone || { chinFrac: 0.22, crownFrac: 0.99, halfWFrac: 0.44 };
  const chinY = fullBox.min.y + fullSize.y * hz.chinFrac;
  const crownY = fullBox.min.y + fullSize.y * hz.crownFrac;
  const cy = (chinY + crownY) * 0.5;
  const ry = Math.max(0.1, (crownY - chinY) * 0.5);
  const rx = Math.max(0.1, fullSize.x * hz.halfWFrac);
  const rz = Math.max(0.1, fullSize.z * 0.48);
  const cx = fullCenter.x;
  const cz = fullCenter.z;

  activeHeadFrame = { cx, cy, cz, rx, ry, rz };
  loomisGuides.position.set(cx, cy, cz);
  loomisGuides.scale.set(rx * 1.48, ry * 1.38, rz * 1.52);

  // Use modelPivot space (same space as fullBox) so wrapper scale & centering match cx/cy/cz/rx/ry/rz
  modelPivot.updateMatrixWorld(true);
  const invPivot = new THREE.Matrix4().copy(modelPivot.matrixWorld).invert();
  const tmp = new THREE.Vector3();

  wrapper.traverse((obj) => {
    if (!obj.isMesh || obj.isSkinnedMesh) return;
    const pos = obj.geometry.attributes.position;
    if (!pos) return;
    const rest = new Float32Array(pos.array);
    const toPivot = new THREE.Matrix4().multiplyMatrices(invPivot, obj.matrixWorld);
    const pivotToMesh = new THREE.Matrix4().copy(toPivot).invert();

    const normCoords = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      tmp.set(rest[i * 3], rest[i * 3 + 1], rest[i * 3 + 2]).applyMatrix4(toPivot);
      normCoords[i * 3] = (tmp.x - cx) / rx;
      normCoords[i * 3 + 1] = (tmp.y - cy) / ry;
      normCoords[i * 3 + 2] = (tmp.z - cz) / rz;
    }
    sculptableMeshes.push({ mesh: obj, rest, normCoords, toPivot, pivotToMesh });
  });
}

function applyHeadSculpt() {
  if (!activeHeadFrame || sculptableMeshes.length === 0) return;
  const s = state.headSculpt;
  const hasAny = Object.values(s).some((v) => Math.abs(v) > 0.001);
  const { rx, ry, rz } = activeHeadFrame;
  const p = new THREE.Vector3();

  for (const item of sculptableMeshes) {
    const posAttr = item.mesh.geometry.attributes.position;
    const arr = posAttr.array;
    if (!hasAny) {
      arr.set(item.rest);
      posAttr.needsUpdate = true;
      item.mesh.geometry.computeVertexNormals();
      continue;
    }

    const { rest, normCoords, toPivot, pivotToMesh } = item;
    for (let i = 0; i < posAttr.count; i++) {
      const i3 = i * 3;
      const nx = normCoords[i3];
      const ny = normCoords[i3 + 1];
      const nz = normCoords[i3 + 2];

      let dx = 0, dy = 0, dz = 0;
      const headMask = smoothstep(-1.25, -0.75, ny);

      if (s.craniumSize !== 0) {
        const m = smoothstep(0.05, 0.72, ny);
        dx += nx * m * s.craniumSize * 0.16 * rx;
        dy += Math.max(0, ny) * m * s.craniumSize * 0.14 * ry;
        dz += nz * m * s.craniumSize * 0.14 * rz;
      }
      if (s.faceLength !== 0) {
        const m = smoothstep(0.28, -0.55, ny) * headMask;
        dy -= m * s.faceLength * 0.22 * ry;
      }
      if (s.jawWidth !== 0) {
        const m = gauss(ny, -0.58, 0.34) * smoothstep(0.12, 0.75, Math.abs(nx)) * smoothstep(-0.45, 0.35, nz);
        dx += Math.sign(nx) * m * s.jawWidth * 0.22 * rx;
      }
      if (s.chinLength !== 0) {
        const m = gauss(ny, -0.92, 0.24) * gauss(nx, 0, 0.42) * smoothstep(0.15, 0.75, nz);
        dy -= m * s.chinLength * 0.20 * ry;
        dz += m * s.chinLength * 0.14 * rz;
        dx -= Math.sign(nx) * Math.abs(nx) * m * s.chinLength * 0.14 * rx;
      }
      if (s.cheekbones !== 0) {
        const m = gauss(Math.abs(nx), 0.62, 0.28) * gauss(ny, -0.14, 0.24) * smoothstep(0.1, 0.7, nz);
        dx += Math.sign(nx) * m * s.cheekbones * 0.16 * rx;
        dz += m * s.cheekbones * 0.14 * rz;
      }
      if (s.browRidge !== 0) {
        const m = gauss(ny, 0.24, 0.18) * gauss(nx, 0, 0.68) * smoothstep(0.35, 0.85, nz);
        dz += m * s.browRidge * 0.16 * rz;
        dy -= m * s.browRidge * 0.04 * ry;
      }
      if (s.noseProjection !== 0) {
        const m = gauss(nx, 0, 0.22) * gauss(ny, -0.10, 0.24) * smoothstep(0.55, 0.96, nz);
        dz += m * s.noseProjection * 0.20 * rz;
      }
      if (s.noseWidth !== 0) {
        const m = gauss(Math.abs(nx), 0.15, 0.14) * gauss(ny, -0.18, 0.18) * smoothstep(0.55, 0.92, nz);
        dx += Math.sign(nx) * m * s.noseWidth * 0.12 * rx;
      }
      if (s.eyeDepth !== 0) {
        const m = gauss(Math.abs(nx), 0.36, 0.20) * gauss(ny, 0.08, 0.16) * smoothstep(0.40, 0.88, nz);
        dz -= m * s.eyeDepth * 0.13 * rz;
      }
      if (s.lipFullness !== 0) {
        const m = gauss(nx, 0, 0.34) * gauss(ny, -0.52, 0.17) * smoothstep(0.45, 0.90, nz);
        dz += m * s.lipFullness * 0.14 * rz;
      }
      if (s.neckWidth !== 0) {
        const m = smoothstep(-0.82, -1.35, ny) * smoothstep(-2.35, -1.55, ny);
        dx += nx * m * s.neckWidth * 0.22 * rx;
        dz += nz * m * s.neckWidth * 0.14 * rz;
      }

      if (dx !== 0 || dy !== 0 || dz !== 0) {
        p.set(rest[i3], rest[i3 + 1], rest[i3 + 2]).applyMatrix4(toPivot);
        p.x += dx; p.y += dy; p.z += dz;
        p.applyMatrix4(pivotToMesh);
        arr[i3] = p.x; arr[i3 + 1] = p.y; arr[i3 + 2] = p.z;
      } else {
        arr[i3] = rest[i3]; arr[i3 + 1] = rest[i3 + 1]; arr[i3 + 2] = rest[i3 + 2];
      }
    }
    posAttr.needsUpdate = true;
    item.mesh.geometry.computeVertexNormals();
  }
  requestRender();
}

function normalizeAndMountModel(rawScene, meta) {
  if (activeRoot) modelPivot.remove(activeRoot);

  const wrapper = new THREE.Group();
  wrapper.add(rawScene);
  storeOriginalMaterials(rawScene);

  // Detect rig bones FIRST so we can auto-orient ANY character to face +Z (+X = character left)
  rigBones = detectRigBones(rawScene);
  modelPivot.rotation.set(0, 0, 0);
  modelPivot.add(wrapper);
  wrapper.updateMatrixWorld(true);

  if (rigBones.lUpperArm && rigBones.rUpperArm) {
    const lp = new THREE.Vector3();
    const rp = new THREE.Vector3();
    rigBones.lUpperArm.getWorldPosition(lp);
    rigBones.rUpperArm.getWorldPosition(rp);
    // In front-facing +Z space, character's LEFT shoulder is on viewer's RIGHT (+X)
    if (lp.x < rp.x) {
      wrapper.rotation.y = Math.PI;
      wrapper.updateMatrixWorld(true);
    }
  }

  // Measure normalized bounds & center at origin
  const box = new THREE.Box3().setFromObject(wrapper);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  const maxDim = Math.max(size.x, size.y, size.z) || 1;
  const targetHeight = meta.category === "BODY" ? 2.1 : 1.55;
  const scale = targetHeight / maxDim;

  // Apply uniform scale & centering directly on wrapper so child bones keep clean local transforms
  wrapper.scale.setScalar(scale);
  wrapper.updateMatrixWorld(true);
  const scaledBox = new THREE.Box3().setFromObject(wrapper);
  const scaledCenter = new THREE.Vector3();
  scaledBox.getCenter(scaledCenter);
  wrapper.position.sub(scaledCenter);
  wrapper.updateMatrixWorld(true);

  // Measure natural rest arm-drop angle (0° for T-pose, ~45° if already A-pose)
  restArmDropDeg = { left: 0, right: 0 };
  if (rigBones.lUpperArm && rigBones.lForeArm) {
    const a = new THREE.Vector3(), b = new THREE.Vector3();
    rigBones.lUpperArm.getWorldPosition(a);
    rigBones.lForeArm.getWorldPosition(b);
    const v = b.sub(a).normalize();
    restArmDropDeg.left = THREE.MathUtils.radToDeg(Math.atan2(-v.y, Math.max(0.01, v.x)));
  }
  if (rigBones.rUpperArm && rigBones.rForeArm) {
    const a = new THREE.Vector3(), b = new THREE.Vector3();
    rigBones.rUpperArm.getWorldPosition(a);
    rigBones.rForeArm.getWorldPosition(b);
    const v = b.sub(a).normalize();
    restArmDropDeg.right = THREE.MathUtils.radToDeg(Math.atan2(-v.y, Math.max(0.01, -v.x)));
  }

  activeRoot = wrapper;
  activeMeta = meta;

  morphMeshes = [];
  rawScene.traverse((obj) => {
    if (obj.isMesh && obj.morphTargetDictionary && obj.morphTargetInfluences) {
      morphMeshes.push(obj);
    }
  });

  const finalBox = new THREE.Box3().setFromObject(activeRoot);
  floorGrid.position.y = finalBox.min.y - 0.02;

  if (meta.category === "BODY") {
    state.distance = 3.5;
    state.panX = 0.22;
    state.panY = 0.0;
    loomisGuides.visible = false;
  } else {
    state.distance = 2.9;
    state.panX = 0.16;
    state.panY = 0.0;
    loomisGuides.visible = state.showGuides;
  }

  prepareSculptableMeshes(activeRoot, meta);
  const headSculptSec = document.getElementById("head-sculpt-section");
  if (headSculptSec) headSculptSec.classList.toggle("hidden", sculptableMeshes.length === 0);

  applyShadingMode();
  applyHeadSculpt();
  applyProportionsAndPose();
  updateModelInspectorMeta();
  rebuildBlendshapeUI();
  syncAllSliders();
  requestRender();
}

async function loadLibraryModel(modelId) {
  const meta = MODEL_LIBRARY.find((m) => m.id === modelId);
  if (!meta) return;

  state.activeModelId = modelId;
  state.category = meta.category;
  document.getElementById("btn-mode-head").classList.toggle("active", meta.category === "HEAD");
  document.getElementById("btn-mode-body").classList.toggle("active", meta.category === "BODY");
  renderModelChips();

  const badge = document.getElementById("loading-badge");
  badge.textContent = `Loading ${meta.label}…`;
  badge.classList.remove("hidden");

  try {
    const gltf = await gltfLoader.loadAsync(meta.file);
    normalizeAndMountModel(gltf.scene, meta);
  } catch (err) {
    console.error("Failed loading model:", err);
    badge.textContent = `Error loading ${meta.label}`;
    setTimeout(() => badge.classList.add("hidden"), 2500);
    return;
  }
  badge.classList.add("hidden");
}

async function loadCustomFile(file) {
  const badge = document.getElementById("loading-badge");
  badge.textContent = `Importing ${file.name}…`;
  badge.classList.remove("hidden");

  const url = URL.createObjectURL(file);
  const ext = file.name.split(".").pop().toLowerCase();
  try {
    const root = ext === "obj" ? await objLoader.loadAsync(url) : (await gltfLoader.loadAsync(url)).scene;
    normalizeAndMountModel(root, {
      id: "custom",
      category: state.category,
      label: file.name,
      file: file.name,
      source: "Custom Local Import",
    });
  } catch (e) {
    console.error(e);
    badge.textContent = `Could not read ${file.name}`;
    setTimeout(() => badge.classList.add("hidden"), 2500);
    URL.revokeObjectURL(url);
    return;
  }
  URL.revokeObjectURL(url);
  badge.classList.add("hidden");
}

// ---------- Universal Character-Space Bone Rotation (Fixes Mixamo, Ybot, Xbot & VRM 100%) ----------
const _parentWorldQ = new THREE.Quaternion();
const _invParentQ = new THREE.Quaternion();
const _tmpQ = new THREE.Quaternion();

/**
 * Applies a world/character-space rotation quaternion `qWorldDelta` cleanly onto `bone`,
 * completely invariant to the rig's local bone roll, Mixamo flips, or VRM quaternion permutations.
 */
function applyWorldDeltaToBone(bone, qWorldDelta) {
  if (!bone || !bone.parent) return;
  const rest = boneRestQuats.get(bone);
  if (!rest) return;
  bone.parent.updateWorldMatrix(true, false);
  bone.parent.getWorldQuaternion(_parentWorldQ);
  _invParentQ.copy(_parentWorldQ).invert();
  // bone.quaternion = invParentQ * qWorldDelta * parentWorldQ * rest
  bone.quaternion.copy(_invParentQ).multiply(qWorldDelta).multiply(_parentWorldQ).multiply(rest);
  bone.updateMatrixWorld(false);
}

function applyProportionsAndPose() {
  if (!activeRoot) return;
  const p = state.pose;
  const pr = state.proportions;
  const childAmt = 1.0 - pr.ageRatio;

  // Preserve base normalization scale stored on first mount
  if (!activeRoot.userData.baseScale) {
    activeRoot.userData.baseScale = activeRoot.scale.x;
  }
  const bs = activeRoot.userData.baseScale;
  const ageHeight = 1.0 - childAmt * 0.24;
  activeRoot.scale.set(
    bs * pr.widthScale * (1.0 - childAmt * 0.08),
    bs * pr.heightScale * ageHeight,
    bs * pr.widthScale * (1.0 - childAmt * 0.05)
  );

  const hasBones = Object.values(rigBones).some(Boolean);
  if (hasBones) {
    modelPivot.rotation.set(0, 0, 0);
    // Reset all mapped bones to rest first before hierarchical top-down world-space posing
    for (const [b, restQ] of boneRestQuats.entries()) {
      b.quaternion.copy(restQ);
    }
    activeRoot.updateMatrixWorld(true);

    // Child <-> Adult head-to-body ratio on the Head bone
    if (rigBones.head) {
      const restS = boneRestScales.get(rigBones.head);
      const hMul = pr.headScale * (1.0 + childAmt * 0.42);
      rigBones.head.scale.copy(restS).multiplyScalar(hMul);
    }

    // 1. Torso / Chest (top-down before head & arms)
    const qChest = new THREE.Quaternion().setFromEuler(
      new THREE.Euler(
        THREE.MathUtils.degToRad(p.chestPitch),
        THREE.MathUtils.degToRad(p.chestYaw),
        THREE.MathUtils.degToRad(-p.chestRoll),
        "YXZ"
      )
    );
    applyWorldDeltaToBone(rigBones.chest || rigBones.spine, qChest);

    // 2. Head
    const qHead = new THREE.Quaternion().setFromEuler(
      new THREE.Euler(
        THREE.MathUtils.degToRad(p.headPitch),
        THREE.MathUtils.degToRad(p.headYaw),
        THREE.MathUtils.degToRad(-p.headRoll),
        "YXZ"
      )
    );
    applyWorldDeltaToBone(rigBones.head, qHead);

    // 3. Left Arm (character +X side): drop around -Z first, then swing forward around -X
    const lDropDelta = p.leftArmDrop - restArmDropDeg.left;
    const qLArm = new THREE.Quaternion().setFromEuler(
      new THREE.Euler(
        THREE.MathUtils.degToRad(-p.leftShoulderSwing),
        0,
        THREE.MathUtils.degToRad(-lDropDelta),
        "XYZ" // Extrinsic Z (drop from T-pose) then X (swing forward)
      )
    );
    applyWorldDeltaToBone(rigBones.lUpperArm, qLArm);
    applyWorldDeltaToBone(rigBones.lSleeveAim, qLArm);
    if (rigBones.lShoulderAim) {
      applyWorldDeltaToBone(rigBones.lShoulderAim, new THREE.Quaternion().slerpQuaternions(new THREE.Quaternion(), qLArm, 0.55));
    }

    // Left Elbow: exact anatomical hinge axis rotated with upper arm & chest
    const lHinge = new THREE.Vector3(0, -1, 0).applyQuaternion(qLArm).applyQuaternion(qChest).normalize();
    const qLElbow = _tmpQ.setFromAxisAngle(lHinge, THREE.MathUtils.degToRad(p.leftElbow)).clone();
    applyWorldDeltaToBone(rigBones.lForeArm, qLElbow);

    // 4. Right Arm (character -X side): drop around +Z first, then swing forward around -X
    const rDropDelta = p.rightArmDrop - restArmDropDeg.right;
    const qRArm = new THREE.Quaternion().setFromEuler(
      new THREE.Euler(
        THREE.MathUtils.degToRad(-p.rightShoulderSwing),
        0,
        THREE.MathUtils.degToRad(rDropDelta),
        "XYZ"
      )
    );
    applyWorldDeltaToBone(rigBones.rUpperArm, qRArm);
    applyWorldDeltaToBone(rigBones.rSleeveAim, qRArm);
    if (rigBones.rShoulderAim) {
      applyWorldDeltaToBone(rigBones.rShoulderAim, new THREE.Quaternion().slerpQuaternions(new THREE.Quaternion(), qRArm, 0.55));
    }

    const rHinge = new THREE.Vector3(0, 1, 0).applyQuaternion(qRArm).applyQuaternion(qChest).normalize();
    const qRElbow = _tmpQ.setFromAxisAngle(rHinge, THREE.MathUtils.degToRad(p.rightElbow)).clone();
    applyWorldDeltaToBone(rigBones.rForeArm, qRElbow);

    // 5. Left Leg: swing forward around -X, splay outward around +Z; knee bends backward around +X
    const qLUpLeg = new THREE.Quaternion().setFromEuler(
      new THREE.Euler(
        THREE.MathUtils.degToRad(-p.leftHipSwing),
        0,
        THREE.MathUtils.degToRad(p.leftHipOut),
        "ZXY"
      )
    );
    applyWorldDeltaToBone(rigBones.lUpLeg, qLUpLeg);
    const lKneeAxis = new THREE.Vector3(1, 0, 0).applyQuaternion(qLUpLeg).normalize();
    applyWorldDeltaToBone(rigBones.lLeg, new THREE.Quaternion().setFromAxisAngle(lKneeAxis, THREE.MathUtils.degToRad(p.leftKnee)));

    // 6. Right Leg: swing forward around -X, splay outward around -Z; knee bends backward around +X
    const qRUpLeg = new THREE.Quaternion().setFromEuler(
      new THREE.Euler(
        THREE.MathUtils.degToRad(-p.rightHipSwing),
        0,
        THREE.MathUtils.degToRad(-p.rightHipOut),
        "ZXY"
      )
    );
    applyWorldDeltaToBone(rigBones.rUpLeg, qRUpLeg);
    const rKneeAxis = new THREE.Vector3(1, 0, 0).applyQuaternion(qRUpLeg).normalize();
    applyWorldDeltaToBone(rigBones.rLeg, new THREE.Quaternion().setFromAxisAngle(rKneeAxis, THREE.MathUtils.degToRad(p.rightKnee)));
  } else {
    modelPivot.rotation.set(
      THREE.MathUtils.degToRad(p.headPitch),
      THREE.MathUtils.degToRad(p.headYaw),
      THREE.MathUtils.degToRad(-p.headRoll),
      "YXZ"
    );
  }

  loomisGuides.visible = state.showGuides && activeMeta?.category === "HEAD";
  requestRender();
}

function updateModelInspectorMeta() {
  const box = document.getElementById("model-meta");
  const boneCount = Object.values(rigBones).filter(Boolean).length;
  const rigLabel = document.getElementById("pose-rig-status");
  rigLabel.textContent = boneCount > 2 ? `Joint Angles (${boneCount} bones · world-space rig)` : "Head Orientation (Sculpted Head)";
  box.innerHTML = `<strong>${activeMeta.label}</strong><br/>Source: ${activeMeta.source}<br/>Tip: Drag the glowing sun orb directly to move light, or drop any <code>.glb</code> / <code>.vrm</code> / <code>.obj</code> here.`;
}

function rebuildBlendshapeUI() {
  const sec = document.getElementById("morph-section");
  const list = document.getElementById("blendshape-sliders");
  list.innerHTML = "";
  const entries = [];
  for (const mesh of morphMeshes) {
    for (const [name, idx] of Object.entries(mesh.morphTargetDictionary)) {
      entries.push({ mesh, name, idx });
    }
  }
  if (entries.length === 0) {
    sec.classList.add("hidden");
    return;
  }
  sec.classList.remove("hidden");
  for (const item of entries.slice(0, 10)) {
    createSlider(
      list, `bs_${item.name}`, item.name.replace(/_/g, " "), 0, 1, 0.02,
      () => item.mesh.morphTargetInfluences[item.idx] || 0,
      (v) => { item.mesh.morphTargetInfluences[item.idx] = v; requestRender(); },
      (v) => `${Math.round(v * 100)}%`
    );
  }
}

// ---------- Rendering & Perspective Overlay ----------
function resizeViewport() {
  const rect = glCanvas.parentElement.getBoundingClientRect();
  const w = Math.max(1, Math.floor(rect.width));
  const h = Math.max(1, Math.floor(rect.height));
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  if (glCanvas.width !== Math.floor(w * dpr) || glCanvas.height !== Math.floor(h * dpr)) {
    renderer.setSize(w, h, false);
    guideCanvas.width = Math.floor(w * dpr);
    guideCanvas.height = Math.floor(h * dpr);
  }
}

let renderQueued = false;
function requestRender() {
  if (renderQueued) return;
  renderQueued = true;
  requestAnimationFrame(() => {
    renderQueued = false;
    renderFrame();
  });
}

function drawPerspectiveOverlay() {
  const w = guideCanvas.width;
  const h = guideCanvas.height;
  guideCtx.clearRect(0, 0, w, h);
  if (!state.showPerspectiveLines || state.perspectiveMode === "ORTHO") return;

  const cx = w * 0.5;
  const cy = h * 0.5;
  const fovRad = THREE.MathUtils.degToRad(state.fov);
  const focalPx = (h * 0.5) / Math.max(0.15, Math.tan(fovRad * 0.5));
  const effPitch = (state.perspectiveMode === "ONE_POINT" || state.perspectiveMode === "TWO_POINT") ? 0 : state.pitch;
  const effRoll = (state.perspectiveMode === "ONE_POINT" || state.perspectiveMode === "TWO_POINT") ? 0 : state.roll;
  const pitchRad = THREE.MathUtils.degToRad(effPitch);
  const horizonY = cy + Math.tan(pitchRad) * focalPx;

  guideCtx.save();
  guideCtx.translate(cx, cy);
  guideCtx.rotate(THREE.MathUtils.degToRad(-effRoll));
  guideCtx.translate(-cx, -cy);

  guideCtx.strokeStyle = "rgba(217, 138, 78, 0.55)";
  guideCtx.lineWidth = 1.4;
  guideCtx.setLineDash([10, 7]);
  guideCtx.beginPath();
  guideCtx.moveTo(-w, horizonY);
  guideCtx.lineTo(w * 2, horizonY);
  guideCtx.stroke();
  guideCtx.setLineDash([]);

  if (state.perspectiveMode === "ONE_POINT") {
    guideCtx.fillStyle = "#d98a4e";
    guideCtx.beginPath();
    guideCtx.arc(cx, horizonY, 5, 0, Math.PI * 2);
    guideCtx.fill();
    guideCtx.strokeStyle = "rgba(138, 180, 216, 0.25)";
    guideCtx.lineWidth = 1;
    for (let d = 0; d < 360; d += 22.5) {
      const r = THREE.MathUtils.degToRad(d);
      guideCtx.beginPath();
      guideCtx.moveTo(cx, horizonY);
      guideCtx.lineTo(cx + Math.cos(r) * w * 1.4, horizonY + Math.sin(r) * h * 1.4);
      guideCtx.stroke();
    }
  } else {
    const yawMod = ((state.yaw % 90) + 90) % 90;
    const a1 = THREE.MathUtils.degToRad(Math.max(12, Math.min(78, yawMod)));
    const a2 = Math.PI * 0.5 - a1;
    const vpL = cx - focalPx / Math.tan(a1);
    const vpR = cx + focalPx / Math.tan(a2);

    guideCtx.strokeStyle = "rgba(138, 180, 216, 0.22)";
    guideCtx.lineWidth = 1;
    for (const r of [-0.5, -0.25, 0.25, 0.5]) {
      const ty = horizonY + r * h * 1.1;
      guideCtx.beginPath(); guideCtx.moveTo(vpL, horizonY); guideCtx.lineTo(w * 1.2, ty); guideCtx.stroke();
      guideCtx.beginPath(); guideCtx.moveTo(vpR, horizonY); guideCtx.lineTo(-w * 0.2, ty); guideCtx.stroke();
    }
    if (state.perspectiveMode === "TWO_POINT") {
      guideCtx.strokeStyle = "rgba(138, 180, 216, 0.14)";
      for (const f of [0.25, 0.5, 0.75]) {
        guideCtx.beginPath(); guideCtx.moveTo(w * f, 0); guideCtx.lineTo(w * f, h); guideCtx.stroke();
      }
    } else if (Math.abs(effPitch) > 3) {
      const vp3Y = cy - focalPx / Math.max(-4, Math.min(4, Math.tan(pitchRad)));
      guideCtx.strokeStyle = "rgba(217, 138, 78, 0.24)";
      for (const f of [0.16, 0.33, 0.5, 0.67, 0.84]) {
        guideCtx.beginPath();
        guideCtx.moveTo(w * f, vp3Y < cy ? h * 1.2 : -h * 0.2);
        guideCtx.lineTo(cx, vp3Y);
        guideCtx.stroke();
      }
    }
  }
  guideCtx.restore();
}

let currentActiveCam = perspCamera;

function renderFrame() {
  resizeViewport();
  const rect = glCanvas.parentElement.getBoundingClientRect();
  const aspect = Math.max(0.2, rect.width / Math.max(1, rect.height));

  const effYaw = state.perspectiveMode === "ONE_POINT" ? 0 : state.yaw;
  const effPitch = (state.perspectiveMode === "ONE_POINT" || state.perspectiveMode === "TWO_POINT") ? 0 : state.pitch;
  const effRoll = (state.perspectiveMode === "ONE_POINT" || state.perspectiveMode === "TWO_POINT") ? 0 : state.roll;

  const yr = THREE.MathUtils.degToRad(effYaw);
  const pr = THREE.MathUtils.degToRad(effPitch);
  const rr = THREE.MathUtils.degToRad(effRoll);

  const camX = state.panX + state.distance * Math.cos(pr) * Math.sin(yr);
  const camY = state.panY - state.distance * Math.sin(pr);
  const camZ = state.distance * Math.cos(pr) * Math.cos(yr);

  if (state.perspectiveMode === "ORTHO") {
    const hh = state.distance * 0.42;
    orthoCamera.left = -hh * aspect;
    orthoCamera.right = hh * aspect;
    orthoCamera.top = hh;
    orthoCamera.bottom = -hh;
    orthoCamera.updateProjectionMatrix();
    currentActiveCam = orthoCamera;
  } else {
    perspCamera.fov = state.fov;
    perspCamera.aspect = aspect;
    perspCamera.updateProjectionMatrix();
    currentActiveCam = perspCamera;
  }

  currentActiveCam.up.set(Math.sin(rr), Math.cos(rr), 0);
  currentActiveCam.position.set(camX, camY, camZ);
  currentActiveCam.lookAt(state.panX, state.panY, 0);

  // Update 3-point lights & visible 3D Light Orb Gizmo
  const laz = THREE.MathUtils.degToRad(state.lightAzimuth);
  const lel = THREE.MathUtils.degToRad(state.lightElevation);
  const dirX = Math.cos(lel) * Math.sin(laz);
  const dirY = Math.sin(lel);
  const dirZ = Math.cos(lel) * Math.cos(laz);

  keyLight.position.set(dirX * 5, dirY * 5, dirZ * 5);
  keyLight.intensity = state.keyIntensity;

  // Warmth tint (-1 cool studio blue-white .. +1 warm tungsten amber)
  const w = state.lightWarmth;
  const keyColor = new THREE.Color().setRGB(
    1.0 - Math.max(0, -w) * 0.16,
    0.96 - Math.abs(w) * 0.06,
    0.92 - Math.max(0, w) * 0.24 + Math.max(0, -w) * 0.08
  );
  keyLight.color.copy(keyColor);
  sunCoreMat.color.copy(keyColor);

  fillLight.position.set(-dirX * 4, 1.5, -dirZ * 3);
  fillLight.intensity = state.fillIntensity;
  hemiLight.intensity = 0.22 + state.fillIntensity * 0.55;

  rimLight.position.set(-dirX * 4.5, dirY * 3.5 + 1.5, -dirZ * 4.5);
  rimLight.visible = state.rimLight;
  floorGrid.visible = state.showGrid;

  // Position visible 3D light orb at clean orbit radius around the model
  const gizmoR = state.category === "BODY" ? 1.55 : 1.18;
  const gx = dirX * gizmoR;
  const gy = dirY * gizmoR;
  const gz = dirZ * gizmoR;
  sunAnchor.position.set(gx, gy, gz);
  sunHalo.lookAt(currentActiveCam.position);

  const rayPos = lightRay.geometry.attributes.position;
  rayPos.setXYZ(0, gx, gy, gz);
  rayPos.setXYZ(1, dirX * 0.35, dirY * 0.35, dirZ * 0.35);
  rayPos.needsUpdate = true;
  lightRay.computeLineDistances();
  lightGizmoGroup.visible = state.showLightGizmo && !state.pipFloating;

  renderer.render(scene, currentActiveCam);
  drawPerspectiveOverlay();

  const hud = document.getElementById("hud-angle");
  if (hud) {
    hud.textContent = `Yaw ${Math.round(effYaw)}° · Pitch ${Math.round(effPitch)}° · ${Math.round(state.fov)}° FOV`;
  }
}

// ---------- Inspector UI ----------
const sliderRefs = new Map();

function createSlider(container, key, label, min, max, step, getVal, onVal, format) {
  const row = document.createElement("div");
  row.className = "slider-row";
  const hdr = document.createElement("div");
  hdr.className = "slider-header";
  const lbl = document.createElement("span");
  lbl.className = "slider-label";
  lbl.textContent = label;
  const valEl = document.createElement("span");
  valEl.className = "slider-val";
  hdr.append(lbl, valEl);

  const input = document.createElement("input");
  input.type = "range";
  input.min = min;
  input.max = max;
  input.step = step;
  input.value = getVal();
  valEl.textContent = format(Number(input.value));
  input.addEventListener("input", () => {
    const v = Number(input.value);
    valEl.textContent = format(v);
    onVal(v);
  });

  row.append(hdr, input);
  container.appendChild(row);
  sliderRefs.set(key, () => {
    const v = getVal();
    input.value = v;
    valEl.textContent = format(v);
  });
}

function syncAllSliders() {
  for (const fn of sliderRefs.values()) fn();
}

function renderModelChips() {
  const box = document.getElementById("model-library-chips");
  box.innerHTML = "";
  const list = MODEL_LIBRARY.filter((m) => m.category === state.category);
  for (const m of list) {
    const b = document.createElement("button");
    b.className = `chip ${state.activeModelId === m.id ? "active" : ""}`;
    b.textContent = m.label;
    b.onclick = () => loadLibraryModel(m.id);
    box.appendChild(b);
  }
}

function buildInspectorUI() {
  renderModelChips();

  // Head Sculpt Presets & 11 Sliders
  const hPresetBox = document.getElementById("head-sculpt-presets");
  for (const hp of HEAD_SCULPT_PRESETS) {
    const b = document.createElement("button");
    b.className = "chip";
    b.textContent = hp.label;
    b.onclick = () => {
      Object.assign(state.headSculpt, hp.values);
      applyHeadSculpt();
      syncAllSliders();
    };
    hPresetBox.appendChild(b);
  }

  const hSliderBox = document.getElementById("head-sculpt-sliders");
  for (const [k, label] of [
    ["craniumSize", "Cranium / Skull Size"],
    ["faceLength", "Face Length"],
    ["jawWidth", "Jaw Width"],
    ["chinLength", "Chin Length / Point"],
    ["cheekbones", "Cheekbones"],
    ["browRidge", "Brow Ridge"],
    ["noseProjection", "Nose Projection"],
    ["noseWidth", "Nose Width"],
    ["eyeDepth", "Eye Socket Depth"],
    ["lipFullness", "Lips / Muzzle"],
    ["neckWidth", "Neck Thickness"],
  ]) {
    createSlider(
      hSliderBox, `hs_${k}`, label, -1, 1, 0.02,
      () => state.headSculpt[k],
      (v) => { state.headSculpt[k] = v; applyHeadSculpt(); },
      (v) => `${v >= 0 ? "+" : ""}${Math.round(v * 100)}%`
    );
  }
  document.getElementById("btn-reset-sculpt").onclick = () => {
    Object.assign(state.headSculpt, DEFAULT_HEAD_SCULPT);
    applyHeadSculpt();
    syncAllSliders();
  };

  // Proportions
  const propBox = document.getElementById("proportion-sliders");
  createSlider(propBox, "ageRatio", "Age (Child ↔ Adult)", 0, 1, 0.02, () => state.proportions.ageRatio, (v) => { state.proportions.ageRatio = v; applyProportionsAndPose(); }, (v) => v < 0.35 ? "Child" : v > 0.7 ? "Adult" : "Teen");
  createSlider(propBox, "headScale", "Head Ratio", 0.7, 1.5, 0.02, () => state.proportions.headScale, (v) => { state.proportions.headScale = v; applyProportionsAndPose(); }, (v) => `${Math.round(v * 100)}%`);
  createSlider(propBox, "widthScale", "Build / Width", 0.75, 1.3, 0.02, () => state.proportions.widthScale, (v) => { state.proportions.widthScale = v; applyProportionsAndPose(); }, (v) => `${Math.round(v * 100)}%`);
  createSlider(propBox, "heightScale", "Height / Stretch", 0.8, 1.25, 0.02, () => state.proportions.heightScale, (v) => { state.proportions.heightScale = v; applyProportionsAndPose(); }, (v) => `${Math.round(v * 100)}%`);

  // Pose Presets & Universal World-Space Joint Sliders
  const poseChips = document.getElementById("pose-chips");
  for (const p of POSES) {
    const b = document.createElement("button");
    b.className = "chip";
    b.textContent = p.label;
    b.onclick = () => {
      Object.assign(state.pose, p.pose);
      state.yaw = p.yaw;
      applyProportionsAndPose();
      syncAllSliders();
    };
    poseChips.appendChild(b);
  }

  const poseBox = document.getElementById("pose-sliders");
  for (const [k, label, mn, mx] of [
    ["headYaw", "Head Turn", -65, 65],
    ["headPitch", "Head Nod", -40, 45],
    ["headRoll", "Head Tilt", -35, 35],
    ["chestYaw", "Chest Twist", -45, 45],
    ["chestPitch", "Chest Bend", -30, 45],
    ["chestRoll", "Chest Lean", -28, 28],
    ["leftArmDrop", "L Arm Lower / Raise", -30, 82],
    ["leftShoulderSwing", "L Arm Forward / Back", -55, 130],
    ["leftElbow", "L Elbow Bend", 0, 135],
    ["rightArmDrop", "R Arm Lower / Raise", -30, 82],
    ["rightShoulderSwing", "R Arm Forward / Back", -55, 130],
    ["rightElbow", "R Elbow Bend", 0, 135],
    ["leftHipSwing", "L Hip Forward / Back", -45, 110],
    ["leftHipOut", "L Leg Splay", -15, 45],
    ["leftKnee", "L Knee Bend", 0, 130],
    ["rightHipSwing", "R Hip Forward / Back", -45, 110],
    ["rightHipOut", "R Leg Splay", -15, 45],
    ["rightKnee", "R Knee Bend", 0, 130],
  ]) {
    createSlider(poseBox, k, label, mn, mx, 1, () => state.pose[k], (v) => { state.pose[k] = v; applyProportionsAndPose(); }, (v) => `${Math.round(v)}°`);
  }

  // Dedicated Light Tab
  const lightChips = document.getElementById("light-chips");
  for (const lp of LIGHT_PRESETS) {
    const b = document.createElement("button");
    b.className = "chip";
    b.textContent = lp.label;
    b.onclick = () => {
      state.lightAzimuth = lp.az;
      state.lightElevation = lp.el;
      state.keyIntensity = lp.key;
      state.fillIntensity = lp.fill;
      state.lightWarmth = lp.warm;
      state.rimLight = lp.rim;
      syncAllSliders();
      requestRender();
    };
    lightChips.appendChild(b);
  }

  const lightBox = document.getElementById("light-sliders");
  createSlider(lightBox, "lightAzimuth", "Key Light Azimuth", -180, 180, 1, () => state.lightAzimuth, (v) => { state.lightAzimuth = v; requestRender(); }, (v) => `${Math.round(v)}°`);
  createSlider(lightBox, "lightElevation", "Key Light Height", -65, 85, 1, () => state.lightElevation, (v) => { state.lightElevation = v; requestRender(); }, (v) => `${Math.round(v)}°`);
  createSlider(lightBox, "keyIntensity", "Key Strength", 0.4, 3.6, 0.05, () => state.keyIntensity, (v) => { state.keyIntensity = v; requestRender(); }, (v) => `${Math.round(v * 50)}%`);
  createSlider(lightBox, "fillIntensity", "Shadow Fill / Softness", 0.05, 1.2, 0.02, () => state.fillIntensity, (v) => { state.fillIntensity = v; requestRender(); }, (v) => `${Math.round(v * 100)}%`);
  createSlider(lightBox, "lightWarmth", "Color Temp (Cool ↔ Warm)", -1, 1, 0.05, () => state.lightWarmth, (v) => { state.lightWarmth = v; requestRender(); }, (v) => v < -0.15 ? "Cool" : v > 0.15 ? "Warm" : "Neutral");

  const lightToggles = document.getElementById("light-toggles");
  for (const [k, label] of [
    ["showLightGizmo", "Show 3D Light Orb"],
    ["rimLight", "Rim Backlight"],
  ]) {
    const row = document.createElement("label");
    row.className = "toggle-row";
    const span = document.createElement("span");
    span.textContent = label;
    const cb = document.createElement("input");
    cb.type = "checkbox";
    cb.checked = state[k];
    cb.onchange = () => { state[k] = cb.checked; requestRender(); };
    row.append(span, cb);
    lightToggles.appendChild(row);
  }

  // Camera Tab
  const camChips = document.getElementById("camera-chips");
  for (const c of CAMERA_ANGLES) {
    const b = document.createElement("button");
    b.className = "chip";
    b.textContent = c.label;
    b.onclick = () => {
      state.yaw = c.yaw;
      state.pitch = c.pitch;
      state.roll = c.roll;
      if (c.fov) state.fov = c.fov;
      if (c.persp) setPerspectiveMode(c.persp, false);
      syncAllSliders();
      requestRender();
    };
    camChips.appendChild(b);
  }

  const camBox = document.getElementById("camera-sliders");
  createSlider(camBox, "yaw", "Camera Yaw", -180, 180, 1, () => state.yaw, (v) => { state.yaw = v; requestRender(); }, (v) => `${Math.round(v)}°`);
  createSlider(camBox, "pitch", "Camera Pitch (Low ↔ High)", -75, 75, 1, () => state.pitch, (v) => {
    state.pitch = v;
    if (state.perspectiveMode === "TWO_POINT" && Math.abs(v) > 0) setPerspectiveMode("THREE_POINT", false);
    requestRender();
  }, (v) => `${Math.round(v)}°`);
  createSlider(camBox, "roll", "Dutch Roll", -45, 45, 1, () => state.roll, (v) => { state.roll = v; requestRender(); }, (v) => `${Math.round(v)}°`);
  createSlider(camBox, "fov", "Lens FOV (Tele ↔ Wide)", 16, 85, 1, () => state.fov, (v) => { state.fov = v; requestRender(); }, (v) => `${Math.round(v)}°`);

  const toggleBox = document.getElementById("display-toggles");
  for (const [k, label] of [
    ["showGuides", "Loomis Head Guides"],
    ["showPerspectiveLines", "Perspective VP Lines"],
    ["showGrid", "Floor Grid"],
  ]) {
    const row = document.createElement("label");
    row.className = "toggle-row";
    const span = document.createElement("span");
    span.textContent = label;
    const cb = document.createElement("input");
    cb.type = "checkbox";
    cb.checked = state[k];
    cb.onchange = () => { state[k] = cb.checked; applyProportionsAndPose(); };
    row.append(span, cb);
    toggleBox.appendChild(row);
  }
}

function setPerspectiveMode(mode, applyDefault = true) {
  state.perspectiveMode = mode;
  if (applyDefault) {
    if (mode === "ONE_POINT") { state.yaw = 0; state.pitch = 0; state.roll = 0; state.fov = 40; }
    if (mode === "TWO_POINT") { state.pitch = 0; state.roll = 0; state.fov = 44; }
    if (mode === "THREE_POINT") { if (Math.abs(state.pitch) < 4) state.pitch = 22; state.fov = 60; }
    if (mode === "ORTHO") { state.roll = 0; }
  }
  document.querySelectorAll("#perspective-bar .seg-btn").forEach((b) => {
    b.classList.toggle("active", b.dataset.persp === mode);
  });
  syncAllSliders();
  requestRender();
}

function toggleFloatingPip(enable) {
  state.pipFloating = enable;
  const frame = document.getElementById("viewport-frame");
  frame.classList.toggle("pip-floating", enable);
  if (!enable) {
    frame.style.left = "";
    frame.style.top = "";
    frame.style.right = "";
    frame.style.bottom = "";
  }
  document.getElementById("drawing-backdrop").classList.toggle("hidden", !enable);
  document.getElementById("pip-controls").classList.toggle("hidden", !enable);
  document.getElementById("top-bar").classList.toggle("hidden", enable);
  document.getElementById("perspective-bar").classList.toggle("hidden", enable);
  document.getElementById("inspector").classList.toggle("hidden", enable);
  requestRender();
}

async function enterSystemPip() {
  const video = document.getElementById("pip-video");
  if (!document.pictureInPictureEnabled || !glCanvas.captureStream) {
    toggleFloatingPip(true);
    return;
  }
  try {
    const stream = glCanvas.captureStream(30);
    video.srcObject = stream;
    await video.play();
    await video.requestPictureInPicture();
  } catch {
    toggleFloatingPip(true);
  }
}

// ---------- Wire Controls & Direct 3D Sun-Orb Drag ----------
document.getElementById("btn-mode-head").onclick = () => {
  state.category = "HEAD";
  loadLibraryModel("bust_male");
};
document.getElementById("btn-mode-body").onclick = () => {
  state.category = "BODY";
  loadLibraryModel("mannequin");
};

document.getElementById("btn-shade").onclick = () => {
  state.shadingIndex = (state.shadingIndex + 1) % SHADING_MODES.length;
  applyShadingMode();
};

document.getElementById("btn-drag-mode").onclick = () => {
  state.lightDragMode = !state.lightDragMode;
  const btn = document.getElementById("btn-drag-mode");
  btn.textContent = state.lightDragMode ? "Drag: Light" : "Drag: Orbit";
  btn.classList.toggle("active", state.lightDragMode);
};

const fileInput = document.getElementById("file-input");
document.getElementById("btn-import").onclick = () => fileInput.click();
fileInput.onchange = (e) => {
  const file = e.target.files?.[0];
  if (file) loadCustomFile(file);
  fileInput.value = "";
};

document.getElementById("btn-pip").onclick = () => {
  if (window.AndroidHost && typeof window.AndroidHost.enterPip === "function") {
    window.AndroidHost.enterPip();
  } else {
    toggleFloatingPip(true);
  }
};
document.getElementById("btn-native-pip").onclick = () => enterSystemPip();
if (window.AndroidHost) {
  // Running inside native FormaRef Android APK: use true Android PiP button directly
  document.getElementById("btn-pip").textContent = "PiP";
  document.getElementById("btn-native-pip").classList.add("hidden");
}

// Native Android PiP & RemoteAction bridge (called by MainActivity.kt)
window.FormaNativeBridge = {
  setAndroidPipMode(enabled) {
    state.pipFloating = !!enabled;
    document.getElementById("top-bar").classList.toggle("hidden", !!enabled);
    document.getElementById("perspective-bar").classList.toggle("hidden", !!enabled);
    document.getElementById("inspector").classList.toggle("hidden", !!enabled);
    document.getElementById("btn-exit-zen").classList.add("hidden");
    requestRender();
  },
  rotateYaw(deltaDeg) {
    if (state.perspectiveMode !== "ONE_POINT") state.yaw += deltaDeg;
    syncAllSliders();
    requestRender();
  },
  cycleShading() {
    state.shadingIndex = (state.shadingIndex + 1) % SHADING_MODES.length;
    applyShadingMode();
  },
  flipLight() {
    state.lightAzimuth = -state.lightAzimuth;
    syncAllSliders();
    requestRender();
  },
};
document.getElementById("pip-expand").onclick = () => toggleFloatingPip(false);
document.getElementById("pip-rot-left").onclick = () => { state.yaw -= 30; syncAllSliders(); requestRender(); };
document.getElementById("pip-rot-right").onclick = () => { state.yaw += 30; syncAllSliders(); requestRender(); };
document.getElementById("pip-shade").onclick = () => {
  state.shadingIndex = (state.shadingIndex + 1) % SHADING_MODES.length;
  applyShadingMode();
};
document.getElementById("pip-light").onclick = () => { state.lightAzimuth = -state.lightAzimuth; syncAllSliders(); requestRender(); };

document.getElementById("btn-zen").onclick = () => {
  document.getElementById("top-bar").classList.add("hidden");
  document.getElementById("perspective-bar").classList.add("hidden");
  document.getElementById("inspector").classList.add("hidden");
  document.getElementById("btn-exit-zen").classList.remove("hidden");
};
document.getElementById("btn-exit-zen").onclick = () => {
  document.getElementById("top-bar").classList.remove("hidden");
  document.getElementById("perspective-bar").classList.remove("hidden");
  document.getElementById("inspector").classList.remove("hidden");
  document.getElementById("btn-exit-zen").classList.add("hidden");
};
document.getElementById("btn-toggle-drawer").onclick = () => {
  document.getElementById("inspector").classList.toggle("collapsed");
};

document.querySelectorAll("#perspective-bar .seg-btn").forEach((b) => {
  b.onclick = () => setPerspectiveMode(b.dataset.persp, true);
});

document.querySelectorAll(".tab-btn").forEach((btn) => {
  btn.onclick = () => {
    document.querySelectorAll(".tab-btn").forEach((x) => x.classList.remove("active"));
    document.querySelectorAll(".tab-panel").forEach((p) => p.classList.remove("active"));
    btn.classList.add("active");
    document.getElementById(`tab-${btn.dataset.tab}`).classList.add("active");
  };
});

const viewportFrame = document.getElementById("viewport-frame");
const dropOverlay = document.getElementById("drop-overlay");
viewportFrame.addEventListener("dragover", (e) => {
  e.preventDefault();
  dropOverlay.classList.remove("hidden");
});
viewportFrame.addEventListener("dragleave", () => dropOverlay.classList.add("hidden"));
viewportFrame.addEventListener("drop", (e) => {
  e.preventDefault();
  dropOverlay.classList.add("hidden");
  const file = e.dataTransfer?.files?.[0];
  if (file) loadCustomFile(file);
});

let dragging = false;
let draggingLightOrb = false;
let panMode = false;
let lastX = 0, lastY = 0;
const activePointers = new Map();
let lastPinchDist = 0;
let lastPinchMidX = 0, lastPinchMidY = 0;

function hitTestLightOrb(clientX, clientY) {
  if (!state.showLightGizmo || state.pipFloating) return false;
  const rect = glCanvas.getBoundingClientRect();
  const ndc = new THREE.Vector2(
    ((clientX - rect.left) / rect.width) * 2 - 1,
    -((clientY - rect.top) / rect.height) * 2 + 1
  );
  raycaster.setFromCamera(ndc, currentActiveCam);
  return raycaster.intersectObject(sunHitSphere, false).length > 0;
}

viewportFrame.addEventListener("contextmenu", (e) => e.preventDefault());
viewportFrame.addEventListener("pointerdown", (e) => {
  if (e.target.closest("button, input, aside, header, #perspective-bar, #pip-controls")) return;
  activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  viewportFrame.setPointerCapture(e.pointerId);

  if (activePointers.size === 2) {
    const [p1, p2] = [...activePointers.values()];
    lastPinchDist = Math.hypot(p2.x - p1.x, p2.y - p1.y);
    lastPinchMidX = (p1.x + p2.x) * 0.5;
    lastPinchMidY = (p1.y + p2.y) * 0.5;
    dragging = false;
    draggingLightOrb = false;
    return;
  }

  dragging = true;
  draggingLightOrb = hitTestLightOrb(e.clientX, e.clientY);
  panMode = !draggingLightOrb && (e.button === 2 || e.shiftKey);
  lastX = e.clientX;
  lastY = e.clientY;
});

viewportFrame.addEventListener("pointermove", (e) => {
  if (activePointers.has(e.pointerId)) {
    activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  }

  // Smooth 2-finger pinch zoom & pan on Android tablets
  if (activePointers.size === 2) {
    const [p1, p2] = [...activePointers.values()];
    const dist = Math.hypot(p2.x - p1.x, p2.y - p1.y);
    const midX = (p1.x + p2.x) * 0.5;
    const midY = (p1.y + p2.y) * 0.5;
    if (lastPinchDist > 5 && dist > 5) {
      state.distance = Math.max(0.45, Math.min(9.0, state.distance * (lastPinchDist / dist)));
    }
    const f = state.distance * 0.0018;
    state.panX -= (midX - lastPinchMidX) * f;
    state.panY += (midY - lastPinchMidY) * f;
    lastPinchDist = dist;
    lastPinchMidX = midX;
    lastPinchMidY = midY;
    requestRender();
    return;
  }

  if (!dragging) {
    if (!e.target.closest("button, input, aside, header")) {
      viewportFrame.style.cursor = hitTestLightOrb(e.clientX, e.clientY) ? "grab" : "";
    }
    return;
  }
  const dx = e.clientX - lastX;
  const dy = e.clientY - lastY;
  lastX = e.clientX;
  lastY = e.clientY;

  if (state.pipFloating) {
    const r = viewportFrame.getBoundingClientRect();
    viewportFrame.style.right = "auto";
    viewportFrame.style.bottom = "auto";
    viewportFrame.style.left = `${Math.max(8, Math.min(window.innerWidth - r.width - 8, r.left + dx))}px`;
    viewportFrame.style.top = `${Math.max(50, Math.min(window.innerHeight - r.height - 8, r.top + dy))}px`;
    return;
  }

  if (panMode) {
    const f = state.distance * 0.0018;
    state.panX -= dx * f;
    state.panY += dy * f;
  } else if (state.lightDragMode || draggingLightOrb) {
    state.lightAzimuth = ((state.lightAzimuth + dx * 0.55 + 540) % 360) - 180;
    state.lightElevation = Math.max(-65, Math.min(85, state.lightElevation - dy * 0.45));
  } else {
    if (state.perspectiveMode !== "ONE_POINT") state.yaw += dx * 0.45;
    if (state.perspectiveMode !== "ONE_POINT" && state.perspectiveMode !== "TWO_POINT") {
      state.pitch = Math.max(-75, Math.min(75, state.pitch - dy * 0.38));
    }
  }
  syncAllSliders();
  requestRender();
});

function releasePointer(e) {
  activePointers.delete(e.pointerId);
  if (activePointers.size < 2) lastPinchDist = 0;
  if (activePointers.size === 0) {
    dragging = false;
    draggingLightOrb = false;
  }
}
viewportFrame.addEventListener("pointerup", releasePointer);
viewportFrame.addEventListener("pointercancel", releasePointer);

viewportFrame.addEventListener("wheel", (e) => {
  if (e.target.closest("aside")) return;
  e.preventDefault();
  state.distance = Math.max(0.45, Math.min(9.0, state.distance * (1 + e.deltaY * 0.001)));
  requestRender();
}, { passive: false });

window.addEventListener("resize", () => requestRender());

// Boot studio with real sculpted Male Bust + visible 3D Key Light Orb
buildInspectorUI();
loadLibraryModel("bust_male");
