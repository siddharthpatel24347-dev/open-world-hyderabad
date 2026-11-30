
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9dbbd1);
scene.fog = new THREE.Fog(0x9dbbd1, 150, 1400);

const camera = new THREE.PerspectiveCamera(
  65,
  innerWidth / innerHeight,
  0.1,
  3000
);

const renderer = new THREE.WebGLRenderer({
  antialias: true,
  powerPreference: "high-performance"
});

renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;
document.body.appendChild(renderer.domElement);

// LIGHTING
const skyLight = new THREE.HemisphereLight(
  0xc9e5ff,
  0x4b443c,
  1.7
);
scene.add(skyLight);

const sun = new THREE.DirectionalLight(0xffe0bc, 3);
sun.position.set(200, 350, 150);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -400;
sun.shadow.camera.right = 400;
sun.shadow.camera.top = 400;
sun.shadow.camera.bottom = -400;
scene.add(sun);

// GROUND
const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(3000, 3000),
  new THREE.MeshStandardMaterial({
    color: 0x66735e,
    roughness: 1
  })
);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

// PLAYER
const player = new THREE.Group();
scene.add(player);

const playerPlaceholder = new THREE.Mesh(
  new THREE.CapsuleGeometry(0.45, 0.9, 5, 12),
  new THREE.MeshStandardMaterial({ color: 0x315c94 })
);
playerPlaceholder.position.y = 1;
player.add(playerPlaceholder);

// MODEL LOADER
const loader = new GLTFLoader();

function loadModel(path, position, scale, target, label) {
  return new Promise((resolve) => {
    loader.load(
      path,
      (gltf) => {
        const model = gltf.scene;
        model.position.set(...position);
        model.scale.setScalar(scale);

        model.traverse((obj) => {
          if (obj.isMesh) {
            obj.castShadow = true;
            obj.receiveShadow = true;
          }
        });

        target.add(model);
        resolve(true);
      },
      undefined,
      () => {
        console.warn("Model not found:", path);
        resolve(false);
      }
    );
  });
}

// COLLISION OBJECTS
const obstacles = [];

function addObstacle(position, size) {
  obstacles.push({
    minX: position[0] - size[0] / 2,
    maxX: position[0] + size[0] / 2,
    minZ: position[2] - size[2] / 2,
    maxZ: position[2] + size[2] / 2
  });
}

// CITY ROAD NETWORK
const roadMat = new THREE.MeshStandardMaterial({
  color: 0x303438,
  roughness: 0.92
});

function makeRoad(x, z, width, length, rotation = 0) {
  const road = new THREE.Mesh(
    new THREE.PlaneGeometry(width, length),
    roadMat
  );

  road.rotation.x = -Math.PI / 2;
  road.rotation.z = rotation;
  road.position.set(x, 0.035, z);
  road.receiveShadow = true;
  scene.add(road);
}

for (let i = -5; i <= 5; i++) {
  makeRoad(i * 150, 0, 24, 1500);
  makeRoad(0, i * 150, 1500, 24, Math.PI / 2);
}

// REAL MODEL ASSET PATHS
// Upload actual licensed GLB files to these locations.
const buildingPositions = [];

for (let x = -600; x <= 600; x += 150) {
  for (let z = -600; z <= 600; z += 150) {
    if (Math.abs(x % 300) < 30 || Math.abs(z % 300) < 30) {
      continue;
    }

    buildingPositions.push([x + 35, 0, z + 35]);
  }
}

const buildingContainer = new THREE.Group();
scene.add(buildingContainer);

const buildingTasks = buildingPositions.map((pos) => {
  addObstacle(pos, [35, 50, 35]);

  return loadModel(
    "assets/buildings/building.glb",
    pos,
    1,
    buildingContainer,
    "building"
  );
});

// LOAD PLAYER MODEL
let playerModelLoaded = false;

const characterGroup = new THREE.Group();
player.add(characterGroup);

loadModel(
  "assets/characters/player.glb",
  [0, 0, 0],
  1,
  characterGroup,
  "player"
).then((success) => {
  playerModelLoaded = success;
  if (success) playerPlaceholder.visible = false;
});

// LOAD CITY VEHICLES
const vehicles = new THREE.Group();
scene.add(vehicles);

const vehiclePositions = [
  [12, 0, 12],
  [-12, 0, 12],
  [12, 0, -12]
];

for (const pos of vehiclePositions) {
  loadModel(
    "assets/cars/car.glb",
    pos,
    1,
    vehicles,
    "car"
  );
}

// MOVEMENT
const keys = {};
let yaw = 0;
let pitch = 0.25;
let dragging = false;
let lastX = 0;
let lastY = 0;
let night = false;

window.addEventListener("keydown", (e) => {
  keys[e.key.toLowerCase()] = true;

  if (e.key.toLowerCase() === "n") {
    toggleNight();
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

  yaw -= (e.clientX - lastX) * 0.004;
  pitch = THREE.MathUtils.clamp(
    pitch + (e.clientY - lastY) * 0.002,
    -0.15,
    0.8
  );

  lastX = e.clientX;
  lastY = e.clientY;
});

function blocked(x, z) {
  if (Math.abs(x) > 1400 || Math.abs(z) > 1400) {
    return true;
  }

  return obstacles.some((o) =>
    x > o.minX && x < o.maxX &&
    z > o.minZ && z < o.maxZ
  );
}

function toggleNight() {
  night = !night;

  if (night) {
    scene.background.set(0x071321);
    scene.fog.color.set(0x071321);
    skyLight.intensity = 0.45;
    sun.intensity = 0.2;
    document.getElementById("clock").textContent = "NIGHT";
  } else {
    scene.background.set(0x9dbbd1);
    scene.fog.color.set(0x9dbbd1);
    skyLight.intensity = 1.7;
    sun.intensity = 3;
    document.getElementById("clock").textContent = "DAY";
  }
}

document.getElementById("nightButton")
  .addEventListener("click", toggleNight);

// CAMERA
function updateCamera() {
  const distance = 12;
  const height = 5 + pitch * 5;

  camera.position.set(
    player.position.x + Math.sin(yaw) * distance,
    player.position.y + height,
    player.position.z + Math.cos(yaw) * distance
  );

  camera.lookAt(
    player.position.x,
    player.position.y + 1.4,
    player.position.z
  );
}

// GAME LOOP
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);

  const dt = Math.min(clock.getDelta(), 0.05);
  const speed = keys.shift ? 16 : 9;

  let forward = Number(!!keys.w) - Number(!!keys.s);
  let side = Number(!!keys.d) - Number(!!keys.a);

  const length = Math.hypot(forward, side);

  if (length > 0) {
    forward /= length;
    side /= length;

    const dx =
      (Math.sin(yaw) * forward + Math.cos(yaw) * side) *
      speed * dt;

    const dz =
      (Math.cos(yaw) * forward - Math.sin(yaw) * side) *
      speed * dt;

    const nextX = player.position.x + dx;
    const nextZ = player.position.z + dz;

    if (!blocked(nextX, player.position.z)) {
      player.position.x = nextX;
    }

    if (!blocked(player.position.x, nextZ)) {
      player.position.z = nextZ;
    }

    player.rotation.y = Math.atan2(dx, dz);
  }

  document.getElementById("speed").textContent =
    Math.round(length * speed * 3.6) + " KM/H";

  updateCamera();
  renderer.render(scene, camera);
}

updateCamera();
animate();

// LOADING COMPLETE
Promise.all(buildingTasks).then(() => {
  document.getElementById("loading").style.display = "none";
});

// ERROR DISPLAY
window.addEventListener("error", (e) => {
  const error = document.getElementById("error");
  error.textContent = "Game error: " + e.message;
  error.style.display = "block";
});

// RESIZE
window.addEventListener("resize", () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});
