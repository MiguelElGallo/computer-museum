// Imported only on entry to Explore 3D. The host owns the animation clock.
import {
  CanvasTexture,
  Color,
  DirectionalLight,
  Fog,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  NeutralToneMapping,
  PCFShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  PointLight,
  Scene,
  SRGBColorSpace,
  Vector3,
  WebGLRenderer,
} from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// Reset poses leave room for the open drive and disk on the right. Coordinates
// here and below are in metres, after Blender's Z-up to glTF Y-up conversion.
const rooms = {
  atari: { file: 'exhibit.glb', target: [0, 0.107, -0.049], eye: [0.32, 0.62, 1.15] },
  se: { file: 'se.glb', target: [0, 0.146, -0.02], eye: [0.41, 0.57, 1.27] },
  performa: { file: 'performa.glb', target: [0, 0.141, 0.011], eye: [0.48, 0.71, 1.46] },
  kaypro: { file: 'kaypro.glb', target: [0, 0.11, -0.035], eye: [0.46, 0.61, 1.28] },
  ti: { file: 'ti.glb', target: [0, 0.1, -0.043], eye: [0.33, 0.67, 1.23] },
  c64: { file: 'c64.glb', target: [0.007, 0.095, -0.046], eye: [0.372, 0.67, 1.25] },
  dtk: { file: 'dtk.glb', target: [0, 0.19, 0.025], eye: [0.48, 0.74, 1.53] },
  amiga: { file: 'amiga.glb', target: [-0.05, 0.084, -0.014], eye: [0.363, 0.723, 1.41] },
};

// Bake grain and soft contact shadows once. The overhead light supplies the
// finer cast shadows, including the cables and the raised lettering.
function walnut(model) {
  const size = 1024;
  const width = 2.2;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  const image = ctx.createImageData(size, size);
  let seed = 1985;
  const noise = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 2 ** 32 - 0.5;
  for (let y = 0; y < size; y++) {
    let line = noise() * 14;
    for (let x = 0; x < size; x++) {
      const row = y + 4 * Math.sin(x * 0.012 + y * 0.025) + 2 * Math.sin(x * 0.023 + y * 0.05);
      line = 0.965 * line + 2 * noise();
      const grain =
        8 * Math.sin(row * 0.4) +
        6 * Math.sin(row * 1.7) +
        4 * Math.sin(row * 3.2) +
        line +
        11 * noise();
      const offset = (y * size + x) * 4;
      image.data[offset] = 100 + grain;
      image.data[offset + 1] = 58 + grain * 0.75;
      image.data[offset + 2] = 32 + grain * 0.45;
      image.data[offset + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);

  // Width, depth and local Z/X offsets for each object touching the desk.
  // The A500 origin sits at its front left. The 1541's spare disk rests
  // on the drive, so its shadow comes from the overhead light alone.
  const footprints = [
    ['DTK', 0.445, 0.41, -0.205],
    ['Enhanced_keyboard', 0.465, 0.18],
    ['Sony', 0.345, 0.289, -0.154],
    ['Macintosh_SE', 0.238, 0.264, -0.122],
    ['Standard_keyboard', 0.418, 0.142],
    ['Performa_400', 0.31, 0.388, -0.194],
    ['Apple_keyboard_II', 0.405, 0.151],
    ['Apple_mouse', 0.058, 0.095],
    ['Kaypro_10', 0.456, 0.33, -0.165],
    ['Kaypro_keyboard', 0.456, 0.202],
    ['TI-99', 0.377, 0.256],
    ['Power_adapter', 0.074, 0.095],
    ['Atari', 0.34, 0.225],
    ['Program', 0.131, 0.168],
    ['Spare_compact', 0.1, 0.064],
    ['Commodore_64', 0.395, 0.205],
    ['Commodore_1541', 0.181, 0.25],
    ['Amiga_500', 0.466, 0.295, -0.151, 0.237],
    ['External_drive_DF1', 0.135, 0.174],
    ['Spare_35', 0.09, 0.094],
    ['Tank_mouse', 0.064, 0.1],
  ];
  const half = size / 2;
  const scale = size / width;
  for (const [prefix, w, d, z = 0, x = 0] of footprints) {
    const item = model.children.find((node) => node.name.startsWith(prefix));
    if (!item) continue;
    ctx.save();
    ctx.translate(half + item.position.x * scale, half + item.position.z * scale);
    ctx.rotate(-item.rotation.y);
    ctx.shadowColor = '#100a08ed';
    ctx.fillStyle = '#25140d';
    for (const blur of [20, 6]) {
      ctx.shadowBlur = blur;
      ctx.fillRect((x - w / 2) * scale, (z - d / 2) * scale, w * scale, d * scale);
    }
    ctx.restore();
  }

  // Let the edge of the tabletop dissolve into the studio in every direction.
  const fade = ctx.createRadialGradient(half, half, half * 0.44, half, half, half);
  fade.addColorStop(0, '#000');
  fade.addColorStop(1, '#0000');
  ctx.globalCompositeOperation = 'destination-in';
  ctx.fillStyle = fade;
  ctx.fillRect(0, 0, size, size);

  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 4;
  const table = new Mesh(
    new PlaneGeometry(width, width),
    new MeshStandardMaterial({ map, roughness: 0.56, transparent: true }),
  );
  table.rotation.x = -Math.PI / 2;
  table.receiveShadow = true;
  table.renderOrder = -1;
  return table;
}

function illuminate(scene, renderer) {
  const room = new RoomEnvironment();
  const generator = new PMREMGenerator(renderer);
  const env = generator.fromScene(room, 0.04, 0.1, 100, { size: 64 });
  generator.dispose();
  room.dispose();
  scene.environment = env.texture;
  scene.environmentIntensity = 0.48;

  const key = new DirectionalLight(0xffe6ce, 2.05);
  key.position.set(-0.6, 1, 0.6);
  key.castShadow = true;
  key.shadow.mapSize.set(1536, 1536);
  key.shadow.radius = 5;
  key.shadow.normalBias = 0.001;
  key.shadow.bias = -0.00012;
  Object.assign(key.shadow.camera, {
    left: -0.77,
    right: 0.77,
    top: 0.77,
    bottom: -0.77,
    near: 0.2,
    far: 2.7,
  });
  key.shadow.camera.updateProjectionMatrix();
  const rim = new DirectionalLight(0xffbe88, 1.55);
  rim.position.set(0.66, 0.64, -0.75);
  const spill = new PointLight(0x397dff, 0.009, 0.35);
  spill.position.set(-0.02, 0.14, 0.06);
  scene.add(key, rim, spill);
  return env;
}

function activityLamp(model, name, drive, color) {
  const lamp = model.getObjectByName(name);
  const { material } = lamp;
  const idle = material.emissive.clone();
  const lit = new Color(color).multiplyScalar(3);
  // A small pool of reflected light falls on the surrounding faceplate.
  const spill = new PointLight(color, 0, 0.025);
  spill.position[drive === 'DF0:' ? 'y' : 'z'] = 0.006;
  lamp.add(spill);
  return (progress) => {
    const active = drive === 'power' ? !!progress : progress?.active && progress.drive === drive;
    material.emissive.copy(active ? lit : idle);
    spill.intensity = active ? 0.000055 : 0;
  };
}

function kayproLights(model) {
  const power = activityLamp(model, 'PowerLED', 'power', 0xff210a);
  const ready = activityLamp(model, 'DriveLED', 'HDD', 0xff210a);
  return (progress) => {
    power(progress);
    ready(progress);
  };
}

function cartridgeTransport(model) {
  const module = model.getObjectByName('Cartridge');
  const start = module.position.z;
  return (progress) => {
    const z = start - 0.087 * (progress?.game ?? 0);
    const moved = module.position.z !== z;
    module.position.z = z;
    return moved;
  };
}

function floppyTransport(model, machine) {
  const amiga = machine === 'amiga';
  const disk = model.getObjectByName('GameDisk');
  const system = model.getObjectByName('SystemDisk');
  const lever = model.getObjectByName('DriveLever');
  const openZ = disk.position.z;
  const openX = system?.position.x;
  const openAngle = lever?.rotation.z;
  const lamps = amiga
    ? [
        activityLamp(model, 'DRIVE_indicator', 'DF0:', 0xff950d),
        activityLamp(model, 'Drive_activity', 'DF1:', 0xff950d),
      ]
    : [activityLamp(model, 'DriveLED', '1541', 0xff320c)];

  // Reconstruct from the original pose so seeking, stopping, and entering
  // the viewer midway through a load all give the same physical positions.
  return (progress, elapsed) => {
    const z = openZ - (amiga ? 0.057 : 0.105) * (progress?.game ?? 0);
    let moved = disk.position.z !== z;
    disk.position.z = z;
    if (amiga) {
      const x = openX - 0.056 * (progress?.os ?? 0);
      moved ||= system.position.x !== x;
      system.position.x = x;
    } else {
      const lock = progress ? Math.max(0, Math.min(1, (elapsed - 0.7) / 0.2)) : 0;
      const angle = openAngle + (lock * Math.PI) / 2;
      moved ||= lever.rotation.z !== angle;
      lever.rotation.z = angle;
    }
    for (const light of lamps) light(progress);
    return moved;
  };
}

function createDrive(model, machine) {
  if (machine === 'atari') return null;
  if (machine === 'dtk') return activityLamp(model, 'DriveLED', 'HDD', 0xff320c);
  if (machine === 'ti') return cartridgeTransport(model);
  if (machine === 'kaypro') return kayproLights(model);
  if (machine === 'se') return activityLamp(model, 'DriveLED', 'HDD', 0x9cff43);
  if (machine === 'performa') return activityLamp(model, 'DriveLED', 'power', 0x9cff43);
  return floppyTransport(model, machine);
}

export async function createOrbit(container, screenCanvas, machine = 'atari') {
  const { file, eye, target } = rooms[machine];
  const scene = new Scene();
  const camera = new PerspectiveCamera(28, 1, 0.002, 8);
  const renderer = new WebGLRenderer({ antialias: true });
  const canvas = renderer.domElement;
  canvas.setAttribute(
    'aria-label',
    '3D exhibit. Drag to orbit, scroll or pinch to zoom, right-drag to pan.',
  );
  canvas.style.display = 'block';
  renderer.toneMapping = NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;

  let controls,
    observer,
    env,
    disposed = false;
  function dispose() {
    if (disposed) return;
    disposed = true;
    observer?.disconnect();
    controls?.dispose();
    const resources = new Set([env]);
    scene.traverse((node) => {
      resources.add(node.shadow);
      if (!node.isMesh) return;
      resources.add(node.geometry);
      for (const material of [].concat(node.material)) {
        resources.add(material);
        for (const value of Object.values(material)) {
          if (value?.isTexture) resources.add(value);
        }
      }
    });
    resources.forEach((resource) => resource?.dispose());
    renderer.dispose();
    renderer.forceContextLoss();
    canvas.remove();
  }

  try {
    const { scene: model } = await new GLTFLoader().loadAsync(
      window.museumFiles?.[file] ?? new URL(file, document.baseURI).href,
    );
    scene.background = new Color(0x152425);
    scene.fog = new Fog(scene.background, 1.65, 2.35);
    scene.add(model, walnut(model));
    env = illuminate(scene, renderer);

    let image;
    model.traverse((node) => {
      if (!node.isMesh) return;
      const mat = node.material;
      if (mat.name === 'Tube glass') {
        image = new CanvasTexture(screenCanvas);
        image.colorSpace = SRGBColorSpace;
        image.flipY = false; // glTF texture coordinates start at the upper left.
        mat.dispose();
        node.material = new MeshBasicMaterial({ map: image, toneMapped: false, fog: false });
      } else if (mat.name === 'Clear acrylic') {
        mat.transparent = true;
        mat.opacity = 0.12;
        mat.depthWrite = false;
        mat.roughness = 0.17;
      } else {
        node.castShadow = node.receiveShadow = true;
      }
    });
    if (!image) throw new Error('The exhibit model has no CRT screen.');

    const drive = createDrive(model, machine);
    const play = model.getObjectByName('PlayKey');
    const keyHeight = play?.position.y;
    const reels = ['ReelLeft', 'ReelRight'].map((name, i) => {
      const reel = model.getObjectByName(name);
      // 4.76 cm/s through the capstan with different tape pack radii.
      return { reel, phase: reel?.rotation.y, speed: 0.0476 / (i ? 0.012 : 0.021) };
    });

    container.appendChild(canvas);
    controls = new OrbitControls(camera, canvas);
    controls.minDistance = 0.11;
    controls.maxDistance = 2.3;
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.zoomToCursor = true;
    controls.enableDamping = true;
    controls.dampingFactor = 0.12;
    const low = new Vector3(-0.34, 0.008, -0.42);
    const high = new Vector3(0.39, 0.32, 0.33);
    function reset() {
      controls.enableDamping = false;
      controls.update();
      controls.target.set(...target);
      camera.position.set(...eye);
      controls.update();
      controls.enableDamping = true;
    }
    function resize() {
      const w = container.clientWidth || 1;
      const h = container.clientHeight || 1;
      camera.aspect = w / h;
      camera.fov = Math.max(28, (360 / Math.PI) * Math.atan(0.3 / camera.aspect));
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
      renderer.setSize(w, h);
    }
    observer = new ResizeObserver(resize);
    observer.observe(container);
    resize();
    reset();
    let dirty = true,
      lastPaint = 0;
    controls.addEventListener('change', () => {
      dirty = true;
    });
    function update(seconds, playing, progress, elapsed = 0) {
      if (disposed) return;
      if (drive?.(progress, elapsed)) {
        renderer.shadowMap.needsUpdate = true;
        dirty = true;
      }
      if (play) play.position.y = keyHeight - (playing ? 0.0038 : 0);
      for (const { reel, phase, speed } of reels) {
        if (reel) reel.rotation.y = phase + seconds * speed;
      }
      controls.update();
      controls.target.clamp(low, high);
      const distance = controls.getDistance();
      scene.fog.near = distance + 0.35;
      scene.fog.far = distance + 0.96;
      // Refresh a paused screen or blinking cursor without redrawing an
      // idle scene at monitor refresh rate. Damping generates change events.
      const now = performance.now();
      if (!dirty && !playing && now - lastPaint < 100) return;
      lastPaint = now;
      dirty = false;
      image.needsUpdate = true;
      renderer.render(scene, camera);
    }

    update(0, false);
    return { dispose, reset, update };
  } catch (error) {
    dispose();
    throw error;
  }
}
