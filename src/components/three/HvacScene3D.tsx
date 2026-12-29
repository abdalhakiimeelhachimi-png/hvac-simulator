import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { MissionStep, RefrigerantType, ToolId, UnitPartId } from '../../types/game';
import {
  createBrushedSteelTexture,
  createConcreteTexture,
  createCondenserFinTexture,
  createContactShadowTexture,
  createFilterMeshTexture,
  createIndoorDisplayTexture,
  createPcbTexture,
  createSpecLabelTexture,
} from './textures';

export interface HvacScene3DProps {
  viewMode: 'outdoor' | 'indoor' | 'fridge' | 'coldroom' | 'car';
  powerOn: boolean;
  coverOpen: boolean;
  filtersClean: boolean;
  isCooling: boolean;
  showFlame: boolean;
  showHoses: boolean;
  showLeakSpark: boolean;
  displayTempC: number;
  refrigerant: RefrigerantType;
  selectedTool: ToolId;
  activeStep: MissionStep | null;
  cameraPresetKey?: string;
  onPartClick: (part: UnitPartId) => void;
}

const CAMERA_PRESETS: Record<string, { pos: [number, number, number]; target: [number, number, number] }> = {
  outdoor_front: { pos: [0.6, 1.55, 4.15], target: [0.0, 1.0, 0.0] },
  outdoor_open: { pos: [1.55, 1.45, 3.35], target: [0.35, 1.02, 0.0] },
  outdoor_side: { pos: [3.2, 1.45, 2.3], target: [0.75, 0.95, 0.0] },
  indoor_front: { pos: [0.2, 1.65, 3.8], target: [0.0, 1.45, 0.0] },
  indoor_open: { pos: [0.95, 1.85, 3.1], target: [0.0, 1.45, 0.1] },
  fridge_rear: { pos: [1.45, 1.65, -3.5], target: [0.0, 1.15, 0.0] },
  coldroom: { pos: [2.2, 1.8, 3.8], target: [0.0, 1.45, 0.0] },
  car_bay: { pos: [1.6, 2.35, 3.3], target: [0.0, 0.85, 0.0] },
};

const _vec3 = new THREE.Vector3();
const _targetVec = new THREE.Vector3();

function detectSoftwareGl(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export function HvacScene3D(props: HvacScene3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const stateRef = useRef(props);
  stateRef.current = props;

  const camGoalRef = useRef<{ pos: THREE.Vector3; target: THREE.Vector3 } | null>(null);
  const lastPresetRef = useRef<string | undefined>(undefined);

  // Trigger smooth camera preset move when cameraPresetKey or activeStep.cameraFocus changes
  useEffect(() => {
    const key = props.cameraPresetKey || props.activeStep?.cameraFocus || (
      props.viewMode === 'indoor' ? 'indoor_front' :
      props.viewMode === 'fridge' ? 'fridge_rear' :
      props.viewMode === 'coldroom' ? 'coldroom' :
      props.viewMode === 'car' ? 'car_bay' :
      props.coverOpen ? 'outdoor_open' : 'outdoor_front'
    );
    if (key !== lastPresetRef.current && CAMERA_PRESETS[key]) {
      lastPresetRef.current = key;
      const preset = CAMERA_PRESETS[key];
      camGoalRef.current = {
        pos: new THREE.Vector3(...preset.pos),
        target: new THREE.Vector3(...preset.target),
      };
    }
  }, [props.cameraPresetKey, props.activeStep?.cameraFocus, props.viewMode, props.coverOpen]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
      alpha: false,
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(container.clientWidth || 360, container.clientHeight || 480);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.touchAction = 'none';
    container.appendChild(renderer.domElement);

    const maxAniso = renderer.capabilities.getMaxAnisotropy?.() || 4;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x051129);
    scene.fog = new THREE.FogExp2(0x051129, 0.045);

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(
      42,
      (container.clientWidth || 360) / (container.clientHeight || 480),
      0.1,
      60
    );
    camera.position.set(0.6, 1.55, 4.15);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.minDistance = 1.85;
    controls.maxDistance = 6.8;
    controls.minPolarAngle = 0.25;
    controls.maxPolarAngle = Math.PI / 2 - 0.04;
    controls.target.set(0, 1.0, 0);
    controls.update();

    const cancelGoal = () => {
      camGoalRef.current = null;
    };
    controls.addEventListener('start', cancelGoal);

    // Three-point studio lighting + cool sky/ground fill
    const hemi = new THREE.HemisphereLight(0xa5d8ff, 0x0d1b36, 0.9);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff4e0, 2.2);
    keyLight.position.set(4.5, 6.2, 5.0);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 20;
      const d = 4.2;
      keyLight.shadow.camera.left = -d;
      keyLight.shadow.camera.right = d;
      keyLight.shadow.camera.top = d;
      keyLight.shadow.camera.bottom = -d;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.3);
    rimLight.position.set(-4.5, 3.0, -4.0);
    scene.add(rimLight);

    const warmAccent = new THREE.PointLight(0xfb923c, 0.85, 8);
    warmAccent.position.set(2.4, 0.9, 1.4);
    scene.add(warmAccent);

    // Floor & subtle radial contact shadow
    const floorGeo = new THREE.CircleGeometry(14, 48);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x081633,
      roughness: 0.78,
      metalness: 0.18,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(4.8, 3.4),
      new THREE.MeshBasicMaterial({
        map: createContactShadowTexture(),
        transparent: true,
        depthWrite: false,
        opacity: 0.65,
      })
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = 0.01;
    scene.add(shadowPlane);

    // Shared realistic PBR materials
    const steelTex = createBrushedSteelTexture(maxAniso);
    const specTex = createSpecLabelTexture(stateRef.current.refrigerant, maxAniso);
    const pcbTex = createPcbTexture(maxAniso);
    const finTex = createCondenserFinTexture(maxAniso);
    const concreteTex = createConcreteTexture(maxAniso);
    let currentFilterClean = stateRef.current.filtersClean;
    const filterTexDirty = createFilterMeshTexture(true, maxAniso);
    const filterTexClean = createFilterMeshTexture(false, maxAniso);
    let lastDisplayTemp = -999;
    let lastDisplayPower = !stateRef.current.powerOn;

    const steelMat = new THREE.MeshStandardMaterial({
      map: steelTex,
      color: 0xdce3ec,
      roughness: 0.36,
      metalness: 0.58,
    });
    const darkMetalMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.42,
      metalness: 0.72,
    });
    const copperMat = new THREE.MeshStandardMaterial({
      color: 0xd97736,
      roughness: 0.22,
      metalness: 0.94,
    });
    const brassMat = new THREE.MeshStandardMaterial({
      color: 0xd4a438,
      roughness: 0.24,
      metalness: 0.92,
    });
    const foamMat = new THREE.MeshStandardMaterial({
      color: 0x15181e,
      roughness: 0.94,
      metalness: 0.04,
    });
    const compressorBlackMat = new THREE.MeshPhysicalMaterial({
      color: 0x101319,
      roughness: 0.26,
      metalness: 0.65,
      clearcoat: 0.6,
      clearcoatRoughness: 0.2,
    });
    const capSilverMat = new THREE.MeshStandardMaterial({
      color: 0xd5dce6,
      roughness: 0.2,
      metalness: 0.92,
    });
    const whitePlasticMat = new THREE.MeshPhysicalMaterial({
      color: 0xf1f5f9,
      roughness: 0.26,
      metalness: 0.05,
      clearcoat: 0.45,
      clearcoatRoughness: 0.22,
    });

    const clickableMap = new Map<THREE.Object3D, UnitPartId>();
    const highlightMeshes = new Map<UnitPartId, THREE.Object3D>();
    const tagClickable = (obj: THREE.Object3D, part: UnitPartId) => {
      obj.traverse((c) => {
        clickableMap.set(c, part);
      });
      if (!highlightMeshes.has(part)) highlightMeshes.set(part, obj);
    };

    // Pulsing target indicator ring (single clean geometric halo, no cluttered DOM dots)
    const targetRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.19, 0.018, 12, 36),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.9 })
    );
    targetRing.visible = false;
    scene.add(targetRing);

    // =====================================================================
    // 1. REALISTIC OUTDOOR AC UNIT (faithful to attached reference image)
    // =====================================================================
    const outdoorGroup = new THREE.Group();
    scene.add(outdoorGroup);

    // Concrete mounting base pad
    const basePad = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 0.22, 1.45),
      new THREE.MeshStandardMaterial({ map: concreteTex, roughness: 0.88, metalness: 0.05 })
    );
    basePad.position.set(0.08, 0.11, 0);
    basePad.receiveShadow = true;
    basePad.castShadow = true;
    outdoorGroup.add(basePad);

    // Mounting feet brackets (left & right)
    const footGeo = new THREE.BoxGeometry(0.16, 0.09, 1.05);
    [-0.82, 0.82].forEach((x) => {
      const foot = new THREE.Mesh(footGeo, darkMetalMat);
      foot.position.set(x, 0.265, 0);
      foot.castShadow = true;
      outdoorGroup.add(foot);
      const rubberPad = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.028, 0.22), foamMat);
      rubberPad.position.set(x, 0.23, 0.42);
      outdoorGroup.add(rubberPad);
      const rubberBack = rubberPad.clone();
      rubberBack.position.z = -0.42;
      outdoorGroup.add(rubberBack);
    });

    // Inner chassis shell (top, bottom, back, left wall, center divider)
    const chassisBack = new THREE.Mesh(new THREE.BoxGeometry(2.15, 1.48, 0.06), steelMat);
    chassisBack.position.set(0, 1.05, -0.46);
    chassisBack.castShadow = true;
    chassisBack.receiveShadow = true;
    outdoorGroup.add(chassisBack);

    const chassisBottom = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.06, 0.96), steelMat);
    chassisBottom.position.set(0, 0.34, 0);
    chassisBottom.receiveShadow = true;
    outdoorGroup.add(chassisBottom);

    const chassisTop = new THREE.Mesh(new THREE.BoxGeometry(2.18, 0.07, 1.0), steelMat);
    chassisTop.position.set(0, 1.80, 0);
    chassisTop.castShadow = true;
    outdoorGroup.add(chassisTop);

    const chassisLeft = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.48, 0.94), steelMat);
    chassisLeft.position.set(-1.05, 1.05, 0);
    chassisLeft.castShadow = true;
    outdoorGroup.add(chassisLeft);

    const dividerWall = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.4, 0.72), darkMetalMat);
    dividerWall.position.set(0.28, 1.05, -0.06);
    outdoorGroup.add(dividerWall);

    // Rear Condenser with aluminum fins & copper U-bends
    const condenserGroup = new THREE.Group();
    const condenserCore = new THREE.Mesh(
      new THREE.BoxGeometry(1.3, 1.32, 0.14),
      new THREE.MeshStandardMaterial({ map: finTex, roughness: 0.45, metalness: 0.72 })
    );
    condenserCore.position.set(-0.38, 1.05, -0.34);
    condenserGroup.add(condenserCore);
    for (let i = 0; i < 6; i++) {
      const uBend = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.016, 10, 18, Math.PI), copperMat);
      uBend.position.set(0.24, 0.55 + i * 0.19, -0.34);
      uBend.rotation.z = -Math.PI / 2;
      condenserGroup.add(uBend);
    }
    outdoorGroup.add(condenserGroup);
    tagClickable(condenserGroup, 'condenser');

    // Interior: Rotary Compressor (black glossy dome + accumulator + rubber mounts)
    const compGroup = new THREE.Group();
    compGroup.position.set(0.64, 0.37, -0.04);
    const compPts = [
      new THREE.Vector2(0.001, 0),
      new THREE.Vector2(0.18, 0),
      new THREE.Vector2(0.19, 0.04),
      new THREE.Vector2(0.19, 0.54),
      new THREE.Vector2(0.17, 0.65),
      new THREE.Vector2(0.1, 0.71),
      new THREE.Vector2(0.001, 0.72),
    ];
    const compBody = new THREE.Mesh(new THREE.LatheGeometry(compPts, 28), compressorBlackMat);
    compBody.castShadow = true;
    compGroup.add(compBody);
    const accum = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.38, 18), compressorBlackMat);
    accum.position.set(-0.18, 0.28, 0.12);
    compGroup.add(accum);
    const compCap = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.04, 16), brassMat);
    compCap.position.set(0.0, 0.72, 0.02);
    compGroup.add(compCap);
    // Connecting copper loop from accumulator to compressor
    const accTube = new THREE.Mesh(
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(-0.18, 0.45, 0.12),
          new THREE.Vector3(-0.18, 0.62, 0.12),
          new THREE.Vector3(-0.08, 0.68, 0.04),
        ]),
        20,
        0.018,
        10,
        false
      ),
      copperMat
    );
    compGroup.add(accTube);
    outdoorGroup.add(compGroup);
    tagClickable(compGroup, 'compressor');

    // Interior: Cylindrical silver run capacitor with brass terminals
    const capGroup = new THREE.Group();
    capGroup.position.set(0.86, 1.04, 0.2);
    const capCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.28, 22), capSilverMat);
    capCyl.castShadow = true;
    capGroup.add(capCyl);
    const capStrap = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.008, 8, 22), darkMetalMat);
    capGroup.add(capStrap);
    [-0.03, 0.03].forEach((ox) => {
      const term = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.045, 0.015), brassMat);
      term.position.set(ox, 0.16, 0);
      capGroup.add(term);
    });
    outdoorGroup.add(capGroup);
    tagClickable(capGroup, 'capacitor');

    // Interior: Green PCB Electronic Board
    const pcbGroup = new THREE.Group();
    pcbGroup.position.set(0.62, 1.44, 0.06);
    const pcbBacking = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.42, 0.04), darkMetalMat);
    pcbGroup.add(pcbBacking);
    const pcbBoard = new THREE.Mesh(
      new THREE.BoxGeometry(0.50, 0.36, 0.025),
      new THREE.MeshStandardMaterial({ map: pcbTex, roughness: 0.4, metalness: 0.15 })
    );
    pcbBoard.position.z = 0.025;
    pcbGroup.add(pcbBoard);
    outdoorGroup.add(pcbGroup);
    tagClickable(pcbGroup, 'pcb');

    // Interior: Colored Wiring Harness (red, blue, black, yellow-green)
    const wireColors = [0xef4444, 0x3b82f6, 0x111827, 0xeab308];
    wireColors.forEach((col, i) => {
      const xOff = 0.46 + i * 0.08;
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(xOff, 1.28, 0.10),
        new THREE.Vector3(xOff + (i % 2 ? 0.08 : -0.06), 1.05, 0.19),
        new THREE.Vector3(0.68 + (i - 1.5) * 0.05, 0.92, 0.12),
        new THREE.Vector3(0.64, 0.78, 0.04),
      ]);
      const wire = new THREE.Mesh(
        new THREE.TubeGeometry(curve, 18, 0.011, 8, false),
        new THREE.MeshStandardMaterial({ color: col, roughness: 0.55, metalness: 0.05 })
      );
      outdoorGroup.add(wire);
    });

    // Fan Assembly behind round metal grille (front-left)
    const fanGroup = new THREE.Group();
    fanGroup.position.set(-0.38, 1.05, 0.25);
    const fanHub = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.09, 20), darkMetalMat);
    fanHub.rotation.x = Math.PI / 2;
    fanGroup.add(fanHub);
    for (let i = 0; i < 3; i++) {
      const bladeShape = new THREE.Shape();
      bladeShape.moveTo(0, 0.12);
      bladeShape.quadraticCurveTo(0.28, 0.26, 0.22, 0.54);
      bladeShape.quadraticCurveTo(0.0, 0.58, -0.14, 0.45);
      bladeShape.quadraticCurveTo(-0.12, 0.22, 0, 0.12);
      const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, { depth: 0.018, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 2 });
      const blade = new THREE.Mesh(bladeGeo, new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.38, metalness: 0.3 }));
      blade.rotation.z = (i * Math.PI * 2) / 3;
      blade.rotation.y = 0.28;
      fanGroup.add(blade);
    }
    outdoorGroup.add(fanGroup);

    // Front-left stationary shroud with circular fan cutout + round metal grille
    const frontLeftShape = new THREE.Shape();
    frontLeftShape.moveTo(-1.05, 0.35);
    frontLeftShape.lineTo(0.32, 0.35);
    frontLeftShape.lineTo(0.32, 1.78);
    frontLeftShape.lineTo(-1.05, 1.78);
    frontLeftShape.closePath();
    const fanHole = new THREE.Path();
    fanHole.absarc(-0.38, 1.05, 0.58, 0, Math.PI * 2, true);
    frontLeftShape.holes.push(fanHole);
    const frontLeftMesh = new THREE.Mesh(
      new THREE.ExtrudeGeometry(frontLeftShape, { depth: 0.04, bevelEnabled: true, bevelSize: 0.01, bevelThickness: 0.01, bevelSegments: 2 }),
      steelMat
    );
    frontLeftMesh.position.z = 0.45;
    frontLeftMesh.castShadow = true;
    frontLeftMesh.receiveShadow = true;
    outdoorGroup.add(frontLeftMesh);

    const grilleGroup = new THREE.Group();
    grilleGroup.position.set(-0.38, 1.05, 0.51);
    for (let r = 0.15; r <= 0.59; r += 0.088) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.009, 8, 42), darkMetalMat);
      grilleGroup.add(ring);
    }
    for (let i = 0; i < 4; i++) {
      const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 1.2, 8), darkMetalMat);
      spoke.rotation.z = (i * Math.PI) / 4;
      grilleGroup.add(spoke);
    }
    const centerCap = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.03, 22), darkMetalMat);
    centerCap.rotation.x = Math.PI / 2;
    centerCap.position.z = 0.01;
    grilleGroup.add(centerCap);
    outdoorGroup.add(grilleGroup);
    tagClickable(grilleGroup, 'fan_grille');

    // Removable Front-Right + Side Service Cover (animates open smoothly!)
    const coverGroup = new THREE.Group();
    const frontRightPanel = new THREE.Mesh(new THREE.BoxGeometry(0.76, 1.44, 0.045), steelMat);
    frontRightPanel.position.set(0.69, 1.06, 0.47);
    frontRightPanel.castShadow = true;
    frontRightPanel.receiveShadow = true;
    coverGroup.add(frontRightPanel);

    const sideRightPanel = new THREE.Mesh(new THREE.BoxGeometry(0.045, 1.44, 0.94), steelMat);
    sideRightPanel.position.set(1.06, 1.06, 0.0);
    sideRightPanel.castShadow = true;
    coverGroup.add(sideRightPanel);

    // Ventilation louver slots on front cover
    for (let i = 0; i < 5; i++) {
      const slot = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.035, 0.025), darkMetalMat);
      slot.position.set(0.68, 0.72 + i * 0.095, 0.495);
      coverGroup.add(slot);
    }

    // Spec nameplate label on side
    const labelPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(0.46, 0.24),
      new THREE.MeshStandardMaterial({ map: specTex, roughness: 0.45, polygonOffset: true, polygonOffsetFactor: -1 })
    );
    labelPlane.position.set(1.09, 1.46, -0.08);
    labelPlane.rotation.y = Math.PI / 2;
    coverGroup.add(labelPlane);

    // Instanced screws around cabinet edge
    const screwGeo = new THREE.CylinderGeometry(0.018, 0.018, 0.018, 8);
    const screwCoords: Array<[number, number, number]> = [
      [0.37, 0.44, 0.498], [0.99, 0.44, 0.498],
      [0.37, 1.70, 0.498], [0.99, 1.70, 0.498],
      [0.37, 1.06, 0.498], [0.99, 1.06, 0.498],
    ];
    const screwsInst = new THREE.InstancedMesh(screwGeo, brassMat, screwCoords.length);
    const dummy = new THREE.Object3D();
    screwCoords.forEach(([x, y, z], i) => {
      dummy.position.set(x, y, z);
      dummy.rotation.set(Math.PI / 2, 0, 0);
      dummy.updateMatrix();
      screwsInst.setMatrixAt(i, dummy.matrix);
    });
    screwsInst.computeBoundingSphere();
    coverGroup.add(screwsInst);
    outdoorGroup.add(coverGroup);
    tagClickable(coverGroup, 'cover');

    // Brass Service Valves (side mounted) + Blue & Red Caps
    const valveGroup = new THREE.Group();
    valveGroup.position.set(1.12, 0.66, 0.24);
    const valvePlate = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.34, 0.32), darkMetalMat);
    valveGroup.add(valvePlate);

    const lowValve = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.14, 16), brassMat);
    lowValve.rotation.z = Math.PI / 2;
    lowValve.position.set(0.11, -0.07, 0.06);
    valveGroup.add(lowValve);
    const blueCap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.036, 0.036, 0.04, 14),
      new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.35 })
    );
    blueCap.rotation.z = Math.PI / 2;
    blueCap.position.set(0.18, -0.07, 0.06);
    valveGroup.add(blueCap);

    const highValve = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.14, 16), brassMat);
    highValve.rotation.z = Math.PI / 2;
    highValve.position.set(0.11, 0.08, -0.04);
    valveGroup.add(highValve);
    const redCap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.03, 0.03, 0.04, 14),
      new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35 })
    );
    redCap.rotation.z = Math.PI / 2;
    redCap.position.set(0.18, 0.08, -0.04);
    valveGroup.add(redCap);
    outdoorGroup.add(valveGroup);
    tagClickable(valveGroup, 'service_valve');

    // Real Copper Pipes with Black Foam Insulation & Brass Flare Nuts
    const pipeGroup = new THREE.Group();
    const suctionCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(1.22, 0.59, 0.30),
      new THREE.Vector3(1.52, 0.58, 0.30),
      new THREE.Vector3(1.62, 0.85, 0.18),
      new THREE.Vector3(1.62, 1.38, -0.25),
      new THREE.Vector3(1.42, 1.72, -0.45),
    ]);
    const suctionCopper = new THREE.Mesh(new THREE.TubeGeometry(suctionCurve, 32, 0.032, 12, false), copperMat);
    suctionCopper.castShadow = true;
    pipeGroup.add(suctionCopper);

    // Black foam insulation jacket around middle section of suction line
    const insulCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(1.61, 0.90, 0.12),
      new THREE.Vector3(1.62, 1.35, -0.22),
      new THREE.Vector3(1.48, 1.65, -0.40),
    ]);
    pipeGroup.add(new THREE.Mesh(new THREE.TubeGeometry(insulCurve, 22, 0.048, 12, false), foamMat));

    const liquidCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(1.22, 0.74, 0.20),
      new THREE.Vector3(1.46, 0.74, 0.20),
      new THREE.Vector3(1.54, 1.05, 0.05),
      new THREE.Vector3(1.54, 1.55, -0.35),
    ]);
    pipeGroup.add(new THREE.Mesh(new THREE.TubeGeometry(liquidCurve, 28, 0.022, 12, false), copperMat));

    // Brass flare nuts at joint
    const flareNut1 = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.055, 6), brassMat);
    flareNut1.rotation.z = Math.PI / 2;
    flareNut1.position.set(1.26, 0.59, 0.30);
    pipeGroup.add(flareNut1);
    const flareNut2 = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.05, 6), brassMat);
    flareNut2.rotation.z = Math.PI / 2;
    flareNut2.position.set(1.26, 0.74, 0.20);
    pipeGroup.add(flareNut2);
    outdoorGroup.add(pipeGroup);
    tagClickable(pipeGroup, 'pipe_joint');

    // Connected Manifold Hoses (blue/red/yellow) shown during vacuum/charging/manifold
    const hosesGroup = new THREE.Group();
    const hoseBlue = new THREE.Mesh(
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(1.28, 0.59, 0.34),
          new THREE.Vector3(1.65, 0.35, 0.72),
          new THREE.Vector3(1.25, 0.24, 0.96),
          new THREE.Vector3(1.05, 0.62, 1.02),
        ]),
        24,
        0.015,
        8,
        false
      ),
      new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.55 })
    );
    const hoseRed = new THREE.Mesh(
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(1.28, 0.74, 0.22),
          new THREE.Vector3(1.80, 0.45, 0.55),
          new THREE.Vector3(1.48, 0.25, 0.92),
          new THREE.Vector3(1.18, 0.62, 1.02),
        ]),
        24,
        0.015,
        8,
        false
      ),
      new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.55 })
    );
    const hoseYellow = new THREE.Mesh(
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(1.12, 0.62, 1.02),
          new THREE.Vector3(1.12, 0.20, 1.15),
          new THREE.Vector3(0.75, 0.14, 1.05),
        ]),
        20,
        0.015,
        8,
        false
      ),
      new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.55 })
    );
    const gaugeBody = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 0.07), brassMat);
    gaugeBody.position.set(1.12, 0.62, 1.02);
    const dialBlue = new THREE.Mesh(
      new THREE.CylinderGeometry(0.068, 0.068, 0.03, 20),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.25 })
    );
    dialBlue.rotation.x = Math.PI / 2;
    dialBlue.position.set(1.04, 0.72, 1.02);
    const dialRed = new THREE.Mesh(
      new THREE.CylinderGeometry(0.068, 0.068, 0.03, 20),
      new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.25 })
    );
    dialRed.rotation.x = Math.PI / 2;
    dialRed.position.set(1.20, 0.72, 1.02);
    hosesGroup.add(hoseBlue, hoseRed, hoseYellow, gaugeBody, dialBlue, dialRed);
    hosesGroup.visible = false;
    outdoorGroup.add(hosesGroup);

    // Electrical Power Breaker Box (clickable on side wall)
    const breakerGroup = new THREE.Group();
    breakerGroup.position.set(1.52, 1.32, 0.28);
    const brkBox = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.34, 0.18), darkMetalMat);
    breakerGroup.add(brkBox);
    const brkLeverMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x16a34a, emissiveIntensity: 0.5 });
    const brkLever = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.11, 0.06), brkLeverMat);
    brkLever.position.set(0.11, 0.03, 0);
    breakerGroup.add(brkLever);
    outdoorGroup.add(breakerGroup);
    tagClickable(breakerGroup, 'breaker');

    // Torch Flame Effect on Copper Joint
    const flameGroup = new THREE.Group();
    flameGroup.position.set(1.52, 0.62, 0.32);
    const flameOuter = new THREE.Mesh(
      new THREE.ConeGeometry(0.08, 0.28, 12),
      new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.85 })
    );
    flameOuter.rotation.z = Math.PI / 2;
    const flameInner = new THREE.Mesh(
      new THREE.ConeGeometry(0.042, 0.16, 12),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.95 })
    );
    flameInner.rotation.z = Math.PI / 2;
    flameGroup.add(flameOuter, flameInner);
    flameGroup.visible = false;
    outdoorGroup.add(flameGroup);

    // Leak spark/glow marker
    const leakOrb = new THREE.Mesh(
      new THREE.SphereGeometry(0.075, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.8 })
    );
    leakOrb.position.set(1.42, 0.62, 0.32);
    leakOrb.visible = false;
    outdoorGroup.add(leakOrb);

    // Cold Airflow Stream Particles
    const particleCount = 65;
    const pPositions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      pPositions[i * 3] = -0.38 + (Math.random() - 0.5) * 0.9;
      pPositions[i * 3 + 1] = 1.05 + (Math.random() - 0.5) * 0.85;
      pPositions[i * 3 + 2] = 0.55 + Math.random() * 1.9;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
    const airflowPoints = new THREE.Points(
      pGeo,
      new THREE.PointsMaterial({ color: 0x38bdf8, size: 0.065, transparent: true, opacity: 0.72, depthWrite: false })
    );
    outdoorGroup.add(airflowPoints);

    // =====================================================================
    // 2. REALISTIC INDOOR SPLIT AC UNIT (filters, louver, LED display)
    // =====================================================================
    const indoorGroup = new THREE.Group();
    indoorGroup.position.set(0, 1.35, 0);
    scene.add(indoorGroup);

    const wallBack = new THREE.Mesh(
      new THREE.BoxGeometry(4.2, 2.8, 0.16),
      new THREE.MeshStandardMaterial({ color: 0x0f1f40, roughness: 0.86, metalness: 0.05 })
    );
    wallBack.position.set(0, 0.1, -0.45);
    indoorGroup.add(wallBack);

    const indoorBody = new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.68, 0.56), whitePlasticMat);
    indoorBody.position.set(0, 0.25, -0.05);
    indoorBody.castShadow = true;
    indoorGroup.add(indoorBody);
    tagClickable(indoorBody, 'indoor_panel');

    // Evaporator blue/copper fins behind panel
    const indoorEvap = new THREE.Mesh(
      new THREE.BoxGeometry(2.15, 0.38, 0.12),
      new THREE.MeshStandardMaterial({ map: finTex, color: 0x7dd3fc, roughness: 0.35, metalness: 0.75 })
    );
    indoorEvap.position.set(0, 0.26, 0.19);
    indoorGroup.add(indoorEvap);
    tagClickable(indoorEvap, 'indoor_evap');

    // Removable Mesh Filters
    const filterMat = new THREE.MeshStandardMaterial({
      map: stateRef.current.filtersClean ? filterTexClean : filterTexDirty,
      roughness: 0.8,
      metalness: 0.1,
    });
    const filterMesh = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.36, 0.03), filterMat);
    filterMesh.position.set(0, 0.28, 0.265);
    indoorGroup.add(filterMesh);
    tagClickable(filterMesh, 'indoor_filter');

    // Hinged Front Cover Panel
    const indoorPanelPivot = new THREE.Group();
    indoorPanelPivot.position.set(0, 0.58, 0.24);
    const indoorFront = new THREE.Mesh(new THREE.BoxGeometry(2.42, 0.58, 0.06), whitePlasticMat);
    indoorFront.position.set(0, -0.29, 0.02);
    indoorPanelPivot.add(indoorFront);
    const displayPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(0.46, 0.17),
      new THREE.MeshBasicMaterial({ map: createIndoorDisplayTexture(24, true, maxAniso) })
    );
    displayPlane.position.set(0.72, -0.24, 0.056);
    indoorPanelPivot.add(displayPlane);
    indoorGroup.add(indoorPanelPivot);
    tagClickable(indoorPanelPivot, 'indoor_panel');

    // Moving Air Louver
    const louver = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.09, 0.025), whitePlasticMat);
    louver.position.set(0, -0.06, 0.24);
    indoorGroup.add(louver);

    // =====================================================================
    // 3. REFRIGERATOR 3D MODEL (rear condenser, compressor, frosted interior)
    // =====================================================================
    const fridgeGroup = new THREE.Group();
    scene.add(fridgeGroup);
    const fridgeBody = new THREE.Mesh(
      new THREE.BoxGeometry(1.18, 2.25, 0.96),
      new THREE.MeshStandardMaterial({ map: steelTex, color: 0xbec9d6, roughness: 0.3, metalness: 0.72 })
    );
    fridgeBody.position.set(0, 1.13, 0);
    fridgeBody.castShadow = true;
    fridgeGroup.add(fridgeBody);

    // Frosted glowing front interior face
    const fridgeGlow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.02, 2.02),
      new THREE.MeshStandardMaterial({ color: 0xbae6fd, emissive: 0x38bdf8, emissiveIntensity: 0.55, roughness: 0.3 })
    );
    fridgeGlow.position.set(0, 1.13, 0.49);
    fridgeGroup.add(fridgeGlow);

    // Rear condenser black wire grid + copper tubing
    const fCondGroup = new THREE.Group();
    for (let y = 0.58; y <= 2.05; y += 0.14) {
      const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.92, 10), copperMat);
      tube.rotation.z = Math.PI / 2;
      tube.position.set(0, y, -0.53);
      fCondGroup.add(tube);
    }
    fridgeGroup.add(fCondGroup);
    tagClickable(fCondGroup, 'fridge_condenser');

    // Rear bottom compressor
    const fComp = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.34, 22), compressorBlackMat);
    fComp.position.set(0, 0.25, -0.52);
    fridgeGroup.add(fComp);
    tagClickable(fComp, 'fridge_compressor');

    // =====================================================================
    // 4. COLD ROOM 3D MODEL (dual evaporator fans + control panel)
    // =====================================================================
    const coldRoomGroup = new THREE.Group();
    scene.add(coldRoomGroup);
    const crFloor = new THREE.Mesh(
      new THREE.BoxGeometry(3.8, 0.12, 3.0),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5, metalness: 0.4 })
    );
    crFloor.position.set(0, 0.06, 0);
    coldRoomGroup.add(crFloor);

    const crBack = new THREE.Mesh(
      new THREE.BoxGeometry(3.8, 2.7, 0.16),
      new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.4, metalness: 0.45 })
    );
    crBack.position.set(0, 1.4, -1.4);
    coldRoomGroup.add(crBack);

    const crEvapGroup = new THREE.Group();
    crEvapGroup.position.set(0, 2.25, -0.78);
    const crEvapHousing = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.58, 0.62), steelMat);
    crEvapGroup.add(crEvapHousing);
    const crFans: THREE.Group[] = [];
    [-0.5, 0.5].forEach((fx) => {
      const fRing = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.015, 8, 24), darkMetalMat);
      fRing.position.set(fx, 0, 0.32);
      crEvapGroup.add(fRing);
      const blades = new THREE.Group();
      blades.position.set(fx, 0, 0.30);
      for (let b = 0; b < 4; b++) {
        const bl = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.38, 0.01), darkMetalMat);
        bl.rotation.z = (b * Math.PI) / 2;
        blades.add(bl);
      }
      crEvapGroup.add(blades);
      crFans.push(blades);
    });
    coldRoomGroup.add(crEvapGroup);
    tagClickable(crEvapGroup, 'coldroom_evap');

    const crPanel = new THREE.Mesh(
      new THREE.BoxGeometry(0.38, 0.48, 0.12),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.3, emissive: 0x0284c7, emissiveIntensity: 0.35 })
    );
    crPanel.position.set(1.42, 1.45, -1.25);
    coldRoomGroup.add(crPanel);
    tagClickable(crPanel, 'coldroom_panel');

    // =====================================================================
    // 5. CAR AC ENGINE BAY MODEL
    // =====================================================================
    const carGroup = new THREE.Group();
    scene.add(carGroup);
    const engineBlock = new THREE.Mesh(
      new THREE.BoxGeometry(1.5, 0.95, 1.2),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55, metalness: 0.6 })
    );
    engineBlock.position.set(-0.25, 0.62, 0);
    carGroup.add(engineBlock);

    const carCompGroup = new THREE.Group();
    carCompGroup.position.set(0.75, 0.72, 0.15);
    const carComp = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.52, 24), capSilverMat);
    carComp.rotation.x = Math.PI / 2;
    carCompGroup.add(carComp);
    const pulley = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.08, 22), darkMetalMat);
    pulley.rotation.x = Math.PI / 2;
    pulley.position.z = 0.3;
    carCompGroup.add(pulley);
    carGroup.add(carCompGroup);
    tagClickable(carCompGroup, 'car_compressor');

    const carPortGroup = new THREE.Group();
    carPortGroup.position.set(0.88, 1.12, -0.15);
    const portL = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.18, 14), brassMat);
    const capL = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.06, 12), new THREE.MeshStandardMaterial({ color: 0x0284c7 }));
    capL.position.y = 0.11;
    carPortGroup.add(portL, capL);
    const carPipe = new THREE.Mesh(
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(-0.12, -0.35, 0.25),
          new THREE.Vector3(0.0, -0.1, 0.05),
          new THREE.Vector3(0.0, 0.05, 0.0),
        ]),
        16,
        0.025,
        10,
        false
      ),
      capSilverMat
    );
    carPortGroup.add(carPipe);
    carGroup.add(carPortGroup);
    tagClickable(carPortGroup, 'car_port');

    // Raycasting on tap/click (ignoring drag movements > 8px!)
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downX = 0;
    let downY = 0;
    const onPointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };
    const onPointerUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 10) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const activeRoot =
        stateRef.current.viewMode === 'indoor' ? indoorGroup :
        stateRef.current.viewMode === 'fridge' ? fridgeGroup :
        stateRef.current.viewMode === 'coldroom' ? coldRoomGroup :
        stateRef.current.viewMode === 'car' ? carGroup : outdoorGroup;
      const hits = raycaster.intersectObjects(activeRoot.children, true);
      for (const h of hits) {
        const part = clickableMap.get(h.object);
        if (part) {
          stateRef.current.onPartClick(part);
          return;
        }
      }
    };
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 360;
      const h = container.clientHeight || 480;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(container);

    // WebGL context safety
    const onContextLost = (e: Event) => {
      e.preventDefault();
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost, false);

    // Animation loop (software WebGL safe pacing via afterDraw)
    let frameId = 0;
    let disposed = false;
    const clock = new THREE.Clock();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const st = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (st === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 6);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 6);
    }

    const tick = () => {
      if (disposed) return;
      const dt = Math.min(clock.getDelta(), 0.08);
      const t = clock.elapsedTime;
      const s = stateRef.current;

      // Show only active mode root
      outdoorGroup.visible = s.viewMode === 'outdoor';
      indoorGroup.visible = s.viewMode === 'indoor';
      fridgeGroup.visible = s.viewMode === 'fridge';
      coldRoomGroup.visible = s.viewMode === 'coldroom';
      carGroup.visible = s.viewMode === 'car';

      // Move breaker box to current visible scene so player can always tap it
      if (s.viewMode === 'fridge') {
        fridgeGroup.add(breakerGroup);
        breakerGroup.position.set(1.05, 1.35, -0.35);
      } else if (s.viewMode === 'coldroom') {
        coldRoomGroup.add(breakerGroup);
        breakerGroup.position.set(-1.35, 1.45, -1.25);
      } else if (s.viewMode === 'car') {
        carGroup.add(breakerGroup);
        breakerGroup.position.set(-1.25, 0.95, 0.35);
      } else if (s.viewMode === 'indoor') {
        indoorGroup.add(breakerGroup);
        breakerGroup.position.set(-1.55, 0.25, -0.15);
      } else {
        outdoorGroup.add(breakerGroup);
        breakerGroup.position.set(1.52, 1.32, 0.28);
      }

      // Breaker lever color/rotation
      brkLeverMat.color.setHex(s.powerOn ? 0x22c55e : 0xef4444);
      brkLeverMat.emissive.setHex(s.powerOn ? 0x16a34a : 0x991b1b);
      brkLever.rotation.z = THREE.MathUtils.damp(brkLever.rotation.z, s.powerOn ? -0.35 : 0.35, 9, dt);

      // Smooth cover open/close animation
      const targetCoverX = s.coverOpen ? 1.55 : 0;
      const targetCoverRot = s.coverOpen ? -0.68 : 0;
      coverGroup.position.x = THREE.MathUtils.damp(coverGroup.position.x, targetCoverX, 6, dt);
      coverGroup.rotation.y = THREE.MathUtils.damp(coverGroup.rotation.y, targetCoverRot, 6, dt);

      // Fan & airflow animation
      if (s.powerOn && s.viewMode === 'outdoor') {
        fanGroup.rotation.z -= dt * (s.isCooling ? 12.5 : 5.5);
      }
      if (s.powerOn && s.viewMode === 'coldroom') {
        crFans.forEach((f) => {
          f.rotation.z -= dt * 10;
        });
      }
      if (s.powerOn && s.viewMode === 'car') {
        pulley.rotation.y += dt * 14;
      }

      // Cold airflow particles
      airflowPoints.visible = s.powerOn && s.isCooling && s.viewMode === 'outdoor';
      if (airflowPoints.visible) {
        const arr = pGeo.attributes.position.array as Float32Array;
        for (let i = 0; i < particleCount; i++) {
          arr[i * 3 + 2] += dt * 2.1;
          if (arr[i * 3 + 2] > 2.55) {
            arr[i * 3 + 2] = 0.52;
            arr[i * 3] = -0.38 + (Math.random() - 0.5) * 0.85;
            arr[i * 3 + 1] = 1.05 + (Math.random() - 0.5) * 0.85;
          }
        }
        pGeo.attributes.position.needsUpdate = true;
      }

      // Flame, hoses & leak effects
      flameGroup.visible = s.showFlame && s.viewMode === 'outdoor';
      if (flameGroup.visible) {
        const sc = 0.9 + Math.sin(t * 36) * 0.14;
        flameGroup.scale.set(sc, sc, sc);
      }
      hosesGroup.visible = s.showHoses && s.viewMode === 'outdoor';
      leakOrb.visible = s.showLeakSpark && s.viewMode === 'outdoor';
      if (leakOrb.visible) {
        leakOrb.scale.setScalar(0.85 + Math.sin(t * 10) * 0.25);
      }

      // Indoor unit animations (panel, filter dirt, louver, LED temp)
      indoorPanelPivot.rotation.x = THREE.MathUtils.damp(
        indoorPanelPivot.rotation.x,
        s.coverOpen || s.activeStep?.targetPart === 'indoor_filter' ? -1.15 : 0,
        6,
        dt
      );
      louver.rotation.x = s.powerOn ? 0.35 + Math.sin(t * 1.4) * 0.32 : 0.0;
      if (currentFilterClean !== s.filtersClean) {
        currentFilterClean = s.filtersClean;
        filterMat.map = s.filtersClean ? filterTexClean : filterTexDirty;
        filterMat.needsUpdate = true;
      }
      const roundedTemp = Math.round(s.displayTempC);
      if (lastDisplayTemp !== roundedTemp || lastDisplayPower !== s.powerOn) {
        lastDisplayTemp = roundedTemp;
        lastDisplayPower = s.powerOn;
        const mat = displayPlane.material as THREE.MeshBasicMaterial;
        mat.map?.dispose();
        mat.map = createIndoorDisplayTexture(roundedTemp, s.powerOn, maxAniso);
        mat.needsUpdate = true;
      }

      // Subtle glowing halo ring on current step's target part
      const targetPart = s.activeStep?.targetPart;
      if (targetPart && highlightMeshes.has(targetPart)) {
        const obj = highlightMeshes.get(targetPart)!;
        obj.getWorldPosition(_vec3);
        targetRing.visible = true;
        targetRing.position.copy(_vec3);
        if (targetPart === 'service_valve') targetRing.position.x += 0.14;
        if (targetPart === 'cover') targetRing.position.set(0.68, 1.05, 0.56);
        if (targetPart === 'breaker') targetRing.position.x += 0.08;
        targetRing.lookAt(camera.position);
        const pulse = 0.92 + Math.sin(t * 5.2) * 0.14;
        targetRing.scale.setScalar(pulse);
      } else {
        targetRing.visible = false;
      }

      // Smooth camera transition
      if (camGoalRef.current) {
        camera.position.lerp(camGoalRef.current.pos, 1 - Math.exp(-5.5 * dt));
        controls.target.lerp(camGoalRef.current.target, 1 - Math.exp(-5.5 * dt));
        _targetVec.copy(camGoalRef.current.pos);
        if (camera.position.distanceTo(_targetVec) < 0.03) {
          camGoalRef.current = null;
        }
      }

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      ro.disconnect();
      controls.removeEventListener('start', cancelGoal);
      controls.dispose();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return <div ref={mountRef} className="w-full h-full relative select-none" />;
}
