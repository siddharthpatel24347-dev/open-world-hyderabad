
import * as THREE from "three";

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x8bb8d8);
scene.fog = new THREE.Fog(0x8bb8d8, 120, 650);

const camera = new THREE.PerspectiveCamera(
  65,
  window.innerWidth / window.innerHeight,
  0.1,
  1000
);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1;
document.body.appendChild(renderer.domElement);

// LIGHTING
const ambientLight = new THREE.HemisphereLight(0xc7e4ff, 0x45413a, 2);
scene.add(ambientLight);

const sun = new THREE.DirectionalLight(0xffe0b0, 3);
sun.position.set(100, 160, 80);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -250;
sun.shadow.camera.right = 250;
sun.shadow.camera.top = 250;
sun.shadow.camera.bottom = -250;
scene.add(sun);

// MATERIALS
const groundMaterial = new THREE.MeshStandardMaterial({
  color: 0x65715e,
  roughness: 1
});

const roadMaterial = new THREE.MeshStandardMaterial({
  color: 0x292d32,
  roughness: 0.95
});

const lineMaterial = new THREE.MeshStandardMaterial({
  color: 0xe8dfc4,
  roughness: 0.8
});

const buildingColors = [
  "#a99e8c", "#b9b2a5", "#777d83",
  "#c1b49d", "#8e999c", "#a68c78"
];

// GROUND
const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(600, 600),
  groundMaterial
);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

// ROADS
const roadPositions = [-160, -80, 0, 80, 160];

for (const p of roadPositions) {
  const roadX = new THREE.Mesh(
    new THREE.PlaneGeometry(600, 18),
    roadMaterial
  );
  roadX.rotation.x = -Math.PI / 2;
  roadX.position.set(0, 0.025, p);
  roadX.receiveShadow = true;
  scene.add(roadX);

  const roadZ = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 600),
    roadMaterial
  );
  roadZ.rotation.x = -Math.PI / 2;
  roadZ.position.set(p, 0.03, 0);
  roadZ.receiveShadow = true;
  scene.add(roadZ);

  for (let i = -280; i <= 280; i += 12) {
    const dashX = new THREE.Mesh(
      new THREE.PlaneGeometry(5, 0.18),
      lineMaterial
    );
    dashX.rotation.x = -Math.PI / 2;
    dashX.position.set(i, 0.06, p);
    scene.add(dashX);

    const dashZ = new THREE.Mesh(
      new THREE.PlaneGeometry(0.18, 5),
      lineMaterial
    );
    dashZ.rotation.x = -Math.PI / 2;
    dashZ.position.set(p, 0.065, i);
    scene.add(dashZ);
  }
}

// PROCEDURAL BUILDING FACADE TEXTURE
function makeFacadeTexture(baseColor) {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 512;

  const ctx = canvas.getContext("2d");
  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, 256, 512);

  // Wall texture
  for (let i = 0; i < 1200; i++) {
    const shade = Math.random() > 0.5 ? 255 : 0;
    ctx.fillStyle = `rgba(${shade},${shade},${shade},0.025)`;
    ctx.fillRect(Math.random() * 256, Math.random() * 512, 3, 3);
  }

  // Windows
  for (let y = 24; y < 500; y += 48) {
    for (let x = 16; x < 250; x += 42) {
      ctx.fillStyle = "#263b4b";
      ctx.fillRect(x, y, 25, 31);

      ctx.fillStyle = "#9eb8c3";
      ctx.fillRect(x + 3, y + 3, 19, 3);

      ctx.fillStyle = "#526775";
      ctx.fillRect(x + 11, y, 2, 31);

      ctx.fillStyle = "#d3c6a5";
      ctx.fillRect(x - 2, y + 31, 29, 4);
    }
  }

  // Floor separators
  ctx.fillStyle = "rgba(30,30,30,0.2)";
  for (let y = 0; y < 512; y += 48) {
    ctx.fillRect(0, y, 256, 3);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return texture;
}

// CITY BUILDINGS
const colliders = [];

function createBuilding(x, z, width, depth, height) {
  const color = buildingColors[
    Math.floor(Math.random() * buildingColors.length)
  ];

  const texture = makeFacadeTexture(color);

  const material = new THREE.MeshStandardMaterial({
    map: texture,
    roughness: 0.85,
    metalness: 0.05
  });

  const building = new THREE.Mesh(
    new THREE.BoxGeometry(width, height, depth),
    material
  );

  building.position.set(x, height / 2, z);
  building.castShadow = true;
  building.receiveShadow = true;
  scene.add(building);

  // Rooftop
  const roof = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.5, 1, depth + 0.5),
    new THREE.MeshStandardMaterial({ color: 0x77736b })
  );
  roof.position.set(x, height + 0.5, z);
  roof.castShadow = true;
  scene.add(roof);

  // Rooftop water tank
  const tank = new THREE.Mesh(
    new THREE.CylinderGeometry(1.4, 1.4, 2.5, 12),
    new THREE.MeshStandardMaterial({
      color: 0x777f83,
      metalness: 0.4,
      roughness: 0.55
    })
  );
  tank.position.set(x + width * 0.2, height + 2.2, z);
  scene.add(tank);

  colliders.push({
    minX: x - width / 2 - 1.2,
    maxX: x + width / 2 + 1.2,
    minZ: z - depth / 2 - 1.2,
    maxZ: z + depth / 2 + 1.2
  });
}

// Four building blocks between road lines
const blockCenters = [-120, -40, 40, 120];

for (const bx of blockCenters) {
  for (const bz of blockCenters) {
    const positions = [
      [-11, -11], [11, -11],
      [-11, 11], [11, 11]
    ];

    for (const [ox, oz] of positions) {
      const h = 16 + Math.random() * 48;
      createBuilding(
        bx + ox,
        bz + oz,
        13 + Math.random() * 3,
        13 + Math.random() * 3,
        h
      );
    }
  }
}

// STREET LIGHTS
function createStreetLight(x, z) {
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.25, 8, 8),
    new THREE.MeshStandardMaterial({ color: 0x30363a, metalness: 0.7 })
  );
  pole.position.set(x, 4, z);
  pole.castShadow = true;
  scene.add(pole);

  const arm = new THREE.Mesh(
    new THREE.BoxGeometry(2, 0.18, 0.18),
    new THREE.MeshStandardMaterial({ color: 0x30363a })
  );
  arm.position.set(x + 0.8, 7.5, z);
  scene.add(arm);

  const bulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.35, 12, 12),
    new THREE.MeshStandardMaterial({
      color: 0xffe2a1,
      emissive: 0xffc36a,
      emissiveIntensity: 0.4
    })
  );
  bulb.position.set(x + 1.7, 7.3, z);
  scene.add(bulb);
}

for (let p = -180; p <= 180; p += 40) {
  for (const r of roadPositions) {
    createStreetLight(r + 11, p);
    createStreetLight(p, r - 11);
  }
}

// SIMPLE PARKED CARS
function createCar(x, z, color) {
  const car = new THREE.Group();

  const body = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 1, 6),
    new THREE.MeshStandardMaterial({
      color,
      metalness: 0.45,
      roughness: 0.35
    })
  );
  body.position.y = 1;
  body.castShadow = true;
  car.add(body);

  const cabin = new THREE.Mesh(
    new THREE.BoxGeometry(2.5, 1.1, 3),
    new THREE.MeshStandardMaterial({
      color: 0x263d4c,
      metalness: 0.4,
      roughness: 0.2
    })
  );
  cabin.position.set(0, 2, -0.3);
  car.add(cabin);

  for (const wx of [-1.65, 1.65]) {
    for (const wz of [-1.9, 1.9]) {
      const wheel = new THREE.Mesh(
        new THREE.CylinderGeometry(0.48, 0.48, 0.3, 16),
        new THREE.MeshStandardMaterial({ color: 0x151515 })
      );
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(wx, 0.55, wz);
      car.add(wheel);
    }
  }

  car.position.set(x, 0, z);
  scene.add(car);
}

createCar(-5, 12, 0xc52e2e);
createCar(5, 12, 0xeeeeee);
createCar(-5, -12, 0x2459a6);
createCar(5, -12, 0xd5a52a);

// TREES
function createTree(x, z) {
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.35, 0.5, 4, 8),
    new THREE.MeshStandardMaterial({ color: 0x59402b })
  );
  trunk.position.set(x, 2, z);
  trunk.castShadow = true;
  scene.add(trunk);

  const leaves = new THREE.Mesh(
    new THREE.SphereGeometry(2.5, 10, 10),
    new THREE.MeshStandardMaterial({ color: 0x315c37, roughness: 1 })
  );
  leaves.position.set(x, 5, z);
  leaves.castShadow = true;
  scene.add(leaves);
}

for (let p = -140; p <= 140; p += 40) {
  createTree(p, 13);
  createTree(p, -13);
}

// PLAYER CHARACTER
const player = new THREE.Group();

const body = new THREE.Mesh(
  new THREE.CapsuleGeometry(0.65, 1.1, 4, 8),
  new THREE.MeshStandardMaterial({ color: 0x263f68, roughness: 0.8 })
);
body.position.y = 1.35;
body.castShadow = true;
player.add(body);

const head = new THREE.Mesh(
  new THREE.SphereGeometry(0.42, 16, 16),
  new THREE.MeshStandardMaterial({ color: 0xc58f6c })
);
head.position.y = 2.45;
head.castShadow = true;
player.add(head);

const playerGroup = new THREE.Group();
playerGroup.add(player);
playerGroup.position.set(0, 0, 25);
scene.add(playerGroup);

// MOVEMENT
const keys = {};
let yaw = 0;
let cameraPitch = 0.22;
let dragging = false;
let lastX = 0;
let lastY = 0;
let isNight = false;
let speedValue = 0;

window.addEventListener("keydown", (e) => {
  keys[e.key.toLowerCase()] = true;

  if (e.key.toLowerCase() === "n") {
    toggleDayNight();
  }
});

window.addEventListener("keyup", (e) => {
  keys[e.key.toLowerCase()] = false;
});

renderer.domElement.addEventListener("pointerdown", (e) => {
  dragging = true;
  lastX = e.clientX;
  lastY = e.clientY;
  renderer.domElement.setPointerCapture(e.pointerId);
});

renderer.domElement.addEventListener("pointerup", () => {
  dragging = false;
});

renderer.domElement.addEventListener("pointermove", (e) => {
  if (!dragging) return;

  const dx = e.clientX - lastX;
  const dy = e.clientY - lastY;

  yaw -= dx * 0.005;
  cameraPitch = THREE.MathUtils.clamp(
    cameraPitch + dy * 0.003,
    -0.15,
    0.8
  );

  lastX = e.clientX;
  lastY = e.clientY;
});

// COLLISION
function collides(x, z) {
  if (Math.abs(x) > 285 || Math.abs(z) > 285) return true;

  return colliders.some((b) =>
    x > b.minX && x < b.maxX &&
    z > b.minZ && z < b.maxZ
  );
}

// CAMERA
const cameraTarget = new THREE.Vector3();

function updateCamera() {
  const distance = 10;
  const height = 4 + cameraPitch * 7;

  const offsetX = Math.sin(yaw) * distance;
  const offsetZ = Math.cos(yaw) * distance;

  camera.position.set(
    playerGroup.position.x + offsetX,
    playerGroup.position.y + height,
    playerGroup.position.z + offsetZ
  );

  cameraTarget.set(
    playerGroup.position.x,
    playerGroup.position.y + 1.5,
    playerGroup.position.z
  );

  camera.lookAt(cameraTarget);
}

// DAY / NIGHT
function toggleDayNight() {
  isNight = !isNight;

  if (isNight) {
    scene.background.set(0x071323);
    scene.fog.color.set(0x071323);
    ambientLight.intensity = 0.35;
    sun.intensity = 0.25;
    sun.color.set(0x7895c4);
    document.getElementById("clock").textContent = "NIGHT";
  } else {
    scene.background.set(0x8bb8d8);
    scene.fog.color.set(0x8bb8d8);
    ambientLight.intensity = 2;
    sun.intensity = 3;
    sun.color.set(0xffe0b0);
    document.getElementById("clock").textContent = "DAY";
  }
}

document.getElementById("dayNight").addEventListener("click", toggleDayNight);

// GAME LOOP
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);

  const delta = Math.min(clock.getDelta(), 0.05);
  const moveSpeed = keys["shift"] ? 18 : 10;

  let forward = 0;
  let sideways = 0;

  if (keys["w"]) forward += 1;
  if (keys["s"]) forward -= 1;
  if (keys["a"]) sideways += 1;
  if (keys["d"]) sideways -= 1;

  const inputLength = Math.hypot(forward, sideways);

  if (inputLength > 0) {
    forward /= inputLength;
    sideways /= inputLength;

    const moveX =
      (Math.sin(yaw) * forward + Math.cos(yaw) * sideways) *
      moveSpeed * delta;

    const moveZ =
      (Math.cos(yaw) * forward - Math.sin(yaw) * sideways) *
      moveSpeed * delta;

    const nextX = playerGroup.position.x + moveX;
    const nextZ = playerGroup.position.z + moveZ;

    if (!collides(nextX, playerGroup.position.z)) {
      playerGroup.position.x = nextX;
    }

    if (!collides(playerGroup.position.x, nextZ)) {
      playerGroup.position.z = nextZ;
    }

    player.rotation.y = Math.atan2(moveX, moveZ);
    speedValue = moveSpeed;
  } else {
    speedValue = 0;
  }

  document.getElementById("speed").textContent =
    "SPEED " + Math.round(speedValue);

  updateCamera();
  renderer.render(scene, camera);
}

updateCamera();
animate();

window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

document.getElementById("loading").style.display = "none";
