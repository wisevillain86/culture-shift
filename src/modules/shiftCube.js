import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const FACE_COLORS = {
  px: 0x245BFF, // Electric Blue (+X)
  nx: 0xE58640, // Burnt Orange (-X)
  py: 0x62D6C8, // Fresh Turquoise (+Y)
  ny: 0x92E571, // Lime Green (-Y)
  pz: 0xAF7BC4, // Soft Violet (+Z)
  nz: 0xE9DC7F  // Golden Yellow (-Z)
};

// Subtle synthesized mechanical click sound via Web Audio API (no external file)
let clickAudioCtx = null;
function playMechanicalClick(pitch = 420) {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    if (!clickAudioCtx) clickAudioCtx = new Ctx();
    if (clickAudioCtx.state === 'suspended') clickAudioCtx.resume().catch(() => {});

    const now = clickAudioCtx.currentTime;
    const osc = clickAudioCtx.createOscillator();
    const gain = clickAudioCtx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(pitch, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.045);

    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

    osc.connect(gain);
    gain.connect(clickAudioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.055);
  } catch {
    // Ignore audio errors if blocked
  }
}

/**
 * Dedicated Three.js SHIFT CUBE controller
 * 3x3x3 beveled Rubik's-style cube with:
 * - Physical clearcoat materials + studio lighting + audio-reactive glow
 * - GSAP ScrollTrigger choreography across all 5 beats
 * - Full playable Rubik's Cube mode: raycast face drag-to-twist, orbit drag,
 *   scramble, undo, animated solve, move counter, and solved detection.
 */
export function initShiftCube(canvas, { getAudioEnergy, onStateChange } = {}) {
  if (!canvas) return null;

  const container = canvas.parentElement;
  const isMobile = () => window.innerWidth <= 860;

  // Renderer
  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: 'high-performance'
  });
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const updatePixelRatio = () => {
    const cap = isMobile() ? 1.5 : 2;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, cap));
  };
  updatePixelRatio();

  // Scene & Camera
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
  camera.position.set(0, 0, 9.6);

  // Studio Environment Map for crisp bevel specular reflections
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTexture;
  pmrem.dispose();

  // Multi-point studio lighting
  const hemiLight = new THREE.HemisphereLight(0xf5f2ec, 0x17191f, 0.58);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xfff6ea, 2.25);
  keyLight.position.set(6, 7, 8);
  scene.add(keyLight);

  const rimBlue = new THREE.DirectionalLight(0x245bff, 2.6);
  rimBlue.position.set(-7, 3, -5);
  scene.add(rimBlue);

  const fillTurquoise = new THREE.PointLight(0x62d6c8, 1.45, 24);
  fillTurquoise.position.set(4, -6, 5);
  scene.add(fillTurquoise);

  const accentViolet = new THREE.PointLight(0xaf7bc4, 1.15, 20);
  accentViolet.position.set(-5, -4, 4);
  scene.add(accentViolet);

  // Cube Hierarchy
  const macroGroup = new THREE.Group();
  const parallaxGroup = new THREE.Group();
  const cubeGroup = new THREE.Group();

  macroGroup.add(parallaxGroup);
  parallaxGroup.add(cubeGroup);
  scene.add(macroGroup);

  // Materials
  const coreMaterial = new THREE.MeshPhysicalMaterial({
    color: 0x17191f,
    roughness: 0.35,
    metalness: 0.15,
    clearcoat: 0.4,
    clearcoatRoughness: 0.22
  });

  const tileMaterials = {};
  for (const [key, hex] of Object.entries(FACE_COLORS)) {
    tileMaterials[key] = new THREE.MeshPhysicalMaterial({
      color: hex,
      emissive: hex,
      emissiveIntensity: 0.08,
      roughness: 0.26,
      metalness: 0.08,
      clearcoat: 0.65,
      clearcoatRoughness: 0.15
    });
  }

  // Geometries
  const cubieSize = 0.92;
  const step = 1.02;
  const cubieGeo = new RoundedBoxGeometry(cubieSize, cubieSize, cubieSize, 4, 0.09);
  const tileGeo = new RoundedBoxGeometry(0.7, 0.7, 0.055, 2, 0.02);

  const cubies = [];
  const pickMeshes = [];
  const halfOffset = cubieSize / 2 + 0.012;

  for (let x = -1; x <= 1; x++) {
    for (let y = -1; y <= 1; y++) {
      for (let z = -1; z <= 1; z++) {
        const cubie = new THREE.Group();
        cubie.position.set(x * step, y * step, z * step);
        cubie.userData.grid = { x, y, z };
        cubie.userData.home = { x, y, z };

        const coreMesh = new THREE.Mesh(cubieGeo, coreMaterial);
        coreMesh.userData.cubie = cubie;
        cubie.add(coreMesh);
        pickMeshes.push(coreMesh);

        const addTile = (mat, pos, rot) => {
          const tile = new THREE.Mesh(tileGeo, mat);
          tile.position.set(pos[0], pos[1], pos[2]);
          if (rot[0]) tile.rotation.x = rot[0];
          if (rot[1]) tile.rotation.y = rot[1];
          tile.userData.cubie = cubie;
          cubie.add(tile);
          pickMeshes.push(tile);
        };

        if (x === 1) addTile(tileMaterials.px, [halfOffset, 0, 0], [0, Math.PI / 2]);
        else if (x === -1) addTile(tileMaterials.nx, [-halfOffset, 0, 0], [0, -Math.PI / 2]);

        if (y === 1) addTile(tileMaterials.py, [0, halfOffset, 0], [-Math.PI / 2, 0]);
        else if (y === -1) addTile(tileMaterials.ny, [0, -halfOffset, 0], [Math.PI / 2, 0]);

        if (z === 1) addTile(tileMaterials.pz, [0, 0, halfOffset], [0, 0]);
        else if (z === -1) addTile(tileMaterials.nz, [0, 0, -halfOffset], [0, Math.PI]);

        cubeGroup.add(cubie);
        cubies.push(cubie);
      }
    }
  }

  macroGroup.rotation.set(0.46, -0.62, 0.14);

  // Interactive Play Mode & Move History State
  let playMode = false;
  let isShifting = false;
  let userMoves = 0;
  let hasBeenScrambled = false;
  let solvedFlash = 0;
  const moveHistory = [];
  const shiftQueue = [];

  const playOrbit = {
    rotX: 0.48,
    rotY: -0.66,
    targetX: 0.48,
    targetY: -0.66
  };

  function checkSolved() {
    for (const c of cubies) {
      const g = c.userData.grid;
      const h = c.userData.home;
      if (g.x !== h.x || g.y !== h.y || g.z !== h.z) return false;
      // Check identity orientation (quaternion w close to ±1)
      if (Math.abs(c.quaternion.w) < 0.98) return false;
    }
    return true;
  }

  function emitState() {
    const solved = checkSolved();
    if (solved && hasBeenScrambled) {
      hasBeenScrambled = false;
      solvedFlash = 1;
      playMechanicalClick(680);
    }
    onStateChange?.({
      playMode,
      moves: userMoves,
      canUndo: moveHistory.length > 0,
      solved
    });
  }

  function snapCubieTransform(cubie) {
    const gx = Math.round(cubie.position.x / step);
    const gy = Math.round(cubie.position.y / step);
    const gz = Math.round(cubie.position.z / step);
    cubie.position.set(gx * step, gy * step, gz * step);
    cubie.userData.grid = { x: gx, y: gy, z: gz };

    const euler = new THREE.Euler().setFromQuaternion(cubie.quaternion, 'XYZ');
    const q90 = Math.PI / 2;
    euler.x = Math.round(euler.x / q90) * q90;
    euler.y = Math.round(euler.y / q90) * q90;
    euler.z = Math.round(euler.z / q90) * q90;
    cubie.quaternion.setFromEuler(euler);
  }

  function shiftLayer(options = {}) {
    if (isShifting) {
      if (shiftQueue.length < 18) shiftQueue.push(options);
      return;
    }

    const axes = ['x', 'y', 'z'];
    const layers = [-1, 0, 1];
    const axis = options.axis || axes[Math.floor(Math.random() * axes.length)];
    const layer = options.layer !== undefined ? options.layer : layers[Math.floor(Math.random() * layers.length)];
    const dir = options.dir || (Math.random() > 0.5 ? 1 : -1);
    const duration = options.duration ?? (playMode ? 0.34 : 0.78);
    const ease = options.ease || (playMode ? 'power3.out' : 'back.out(1.45)');
    const record = options.record !== false;
    const isUserAction = Boolean(options.isUserAction);

    isShifting = true;

    if (record) {
      moveHistory.push({ axis, layer, dir });
      if (isUserAction) {
        userMoves += 1;
        hasBeenScrambled = true;
      }
    }

    if (playMode || isUserAction) {
      playMechanicalClick(360 + Math.random() * 140);
    }

    const pivot = new THREE.Group();
    cubeGroup.add(pivot);

    const targets = cubies.filter((c) => Math.round(c.position[axis] / step) === layer);
    targets.forEach((c) => pivot.attach(c));

    gsap.to(pivot.rotation, {
      [axis]: (Math.PI / 2) * dir,
      duration,
      ease,
      onComplete: () => {
        pivot.updateMatrixWorld(true);
        targets.forEach((c) => {
          cubeGroup.attach(c);
          snapCubieTransform(c);
        });
        cubeGroup.remove(pivot);
        isShifting = false;
        emitState();

        if (shiftQueue.length > 0) {
          const next = shiftQueue.shift();
          shiftLayer(next);
        }
      }
    });
  }

  function scramble(count = 10) {
    shiftQueue.length = 0;
    const axes = ['x', 'y', 'z'];
    const layers = [-1, 0, 1];
    let lastAxis = '';
    hasBeenScrambled = true;

    for (let i = 0; i < count; i++) {
      let axis = axes[Math.floor(Math.random() * axes.length)];
      while (axis === lastAxis) {
        axis = axes[Math.floor(Math.random() * axes.length)];
      }
      lastAxis = axis;
      const layer = layers[Math.floor(Math.random() * layers.length)];
      const dir = Math.random() > 0.5 ? 1 : -1;
      shiftLayer({ axis, layer, dir, duration: 0.14, ease: 'power2.inOut', record: true, isUserAction: false });
    }
    userMoves = 0;
    emitState();
  }

  function undo() {
    if (isShifting || moveHistory.length === 0) return;
    const last = moveHistory.pop();
    userMoves = Math.max(0, userMoves - 1);
    shiftLayer({
      axis: last.axis,
      layer: last.layer,
      dir: -last.dir,
      duration: 0.28,
      ease: 'power3.out',
      record: false,
      isUserAction: false
    });
  }

  function solve() {
    if (moveHistory.length === 0) {
      emitState();
      return;
    }
    shiftQueue.length = 0;
    const steps = moveHistory.splice(0, moveHistory.length).reverse();
    steps.forEach((m) => {
      shiftLayer({
        axis: m.axis,
        layer: m.layer,
        dir: -m.dir,
        duration: 0.13,
        ease: 'power2.inOut',
        record: false,
        isUserAction: false
      });
    });
    userMoves = 0;
    emitState();
  }

  /* ------------------------------------------------------------------------
     RAYCAST DRAG-TO-TWIST & ORBIT INTERACTION (PLAY MODE)
     ------------------------------------------------------------------------ */
  const raycaster = new THREE.Raycaster();
  const pointerNDC = new THREE.Vector2();

  let dragState = null;

  function getNDC(e) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1,
      y: -((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1
    };
  }

  function raycastCube(e) {
    const ndc = getNDC(e);
    pointerNDC.set(ndc.x, ndc.y);
    raycaster.setFromCamera(pointerNDC, camera);
    const hits = raycaster.intersectObjects(pickMeshes, false);
    return hits[0] || null;
  }

  function snapVectorToCardinal(v) {
    const ax = Math.abs(v.x);
    const ay = Math.abs(v.y);
    const az = Math.abs(v.z);
    if (ax >= ay && ax >= az) return new THREE.Vector3(Math.sign(v.x) || 1, 0, 0);
    if (ay >= ax && ay >= az) return new THREE.Vector3(0, Math.sign(v.y) || 1, 0);
    return new THREE.Vector3(0, 0, Math.sign(v.z) || 1);
  }

  function projectAxisToScreen(localDir) {
    const worldOrigin = new THREE.Vector3();
    cubeGroup.localToWorld(worldOrigin);

    const worldTip = localDir.clone();
    cubeGroup.localToWorld(worldTip);

    const p0 = worldOrigin.project(camera);
    const p1 = worldTip.project(camera);
    return new THREE.Vector2(p1.x - p0.x, -(p1.y - p0.y)).normalize();
  }

  canvas.addEventListener('pointerdown', (e) => {
    if (!playMode) return;
    canvas.setPointerCapture?.(e.pointerId);

    const hit = raycastCube(e);
    if (hit && hit.object.userData.cubie && hit.face) {
      // Transform hit face normal from hit object -> world -> cubeGroup local space
      const worldNormal = hit.face.normal.clone().transformDirection(hit.object.matrixWorld).normalize();
      const invCubeQuat = cubeGroup.getWorldQuaternion(new THREE.Quaternion()).invert();
      const localNormal = snapVectorToCardinal(worldNormal.applyQuaternion(invCubeQuat));

      dragState = {
        mode: 'twist',
        cubie: hit.object.userData.cubie,
        normal: localNormal,
        startX: e.clientX,
        startY: e.clientY,
        triggered: false
      };
      canvas.style.cursor = 'grabbing';
    } else {
      dragState = {
        mode: 'orbit',
        lastX: e.clientX,
        lastY: e.clientY
      };
      canvas.style.cursor = 'grabbing';
    }
  });

  canvas.addEventListener('pointermove', (e) => {
    if (!playMode) return;

    if (!dragState) {
      const hit = raycastCube(e);
      canvas.style.cursor = hit ? 'grab' : 'move';
      return;
    }

    if (dragState.mode === 'orbit') {
      const dx = e.clientX - dragState.lastX;
      const dy = e.clientY - dragState.lastY;
      dragState.lastX = e.clientX;
      dragState.lastY = e.clientY;
      playOrbit.targetY += dx * 0.0095;
      playOrbit.targetX = Math.max(-1.45, Math.min(1.45, playOrbit.targetX + dy * 0.0095));
      return;
    }

    if (dragState.mode === 'twist' && !dragState.triggered) {
      const dx = e.clientX - dragState.startX;
      const dy = e.clientY - dragState.startY;
      if (Math.hypot(dx, dy) < 18) return;

      dragState.triggered = true;

      const dragVec = new THREE.Vector2(dx, dy).normalize();
      const n = dragState.normal;

      // Two candidate tangent axes perpendicular to face normal
      const candidates = [
        new THREE.Vector3(1, 0, 0),
        new THREE.Vector3(0, 1, 0),
        new THREE.Vector3(0, 0, 1)
      ].filter((a) => Math.abs(a.dot(n)) < 0.5);

      let bestTangent = candidates[0];
      let bestDot = 0;

      for (const cand of candidates) {
        const screenDir = projectAxisToScreen(cand);
        const dot = dragVec.dot(screenDir);
        if (Math.abs(dot) > Math.abs(bestDot)) {
          bestDot = dot;
          bestTangent = cand.clone().multiplyScalar(Math.sign(dot) || 1);
        }
      }

      // Rotation axis = N x T
      const rotVec = new THREE.Vector3().crossVectors(n, bestTangent);
      let axis = 'y';
      let dir = 1;
      if (Math.abs(rotVec.x) > 0.5) {
        axis = 'x';
        dir = Math.sign(rotVec.x);
      } else if (Math.abs(rotVec.y) > 0.5) {
        axis = 'y';
        dir = Math.sign(rotVec.y);
      } else {
        axis = 'z';
        dir = Math.sign(rotVec.z);
      }

      const layer = dragState.cubie.userData.grid[axis];
      shiftLayer({ axis, layer, dir, duration: 0.34, ease: 'power3.out', record: true, isUserAction: true });
    }
  });

  const endDrag = () => {
    if (!dragState) return;
    dragState = null;
    if (playMode) canvas.style.cursor = 'grab';
  };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);

  function setPlayMode(active) {
    playMode = Boolean(active);
    container.classList.toggle('is-play-mode', playMode);
    if (playMode) {
      playOrbit.rotX = macroGroup.rotation.x % (Math.PI * 2);
      playOrbit.rotY = macroGroup.rotation.y % (Math.PI * 2);
      playOrbit.targetX = 0.45;
      playOrbit.targetY = -0.62;
      canvas.style.cursor = 'grab';
    } else {
      dragState = null;
      canvas.style.cursor = '';
    }
    handleResize();
    emitState();
  }

  // Pointer Parallax (ambient browse mode)
  const pointer = { targetX: 0, targetY: 0, x: 0, y: 0 };

  const onPointerMove = (e) => {
    const nx = (e.clientX / window.innerWidth - 0.5) * 2;
    const ny = (e.clientY / window.innerHeight - 0.5) * 2;
    pointer.targetX = nx;
    pointer.targetY = ny;
  };

  const onPointerLeave = () => {
    pointer.targetX = 0;
    pointer.targetY = 0;
  };

  window.addEventListener('pointermove', onPointerMove, { passive: true });
  document.addEventListener('mouseleave', onPointerLeave, { passive: true });

  // Scroll Choreography State across 5 Beats
  const scrollState = {
    rotX: 0.46,
    rotY: -0.62,
    rotZ: 0.14,
    posX: 0.35,
    posY: 0.1,
    scale: 1.0,
    tumbleSpeed: 0.22
  };

  function setupScrollChoreography() {
    ScrollTrigger.create({
      trigger: '#beat-02',
      start: 'top 75%',
      end: 'bottom 40%',
      onEnter: () => !playMode && shiftLayer({ axis: 'y', layer: 1, dir: 1, duration: 0.9 }),
      onEnterBack: () => !playMode && shiftLayer({ axis: 'y', layer: 1, dir: -1, duration: 0.85 })
    });

    ScrollTrigger.create({
      trigger: '#beat-03',
      start: 'top 75%',
      end: 'bottom 40%',
      onEnter: () => {
        if (playMode) return;
        shiftLayer({ axis: 'x', layer: 1, dir: 1, duration: 0.75 });
        shiftLayer({ axis: 'z', layer: -1, dir: 1, duration: 0.75 });
      }
    });

    ScrollTrigger.create({
      trigger: '#beat-04',
      start: 'top 75%',
      end: 'bottom 40%',
      onEnter: () => !playMode && shiftLayer({ axis: 'y', layer: -1, dir: -1, duration: 0.65, ease: 'power3.out' })
    });

    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: '#main-content',
        start: 'top top',
        end: 'bottom bottom',
        scrub: 1.15
      }
    });

    tl.to(scrollState, {
      rotX: 0.72,
      rotY: 0.95,
      rotZ: -0.18,
      posX: 0.65,
      posY: -0.15,
      scale: 0.9,
      tumbleSpeed: 0.18,
      duration: 1
    })
      .to(scrollState, {
        rotX: 1.35,
        rotY: 2.15,
        rotZ: 0.42,
        posX: 0.45,
        posY: 0.18,
        scale: 0.86,
        tumbleSpeed: 0.16,
        duration: 1
      })
      .to(scrollState, {
        rotX: 0.615,
        rotY: Math.PI * 1.25,
        rotZ: 0.0,
        posX: 0.75,
        posY: -0.1,
        scale: 0.84,
        tumbleSpeed: 0.12,
        duration: 1
      })
      .to(scrollState, {
        rotX: 1.85,
        rotY: Math.PI * 2.2,
        rotZ: 0.55,
        posX: 0.2,
        posY: -0.25,
        scale: 0.76,
        tumbleSpeed: 0.42,
        duration: 1
      });
  }

  // ResizeObserver
  const handleResize = () => {
    const rect = container.getBoundingClientRect();
    const width = Math.max(1, rect.width);
    const height = Math.max(1, rect.height);
    camera.aspect = width / height;
    camera.position.z = playMode ? (isMobile() ? 10.6 : 8.4) : isMobile() ? 11.4 : 9.4;
    camera.updateProjectionMatrix();
    updatePixelRatio();
    renderer.setSize(width, height, false);
  };

  const resizeObserver = new ResizeObserver(handleResize);
  resizeObserver.observe(container);
  handleResize();

  // Render Loop
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let isVisible = true;
  let rafId = null;
  const clock = new THREE.Clock();

  const onVisibilityChange = () => {
    isVisible = document.visibilityState === 'visible';
    if (isVisible) clock.getDelta();
  };
  document.addEventListener('visibilitychange', onVisibilityChange);

  const intersectionObserver = new IntersectionObserver(
    (entries) => {
      isVisible = entries[0]?.isIntersecting ?? true;
    },
    { threshold: 0.01 }
  );
  intersectionObserver.observe(container);

  function render() {
    rafId = requestAnimationFrame(render);
    if (!isVisible || document.body.classList.contains('is-gate-locked')) return;

    const dt = Math.min(clock.getDelta(), 0.05);
    const elapsed = clock.elapsedTime;
    const audioEnergy = getAudioEnergy ? getAudioEnergy(elapsed) : { bass: 0, mid: 0, overall: 0, live: false };

    if (solvedFlash > 0) solvedFlash = Math.max(0, solvedFlash - dt * 1.4);

    // Audio-reactive + solved celebration emissive glow
    const baseEmissive = audioEnergy.live ? 0.09 + audioEnergy.bass * 0.4 : 0.08 + Math.sin(elapsed * 1.8) * 0.03;
    const targetEmissive = baseEmissive + solvedFlash * 0.85;
    for (const mat of Object.values(tileMaterials)) {
      mat.emissiveIntensity += (targetEmissive - mat.emissiveIntensity) * 0.16;
    }
    rimBlue.intensity = 2.6 + (audioEnergy.live ? audioEnergy.bass * 1.8 : 0);

    if (playMode) {
      // Interactive Play Mode: responsive orbit + centered framing
      playOrbit.rotX += (playOrbit.targetX - playOrbit.rotX) * 0.12;
      playOrbit.rotY += (playOrbit.targetY - playOrbit.rotY) * 0.12;

      parallaxGroup.rotation.x += (0 - parallaxGroup.rotation.x) * 0.12;
      parallaxGroup.rotation.y += (0 - parallaxGroup.rotation.y) * 0.12;

      macroGroup.rotation.x = playOrbit.rotX;
      macroGroup.rotation.y = playOrbit.rotY;
      macroGroup.rotation.z += (0 - macroGroup.rotation.z) * 0.12;

      const targetScale = isMobile() ? 0.92 : 1.08;
      macroGroup.scale.x += (targetScale - macroGroup.scale.x) * 0.12;
      macroGroup.scale.y = macroGroup.scale.x;
      macroGroup.scale.z = macroGroup.scale.x;

      macroGroup.position.x += (0 - macroGroup.position.x) * 0.12;
      macroGroup.position.y += (0 - macroGroup.position.y) * 0.12;
    } else {
      // Ambient Scroll Choreography Mode
      pointer.x += (pointer.targetX - pointer.x) * 0.07;
      pointer.y += (pointer.targetY - pointer.y) * 0.07;

      parallaxGroup.rotation.y = pointer.x * 0.34;
      parallaxGroup.rotation.x = pointer.y * 0.26;

      const idleSpin = reducedMotion ? 0 : elapsed * scrollState.tumbleSpeed;
      const wobble = reducedMotion ? 0 : Math.sin(elapsed * 1.15) * 0.08;
      const floatY = reducedMotion ? 0 : Math.sin(elapsed * 1.35) * 0.16;

      macroGroup.rotation.x = scrollState.rotX + wobble;
      macroGroup.rotation.y = scrollState.rotY + idleSpin;
      macroGroup.rotation.z = scrollState.rotZ + wobble * 0.5;

      const mobileScale = isMobile() ? 0.78 : 1.0;
      const beatPulse = audioEnergy.live && !reducedMotion ? 1 + audioEnergy.bass * 0.045 : 1;
      const s = scrollState.scale * mobileScale * beatPulse;
      macroGroup.scale.set(s, s, s);
      macroGroup.position.set(isMobile() ? 0 : scrollState.posX, scrollState.posY + floatY, 0);
    }

    renderer.render(scene, camera);
  }

  setupScrollChoreography();
  render();

  return {
    shiftLayer,
    scramble,
    undo,
    solve,
    setPlayMode,
    isPlayMode: () => playMode,
    destroy: () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('mouseleave', onPointerLeave);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      renderer.dispose();
    }
  };
}
