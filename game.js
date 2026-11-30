
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";

/* ============================================================
   OPEN WORLD: HYDERABAD
   Browser open-world game prototype
   ============================================================ */

/* -------------------- GAME CONFIGURATION -------------------- */

const CONFIG = {
    citySize: 1200,
    roadWidth: 18,
    blockSize: 90,
    buildingCount: 180,
    carCount: 18,
    playerSpeed: 18,
    runSpeed: 30,
    cameraSensitivity: 0.002,
    movementSensitivity: 1,
    dayDuration: 180,
    worldFog: 0.003,
    maxDelta: 0.05
};

const GAME = {
    started: false,
    paused: false,
    running: false,
    day: true,
    time: 12,
    speed: 0,
    location: "Hyderabad",
    weather: "Clear",
    messageTimer: 0,
    pointerLocked: false,
    fullscreen: false
};

/* -------------------- DOM REFERENCES -------------------- */

const $ = id => document.getElementById(id);

const UI = {
    loading: $("loading"),
    loadingText: $("loadingText"),
    mainMenu: $("mainMenu"),
    startButton: $("startButton"),
    continueButton: $("continueButton"),
    gameScreen: $("gameScreen"),
    hud: $("hud"),
    location: $("location"),
    gameTime: $("gameTime"),
    weather: $("weather"),
    speed: $("speed"),
    pauseButton: $("pauseButton"),
    pauseMenu: $("pauseMenu"),
    resumeButton: $("resumeButton"),
    restartButton: $("restartButton"),
    pauseSettingsButton: $("pauseSettingsButton"),
    exitButton: $("exitButton"),
    locationInfo: $("locationInfo"),
    locationName: $("locationName"),
    missionPanel: $("missionPanel"),
    missionTitle: $("missionTitle"),
    missionDescription: $("missionDescription"),
    vehiclePanel: $("vehiclePanel"),
    vehicleName: $("vehicleName"),
    vehicleStatus: $("vehicleStatus"),
    mapPanel: $("mapPanel"),
    miniMap: $("miniMap"),
    mapLocation: $("mapLocation"),
    message: $("message"),
    crosshair: $("crosshair"),
    notifications: $("notifications"),
    notificationText: $("notificationText"),
    dayNightButton: $("dayNightButton"),
    controlsGuide: $("controlsGuide"),
    settingsMenu: $("settingsMenu"),
    closeSettingsButton: $("closeSettingsButton"),
    fullscreenButton: $("fullscreenButton"),
    interfaceScale: $("interfaceScale"),
    cameraSensitivity: $("cameraSensitivity"),
    movementSensitivity: $("movementSensitivity"),
    masterVolume: $("masterVolume"),
    saveSettingsButton: $("saveSettingsButton"),
    cityMenu: $("cityMenu"),
    closeCityButton: $("closeCityButton"),
    aboutMenu: $("aboutMenu"),
    closeAboutButton: $("closeAboutButton"),
    moveForward: $("moveForward"),
    moveLeft: $("moveLeft"),
    moveBackward: $("moveBackward"),
    moveRight: $("moveRight"),
    mobileRun: $("mobileRun"),
    mobilePause: $("mobilePause"),
    error: $("error"),
    errorText: $("errorText"),
    errorCloseButton: $("errorCloseButton")
};

/* -------------------- THREE.JS VARIABLES -------------------- */

let scene;
let camera;
let renderer;
let clock;
let player;
let playerBody;
let cameraPivot;
let sun;
let ambientLight;
let hemisphereLight;
let worldGroup;
let roadGroup;
let buildingGroup;
let vehicleGroup;
let lampGroup;
let sky;
let ground;
let minimapContext;

const keys = {};
const mobileKeys = {};

const vehicles = [];
const buildings = [];
const roadLights = [];

const tempVector = new THREE.Vector3();
const cameraTarget = new THREE.Vector3();
const raycaster = new THREE.Raycaster();

let cameraYaw = 0;
let cameraPitch = -0.22;
let cameraDistance = 10;
let mouseSensitivity = CONFIG.cameraSensitivity;
let movementSensitivity = 1;

let moveDirection = new THREE.Vector3();
let velocity = new THREE.Vector3();
let desiredCameraPosition = new THREE.Vector3();

let lastTime = 0;
let frameCounter = 0;

/* -------------------- MATERIAL LIBRARY -------------------- */

const MATERIALS = {
    asphalt: new THREE.MeshStandardMaterial({
        color: 0x292d32,
        roughness: 0.95
    }),

    roadLine: new THREE.MeshStandardMaterial({
        color: 0xe5e0c8,
        roughness: 0.8
    }),

    pavement: new THREE.MeshStandardMaterial({
        color: 0x85827b,
        roughness: 1
    }),

    grass: new THREE.MeshStandardMaterial({
        color: 0x536c46,
        roughness: 1
    }),

    concrete: new THREE.MeshStandardMaterial({
        color: 0xaaa69c,
        roughness: 0.95
    }),

    glass: new THREE.MeshStandardMaterial({
        color: 0x567c91,
        roughness: 0.2,
        metalness: 0.25
    }),

    darkGlass: new THREE.MeshStandardMaterial({
        color: 0x263e4b,
        roughness: 0.25,
        metalness: 0.2
    }),

    white: new THREE.MeshStandardMaterial({
        color: 0xe4e0d8,
        roughness: 0.8
    }),

    player: new THREE.MeshStandardMaterial({
        color: 0x243b57,
        roughness: 0.8
    }),

    skin: new THREE.MeshStandardMaterial({
        color: 0xb98261,
        roughness: 0.9
    }),

    black: new THREE.MeshStandardMaterial({
        color: 0x17191b,
        roughness: 0.85
    }),

    yellow: new THREE.MeshStandardMaterial({
        color: 0xd5a52c,
        roughness: 0.7
    }),

    red: new THREE.MeshStandardMaterial({
        color: 0xa63e36,
        roughness: 0.75
    })
};

/* -------------------- INITIALIZATION -------------------- */

function initializeGame() {
    try {
        updateLoading("Preparing the city...");

        clock = new THREE.Clock();

        createScene();
        createCamera();
        createRenderer();
        createLighting();
        createGround();
        createRoadNetwork();
        createBuildings();
        createStreetLights();
        createPlayer();
        createVehicles();
        createSky();
        createMinimap();
        setupControls();
        setupButtons();
        setupWindowEvents();

        window.addEventListener("resize", resizeRenderer);

        updateLoading("City ready");

        setTimeout(() => {
            if (UI.loading) {
                UI.loading.style.display = "none";
            }
        }, 800);

        animate();

    } catch (error) {
        console.error("Game initialization failed:", error);
        showError("Game could not start: " + error.message);
    }
}

/* -------------------- SCENE -------------------- */

function createScene() {
    scene = new THREE.Scene();

    scene.background = new THREE.Color(0x9ab8d0);

    scene.fog = new THREE.FogExp2(
        0x9ab8d0,
        CONFIG.worldFog
    );

    worldGroup = new THREE.Group();
    roadGroup = new THREE.Group();
    buildingGroup = new THREE.Group();
    vehicleGroup = new THREE.Group();
    lampGroup = new THREE.Group();

    scene.add(worldGroup);
    worldGroup.add(roadGroup);
    worldGroup.add(buildingGroup);
    worldGroup.add(vehicleGroup);
    worldGroup.add(lampGroup);
}

/* -------------------- CAMERA -------------------- */

function createCamera() {
    camera = new THREE.PerspectiveCamera(
        65,
        window.innerWidth / window.innerHeight,
        0.1,
        1500
    );

    camera.position.set(0, 6, 12);
}

/* -------------------- RENDERER -------------------- */

function createRenderer() {
    renderer = new THREE.WebGLRenderer({
        antialias: true,
        powerPreference: "high-performance"
    });

    renderer.setPixelRatio(
        Math.min(window.devicePixelRatio, 1.75)
    );

    renderer.setSize(
        window.innerWidth,
        window.innerHeight
    );

    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    renderer.outputColorSpace = THREE.SRGBColorSpace;

    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;

    renderer.domElement.id = "gameCanvas";

    renderer.domElement.style.position = "absolute";
    renderer.domElement.style.inset = "0";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.zIndex = "0";

    const host = UI.gameScreen || document.body;

    host.appendChild(renderer.domElement);
}

/* -------------------- LIGHTING -------------------- */

function createLighting() {
    hemisphereLight = new THREE.HemisphereLight(
        0xd8eaff,
        0x4a493c,
        1.5
    );

    scene.add(hemisphereLight);

    ambientLight = new THREE.AmbientLight(
        0xffffff,
        0.4
    );

    scene.add(ambientLight);

    sun = new THREE.DirectionalLight(
        0xffe5bd,
        2.3
    );

    sun.position.set(100, 150, 70);
    sun.castShadow = true;

    sun.shadow.mapSize.width = 1024;
    sun.shadow.mapSize.height = 1024;

    sun.shadow.camera.left = -100;
    sun.shadow.camera.right = 100;
    sun.shadow.camera.top = 100;
    sun.shadow.camera.bottom = -100;

    sun.shadow.bias = -0.0003;

    scene.add(sun);
}

/* -------------------- GROUND -------------------- */

function createGround() {
    const geometry = new THREE.PlaneGeometry(
        CONFIG.citySize,
        CONFIG.citySize
    );

    ground = new THREE.Mesh(
        geometry,
        MATERIALS.grass
    );

    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.08;
    ground.receiveShadow = true;

    worldGroup.add(ground);
}

/* -------------------- ROAD NETWORK -------------------- */

function createRoadNetwork() {
    const size = CONFIG.citySize;
    const spacing = CONFIG.blockSize;
    const roadWidth = CONFIG.roadWidth;

    for (let x = -size / 2; x <= size / 2; x += spacing) {
        createRoad(x, 0, 0, size, roadWidth);
    }

    for (let z = -size / 2; z <= size / 2; z += spacing) {
        createRoad(0, z, size, 0, roadWidth);
    }

    createRoadMarkings();
    createPavements();
    createCrossings();
}

function createRoad(x, z, width, depth) {
    const roadGeometry = new THREE.PlaneGeometry(
        width || CONFIG.roadWidth,
        depth || CONFIG.roadWidth
    );

    const road = new THREE.Mesh(
        roadGeometry,
        MATERIALS.asphalt
    );

    road.rotation.x = -Math.PI / 2;
    road.position.set(x, 0.01, z);
    road.receiveShadow = true;

    roadGroup.add(road);
}

function createRoadMarkings() {
    const spacing = CONFIG.blockSize;
    const size = CONFIG.citySize;

    for (let x = -size / 2; x <= size / 2; x += spacing) {
        for (let z = -size / 2; z < size / 2; z += 12) {
            createLine(x, 0.04, z, 0.25, 4);
        }
    }

    for (let z = -size / 2; z <= size / 2; z += spacing) {
        for (let x = -size / 2; x < size / 2; x += 12) {
            createLine(x, 0.04, z, 4, 0.25);
        }
    }
}

function createLine(x, y, z, width, depth) {
    const line = new THREE.Mesh(
        new THREE.BoxGeometry(width, 0.03, depth),
        MATERIALS.roadLine
    );

    line.position.set(x, y, z);
    roadGroup.add(line);
}

function createPavements() {
    const spacing = CONFIG.blockSize;
    const size = CONFIG.citySize;
    const width = CONFIG.roadWidth / 2 + 2;

    for (let x = -size / 2; x <= size / 2; x += spacing) {
        for (let z = -size / 2; z <= size / 2; z += spacing) {
            createPavement(x - width, z, 2, spacing);
            createPavement(x + width, z, 2, spacing);
            createPavement(x, z - width, spacing, 2);
            createPavement(x, z + width, spacing, 2);
        }
    }
}

function createPavement(x, z, width, depth) {
    const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(width, 0.18, depth),
        MATERIALS.pavement
    );

    mesh.position.set(x, 0.1, z);
    mesh.receiveShadow = true;

    roadGroup.add(mesh);
}

function createCrossings() {
    const spacing = CONFIG.blockSize;
    const size = CONFIG.citySize;

    for (let x = -size / 2; x <= size / 2; x += spacing) {
        for (let z = -size / 2; z <= size / 2; z += spacing) {
            for (let i = -4; i <= 4; i++) {
                const stripeA = new THREE.Mesh(
                    new THREE.BoxGeometry(1.1, 0.035, 0.55),
                    MATERIALS.white
                );

                stripeA.position.set(x + i * 1.5, 0.07, z + 12);
                roadGroup.add(stripeA);

                const stripeB = new THREE.Mesh(
                    new THREE.BoxGeometry(0.55, 0.035, 1.1),
                    MATERIALS.white
                );

                stripeB.position.set(x + 12, 0.07, z + i * 1.5);
                roadGroup.add(stripeB);
            }
        }
    }
}

/* -------------------- BUILDINGS -------------------- */

function createBuildings() {
    const spacing = CONFIG.blockSize;
    const citySize = CONFIG.citySize;

    for (let x = -citySize / 2 + spacing / 2;
         x < citySize / 2;
         x += spacing) {

        for (let z = -citySize / 2 + spacing / 2;
             z < citySize / 2;
             z += spacing) {

            if (Math.abs(x) < spacing && Math.abs(z) < spacing) {
                createCentralPlaza(x, z);
                continue;
            }

            createBuildingBlock(x, z);
        }
    }
}

function createBuildingBlock(centerX, centerZ) {
    const count = 2 + Math.floor(Math.random() * 3);

    for (let i = 0; i < count; i++) {
        const offsetX = (Math.random() - 0.5) * 48;
        const offsetZ = (Math.random() - 0.5) * 48;

        const width = 12 + Math.random() * 14;
        const depth = 12 + Math.random() * 14;
        const floors = 2 + Math.floor(Math.random() * 12);
        const height = floors * 3.2;

        const x = centerX + offsetX;
        const z = centerZ + offsetZ;

        createBuilding(x, z, width, depth, height);
    }
}

function createBuilding(x, z, width, depth, height) {
    const colors = [
        0xb8a99a,
        0xc6b8a7,
        0x9caaa9,
        0xb7b3a7,
        0x8e9da4,
        0xc4b69c,
        0xaaa49a
    ];

    const wallMaterial = new THREE.MeshStandardMaterial({
        color: colors[Math.floor(Math.random() * colors.length)],
        roughness: 0.9
    });

    const body = new THREE.Mesh(
        new THREE.BoxGeometry(width, height, depth),
        wallMaterial
    );

    body.position.set(x, height / 2, z);
    body.castShadow = true;
    body.receiveShadow = true;

    buildingGroup.add(body);
    buildings.push(body);

    createBuildingRoof(x, z, width, depth, height);
    createBuildingWindows(x, z, width, depth, height);
}

function createBuildingRoof(x, z, width, depth, height) {
    const roof = new THREE.Mesh(
        new THREE.BoxGeometry(width + 0.3, 0.4, depth + 0.3),
        MATERIALS.concrete
    );

    roof.position.set(x, height + 0.2, z);
    roof.castShadow = true;

    buildingGroup.add(roof);
}

function createBuildingWindows(x, z, width, depth, height) {
    const rows = Math.max(1, Math.floor(height / 3.2));
    const columns = Math.max(2, Math.floor(width / 3));

    const windowGeometry = new THREE.BoxGeometry(
        1.25,
        1.5,
        0.12
    );

    for (let row = 0; row < rows; row++) {
        for (let col = 0; col < columns; col++) {
            const windowMesh = new THREE.Mesh(
                windowGeometry,
                MATERIALS.glass
            );

            const px = x - width / 2 + 2 + col * 2.7;
            const py = 2 + row * 3.2;

            windowMesh.position.set(
                px,
                py,
                z + depth / 2 + 0.07
            );

            buildingGroup.add(windowMesh);

            const sideWindow = new THREE.Mesh(
                windowGeometry,
                MATERIALS.glass
            );

            sideWindow.rotation.y = Math.PI / 2;

            sideWindow.position.set(
                x + width / 2 + 0.07,
                py,
                z - depth / 2 + 2 + col * 2.7
            );

            buildingGroup.add(sideWindow);
        }
    }
}

function createCentralPlaza(x, z) {
    const plaza = new THREE.Mesh(
        new THREE.BoxGeometry(45, 0.2, 45),
        MATERIALS.grass
    );

    plaza.position.set(x, 0.08, z);
    worldGroup.add(plaza);

    createTree(x - 12, z - 10);
    createTree(x + 12, z - 10);
    createTree(x - 12, z + 10);
    createTree(x + 12, z + 10);
}

function createTree(x, z) {
    const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.25, 0.4, 3, 8),
        new THREE.MeshStandardMaterial({
            color: 0x65452c
        })
    );

    trunk.position.set(x, 1.5, z);
    trunk.castShadow = true;

    const leaves = new THREE.Mesh(
        new THREE.SphereGeometry(2.1, 8, 7),
        new THREE.MeshStandardMaterial({
            color: 0x3d7545,
            roughness: 1
        })
    );

    leaves.position.set(x, 4, z);
    leaves.castShadow = true;

    worldGroup.add(trunk);
    worldGroup.add(leaves);
}

/* -------------------- STREET LIGHTS -------------------- */

function createStreetLights() {
    const spacing = CONFIG.blockSize;
    const size = CONFIG.citySize;

    for (let x = -size / 2; x <= size / 2; x += spacing) {
        for (let z = -size / 2; z <= size / 2; z += spacing) {
            createStreetLight(x + 13, z + 13);
            createStreetLight(x - 13, z - 13);
        }
    }
}

function createStreetLight(x, z) {
    const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.12, 0.16, 7, 8),
        MATERIALS.black
    );

    pole.position.set(x, 3.5, z);

    const lamp = new THREE.Mesh(
        new THREE.SphereGeometry(0.35, 8, 8),
        new THREE.MeshBasicMaterial({
            color: 0xffe7a8
        })
    );

    lamp.position.set(x, 7, z);

    lampGroup.add(pole);
    lampGroup.add(lamp);

    roadLights.push(lamp);
}

/* -------------------- PLAYER -------------------- */

function createPlayer() {
    player = new THREE.Group();

    const body = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.55, 1.1, 4, 8),
        MATERIALS.player
    );

    body.position.y = 1.3;
    body.castShadow = true;

    playerBody = body;

    const head = new THREE.Mesh(
        new THREE.SphereGeometry(0.32, 12, 10),
        MATERIALS.skin
    );

    head.position.y = 2.3;
    head.castShadow = true;

    const legs = new THREE.Mesh(
        new THREE.BoxGeometry(0.7, 0.65, 0.45),
        MATERIALS.black
    );

    legs.position.y = 0.35;
    legs.castShadow = true;

    player.add(body);
    player.add(head);
    player.add(legs);

    player.position.set(0, 0, 0);

    scene.add(player);

    cameraPivot = new THREE.Object3D();
    cameraPivot.position.set(0, 1.8, 0);

    player.add(cameraPivot);

    camera.position.set(0, 4, 10);
}

/* -------------------- VEHICLES -------------------- */

function createVehicles() {
    const colors = [
        0xb63d32,
        0xd1c8b7,
        0x343d49,
        0x315c82,
        0xd0a42d,
        0x777777
    ];

    for (let i = 0; i < CONFIG.carCount; i++) {
        const car = createCar(
            colors[i % colors.length]
        );

        const lane = i % 2 === 0 ? 3 : -3;

        car.position.set(
            lane,
            0,
            -500 + i * 55
        );

        car.userData.speed = 8 + Math.random() * 9;
        car.userData.direction = i % 2 === 0 ? 1 : -1;
        car.userData.lane = lane;

        vehicles.push(car);
        vehicleGroup.add(car);
    }
}

function createCar(color) {
    const car = new THREE.Group();

    const bodyMaterial = new THREE.MeshStandardMaterial({
        color,
        metalness: 0.3,
        roughness: 0.5
    });

    const lowerBody = new THREE.Mesh(
        new THREE.BoxGeometry(2.2, 0.75, 4.2),
        bodyMaterial
    );

    lowerBody.position.y = 0.75;
    lowerBody.castShadow = true;

    const cabin = new THREE.Mesh(
        new THREE.BoxGeometry(1.8, 0.85, 2.1),
        MATERIALS.darkGlass
    );

    cabin.position.set(0, 1.48, -0.15);

    const wheels = [];

    for (const x of [-1.05, 1.05]) {
        for (const z of [-1.35, 1.35]) {
            const wheel = new THREE.Mesh(
                new THREE.CylinderGeometry(0.38, 0.38, 0.2, 12),
                MATERIALS.black
            );

            wheel.rotation.z = Math.PI / 2;
            wheel.position.set(x, 0.4, z);

            wheels.push(wheel);
            car.add(wheel);
        }
    }

    const frontLights = createCarLights(0xfff2c1);
    frontLights.position.set(0, 0.8, 2.12);

    const rearLights = createCarLights(0xff2929);
    rearLights.position.set(0, 0.8, -2.12);

    car.add(lowerBody);
    car.add(cabin);
    car.add(frontLights);
    car.add(rearLights);

    car.userData.wheels = wheels;

    return car;
}

function createCarLights(color) {
    const group = new THREE.Group();

    for (const x of [-0.75, 0.75]) {
        const light = new THREE.Mesh(
            new THREE.BoxGeometry(0.35, 0.18, 0.08),
            new THREE.MeshBasicMaterial({ color })
        );

        light.position.x = x;
        group.add(light);
    }

    return group;
}

function updateVehicles(delta) {
    for (const car of vehicles) {
        car.position.z +=
            car.userData.speed *
            car.userData.direction *
            delta;

        if (car.position.z > 620) {
            car.position.z = -620;
        }

        if (car.position.z < -620) {
            car.position.z = 620;
        }

        for (const wheel of car.userData.wheels) {
            wheel.rotation.x += delta * 4;
        }
    }
}

/* -------------------- SKY -------------------- */

function createSky() {
    sky = new THREE.Mesh(
        new THREE.SphereGeometry(900, 24, 16),
        new THREE.MeshBasicMaterial({
            color: 0x91b7d4,
            side: THREE.BackSide
        })
    );

    scene.add(sky);
}

/* -------------------- CONTROLS -------------------- */

function setupControls() {
    window.addEventListener("keydown", event => {
        keys[event.code] = true;

        if (
            event.code === "Space" ||
            event.code.startsWith("Arrow")
        ) {
            event.preventDefault();
        }

        if (event.code === "Escape") {
            togglePause();
        }

        if (event.code === "KeyN") {
            toggleDayNight();
        }

        if (event.code === "ShiftLeft" ||
            event.code === "ShiftRight") {
            GAME.running = true;
        }
    });

    window.addEventListener("keyup", event => {
        keys[event.code] = false;

        if (
            event.code === "ShiftLeft" ||
            event.code === "ShiftRight"
        ) {
            GAME.running = false;
        }
    });

    renderer.domElement.addEventListener(
        "click",
        () => {
            if (GAME.started && !GAME.paused) {
                renderer.domElement.requestPointerLock?.();
            }
        }
    );

    document.addEventListener(
        "pointerlockchange",
        () => {
            GAME.pointerLocked =
                document.pointerLockElement === renderer.domElement;
        }
    );

    document.addEventListener(
        "mousemove",
        event => {
            if (!GAME.pointerLocked || GAME.paused) return;

            cameraYaw -= event.movementX * mouseSensitivity;
            cameraPitch -= event.movementY * mouseSensitivity;

            cameraPitch = THREE.MathUtils.clamp(
                cameraPitch,
                -0.8,
                0.45
            );
        }
    );

    setupMobileButton(UI.moveForward, "forward");
    setupMobileButton(UI.moveBackward, "backward");
    setupMobileButton(UI.moveLeft, "left");
    setupMobileButton(UI.moveRight, "right");
    setupMobileButton(UI.mobileRun, "run");
}

function setupMobileButton(element, key) {
    if (!element) return;

    element.addEventListener("pointerdown", event => {
        event.preventDefault();
        mobileKeys[key] = true;
    });

    const release = event => {
        event.preventDefault();
        mobileKeys[key] = false;
    };

    element.addEventListener("pointerup", release);
    element.addEventListener("pointerleave", release);
    element.addEventListener("pointercancel", release);
}

/* -------------------- PLAYER MOVEMENT -------------------- */

function updatePlayer(delta) {
    if (!GAME.started || GAME.paused) {
        GAME.speed = 0;
        return;
    }

    const forward =
        keys.KeyW ||
        keys.ArrowUp ||
        mobileKeys.forward;

    const backward =
        keys.KeyS ||
        keys.ArrowDown ||
        mobileKeys.backward;

    const left =
        keys.KeyA ||
        keys.ArrowLeft ||
        mobileKeys.left;

    const right =
        keys.KeyD ||
        keys.ArrowRight ||
        mobileKeys.right;

    const running =
        GAME.running ||
        mobileKeys.run;

    moveDirection.set(0, 0, 0);

    if (forward) moveDirection.z -= 1;
    if (backward) moveDirection.z += 1;
    if (left) moveDirection.x -= 1;
    if (right) moveDirection.x += 1;

    if (moveDirection.lengthSq() > 0) {
        moveDirection.normalize();

        const speed = running
            ? CONFIG.runSpeed
            : CONFIG.playerSpeed;

        const angle = cameraYaw;

        const rotatedX =
            moveDirection.x * Math.cos(angle) -
            moveDirection.z * Math.sin(angle);

        const rotatedZ =
            moveDirection.x * Math.sin(angle) +
            moveDirection.z * Math.cos(angle);

        const movement = new THREE.Vector3(
            rotatedX,
            0,
            rotatedZ
        );

        movement.multiplyScalar(
            speed * movementSensitivity * delta
        );

        const nextPosition = player.position.clone();
        nextPosition.add(movement);

        if (!isBlocked(nextPosition)) {
            player.position.copy(nextPosition);
        }

        player.rotation.y = Math.atan2(
            movement.x,
            movement.z
        );

        GAME.speed = speed;
    } else {
        GAME.speed = 0;
    }

    player.position.x = THREE.MathUtils.clamp(
        player.position.x,
        -CONFIG.citySize / 2 + 5,
        CONFIG.citySize / 2 - 5
    );

    player.position.z = THREE.MathUtils.clamp(
        player.position.z,
        -CONFIG.citySize / 2 + 5,
        CONFIG.citySize / 2 - 5
    );
}

function isBlocked(position) {
    const radius = 1.2;

    for (const building of buildings) {
        const box = new THREE.Box3().setFromObject(building);

        const closest = new THREE.Vector3(
            THREE.MathUtils.clamp(
                position.x,
                box.min.x,
                box.max.x
            ),
            0,
            THREE.MathUtils.clamp(
                position.z,
                box.min.z,
                box.max.z
            )
        );

        const distance = Math.hypot(
            position.x - closest.x,
            position.z - closest.z
        );

        if (distance < radius) {
            return true;
        }
    }

    return false;
}

/* -------------------- CAMERA FOLLOW -------------------- */

function updateCamera(delta) {
    if (!player || !camera) return;

    const offset = new THREE.Vector3(
        Math.sin(cameraYaw) * cameraDistance,
        4 + cameraPitch * 4,
        Math.cos(cameraYaw) * cameraDistance
    );

    desiredCameraPosition.copy(player.position).add(offset);

    camera.position.lerp(
        desiredCameraPosition,
        1 - Math.pow(0.001, delta)
    );

    cameraTarget.copy(player.position);
    cameraTarget.y += 1.7;

    camera.lookAt(cameraTarget);
}

/* -------------------- DAY AND NIGHT -------------------- */

function toggleDayNight() {
    GAME.day = !GAME.day;

    if (GAME.day) {
        GAME.time = 12;
        showMessage("Day time");
    } else {
        GAME.time = 22;
        showMessage("Night time");
    }

    updateLighting();
    updateHUD();
}

function updateLighting() {
    if (!scene) return;

    if (GAME.day) {
        scene.background.set(0x9abbd3);
        scene.fog.color.set(0x9abbd3);

        sun.intensity = 2.3;
        ambientLight.intensity = 0.4;
        hemisphereLight.intensity = 1.5;

        MATERIALS.glass.color.set(0x567c91);
    } else {
        scene.background.set(0x101a30);
        scene.fog.color.set(0x101a30);

        sun.intensity = 0.15;
        ambientLight.intensity = 0.22;
        hemisphereLight.intensity = 0.35;

        MATERIALS.glass.color.set(0x263e4b);
    }
}

/* -------------------- TIME -------------------- */

function updateGameTime(delta) {
    if (!GAME.started || GAME.paused) return;

    GAME.time += delta / CONFIG.dayDuration;

    if (GAME.time >= 24) {
        GAME.time = 0;
    }

    const newDay = GAME.time >= 6 && GAME.time < 18;

    if (newDay !== GAME.day) {
        GAME.day = newDay;
        updateLighting();
    }
}

/* -------------------- HUD -------------------- */

function updateHUD() {
    if (UI.location) {
        UI.location.textContent = GAME.location;
    }

    if (UI.locationName) {
        UI.locationName.textContent = GAME.location;
    }

    if (UI.weather) {
        UI.weather.textContent = GAME.weather;
    }

    if (UI.speed) {
        UI.speed.textContent =
            Math.round(GAME.speed) + " KM/H";
    }

    if (UI.gameTime) {
        const hours = Math.floor(GAME.time);
        const minutes = Math.floor(
            (GAME.time - hours) * 60
        );

        UI.gameTime.textContent =
            String(hours).padStart(2, "0") +
            ":" +
            String(minutes).padStart(2, "0");
    }

    if (UI.dayNightButton) {
        UI.dayNightButton.textContent =
            GAME.day ? "NIGHT" : "DAY";
    }
}

/* -------------------- MINIMAP -------------------- */

function createMinimap() {
    if (!UI.miniMap) return;

    if (UI.miniMap instanceof HTMLCanvasElement) {
        minimapContext = UI.miniMap.getContext("2d");
        UI.miniMap.width = 180;
        UI.miniMap.height = 180;
    }
}

function drawMinimap() {
    if (!minimapContext || !player) return;

    const ctx = minimapContext;
    const width = 180;
    const height = 180;

    ctx.clearRect(0, 0, width, height);

    ctx.fillStyle = "#26332c";
    ctx.fillRect(0, 0, width, height);

    ctx.strokeStyle = "#777b7b";
    ctx.lineWidth = 4;

    const scale = 0.12;
    const spacing = CONFIG.blockSize * scale;

    for (let x = 0; x < width; x += spacing) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
    }

    for (let y = 0; y < height; y += spacing) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
    }

    const px = width / 2 + player.position.x * scale;
    const py = height / 2 + player.position.z * scale;

    ctx.fillStyle = "#ffdb54";
    ctx.beginPath();
    ctx.arc(px, py, 5, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2;
    ctx.stroke();
}

/* -------------------- MESSAGES -------------------- */

function showMessage(message) {
    if (UI.message) {
        UI.message.textContent = message;
        UI.message.style.display = "block";

        GAME.messageTimer = 3;
    }

    if (UI.notificationText) {
        UI.notificationText.textContent = message;
    }

    if (UI.notifications) {
        UI.notifications.style.display = "block";
    }
}

function updateMessages(delta) {
    if (GAME.messageTimer > 0) {
        GAME.messageTimer -= delta;

        if (GAME.messageTimer <= 0) {
            if (UI.message) {
                UI.message.style.display = "none";
            }

            if (UI.notifications) {
                UI.notifications.style.display = "none";
            }
        }
    }
}

/* -------------------- GAME MENU -------------------- */

function startGame() {
    GAME.started = true;
    GAME.paused = false;

    if (UI.mainMenu) {
        UI.mainMenu.style.display = "none";
    }

    if (UI.gameScreen) {
        UI.gameScreen.style.display = "block";
    }

    if (UI.hud) {
        UI.hud.style.display = "block";
    }

    if (UI.controlsGuide) {
        UI.controlsGuide.style.display = "block";
    }

    if (UI.pauseMenu) {
        UI.pauseMenu.style.display = "none";
    }

    showMessage("Welcome to Hyderabad");
    updateHUD();
}

function togglePause() {
    if (!GAME.started) return;

    GAME.paused = !GAME.paused;

    if (UI.pauseMenu) {
        UI.pauseMenu.style.display =
            GAME.paused ? "flex" : "none";
    }

    if (GAME.paused) {
        document.exitPointerLock?.();
    }

    updateHUD();
}

function resumeGame() {
    GAME.paused = false;

    if (UI.pauseMenu) {
        UI.pauseMenu.style.display = "none";
    }

    showMessage("Game resumed");
}

function restartGame() {
    player.position.set(0, 0, 0);

    cameraYaw = 0;
    cameraPitch = -0.22;

    GAME.speed = 0;
    GAME.time = 12;
    GAME.day = true;

    updateLighting();
    resumeGame();

    showMessage("Game restarted");
}

function exitGame() {
    GAME.started = false;
    GAME.paused = false;

    document.exitPointerLock?.();

    if (UI.pauseMenu) {
        UI.pauseMenu.style.display = "none";
    }

    if (UI.hud) {
        UI.hud.style.display = "none";
    }

    if (UI.controlsGuide) {
        UI.controlsGuide.style.display = "none";
    }

    if (UI.gameScreen) {
        UI.gameScreen.style.display = "none";
    }

    if (UI.mainMenu) {
        UI.mainMenu.style.display = "flex";
    }
}

/* -------------------- SETTINGS -------------------- */

function openSettings() {
    if (UI.settingsMenu) {
        UI.settingsMenu.style.display = "flex";
    }
}

function closeSettings() {
    if (UI.settingsMenu) {
        UI.settingsMenu.style.display = "none";
    }
}

function saveSettings() {
    if (UI.cameraSensitivity) {
        mouseSensitivity =
            Number(UI.cameraSensitivity.value) * 0.001;
    }

    if (UI.movementSensitivity) {
        movementSensitivity =
            Number(UI.movementSensitivity.value);
    }

    if (UI.fullscreenButton) {
        GAME.fullscreen =
            document.fullscreenElement !== null;
    }

    closeSettings();
    showMessage("Settings saved");
}

function toggleFullscreen() {
    if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen?.();
    } else {
        document.exitFullscreen?.();
    }
}

/* -------------------- OTHER MENUS -------------------- */

function openCityMenu() {
    if (UI.cityMenu) {
        UI.cityMenu.style.display = "flex";
    }
}

function closeCityMenu() {
    if (UI.cityMenu) {
        UI.cityMenu.style.display = "none";
    }
}

function openAboutMenu() {
    if (UI.aboutMenu) {
        UI.aboutMenu.style.display = "flex";
    }
}

function closeAboutMenu() {
    if (UI.aboutMenu) {
        UI.aboutMenu.style.display = "none";
    }
}

/* -------------------- BUTTON CONNECTIONS -------------------- */

function setupButtons() {
    UI.startButton?.addEventListener("click", startGame);

    UI.continueButton?.addEventListener("click", startGame);

    UI.pauseButton?.addEventListener("click", togglePause);

    UI.mobilePause?.addEventListener("click", togglePause);

    UI.resumeButton?.addEventListener("click", resumeGame);

    UI.restartButton?.addEventListener("click", restartGame);

    UI.exitButton?.addEventListener("click", exitGame);

    UI.pauseSettingsButton?.addEventListener(
        "click",
        openSettings
    );

    UI.closeSettingsButton?.addEventListener(
        "click",
        closeSettings
    );

    UI.saveSettingsButton?.addEventListener(
        "click",
        saveSettings
    );

    UI.fullscreenButton?.addEventListener(
        "click",
        toggleFullscreen
    );

    UI.dayNightButton?.addEventListener(
        "click",
        toggleDayNight
    );

    UI.closeCityButton?.addEventListener(
        "click",
        closeCityMenu
    );

    UI.closeAboutButton?.addEventListener(
        "click",
        closeAboutMenu
    );

    UI.errorCloseButton?.addEventListener(
        "click",
        () => {
            if (UI.error) {
                UI.error.style.display = "none";
            }
        }
    );
}

/* -------------------- WINDOW EVENTS -------------------- */

function setupWindowEvents() {
    window.addEventListener("blur", () => {
        if (GAME.started && !GAME.paused) {
            GAME.paused = true;

            if (UI.pauseMenu) {
                UI.pauseMenu.style.display = "flex";
            }
        }
    });

    window.addEventListener("contextmenu", event => {
        event.preventDefault();
    });

    window.addEventListener("beforeunload", () => {
        document.exitPointerLock?.();
    });
}

/* -------------------- LOADING AND ERROR -------------------- */

function updateLoading(message) {
    if (UI.loadingText) {
        UI.loadingText.textContent = message;
    }
}

function showError(message) {
    console.error(message);

    if (UI.error) {
        UI.error.style.display = "flex";
    }

    if (UI.errorText) {
        UI.errorText.textContent = message;
    }

    updateLoading("Game error");
}

/* -------------------- LOCATION SYSTEM -------------------- */

function updateLocation() {
    if (!player) return;

    const x = player.position.x;
    const z = player.position.z;

    if (Math.abs(x) < 55 && Math.abs(z) < 55) {
        GAME.location = "City Centre";
    } else if (x > 150) {
        GAME.location = "East Hyderabad";
    } else if (x < -150) {
        GAME.location = "West Hyderabad";
    } else if (z > 150) {
        GAME.location = "South Hyderabad";
    } else if (z < -150) {
        GAME.location = "North Hyderabad";
    } else {
        GAME.location = "Hyderabad";
    }
}

/* -------------------- COLLISION WITH CARS -------------------- */

function checkVehicleProximity() {
    if (!player) return;

    for (const car of vehicles) {
        const distance = player.position.distanceTo(
            car.position
        );

        if (distance < 4) {
            if (UI.vehiclePanel) {
                UI.vehiclePanel.style.display = "block";
            }

            if (UI.vehicleName) {
                UI.vehicleName.textContent = "City Vehicle";
            }

            if (UI.vehicleStatus) {
                UI.vehicleStatus.textContent =
                    "Vehicle nearby";
            }

            return;
        }
    }

    if (UI.vehiclePanel) {
        UI.vehiclePanel.style.display = "none";
    }
}

/* -------------------- MISSION PANEL -------------------- */

function updateMissionPanel() {
    if (!UI.missionPanel) return;

    if (GAME.started && !GAME.paused) {
        UI.missionPanel.style.display = "block";
    }
}

/* -------------------- LIGHT ANIMATION -------------------- */

function updateStreetLights() {
    if (!lampGroup) return;

    const visible = !GAME.day;

    for (const lamp of roadLights) {
        lamp.visible = visible;
    }
}

/* -------------------- ENVIRONMENT UPDATE -------------------- */

function updateEnvironment(delta) {
    updateVehicles(delta);
    updateGameTime(delta);
    updateStreetLights();
    updateLocation();
    checkVehicleProximity();
    updateMissionPanel();
    updateMessages(delta);
}

/* -------------------- MAIN UPDATE -------------------- */

function update(delta) {
    updatePlayer(delta);
    updateCamera(delta);
    updateEnvironment(delta);

    frameCounter++;

    if (frameCounter % 3 === 0) {
        updateHUD();
        drawMinimap();
    }
}

/* -------------------- RESIZE -------------------- */

function resizeRenderer() {
    if (!camera || !renderer) return;

    camera.aspect =
        window.innerWidth / window.innerHeight;

    camera.updateProjectionMatrix();

    renderer.setSize(
        window.innerWidth,
        window.innerHeight
    );

    renderer.setPixelRatio(
        Math.min(window.devicePixelRatio, 1.75)
    );
}

/* -------------------- ANIMATION LOOP -------------------- */

function animate() {
    requestAnimationFrame(animate);

    const delta = Math.min(
        clock.getDelta(),
        CONFIG.maxDelta
    );

    if (GAME.started && !GAME.paused) {
        update(delta);
    }

    renderer.render(scene, camera);
}

/* -------------------- CLEANUP -------------------- */

function cleanupGame() {
    if (renderer) {
        renderer.dispose();
    }

    if (scene) {
        scene.traverse(object => {
            if (object.geometry) {
                object.geometry.dispose();
            }

            if (object.material) {
                if (Array.isArray(object.material)) {
                    object.material.forEach(material => {
                        material.dispose();
                    });
                } else {
                    object.material.dispose();
                }
            }
        });
    }
}

/* -------------------- START APPLICATION -------------------- */

if (document.readyState === "loading") {
    document.addEventListener(
        "DOMContentLoaded",
        initializeGame,
        { once: true }
    );
} else {
    initializeGame();
}
