'use client';

import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { Pass } from 'three/examples/jsm/postprocessing/Pass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const COIN_COUNT = 22; // reduced for perf

// Two materials with the same signature render identically, so meshes using
// them can share one merged draw call.
const colorKey = (value: unknown) => (value instanceof THREE.Color ? value.getHexString() : '');
const materialKey = (material: THREE.Material) => {
  const props = material as unknown as {
    color?: unknown;
    emissive?: unknown;
    specular?: unknown;
    emissiveIntensity?: unknown;
    roughness?: unknown;
    metalness?: unknown;
    shininess?: unknown;
    envMap?: unknown;
  };
  const envMap = props.envMap;
  return [
    material.type,
    colorKey(props.color),
    colorKey(props.emissive),
    colorKey(props.specular),
    props.emissiveIntensity,
    props.roughness,
    props.metalness,
    props.shininess,
    material.side,
    material.opacity,
    envMap instanceof THREE.Texture ? envMap.uuid : '',
  ].join('|');
};

const isMesh = (object: THREE.Object3D): object is THREE.Mesh => object instanceof THREE.Mesh;
const materialsOf = (mesh: THREE.Mesh): THREE.Material[] =>
  Array.isArray(mesh.material) ? mesh.material : [mesh.material];
// Materials with a shader patch (onBeforeCompile replaced) are not merged.
const isPatchedMaterial = (material: THREE.Material) =>
  Object.prototype.hasOwnProperty.call(material, 'onBeforeCompile');

// Lays down scene depth with a colour-less material before the lit pass. The
// lit pass (RenderPass with clear = false) then shades each visible pixel once
// instead of shading every hidden surface too — with ~25 lights per fragment,
// that overdraw was most of the GPU time. The polygon offset nudges pre-pass
// depth back slightly so the same surface always passes the lit pass's
// LESS_EQUAL test. Output is identical; only hidden work is skipped.
class DepthPrepass extends Pass {
  readonly hidden: THREE.Object3D[] = [];
  private readonly material = new THREE.MeshDepthMaterial({
    colorWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
  });

  constructor(
    private readonly scene: THREE.Scene,
    private readonly camera: THREE.Camera,
  ) {
    super();
    this.needsSwap = false;
  }

  override render(
    renderer: THREE.WebGLRenderer,
    _writeBuffer: THREE.WebGLRenderTarget,
    readBuffer: THREE.WebGLRenderTarget,
  ) {
    const autoClear = renderer.autoClear;
    const overrideMaterial = this.scene.overrideMaterial;
    renderer.autoClear = true; // clears to the scene background colour + depth
    this.scene.overrideMaterial = this.material;
    this.hidden.forEach((object) => {
      object.visible = false;
    });
    renderer.setRenderTarget(this.renderToScreen ? null : readBuffer);
    renderer.render(this.scene, this.camera);
    this.hidden.forEach((object) => {
      object.visible = true;
    });
    this.scene.overrideMaterial = overrideMaterial;
    renderer.autoClear = autoClear;
  }

  override dispose() {
    this.material.dispose();
  }
}

// ── Component ──────────────────────────────────────────────────────
export function NightclubScene() {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // ── Renderer ──────────────────────────────────────────────────────
    // antialias is off because the scene is drawn into the bloom composer's
    // non-multisampled target: canvas MSAA only cost GPU bandwidth here.
    const renderer = new THREE.WebGLRenderer({
      antialias: false,
      alpha: false,
      powerPreference: 'high-performance',
    });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.0)); // cap at 1× — biggest perf win
    renderer.shadowMap.enabled = false; // shadows off — not visible at this scale, saves GPU
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.85;
    // The canvas is attached only after shaders finish compiling (see start()).

    // ── Scene & Camera ────────────────────────────────────────────────
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#06040A');
    // Linear fog — keeps DJ visible, hazes back wall
    scene.fog = new THREE.Fog('#06040A', 12, 26);

    const camera = new THREE.PerspectiveCamera(
      63,
      container.clientWidth / container.clientHeight,
      0.1,
      60,
    );
    // Start right at the DJ — very tight, almost face-level
    camera.position.set(0, 0.8, -7.0);
    camera.lookAt(0, 1.2, -9.5);

    // ── Bloom composer ────────────────────────────────────────────────
    const composer = new EffectComposer(renderer);
    const depthPrepass = new DepthPrepass(scene, camera);
    composer.addPass(depthPrepass);
    const renderPass = new RenderPass(scene, camera);
    renderPass.clear = false; // keep the pre-pass depth and background
    composer.addPass(renderPass);
    const bloomPass = new UnrealBloomPass(
      new THREE.Vector2(container.clientWidth, container.clientHeight),
      0.38, // strength — reduced, was 0.85
      0.35, // radius
      0.28, // threshold — raised so only bright emissives trigger
    );
    composer.addPass(bloomPass);

    // ── Helpers ───────────────────────────────────────────────────────
    const emissiveMat = (color: string, intensity: number) =>
      new THREE.MeshStandardMaterial({
        color,
        emissive: new THREE.Color(color),
        emissiveIntensity: intensity,
      });

    const addMesh = (
      geo: THREE.BufferGeometry,
      mat: THREE.Material,
      pos: [number, number, number],
      rot?: [number, number, number],
      shadow = false,
    ) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(...pos);
      if (rot) m.rotation.set(...rot);
      if (shadow) {
        m.receiveShadow = true;
        m.castShadow = true;
      }
      scene.add(m);
      return m;
    };

    // ── Lights ────────────────────────────────────────────────────────
    scene.add(new THREE.AmbientLight('#0d0400', 0.12));

    // Only 2 spotlights cast shadows (perf)
    const addSpot = (
      px: number,
      py: number,
      pz: number,
      tx: number,
      ty: number,
      tz: number,
      color: string,
      intensity: number,
      angle: number,
      shadow = false,
    ) => {
      const l = new THREE.SpotLight(new THREE.Color(color), intensity);
      l.position.set(px, py, pz);
      l.angle = angle;
      l.penumbra = 0.55;
      l.decay = 1.4;
      l.castShadow = shadow;
      if (shadow) l.shadow.mapSize.set(1024, 1024);
      l.target.position.set(tx, ty, tz);
      scene.add(l);
      scene.add(l.target);
      return l;
    };

    // General wash — two side spots only, moderate intensity
    addSpot(-5, 7.1, -5, -2, -2, -6, '#FF4400', 70, 0.32);
    addSpot(5, 7.1, -5, 2, -2, -6, '#CC2000', 70, 0.32);

    // Slow sweep cross-beams for atmosphere
    const sweepL = addSpot(-8, 7.1, -3, 2, -1, -7, '#FF3300', 60, 0.2);
    const sweepR = addSpot(8, 7.1, -3, -2, -1, -7, '#CC1800', 60, 0.2);

    // ── DJ key — single focused spot ─────────────────────────────────
    const djSpot = addSpot(0, 7.1, -5, 0, 0.5, -9.5, '#FF8050', 200, 0.22);
    djSpot.castShadow = false;

    const addPoint = (x: number, y: number, z: number, color: string, intens: number, dist = 8) => {
      const l = new THREE.PointLight(new THREE.Color(color), intens, dist, 2);
      l.position.set(x, y, z);
      scene.add(l);
      return l;
    };

    // Floor accent pools — left and right only
    addPoint(-3, -1.5, -3, '#F44A22', 25);
    addPoint(3, -1.5, -3, '#CC2200', 20);

    // ── Ceiling light rigs (visible fixture sources for every spotlight) ──
    const trussMatl = new THREE.MeshStandardMaterial({
      color: '#1E1C24',
      metalness: 0.9,
      roughness: 0.25,
    });

    // Simple straight-down PAR can — hangs from truss, lens faces floor
    // The actual spotlight direction is unchanged; this is purely the visible source geometry
    const addFixture = (
      px: number,
      py: number,
      pz: number,
      lensColor: string,
      tiltX = 0,
      tiltZ = 0,
    ) => {
      // Mount clamp (sits on truss bar)
      const clampMat = new THREE.MeshStandardMaterial({
        color: '#2E2C38',
        metalness: 0.8,
        roughness: 0.3,
      });
      const clamp = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 0.16), clampMat);
      clamp.position.set(px, py, pz);
      scene.add(clamp);

      // Short hanging rod
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.18, 6), trussMatl);
      rod.position.set(px, py - 0.14, pz);
      scene.add(rod);

      // PAR can housing — wide end down, tapers up
      const housing = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.09, 0.3, 10), trussMatl);
      housing.position.set(px, py - 0.38, pz);
      // Slight tilt so the fixture visually aims at its target
      housing.rotation.x = tiltX;
      housing.rotation.z = tiltZ;
      scene.add(housing);

      // Glowing lens disc at the wide (bottom) end of the housing
      const lensMat = new THREE.MeshStandardMaterial({
        color: lensColor,
        emissive: new THREE.Color(lensColor),
        emissiveIntensity: 5,
        roughness: 0.05,
      });
      const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.125, 0.018, 16), lensMat);
      lens.position.set(px + Math.sin(tiltZ) * 0.15, py - 0.545, pz + Math.sin(tiltX) * 0.15);
      scene.add(lens);
    };

    // Truss 1: spans across ceiling at z=-5, y=7.1 — wash + DJ key
    const truss1 = new THREE.Mesh(new THREE.BoxGeometry(18, 0.08, 0.08), trussMatl);
    truss1.position.set(0, 7.1, -5);
    scene.add(truss1);

    // Truss 2: spans across ceiling at z=-3, y=7.1 — sweep spots (wider, near front)
    const truss2 = new THREE.Mesh(new THREE.BoxGeometry(20, 0.08, 0.08), trussMatl);
    truss2.position.set(0, 7.1, -3);
    scene.add(truss2);

    // PAR cans on truss 1 — tilt angle approximates direction to target
    addFixture(-5, 7.1, -5, '#FF4400', 0.28, 0.35); // wash left  → tilts right + fwd
    addFixture(5, 7.1, -5, '#CC2000', 0.28, -0.35); // wash right → tilts left + fwd
    addFixture(0, 7.1, -5, '#FF8050', 0.55, 0.0); // DJ key     → tilts fwd toward booth

    // PAR cans on truss 2 — sweep spots, wide throw
    addFixture(-8, 7.1, -3, '#FF3300', 0.18, 0.6); // sweep left → aims right across floor
    addFixture(8, 7.1, -3, '#CC1800', 0.18, -0.6); // sweep right → aims left across floor

    // ── Room ──────────────────────────────────────────────────────────
    // Reflective dance floor (sharper: roughness 0.01)
    addMesh(
      new THREE.PlaneGeometry(28, 28),
      new THREE.MeshStandardMaterial({ color: '#08000E', roughness: 0.01, metalness: 0.97 }),
      [0, -2, -4],
      [-Math.PI / 2, 0, 0],
      true,
    );
    addMesh(
      new THREE.PlaneGeometry(28, 12),
      new THREE.MeshStandardMaterial({ color: '#040208', roughness: 0.98 }),
      [0, 8, -4],
      [Math.PI / 2, 0, 0],
    );
    addMesh(
      new THREE.PlaneGeometry(28, 12),
      new THREE.MeshStandardMaterial({ color: '#0A0710' }),
      [0, 2, -13],
    );
    addMesh(
      new THREE.PlaneGeometry(20, 12),
      new THREE.MeshStandardMaterial({ color: '#0A0710' }),
      [-9, 2, -3],
      [0, Math.PI / 2, 0],
      true,
    );
    addMesh(
      new THREE.PlaneGeometry(20, 12),
      new THREE.MeshStandardMaterial({ color: '#0A0710' }),
      [9, 2, -3],
      [0, -Math.PI / 2, 0],
      true,
    );

    // ── LED strips ────────────────────────────────────────────────────
    addMesh(new THREE.BoxGeometry(18, 0.07, 0.07), emissiveMat('#F44A22', 2.5), [0, 7.9, -13]);
    addMesh(
      new THREE.BoxGeometry(20, 0.07, 0.07),
      emissiveMat('#F44A22', 2.0),
      [-9, 7.9, -3],
      [0, Math.PI / 2, 0],
    );
    addMesh(
      new THREE.BoxGeometry(20, 0.07, 0.07),
      emissiveMat('#F44A22', 2.0),
      [9, 7.9, -3],
      [0, Math.PI / 2, 0],
    );
    addMesh(
      new THREE.BoxGeometry(20, 0.05, 0.05),
      emissiveMat('#CC1800', 1.2),
      [-9, -1.9, -3],
      [0, Math.PI / 2, 0],
    );
    addMesh(
      new THREE.BoxGeometry(20, 0.05, 0.05),
      emissiveMat('#CC1800', 1.2),
      [9, -1.9, -3],
      [0, Math.PI / 2, 0],
    );
    for (const x of [-9, 9]) {
      for (const z of [-0.5, -5, -9]) {
        addMesh(new THREE.BoxGeometry(0.05, 10, 0.05), emissiveMat('#F44A22', 1.2), [x, 2, z]);
      }
    }

    // ── Curtain banners — left and right walls ───────────────────────
    const CURTAIN_H = 8.0; // full drop height
    const CURTAIN_TOP = 7.0; // ceiling attachment y
    const curtainMat = new THREE.MeshPhongMaterial({
      color: '#3A0808',
      specular: new THREE.Color('#8B1A1A'),
      shininess: 8,
      side: THREE.DoubleSide,
    });
    const curtainTrimMat = new THREE.MeshPhongMaterial({
      color: '#7A3A00',
      specular: new THREE.Color('#CC6600'),
      shininess: 30,
      side: THREE.DoubleSide,
    });

    const curtainPanels: THREE.Mesh[] = [];

    // Helper: add one curtain panel (box facing YZ plane) and store for animation
    const addCurtainPanel = (x: number, z: number, w: number) => {
      const panel = new THREE.Mesh(new THREE.BoxGeometry(0.06, CURTAIN_H, w), curtainMat);
      // Start fully collapsed at top (scale.y=0.001, position at top)
      panel.scale.y = 0.001;
      panel.position.set(x, CURTAIN_TOP, z);
      scene.add(panel);
      curtainPanels.push(panel);

      // Gold trim strip on front edge of panel
      const trim = new THREE.Mesh(new THREE.BoxGeometry(0.08, CURTAIN_H, 0.04), curtainTrimMat);
      trim.scale.y = 0.001;
      trim.position.set(x, CURTAIN_TOP, z - w / 2 + 0.02);
      scene.add(trim);
      curtainPanels.push(trim);

      return panel;
    };

    // LEFT wall (x=-8.8) — 3 overlapping pleated panels across z=-3 to z=-8
    addCurtainPanel(-8.85, -3.8, 1.6);
    addCurtainPanel(-8.85, -5.5, 1.4);
    addCurtainPanel(-8.85, -7.2, 1.5);

    // RIGHT wall (x=+8.8) — matching 3 panels
    addCurtainPanel(8.85, -3.8, 1.6);
    addCurtainPanel(8.85, -5.5, 1.4);
    addCurtainPanel(8.85, -7.2, 1.5);

    // Rod from which curtains hang (thin cylinder at top)
    const rodMat = new THREE.MeshStandardMaterial({
      color: '#5C3A00',
      metalness: 0.7,
      roughness: 0.4,
    });
    const addRod = (x: number) => {
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 5.2, 8), rodMat);
      rod.rotation.z = Math.PI / 2;
      rod.position.set(x, CURTAIN_TOP + 0.12, -5.5);
      scene.add(rod);
    };
    addRod(-8.85);
    addRod(8.85);

    // ── Light beam cones (opacity 0.14) ───────────────────────────────
    // Beams placed further back so they don't overwhelm the near camera
    const beamMat = new THREE.MeshBasicMaterial({
      color: '#CC2200',
      transparent: true,
      opacity: 0.07,
      side: THREE.BackSide,
      depthWrite: false,
    });
    const addBeam = (x: number, z: number, rz: number) => {
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 1.6, 9, 16, 1, true), beamMat);
      b.position.set(x, 3, z);
      b.rotation.z = rz;
      scene.add(b);
      return b;
    };
    const beamL = addBeam(-4, -7, 0.15);
    const beamR = addBeam(4, -7, -0.15);

    // ── Disco ball — CubeCamera real reflections ──────────────────────
    // 128px faces are already sharper than the ball's on-screen size, and the
    // PMREM rebuild that follows every cube update scales with this size.
    const cubeRT = new THREE.WebGLCubeRenderTarget(128);
    (cubeRT.texture as THREE.Texture).type = THREE.HalfFloatType;
    const cubeCamera = new THREE.CubeCamera(0.1, 50, cubeRT);
    cubeCamera.position.set(0, 5.5, -3.5);
    scene.add(cubeCamera);

    const discoBall = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.78, 3),
      new THREE.MeshStandardMaterial({
        envMap: cubeRT.texture,
        roughness: 0.0,
        metalness: 1.0,
        color: '#FFFFFF',
        envMapIntensity: 1.8,
      }),
    );
    discoBall.position.set(0, 5.5, -3.5);
    discoBall.castShadow = true;
    scene.add(discoBall);

    const ballKey = new THREE.PointLight('#FFFFFF', 18, 5, 2);
    ballKey.position.set(1.5, 6.5, -2);
    scene.add(ballKey);

    // 6 orbit scatter lights — dimmer, coloured
    const orbitLights = [
      new THREE.PointLight('#FF3300', 5, 9, 1),
      new THREE.PointLight('#FFFFFF', 6, 8, 1),
      new THREE.PointLight('#FF7700', 4, 9, 1),
      new THREE.PointLight('#FFD700', 5, 8, 1),
      new THREE.PointLight('#FF2200', 4, 9, 1),
      new THREE.PointLight('#FFFFFF', 5, 8, 1),
    ];
    orbitLights.forEach((l) => scene.add(l));

    // Hanging wire — from ceiling (Y=8) down to top of ball (Y=6.28)
    // Height = 1.72, centre Y = 7.14
    addMesh(
      new THREE.CylinderGeometry(0.018, 0.018, 1.72, 6),
      new THREE.MeshStandardMaterial({ color: '#888', metalness: 0.8, roughness: 0.3 }),
      [0, 7.14, -3.5],
    );
    // Small ceiling mount bracket
    addMesh(
      new THREE.CylinderGeometry(0.06, 0.06, 0.06, 12),
      new THREE.MeshStandardMaterial({ color: '#666', metalness: 0.9, roughness: 0.2 }),
      [0, 7.96, -3.5],
    );

    // ── DJ Booth ──────────────────────────────────────────────────────
    const BOOTH_Z = -9.5,
      BOOTH_Y = -1;
    addMesh(
      new THREE.BoxGeometry(5.5, 0.22, 2),
      new THREE.MeshStandardMaterial({ color: '#0E0C14', roughness: 0.9 }),
      [0, BOOTH_Y, BOOTH_Z],
    );
    addMesh(
      new THREE.BoxGeometry(1.5, 0.75, 1.3),
      new THREE.MeshStandardMaterial({ color: '#110F1C', roughness: 0.85 }),
      [-1.3, BOOTH_Y + 0.48, BOOTH_Z],
    );
    addMesh(
      new THREE.BoxGeometry(1.5, 0.75, 1.3),
      new THREE.MeshStandardMaterial({ color: '#110F1C', roughness: 0.85 }),
      [1.3, BOOTH_Y + 0.48, BOOTH_Z],
    );
    addMesh(
      new THREE.BoxGeometry(1.8, 0.08, 1.2),
      new THREE.MeshStandardMaterial({ color: '#161220' }),
      [0, BOOTH_Y + 0.5, BOOTH_Z],
    );
    const lblL = addMesh(
      new THREE.CylinderGeometry(0.42, 0.42, 0.04, 32),
      new THREE.MeshStandardMaterial({ color: '#1A1826', metalness: 0.4, roughness: 0.6 }),
      [-1.3, BOOTH_Y + 0.92, BOOTH_Z],
    );
    const lblR = addMesh(
      new THREE.CylinderGeometry(0.42, 0.42, 0.04, 32),
      new THREE.MeshStandardMaterial({ color: '#1A1826', metalness: 0.4, roughness: 0.6 }),
      [1.3, BOOTH_Y + 0.92, BOOTH_Z],
    );
    addMesh(new THREE.CylinderGeometry(0.12, 0.12, 0.045, 24), emissiveMat('#F44A22', 2.5), [
      -1.3,
      BOOTH_Y + 0.97,
      BOOTH_Z,
    ]);
    addMesh(new THREE.CylinderGeometry(0.12, 0.12, 0.045, 24), emissiveMat('#F44A22', 2.5), [
      1.3,
      BOOTH_Y + 0.97,
      BOOTH_Z,
    ]);
    addMesh(new THREE.BoxGeometry(5.5, 0.06, 0.06), emissiveMat('#F44A22', 6), [
      0,
      BOOTH_Y + 0.12,
      BOOTH_Z - 1,
    ]);
    addMesh(new THREE.BoxGeometry(3.2, 1.4, 0.06), emissiveMat('#280E00', 1.8), [
      0,
      BOOTH_Y + 0.38,
      BOOTH_Z - 0.97,
    ]);

    // ── DJ lighting — front fill + rim ───────────────────────────────
    addPoint(0, 3.0, -4.5, '#FF8050', 110, 10); // strong warm front fill
    addPoint(0, 1.8, -11, '#F44A22', 55, 6); // rim from behind
    addPoint(-1.5, 2.5, -7, '#FF6030', 45, 8); // side key left
    addPoint(1.5, 2.5, -7, '#FF5020', 35, 8); // side fill right

    // ── DJ Figure ─────────────────────────────────────────────────────
    // Separate materials per body region so the figure reads clearly under orange light
    const djSkinMat = new THREE.MeshPhongMaterial({
      color: '#8B5E3C',
      specular: new THREE.Color('#C08050'),
      shininess: 28,
    });
    const djShirtMat = new THREE.MeshPhongMaterial({
      color: '#D0C8FF',
      specular: new THREE.Color('#FFFFFF'),
      shininess: 45,
    }); // light lavender — glows warm under orange
    const djPantsMat = new THREE.MeshPhongMaterial({
      color: '#101828',
      specular: new THREE.Color('#1A2840'),
      shininess: 18,
    }); // dark navy
    const djHpMat = new THREE.MeshPhongMaterial({ color: '#0A0818', shininess: 60 }); // headphone band — dark gloss

    const DJ_Z = BOOTH_Z + 0.1,
      BASE = BOOTH_Y + 0.11;

    // Single root group — all body parts are LOCAL children, positions in local space
    const djRoot = new THREE.Group();
    djRoot.position.set(0, BASE, DJ_Z);
    scene.add(djRoot);

    const djShoesMat = new THREE.MeshPhongMaterial({ color: '#0A0A14', shininess: 35 });

    // Shoes
    [-0.12, 0.12].forEach((sx) => {
      const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.09, 0.3), djShoesMat);
      shoe.position.set(sx, 0.045, 0.06);
      djRoot.add(shoe);
    });

    // Lower legs
    [-0.12, 0.12].forEach((sx) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.52, 0.16), djPantsMat);
      leg.position.set(sx, 0.35, 0);
      djRoot.add(leg);
    });

    // Hips
    const hips = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.3, 0.22), djPantsMat);
    hips.position.set(0, 0.76, 0);
    djRoot.add(hips);

    // Torso (keep ref for bob animation)
    const djTorso = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.62, 0.25), djShirtMat);
    djTorso.position.set(0, 1.32, 0);
    djTorso.castShadow = true;
    djRoot.add(djTorso);

    // Neck
    const neckMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.076, 0.094, 0.2, 8), djSkinMat);
    neckMesh.position.set(0, 1.74, 0);
    djRoot.add(neckMesh);

    // Head GROUP — headphones are children so they follow every head movement
    const djHead = new THREE.Group();
    djHead.position.set(0, 2.06, 0);
    djRoot.add(djHead);

    const djHeadMesh = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 14), djSkinMat);
    djHeadMesh.castShadow = true;
    djHead.add(djHeadMesh);

    // Headphones on head (local to djHead)
    const hpBand = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.052, 8, 24), djHpMat);
    hpBand.rotation.x = Math.PI / 2;
    djHead.add(hpBand);
    [-0.26, 0.26].forEach((hx) => {
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.062, 12), djHpMat);
      cup.rotation.z = Math.PI / 2;
      cup.position.set(hx, 0, 0);
      djHead.add(cup);
    });

    // ── LEFT arm: shoulder pivot → upper arm → elbow pivot → forearm → hand ──
    // Rotating lShoulderPivot swings the ENTIRE left arm from the shoulder.
    // Rotating lElbowPivot bends only the forearm+hand from the elbow.
    const lShoulderPivot = new THREE.Group();
    lShoulderPivot.position.set(-0.32, 1.63, 0); // shoulder joint in local space
    djRoot.add(lShoulderPivot);

    const lUpperArm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.46, 0.14), djShirtMat);
    lUpperArm.position.set(0, -0.23, 0); // centre of upper arm hangs below pivot
    lShoulderPivot.add(lUpperArm);

    const lElbowPivot = new THREE.Group();
    lElbowPivot.position.set(0, -0.46, 0); // elbow joint at tip of upper arm
    lShoulderPivot.add(lElbowPivot);

    const lForeArm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.42, 0.12), djSkinMat);
    lForeArm.position.set(0, -0.21, 0);
    lElbowPivot.add(lForeArm);

    const lHand = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.1, 0.07), djSkinMat);
    lHand.position.set(0, -0.47, 0); // wrist
    lElbowPivot.add(lHand);

    // ── RIGHT arm hierarchy ──
    const rShoulderPivot = new THREE.Group();
    rShoulderPivot.position.set(0.32, 1.63, 0);
    djRoot.add(rShoulderPivot);

    const rUpperArm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.46, 0.14), djShirtMat);
    rUpperArm.position.set(0, -0.23, 0);
    rShoulderPivot.add(rUpperArm);

    const rElbowPivot = new THREE.Group();
    rElbowPivot.position.set(0, -0.46, 0);
    rShoulderPivot.add(rElbowPivot);

    const rForeArm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.42, 0.12), djSkinMat);
    rForeArm.position.set(0, -0.21, 0);
    rElbowPivot.add(rForeArm);

    const rHand = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.1, 0.07), djSkinMat);
    rHand.position.set(0, -0.47, 0);
    rElbowPivot.add(rHand);

    // Initial rest pose (arms reaching down toward decks)
    lShoulderPivot.rotation.z = -0.9;
    lElbowPivot.rotation.z = -0.5;
    rShoulderPivot.rotation.z = 0.75;
    rElbowPivot.rotation.z = 0.4;

    // Laptop screen on the booth (glowing blue-white monitor in front of DJ)
    addMesh(
      new THREE.BoxGeometry(0.72, 0.45, 0.03),
      emissiveMat('#1A3AFF', 1.2),
      [0, BOOTH_Y + 0.82, BOOTH_Z - 0.52],
      [-0.35, 0, 0],
    );
    addMesh(
      new THREE.BoxGeometry(0.75, 0.03, 0.32),
      new THREE.MeshPhongMaterial({ color: '#111', shininess: 40 }),
      [0, BOOTH_Y + 0.6, BOOTH_Z - 0.54],
    );
    // EQ bar strip above front LED — small orange bars
    for (let i = 0; i < 7; i++) {
      const h = 0.04 + Math.random() * 0.1;
      addMesh(new THREE.BoxGeometry(0.06, h, 0.04), emissiveMat('#F44A22', 3.5), [
        -0.22 + i * 0.075,
        BOOTH_Y + 0.22 + h / 2,
        BOOTH_Z - 0.99,
      ]);
    }
    // Monitor bounce — warm uplight from screen
    addPoint(0, BOOTH_Y + 1.1, BOOTH_Z - 0.4, '#3060FF', 30, 3);

    // ── LED screen on back wall behind DJ ─────────────────────────────
    const WALL_Z = -12.92;
    // Black outer frame
    addMesh(
      new THREE.BoxGeometry(7.4, 5.0, 0.2),
      new THREE.MeshStandardMaterial({ color: '#080808', metalness: 0.7, roughness: 0.3 }),
      [0, 4.2, WALL_Z],
    );
    // Inner bezel
    addMesh(
      new THREE.BoxGeometry(6.8, 4.4, 0.12),
      new THREE.MeshStandardMaterial({ color: '#030303', metalness: 0.3, roughness: 0.8 }),
      [0, 4.2, WALL_Z + 0.05],
    );
    // LED pixel grid — static orange-red glow
    const LED_COLS = 18,
      LED_ROWS = 10;
    const ledW = 6.4 / LED_COLS,
      ledH = 4.0 / LED_ROWS;
    // One instanced draw call instead of 180 meshes. Each pixel used to have
    //   color    = (0.35, 0.05 + 0.06t, 0)
    //   emissive = (1, 0.12 + 0.14t, 0.02) × 2.8
    // The instance colour carries the emissive tint; the shader patch below
    // applies it to the emissive term, and the base colour is chosen so that
    // base × instance colour reproduces the original diffuse colour.
    const ledGeo = new THREE.PlaneGeometry(ledW * 0.76, ledH * 0.76);
    const ledMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(0.35, 0.05 / 0.12, 0.0),
      emissive: new THREE.Color(1, 1, 1),
      emissiveIntensity: 2.8,
    });
    ledMat.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\n\ttotalEmissiveRadiance *= vColor.rgb;',
      );
    };
    const ledWall = new THREE.InstancedMesh(ledGeo, ledMat, LED_COLS * LED_ROWS);
    const ledTint = new THREE.Color();
    const dummyLed = new THREE.Object3D();
    for (let row = 0; row < LED_ROWS; row++) {
      for (let col = 0; col < LED_COLS; col++) {
        const t = col / (LED_COLS - 1);
        const px = (col / (LED_COLS - 1) - 0.5) * 6.4;
        const py = 4.2 + (0.5 - row / (LED_ROWS - 1)) * 4.0;
        const index = row * LED_COLS + col;
        dummyLed.position.set(px, py, WALL_Z + 0.12);
        dummyLed.updateMatrix();
        ledWall.setMatrixAt(index, dummyLed.matrix);
        ledWall.setColorAt(index, ledTint.setRGB(1.0, 0.12 + t * 0.14, 0.02));
      }
    }
    scene.add(ledWall);
    // Screen glow
    addPoint(0, 4.5, WALL_Z + 1.5, '#FF5500', 40, 6);

    // ── Coins — MeshPhongMaterial + Z-drift ───────────────────────────
    const coinMesh = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.22, 0.22, 0.03, 28),
      new THREE.MeshPhongMaterial({
        color: '#B8900A',
        specular: new THREE.Color('#D4B030'),
        shininess: 60,
      }),
      COIN_COUNT,
    );
    scene.add(coinMesh);

    const coinData = Array.from({ length: COIN_COUNT }, () => ({
      x: (Math.random() - 0.5) * 12,
      y: 1.5 + Math.random() * 6,
      baseZ: -0.5 - Math.random() * 8, // fixed depth lane
      speed: 1.8 + Math.random() * 2.8,
      spinX: (Math.random() - 0.5) * 7,
      spinZ: (Math.random() - 0.5) * 4,
      delay: Math.random() * 0.5,
      phase: 0,
      rotX: Math.random() * Math.PI * 2,
      rotZ: Math.random() * Math.PI,
    }));
    const dummy = new THREE.Object3D();

    // ── Audience crowd ────────────────────────────────────────────────
    const FLOOR_Y = -2;

    // Visible crowd colors — warm mid-tones so spotlight hits them clearly
    const crowdMats: [THREE.MeshPhongMaterial, ...THREE.MeshPhongMaterial[]] = [
      new THREE.MeshPhongMaterial({ color: '#A0607A', shininess: 20 }),
      new THREE.MeshPhongMaterial({ color: '#7A4A90', shininess: 18 }),
      new THREE.MeshPhongMaterial({ color: '#905060', shininess: 22 }),
      new THREE.MeshPhongMaterial({ color: '#6A4880', shininess: 16 }),
    ];

    // Crowd lights — decay=0 so they don't fall off with distance, guaranteed illumination
    const addCrowdLight = (x: number, y: number, z: number, color: string, intensity: number) => {
      const l = new THREE.PointLight(new THREE.Color(color), intensity, 0, 0);
      l.position.set(x, y, z);
      scene.add(l);
    };
    addCrowdLight(0, 4.0, -5.0, '#FF7040', 1.8);
    addCrowdLight(-4, 3.5, -5.5, '#FF5530', 1.4);
    addCrowdLight(4, 3.5, -5.5, '#FF5530', 1.4);
    addCrowdLight(-2, 3.5, -7.0, '#FF4420', 1.4);
    addCrowdLight(2, 3.5, -7.0, '#FF4420', 1.4);
    addCrowdLight(0, 3.5, -8.0, '#FF3300', 1.2);

    interface CrowdFigure {
      lArm: THREE.Mesh;
      rArm: THREE.Mesh;
      phase: number;
      bobSpeed: number;
    }
    const crowdFigures: CrowdFigure[] = [];

    // Seeded deterministic random (so same layout every load)
    let seed = 42;
    const rng = () => {
      seed = (seed * 1664525 + 1013904223) & 0xffffffff;
      return (seed >>> 0) / 0xffffffff;
    };

    const addCrowdPerson = (
      x: number,
      z: number,
      scale: number,
      armRaise: boolean,
      phase: number,
    ) => {
      const h = FLOOR_Y;
      const s = scale;
      // Non-null: the tuple type above guarantees at least one element and
      // rng() is in [0, 1), so the index is always within bounds.
      const mat = crowdMats[Math.floor(rng() * crowdMats.length)] ?? crowdMats[0];
      const yaw = (rng() - 0.5) * 1.2; // random facing direction

      // Legs
      addMesh(new THREE.BoxGeometry(0.13 * s, 0.45 * s, 0.13 * s), mat, [
        x - 0.1 * s,
        h + 0.225 * s,
        z,
      ]).rotation.y = yaw;
      addMesh(new THREE.BoxGeometry(0.13 * s, 0.45 * s, 0.13 * s), mat, [
        x + 0.1 * s,
        h + 0.225 * s,
        z,
      ]).rotation.y = yaw;
      // Torso
      const torso = addMesh(new THREE.BoxGeometry(0.4 * s, 0.6 * s, 0.22 * s), mat, [
        x,
        h + 0.75 * s,
        z,
      ]);
      torso.rotation.y = yaw;
      // Head
      addMesh(new THREE.SphereGeometry(0.15 * s, 7, 7), mat, [x, h + 1.2 * s, z]);
      // Arms
      const lx = x + Math.sin(yaw) * -0.28 * s;
      const rx = x + Math.sin(yaw) * 0.28 * s;
      const lArm = addMesh(new THREE.BoxGeometry(0.11 * s, 0.42 * s, 0.11 * s), mat, [
        lx - 0.18 * s,
        h + 0.8 * s,
        z,
      ]);
      const rArm = addMesh(new THREE.BoxGeometry(0.11 * s, 0.42 * s, 0.11 * s), mat, [
        rx + 0.18 * s,
        h + 0.8 * s,
        z,
      ]);
      lArm.rotation.z = armRaise ? -2.2 + (rng() - 0.5) * 0.3 : -0.3 - rng() * 0.4;
      rArm.rotation.z = armRaise ? 2.2 - (rng() - 0.5) * 0.3 : 0.3 + rng() * 0.4;

      // Phone / glow stick held up
      if (armRaise) {
        const phoneColor = rng() > 0.5 ? '#C8E0FF' : '#AAFFCC';
        addMesh(
          new THREE.BoxGeometry(0.04 * s, 0.07 * s, 0.01),
          new THREE.MeshStandardMaterial({
            emissive: new THREE.Color(phoneColor),
            emissiveIntensity: 9,
            roughness: 0.05,
          }),
          [lx - 0.18 * s, h + 1.32 * s, z],
        );
      }

      crowdFigures.push({ lArm, rArm, phase, bobSpeed: 0.8 + rng() * 0.5 });
    };

    // Fully random placement — no rows
    // 32 people scattered across the dance floor (z -4 to -8, x -6.5 to 6.5)
    // Avoid dead-centre front (x -0.8 to 0.8, z -4 to -5.5) so DJ stays visible
    const placed: [number, number][] = [];
    let attempts = 0;
    while (placed.length < 32 && attempts < 400) {
      attempts++;
      const px = (rng() - 0.5) * 13; // -6.5 to 6.5
      const pz = -4.0 - rng() * 4.2; // -4 to -8.2
      // Skip centre-front (obstructs DJ view)
      if (Math.abs(px) < 1.2 && pz > -6.0) continue;
      // Min spacing between figures
      if (placed.some(([ox, oz]) => Math.hypot(px - ox, pz - oz) < 0.9)) continue;
      placed.push([px, pz]);
    }

    placed.forEach(([px, pz], i) => {
      const depthScale = 0.88 + (Math.abs(pz + 4) / 4.2) * 0.1; // slightly smaller deeper
      const armUp = rng() > 0.45; // ~55% have arm raised
      addCrowdPerson(px, pz, depthScale, armUp, i * 0.63);
    });

    // ── Merge static meshes ───────────────────────────────────────────
    // Walls, truss, fixtures, booth, strips and crowd bodies never move. Baking
    // them into one mesh per material cuts several hundred draw calls (each one
    // repeated six times whenever the disco-ball cube camera updates) without
    // changing what is drawn. Anything animated or transparent is left alone.
    const animatedMeshes = new Set<THREE.Object3D>([
      lblL,
      lblR,
      discoBall,
      beamL,
      beamR,
      ...curtainPanels,
      ...crowdFigures.flatMap((fig) => [fig.lArm, fig.rArm]),
    ]);
    {
      scene.updateMatrixWorld(true);
      const groups = new Map<string, { material: THREE.Material; meshes: THREE.Mesh[] }>();
      for (const child of scene.children) {
        if (!isMesh(child) || child instanceof THREE.InstancedMesh) continue;
        if (animatedMeshes.has(child) || Array.isArray(child.material)) continue;
        const material = child.material;
        if (material.transparent || isPatchedMaterial(material)) continue;
        const key = materialKey(material);
        const group = groups.get(key);
        if (group) group.meshes.push(child);
        else groups.set(key, { material, meshes: [child] });
      }

      const replacedGeometries = new Set<THREE.BufferGeometry>();
      const replacedMaterials = new Set<THREE.Material>();
      groups.forEach(({ material, meshes }) => {
        if (meshes.length < 2) return;
        const indexed = meshes.every((mesh) => mesh.geometry.index !== null);
        const parts = meshes.map((mesh) => {
          const part = indexed ? mesh.geometry.clone() : mesh.geometry.toNonIndexed();
          part.applyMatrix4(mesh.matrixWorld);
          return part;
        });
        // Returns null (and logs) if the parts' attributes do not line up.
        const merged = mergeGeometries(parts, false) as THREE.BufferGeometry | null;
        parts.forEach((part) => {
          part.dispose();
        });
        if (!merged) return;

        scene.add(new THREE.Mesh(merged, material));
        meshes.forEach((mesh) => {
          scene.remove(mesh);
          replacedGeometries.add(mesh.geometry);
          materialsOf(mesh).forEach((m) => replacedMaterials.add(m));
        });
      });

      // Free whatever the merged-away meshes owned and nothing else still uses.
      scene.traverse((object) => {
        if (!isMesh(object)) return;
        replacedGeometries.delete(object.geometry);
        materialsOf(object).forEach((m) => replacedMaterials.delete(m));
      });
      replacedGeometries.forEach((geometry) => {
        geometry.dispose();
      });
      replacedMaterials.forEach((material) => {
        material.dispose();
      });
    }

    // Transparent meshes must not write depth in the pre-pass, or they would
    // hide what is behind them.
    scene.traverse((object) => {
      if (isMesh(object) && materialsOf(object).some((m) => m.transparent)) {
        depthPrepass.hidden.push(object);
      }
    });

    // ── Animation loop ────────────────────────────────────────────────
    const timer = new THREE.Timer();
    let animId = 0;
    let frameCount = 0;
    // Stays false until shaders are compiled and the canvas is attached.
    let ready = false;
    let running = false;
    let pageVisible = document.visibilityState === 'visible';
    let sceneVisible = true;
    let lastRenderedAt = 0;

    // ── Adaptive quality ──────────────────────────────────────────────
    // ~25 lights per fragment make this scene fill-rate bound. On a GPU that
    // keeps up, nothing below ever triggers and the scene looks exactly as
    // designed. When the browser's frame rate collapses (the GPU queue is
    // saturated, which also starves the OS compositor and lags the whole
    // machine), quality drops one step at a time: first the canvas render
    // scale (CSS stretches it back; the HTML headline and buttons stay sharp),
    // then the 30fps cap is applied to the intro too. It never steps back up,
    // so it cannot oscillate.
    const basePixelRatio = Math.min(window.devicePixelRatio, 1.0);
    const QUALITY_STEPS = [
      { scale: 1, capIntro: false },
      { scale: 0.85, capIntro: false },
      { scale: 0.75, capIntro: false },
      { scale: 0.75, capIntro: true },
      { scale: 0.6, capIntro: true },
    ];
    const SLOW_FRAME_MS = 28; // averaged browser frame interval (< ~36fps)
    const SAMPLE_WINDOW_MS = 1500;
    // Remember the step a device settled on, so the next visit starts there
    // instead of stuttering through the first seconds again.
    const QUALITY_STORAGE_KEY = 'c1rcle:landing-scene-quality';
    let qualityIndex = 0;
    let capIntro = false;
    let sampleStart = -1;
    let sampleFrames = 0;
    let settleUntil = 0;

    const applyQuality = (index: number) => {
      const step = QUALITY_STEPS[index];
      if (!step) return;
      qualityIndex = index;
      capIntro = step.capIntro;
      const ratio = basePixelRatio * step.scale;
      if (renderer.getPixelRatio() !== ratio) {
        renderer.setPixelRatio(ratio);
        composer.setPixelRatio(ratio);
      }
    };

    try {
      const saved = Number(window.localStorage.getItem(QUALITY_STORAGE_KEY));
      if (Number.isInteger(saved) && saved > 0)
        applyQuality(Math.min(saved, QUALITY_STEPS.length - 1));
    } catch {
      // Storage can be unavailable (privacy modes); start at full quality.
    }

    const trackFrameRate = (frameTime: number) => {
      // sampleStart is reset to -1 whenever the loop (re)starts. After a step
      // down, wait for frames already queued on the GPU to drain before
      // judging the new setting.
      if (sampleStart < 0 || frameTime < settleUntil) {
        sampleStart = frameTime;
        sampleFrames = 0;
        return;
      }
      sampleFrames++;
      const span = frameTime - sampleStart;
      if (span < SAMPLE_WINDOW_MS) return;

      const averageInterval = span / sampleFrames;
      sampleStart = frameTime;
      sampleFrames = 0;
      if (averageInterval <= SLOW_FRAME_MS || qualityIndex >= QUALITY_STEPS.length - 1) return;

      applyQuality(qualityIndex + 1);
      settleUntil = frameTime + 1000;
      try {
        window.localStorage.setItem(QUALITY_STORAGE_KEY, String(qualityIndex));
      } catch {
        // Not persisted; the scene still adapts on each visit.
      }
    };

    const animate = (frameTime: number) => {
      if (!running) return;
      animId = requestAnimationFrame(animate);
      trackFrameRate(frameTime);

      // Once the nine-second camera reveal is complete, 30fps keeps the
      // ambience alive while cutting long-session main-thread/GPU work.
      if ((capIntro || timer.getElapsed() >= 9) && frameTime - lastRenderedAt < 32) return;
      lastRenderedAt = frameTime;
      timer.update(frameTime);

      const delta = Math.min(timer.getDelta(), 0.033);
      const elapsed = timer.getElapsed();
      frameCount++;

      // ── Camera: tight on DJ → smooth zoom-out to reveal full party ──
      // Phase 1 (0–2s): hold close on DJ, slight creep back
      // Phase 2 (2–9s): zoom out to show full room + disco ball
      const holdT = Math.min(elapsed / 2, 1); // 0→1 over first 2s
      const zoomT = Math.max(0, Math.min((elapsed - 2) / 7, 1)); // 0→1 over 2s–9s
      const eased = 1 - Math.pow(1 - zoomT, 3); // easeOutCubic

      // Z: -7 (right at booth) → -6 (tiny creep) → 5.5 (full room)
      camera.position.z = -7.0 + holdT * 0.8 + eased * 12.3;
      // Y: 0.8 (torso level) → 2.8 (elevated, sees disco ball)
      camera.position.y = 0.8 + eased * 2.0;
      camera.position.x = 0; // locked centre — no drift

      // lookAt: stays locked on DJ during hold, then smoothly sweeps to room centre
      const lookZ = -9.5 + eased * 5.0; // -9.5 → -4.5
      const lookY = 1.2 + eased * 2.8; // 1.2  → 4.0 (disco ball enters upper frame)
      camera.lookAt(0, lookY, lookZ);

      // ── Disco ball ── (cube camera every 6 frames — still looks live, half the cost)
      discoBall.rotation.y += delta * 0.55;
      discoBall.rotation.x = Math.sin(elapsed * 0.35) * 0.12;
      if (elapsed < 9 && frameCount % 12 === 0) {
        discoBall.visible = false;
        cubeCamera.update(renderer, scene);
        discoBall.visible = true;
      }

      const { x: bx, y: by, z: bz } = discoBall.position;
      orbitLights.forEach((l, i) => {
        const a = elapsed * 1.5 + (i * Math.PI * 2) / orbitLights.length;
        l.position.set(
          bx + Math.cos(a) * 3,
          by + Math.sin(elapsed * 0.9 + i) * 1.2,
          bz + Math.sin(a) * 3,
        );
      });

      // ── Sweep spots ──
      const sa = elapsed * 0.9;
      sweepL.target.position.set(Math.sin(sa) * 5, -1.5, -6);
      sweepR.target.position.set(Math.sin(sa + Math.PI) * 5, -1.5, -6);
      sweepL.target.updateMatrixWorld();
      sweepR.target.updateMatrixWorld();

      // ── Curtain unfurl — panels drop from ceiling over 2.5s ──────────
      const curtainProg = Math.min(elapsed / 2.5, 1);
      const curtainEase = 1 - Math.pow(1 - curtainProg, 3); // easeOutCubic
      curtainPanels.forEach((p) => {
        p.scale.y = Math.max(curtainEase, 0.001);
        p.position.y = CURTAIN_TOP - (CURTAIN_H / 2) * curtainEase;
      });

      // ── Beam sway ──
      beamL.rotation.z = 0.18 + Math.sin(elapsed * 1.1) * 0.06;
      beamR.rotation.z = -0.18 - Math.sin(elapsed * 1.1) * 0.06;

      // ── Turntable labels spin ──
      lblL.rotation.y += delta * 3.2;
      lblR.rotation.y -= delta * 3.2;

      // ── DJ playing animation — realistic deck control ──────────────
      // BPM constants (128 BPM ≈ 2.133 Hz)
      const BPM = elapsed * Math.PI * 2.133; // one full cycle per beat
      const HALF = elapsed * Math.PI * 1.067; // half-time groove
      const PHRASE = (elapsed % 8) / 8; // 8-beat phrase 0→1

      // Whole-body groove: subtle bob on every beat, sway on half-time
      const bob = Math.sin(BPM) * 0.025;
      const sway = Math.sin(HALF) * 0.018;

      // Root slight lean forward (toward decks) — always engaged
      djRoot.rotation.x = 0.12 + Math.sin(HALF * 0.5) * 0.03;

      // Head: looks DOWN at decks most of the time, occasional head-raise on phrase end
      const headUp = PHRASE > 0.88 ? (PHRASE - 0.88) / 0.12 : 0; // 0→1 over last 12% of phrase
      djHead.position.y = 2.06 + bob;
      djHead.position.x = sway * 0.8;
      djHead.rotation.x = -0.28 + headUp * 0.32; // looking down → looking out
      djHead.rotation.z = -sway * 1.2;

      // Torso bobs and sways
      djTorso.position.y = 1.32 + bob * 0.7;
      djTorso.rotation.z = sway;
      djTorso.rotation.x = 0.08; // permanent forward hunch over decks

      // LEFT arm — scratch motion: wrist moves left-right rapidly over left deck
      // Shoulder stays mostly fixed (arm extended to deck), elbow provides wrist sweep
      lShoulderPivot.rotation.z = -0.72 + sway * 0.4;
      lShoulderPivot.rotation.x = 0.55; // reaching forward onto deck
      const scratchFreq = elapsed * Math.PI * 5.8; // ~3.5× BPM, fast scratch
      const scratchAmp = 0.18 + Math.sin(BPM * 0.5) * 0.06; // amplitude pulses
      lElbowPivot.rotation.z = -0.22 + Math.sin(scratchFreq) * scratchAmp;
      lElbowPivot.rotation.x = -0.15 + Math.sin(scratchFreq * 0.5) * 0.08;

      // RIGHT arm — fader/EQ control: slower deliberate up-down movement
      rShoulderPivot.rotation.z = 0.62 - sway * 0.3;
      rShoulderPivot.rotation.x = 0.48; // reaching forward to mixer
      const faderPush = Math.sin(BPM * 0.5) * 0.22; // fader moves on half-beats
      const knobTweak = Math.sin(elapsed * 1.4) * 0.12; // slower EQ tweak
      rElbowPivot.rotation.z = 0.28 + faderPush;
      rElbowPivot.rotation.x = -0.12 + knobTweak;

      // Phrase-end: raise right fist on drop (every 8 beats)
      if (PHRASE > 0.9) {
        const dropT = (PHRASE - 0.9) / 0.1;
        rShoulderPivot.rotation.z = 0.62 - dropT * 1.4; // arm swings up
        rShoulderPivot.rotation.x = 0.48 - dropT * 0.6;
        rElbowPivot.rotation.z = 0.28 - dropT * 0.5;
      }

      // ── Crowd — throttled to every 2nd frame for perf ──
      if (frameCount % 2 === 0) {
        crowdFigures.forEach((fig) => {
          const t = elapsed * fig.bobSpeed * Math.PI * 2 + fig.phase;
          const pump = Math.sin(t) * 0.45;
          fig.lArm.rotation.z = -2.3 + pump;
          fig.rArm.rotation.z = 2.3 - pump * 0.7;
        });
      }

      // ── Coins — fall + Z-axis drift for depth ──
      coinData.forEach((c, i) => {
        c.phase += delta;
        if (c.phase < c.delay) return;
        c.y -= c.speed * delta;
        c.rotX += c.spinX * delta;
        c.rotZ += c.spinZ * delta;
        if (c.y < -1.8) {
          c.y = 2 + Math.random() * 5;
          c.x = (Math.random() - 0.5) * 12;
        }
        // Z drifts sinusoidally around the base lane
        const driftZ = c.baseZ + Math.sin(elapsed * 1.2 + c.phase * 3) * 0.3;
        dummy.position.set(c.x, c.y, driftZ);
        dummy.rotation.set(c.rotX, 0, c.rotZ);
        dummy.updateMatrix();
        coinMesh.setMatrixAt(i, dummy.matrix);
      });
      coinMesh.instanceMatrix.needsUpdate = true;

      composer.render();
    };
    const syncAnimation = () => {
      const shouldRun = ready && pageVisible && sceneVisible;
      if (shouldRun === running) return;

      running = shouldRun;
      if (running) {
        // Clock.getDelta() used to swallow the time spent idle; Timer accrues
        // elapsed on every update(), so freeze the timescale across the idle
        // gap to stop the count from jumping on resume.
        timer.setTimescale(0);
        timer.update();
        timer.setTimescale(1);
        sampleStart = -1;
        animId = requestAnimationFrame(animate);
      } else {
        cancelAnimationFrame(animId);
      }
    };

    const onVisibilityChange = () => {
      pageVisible = document.visibilityState === 'visible';
      syncAnimation();
    };

    const visibilityObserver = new IntersectionObserver(
      (entries) => {
        sceneVisible = entries[0]?.isIntersecting === true;
        syncAnimation();
      },
      { threshold: 0.01 },
    );

    document.addEventListener('visibilitychange', onVisibilityChange);
    visibilityObserver.observe(container);

    // ── Start once shaders are compiled ───────────────────────────────
    // Compiling ~30 lit shader programs synchronously on the first frames used
    // to freeze the page for up to a second mid-reveal. compileAsync uses
    // KHR_parallel_shader_compile so the GPU driver compiles in the background.
    // The canvas stays detached meanwhile, so the CSS gradient behind it shows
    // and the reveal still starts from its first frame.
    let disposed = false;
    let compiling = true;

    const disposeAll = () => {
      scene.traverse((object) => {
        if (!(object instanceof THREE.Mesh)) return;
        const mesh = object as THREE.Mesh;
        mesh.geometry.dispose();
        const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        materials.forEach((material) => {
          Object.values(material).forEach((value: unknown) => {
            if (value instanceof THREE.Texture && value !== cubeRT.texture) value.dispose();
          });
          material.dispose();
        });
      });
      depthPrepass.dispose();
      bloomPass.dispose();
      composer.dispose();
      renderer.dispose();
      cubeRT.dispose();
      if (container.contains(renderer.domElement)) container.removeChild(renderer.domElement);
    };

    const start = () => {
      compiling = false;
      renderer.setRenderTarget(null);
      if (disposed) {
        disposeAll();
        return;
      }
      // Warm-up while still hidden: builds the disco-ball reflection and its
      // PMREM, and compiles the bloom passes, before the first visible frame.
      discoBall.visible = false;
      cubeCamera.update(renderer, scene);
      discoBall.visible = true;
      composer.render();

      container.appendChild(renderer.domElement);
      ready = true;
      syncAnimation();
    };

    // The scene renders into the composer's target, not the screen, so compile
    // against it: tone-mapping and colour-space defines must match.
    renderer.setRenderTarget(composer.readBuffer);
    renderer.compileAsync(scene, camera).then(start, start);

    // ── Resize ────────────────────────────────────────────────────────
    const onResize = () => {
      camera.aspect = container.clientWidth / container.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, container.clientHeight);
      composer.setSize(container.clientWidth, container.clientHeight);
      bloomPass.resolution.set(container.clientWidth, container.clientHeight);
    };
    const resizeObserver = new ResizeObserver(onResize);
    resizeObserver.observe(container);

    return () => {
      disposed = true;
      ready = false;
      running = false;
      cancelAnimationFrame(animId);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      visibilityObserver.disconnect();
      resizeObserver.disconnect();
      // compileAsync polls the programs it is waiting on; freeing them now
      // would make that poll throw, so let start() dispose when it settles.
      if (!compiling) disposeAll();
    };
  }, []);

  return <div ref={containerRef} className="h-full w-full" />;
}
