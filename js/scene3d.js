import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { CHAPTERS } from "../data/chapters.js";
import { PustikaCharacter } from "./character.js";
import {
  createAshlarStoneTextures,
  createClockDialTexture,
  createCobbleStoneTextures,
  createMeadowGrassTexture,
  createSoftCloudSpriteTexture,
  createWoodTextures,
} from "./textures.js";

const SKY_THEMES = {
  sunset: {
    top: new THREE.Color(0x2e1e4d),
    mid: new THREE.Color(0xb85e88),
    bottom: new THREE.Color(0xffc292),
    fog: 0xdc93a8,
    cloudTint: 0xffe8ee,
    sun: 0xffd2a4,
  },
  starlight: {
    top: new THREE.Color(0x090e24),
    mid: new THREE.Color(0x252052),
    bottom: new THREE.Color(0x694d8c),
    fog: 0x261f4d,
    cloudTint: 0x9aa6d8,
    sun: 0xe6e1ff,
  },
  dawn: {
    top: new THREE.Color(0x4655a8),
    mid: new THREE.Color(0xf08c8b),
    bottom: new THREE.Color(0xffe8ab),
    fog: 0xf5ba9d,
    cloudTint: 0xfff5e2,
    sun: 0xfff0b5,
  },
};

export class SkySanctuaryScene {
  constructor(canvas, { onInteractTargetChange, onChapterActivate, onActivityActivate } = {}) {
    this.canvas = canvas;
    this.onInteractTargetChange = onInteractTargetChange || (() => {});
    this.onChapterActivate = onChapterActivate || (() => {});
    this.onActivityActivate = onActivityActivate || (() => {});

    this.litChapters = new Set();
    this.keys = new Set();
    this.walkTarget = null;
    this.walkCallback = null;
    this.mode = "explore"; // explore | fire | boat | sky | dance | hug
    this.modeTimer = 0;
    this.sailAngle = 0;
    this.userDraggingCamera = false;
    this.lastTargetKey = "";
    this.clock = new THREE.Clock();

    this.archNodes = [];
    this.embers = [];
    this.hearts = [];
    this.cloudSprites = [];
    this.fireFlames = [];
    this.walkableMeshes = [];
    this.birds = [];

    this._initRendererAndScene();
    this._buildSkyAndVolumetricClouds();
    this._buildMainPlaza();
    this._buildCenterTower();
    this._buildChapterArchways();
    this._buildBridgeAndLushIsland();
    this._buildRealisticBalloon();
    this._buildRealisticCatAndRiggedAvatar();
    this._loadAnimatedBirds();
    this._bindEvents();
    this._animate();
  }

  _initRendererAndScene() {
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      preserveDrawingBuffer: true,
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(SKY_THEMES.sunset.fog, 0.0072);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.65;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 280);
    this.camera.position.set(0, 10.5, 24);

    this.controls = new OrbitControls(this.camera, this.canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.07;
    this.controls.maxPolarAngle = Math.PI * 0.475;
    this.controls.minPolarAngle = 0.2;
    this.controls.minDistance = 4.0;
    this.controls.maxDistance = 44;
    this.controls.target.set(0, 1.4, 0);

    this.hemiLight = new THREE.HemisphereLight(0xffe4ef, 0x4b3664, 1.05);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xffd6ad, 2.2);
    this.sunLight.position.set(-24, 32, -18);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.bias = -0.0004;
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 96;
    const d = 34;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.scene.add(this.sunLight);
  }

  _buildSkyAndVolumetricClouds() {
    const skyGeo = new THREE.SphereGeometry(155, 36, 24);
    this.skyUniforms = {
      topColor: { value: SKY_THEMES.sunset.top.clone() },
      midColor: { value: SKY_THEMES.sunset.mid.clone() },
      bottomColor: { value: SKY_THEMES.sunset.bottom.clone() },
    };
    const skyMat = new THREE.ShaderMaterial({
      uniforms: this.skyUniforms,
      side: THREE.BackSide,
      depthWrite: false,
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 topColor;
        uniform vec3 midColor;
        uniform vec3 bottomColor;
        varying vec3 vWorldPos;
        void main() {
          float h = normalize(vWorldPos).y;
          vec3 col = mix(bottomColor, midColor, smoothstep(-0.18, 0.26, h));
          col = mix(col, topColor, smoothstep(0.24, 0.86, h));
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    this.scene.add(new THREE.Mesh(skyGeo, skyMat));

    const sunDisc = new THREE.Mesh(
      new THREE.CircleGeometry(7.5, 32),
      new THREE.MeshBasicMaterial({ color: 0xffe4b8, transparent: true, opacity: 0.78, fog: false })
    );
    sunDisc.position.set(-55, 24, -65);
    sunDisc.lookAt(0, 0, 0);
    this.scene.add(sunDisc);

    const starPositions = [];
    for (let i = 0; i < 460; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI * 0.44;
      const r = 122 + Math.random() * 14;
      starPositions.push(
        r * Math.sin(phi) * Math.cos(theta),
        r * Math.cos(phi) + 10,
        r * Math.sin(phi) * Math.sin(theta)
      );
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute("position", new THREE.Float32BufferAttribute(starPositions, 3));
    this.scene.add(
      new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xfff8dc, size: 0.65, transparent: true, opacity: 0.8 }))
    );

    const cloudTex = createSoftCloudSpriteTexture();
    this.cloudSpriteMat = new THREE.SpriteMaterial({
      map: cloudTex,
      color: SKY_THEMES.sunset.cloudTint,
      transparent: true,
      opacity: 0.74,
      depthWrite: false,
    });

    for (let i = 0; i < 120; i++) {
      const sp = new THREE.Sprite(this.cloudSpriteMat);
      const angle = Math.random() * Math.PI * 2;
      const dist = 12 + Math.random() * 72;
      const y = -3.8 - Math.random() * 5.5;
      const scale = 9 + Math.random() * 13;
      sp.position.set(Math.cos(angle) * dist, y, Math.sin(angle) * dist);
      sp.scale.set(scale * 1.6, scale * 0.78, 1);
      sp.userData = { baseY: y, phase: Math.random() * 6.28 };
      this.cloudSprites.push(sp);
      this.scene.add(sp);
    }
  }

  _buildMainPlaza() {
    const { map: cobbleMap, bumpMap: cobbleBump } = createCobbleStoneTextures();
    const { map: stoneMap, bumpMap: stoneBump } = createAshlarStoneTextures();

    const floorMat = new THREE.MeshStandardMaterial({
      map: cobbleMap,
      bumpMap: cobbleBump,
      bumpScale: 0.06,
      roughness: 0.82,
      metalness: 0.05,
    });

    const floor = new THREE.Mesh(new THREE.CylinderGeometry(16.2, 15.6, 1.4, 56), floorMat);
    floor.position.y = -0.7;
    floor.receiveShadow = true;
    this.scene.add(floor);
    this.walkableMeshes.push(floor);

    const rimMat = new THREE.MeshStandardMaterial({
      map: stoneMap,
      bumpMap: stoneBump,
      bumpScale: 0.08,
      roughness: 0.86,
    });
    const cliff = new THREE.Mesh(new THREE.ConeGeometry(15.2, 8.2, 24), rimMat);
    cliff.rotation.x = Math.PI;
    cliff.position.y = -5.5;
    this.scene.add(cliff);

    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xf4c668,
      metalness: 0.82,
      roughness: 0.24,
    });

    const innerRing = new THREE.Mesh(new THREE.RingGeometry(8.5, 8.85, 64), goldMat);
    innerRing.rotation.x = -Math.PI / 2;
    innerRing.position.y = 0.015;
    this.scene.add(innerRing);

    const outerRing = new THREE.Mesh(new THREE.RingGeometry(15.5, 16.05, 64), goldMat);
    outerRing.rotation.x = -Math.PI / 2;
    outerRing.position.y = 0.015;
    this.scene.add(outerRing);

    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const line = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.025, 7.1), goldMat);
      line.position.set(Math.sin(a) * 8.4, 0.015, Math.cos(a) * 8.4);
      line.rotation.y = a;
      this.scene.add(line);
    }
  }

  _buildCenterTower() {
    const tower = new THREE.Group();
    const { map: stoneMap, bumpMap: stoneBump } = createAshlarStoneTextures();
    const stoneMat = new THREE.MeshStandardMaterial({
      map: stoneMap,
      bumpMap: stoneBump,
      bumpScale: 0.07,
      roughness: 0.78,
    });
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xffce6b,
      metalness: 0.85,
      roughness: 0.22,
    });

    for (let s = 0; s < 3; s++) {
      const r = 4.4 - s * 0.85;
      const step = new THREE.Mesh(new THREE.CylinderGeometry(r, r + 0.22, 0.35, 36), stoneMat);
      step.position.y = 0.175 + s * 0.35;
      step.receiveShadow = true;
      step.castShadow = true;
      tower.add(step);
    }

    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.85, 8.2, 20), stoneMat);
    shaft.position.y = 5.1;
    shaft.castShadow = true;
    shaft.receiveShadow = true;
    tower.add(shaft);

    for (let b = 0; b < 4; b++) {
      const a = (b / 4) * Math.PI * 2 + Math.PI / 4;
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 7.8, 12), stoneMat);
      col.position.set(Math.cos(a) * 1.68, 4.9, Math.sin(a) * 1.68);
      col.castShadow = true;
      tower.add(col);
    }

    const cornice = new THREE.Mesh(new THREE.CylinderGeometry(1.92, 1.65, 0.45, 20), goldMat);
    cornice.position.y = 9.35;
    tower.add(cornice);

    const spire = new THREE.Mesh(new THREE.ConeGeometry(1.85, 3.6, 20), goldMat);
    spire.position.y = 11.35;
    spire.castShadow = true;
    tower.add(spire);

    const dialTex = createClockDialTexture();
    const dialMat = new THREE.MeshStandardMaterial({ map: dialTex, roughness: 0.4, metalness: 0.2 });
    const dialFace = new THREE.Mesh(new THREE.CircleGeometry(1.12, 36), dialMat);
    dialFace.position.set(0, 7.2, 1.56);
    tower.add(dialFace);

    const dialRim = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.08, 12, 36), goldMat);
    dialRim.position.set(0, 7.2, 1.57);
    tower.add(dialRim);

    this.clockHand = new THREE.Group();
    this.clockHand.position.set(0, 7.2, 1.63);
    const hand = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.78, 0.04), goldMat);
    hand.position.y = 0.34;
    this.clockHand.add(hand);
    tower.add(this.clockHand);

    this.celestialOrb = new THREE.Mesh(
      new THREE.SphereGeometry(0.92, 32, 32),
      new THREE.MeshStandardMaterial({
        color: 0xffe2a8,
        emissive: 0xffa25c,
        emissiveIntensity: 0.85,
        roughness: 0.15,
        metalness: 0.25,
      })
    );
    this.celestialOrb.position.y = 14.3;
    tower.add(this.celestialOrb);

    this.celestialRing = new THREE.Mesh(new THREE.TorusGeometry(1.65, 0.05, 12, 48), goldMat);
    this.celestialRing.position.y = 14.3;
    this.celestialRing.rotation.x = Math.PI * 0.32;
    tower.add(this.celestialRing);

    this.orbLight = new THREE.PointLight(0xffb86b, 2.5, 30);
    this.orbLight.position.y = 14.3;
    tower.add(this.orbLight);

    this.scene.add(tower);
  }

  _buildChapterArchways() {
    const texLoader = new THREE.TextureLoader();
    const { map: stoneMap, bumpMap: stoneBump } = createAshlarStoneTextures();
    const { map: woodMap, bumpMap: woodBump } = createWoodTextures();

    const stoneMat = new THREE.MeshStandardMaterial({
      map: stoneMap,
      bumpMap: stoneBump,
      bumpScale: 0.06,
      roughness: 0.8,
    });
    const woodMat = new THREE.MeshStandardMaterial({
      map: woodMap,
      bumpMap: woodBump,
      bumpScale: 0.05,
      roughness: 0.72,
    });
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xffcf6e,
      metalness: 0.82,
      roughness: 0.24,
    });

    CHAPTERS.forEach((ch, idx) => {
      const angle = (idx / CHAPTERS.length) * Math.PI * 2 - Math.PI / 2;
      const radius = 12.6;
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;

      const archGroup = new THREE.Group();
      archGroup.position.set(x, 0, z);
      archGroup.lookAt(0, 0, 0);

      [-1.18, 1.18].forEach((px) => {
        const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.32, 0.62), stoneMat);
        plinth.position.set(px, 0.16, 0);
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.25, 2.95, 14), stoneMat);
        col.position.set(px, 1.78, 0);
        col.castShadow = true;
        const cap = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.22, 0.56), stoneMat);
        cap.position.set(px, 3.25, 0);
        archGroup.add(plinth, col, cap);
      });

      const archRing = new THREE.Mesh(
        new THREE.TorusGeometry(1.18, 0.24, 12, 28, Math.PI),
        stoneMat
      );
      archRing.position.set(0, 3.3, 0);
      archRing.castShadow = true;
      archGroup.add(archRing);

      const keystone = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.44, 0.42), goldMat);
      keystone.position.set(0, 4.48, 0);
      archGroup.add(keystone);

      const lanternMat = new THREE.MeshStandardMaterial({
        color: 0xfff0cc,
        emissive: 0x9b7ae0,
        emissiveIntensity: 0.75,
        roughness: 0.15,
      });
      const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 16), lanternMat);
      lantern.position.set(0, 3.92, 0);
      archGroup.add(lantern);

      // Portrait photo frame matching Pustika's vertical WhatsApp photos (~11:13 ratio)
      const tex = texLoader.load(ch.image);
      tex.colorSpace = THREE.SRGBColorSpace;
      const frame = new THREE.Mesh(new THREE.BoxGeometry(1.34, 1.56, 0.1), woodMat);
      frame.position.set(0, 2.15, 0);
      frame.castShadow = true;
      const art = new THREE.Mesh(
        new THREE.PlaneGeometry(1.16, 1.38),
        new THREE.MeshBasicMaterial({ map: tex })
      );
      art.position.set(0, 2.15, 0.06);
      archGroup.add(frame, art);

      if (ch.propType === "gong") {
        const lacqMat = new THREE.MeshStandardMaterial({ color: 0xa63442, roughness: 0.4, metalness: 0.2 });
        const gL = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 2.1, 10), lacqMat);
        gL.position.set(1.9, 1.05, 0.45);
        const gR = gL.clone();
        gR.position.set(2.9, 1.05, 0.45);
        const gTop = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.15, 0.16), lacqMat);
        gTop.position.set(2.4, 2.08, 0.45);
        const gong = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.07, 28), goldMat);
        gong.rotation.x = Math.PI / 2;
        gong.position.set(2.4, 1.32, 0.45);
        archGroup.add(gL, gR, gTop, gong);
      } else if (ch.propType === "telescope") {
        const tripod = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.34, 1.2, 8), woodMat);
        tripod.position.set(1.9, 0.6, 0.35);
        const scope = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.16, 1.15, 14), goldMat);
        scope.position.set(1.9, 1.28, 0.35);
        scope.rotation.z = -0.6;
        archGroup.add(tripod, scope);
      } else if (ch.propType === "flowers") {
        const urn = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.24, 0.46, 14), stoneMat);
        urn.position.set(-1.9, 0.23, 0.35);
        const bush = new THREE.Mesh(
          new THREE.DodecahedronGeometry(0.38, 1),
          new THREE.MeshStandardMaterial({ color: 0x4f8a52, roughness: 0.85 })
        );
        bush.position.set(-1.9, 0.56, 0.35);
        archGroup.add(urn, bush);
        for (let f = 0; f < 5; f++) {
          const fl = new THREE.Mesh(
            new THREE.SphereGeometry(0.09, 8, 8),
            new THREE.MeshStandardMaterial({ color: f % 2 ? 0xff8fab : 0xffd166, roughness: 0.5 })
          );
          fl.position.set(-1.9 + Math.cos(f * 1.3) * 0.24, 0.72 + (f % 2) * 0.08, 0.35 + Math.sin(f * 1.3) * 0.24);
          archGroup.add(fl);
        }
      }

      this.scene.add(archGroup);
      this.archNodes.push({ chapter: ch, group: archGroup, lantern, lanternMat, x, z });
    });
  }

  _buildBridgeAndLushIsland() {
    const { map: woodMap, bumpMap: woodBump } = createWoodTextures();
    const grassTex = createMeadowGrassTexture();
    const { map: stoneMap, bumpMap: stoneBump } = createAshlarStoneTextures();

    const woodMat = new THREE.MeshStandardMaterial({
      map: woodMap,
      bumpMap: woodBump,
      bumpScale: 0.06,
      roughness: 0.78,
    });
    const grassMat = new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.92 });
    const rockMat = new THREE.MeshStandardMaterial({
      map: stoneMap,
      bumpMap: stoneBump,
      bumpScale: 0.09,
      roughness: 0.9,
      color: 0x8f7d94,
    });

    const bridge = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.32, 2.6), woodMat);
    bridge.position.set(17.5, 0.05, 0);
    bridge.receiveShadow = true;
    bridge.castShadow = true;
    this.scene.add(bridge);
    this.walkableMeshes.push(bridge);

    [-1.2, 1.2].forEach((rz) => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.12, 0.12), woodMat);
      rail.position.set(17.5, 0.85, rz);
      this.scene.add(rail);
      [-2.2, 0, 2.2].forEach((px) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.95, 8), woodMat);
        post.position.set(17.5 + px, 0.48, rz);
        this.scene.add(post);
      });
    });

    const islandCenter = new THREE.Vector3(26.5, 0, 0);
    const islandTop = new THREE.Mesh(new THREE.CylinderGeometry(8.4, 7.9, 1.4, 40), grassMat);
    islandTop.position.set(islandCenter.x, -0.6, islandCenter.z);
    islandTop.receiveShadow = true;
    this.scene.add(islandTop);
    this.walkableMeshes.push(islandTop);

    const islandUnder = new THREE.Mesh(new THREE.ConeGeometry(7.8, 6.2, 18), rockMat);
    islandUnder.rotation.x = Math.PI;
    islandUnder.position.set(islandCenter.x, -4.3, islandCenter.z);
    this.scene.add(islandUnder);

    // Grass blades with clean exclusion around bridge & dock so zero blades clip wood planks!
    const bladeGeo = new THREE.ConeGeometry(0.042, 0.36, 4);
    bladeGeo.translate(0, 0.18, 0);
    const bladeMat = new THREE.MeshStandardMaterial({ color: 0x6ba85a, roughness: 0.85 });
    const grassCount = 520;
    const grassInst = new THREE.InstancedMesh(bladeGeo, bladeMat, grassCount);
    const dummy = new THREE.Object3D();
    let placed = 0;
    for (let i = 0; i < 950 && placed < grassCount; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 1.4 + Math.random() * 6.5;
      const gx = islandCenter.x + Math.cos(a) * r;
      const gz = islandCenter.z + Math.sin(a) * r;
      if (Math.hypot(gx - 26.2, gz + 2.5) < 2.4) continue; // campfire area
      if (gx < 20.9 && Math.abs(gz) < 2.2) continue; // bridge landing
      if (gx > 28.6 && gz > 1.8) continue; // wooden dock area
      dummy.position.set(gx, 0.08, gz);
      dummy.rotation.set((Math.random() - 0.5) * 0.22, Math.random() * Math.PI, (Math.random() - 0.5) * 0.22);
      const s = 0.7 + Math.random() * 0.7;
      dummy.scale.set(s, s, s);
      dummy.updateMatrix();
      grassInst.setMatrixAt(placed++, dummy.matrix);
    }
    grassInst.count = placed;
    this.scene.add(grassInst);

    const buildBlossomTree = (tx, tz, scale = 1) => {
      const tg = new THREE.Group();
      tg.position.set(tx, 0, tz);
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22 * scale, 0.36 * scale, 2.8 * scale, 10), woodMat);
      trunk.position.y = 1.4 * scale;
      trunk.castShadow = true;
      tg.add(trunk);

      const blossomMat = new THREE.MeshStandardMaterial({ color: 0xffb3c6, roughness: 0.85 });
      const leafMat = new THREE.MeshStandardMaterial({ color: 0x6da86f, roughness: 0.85 });
      [
        [0, 3.1, 0, 1.4, blossomMat],
        [-0.85, 2.6, 0.5, 1.05, blossomMat],
        [0.85, 2.7, -0.4, 1.1, leafMat],
        [0.2, 3.6, 0.4, 0.95, blossomMat],
      ].forEach(([cx, cy, cz, cr, mat]) => {
        const canopy = new THREE.Mesh(new THREE.DodecahedronGeometry(cr * scale, 1), mat);
        canopy.position.set(cx * scale, cy * scale, cz * scale);
        canopy.castShadow = true;
        tg.add(canopy);
      });
      this.scene.add(tg);
    };
    buildBlossomTree(29.8, -4.6, 1.05);
    buildBlossomTree(23.5, 5.2, 0.9);

    // Campfire
    this.firePos = new THREE.Vector3(26.2, 0, -2.5);
    const fireGroup = new THREE.Group();
    fireGroup.position.copy(this.firePos);

    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const st = new THREE.Mesh(new THREE.DodecahedronGeometry(0.22, 1), rockMat);
      st.scale.set(1.2, 0.72, 1.0);
      st.position.set(Math.cos(a) * 0.76, 0.14, Math.sin(a) * 0.76);
      fireGroup.add(st);
    }

    for (let l = 0; l < 4; l++) {
      const log = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 1.15, 10), woodMat);
      log.rotation.z = Math.PI / 2 - 0.22;
      log.rotation.y = (l / 4) * Math.PI;
      log.position.y = 0.18;
      fireGroup.add(log);
    }

    const coalBed = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 0.52, 0.1, 14),
      new THREE.MeshStandardMaterial({ color: 0x3b150e, emissive: 0xff4d1c, emissiveIntensity: 1.4 })
    );
    coalBed.position.y = 0.1;
    fireGroup.add(coalBed);

    [
      { color: 0xff6229, s: 0.44, h: 1.05, x: 0, z: 0 },
      { color: 0xffbe4d, s: 0.28, h: 0.82, x: 0.08, z: 0.05 },
      { color: 0xfff0a8, s: 0.18, h: 0.56, x: -0.06, z: -0.05 },
    ].forEach((cfg, idx) => {
      const flame = new THREE.Mesh(
        new THREE.ConeGeometry(cfg.s, cfg.h, 10),
        new THREE.MeshBasicMaterial({ color: cfg.color, transparent: true, opacity: 0.9 })
      );
      flame.position.set(cfg.x, 0.48 + idx * 0.06, cfg.z);
      flame.userData = { baseY: flame.position.y, phase: idx * 2.1 };
      this.fireFlames.push(flame);
      fireGroup.add(flame);
    });

    this.fireLight = new THREE.PointLight(0xff8c42, 3.0, 12);
    this.fireLight.position.set(0, 1.3, 0);
    fireGroup.add(this.fireLight);

    const bench = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.25, 2.3, 14), woodMat);
    bench.rotation.z = Math.PI / 2;
    bench.position.set(0, 0.24, 1.65);
    bench.castShadow = true;
    bench.receiveShadow = true;
    fireGroup.add(bench);
    this.scene.add(fireGroup);

    // Dock & Cloud Boat
    this.boatPos = new THREE.Vector3(31.5, 0, 4.5);
    this.boatHomePos = new THREE.Vector3(34.7, -0.25, 6.1);
    const dock = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.34, 1.95), woodMat);
    dock.position.set(31.5, 0.18, 4.5);
    dock.rotation.y = -0.45;
    dock.receiveShadow = true;
    this.scene.add(dock);
    this.walkableMeshes.push(dock);

    this.cloudBoat = new THREE.Group();
    this.cloudBoat.position.copy(this.boatHomePos);
    this.cloudBoat.rotation.y = -0.45;

    const hull = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.48, 3.6, 14), woodMat);
    hull.rotation.z = Math.PI / 2;
    hull.scale.set(0.55, 1, 1.15);
    const deck = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.08, 1.25), woodMat);
    deck.position.y = 0.28;
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 2.6, 8), woodMat);
    mast.position.set(0.8, 1.3, 0);
    const boatLantern = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 14, 14),
      new THREE.MeshBasicMaterial({ color: 0xffe49e })
    );
    boatLantern.position.set(1.2, 2.35, 0);
    const boatLight = new THREE.PointLight(0xffd27a, 1.8, 9);
    boatLight.position.set(1.2, 2.35, 0);
    this.cloudBoat.add(hull, deck, mast, boatLantern, boatLight);
    this.scene.add(this.cloudBoat);
  }

  _buildRealisticBalloon() {
    this.balloon = new THREE.Group();
    this.balloon.position.set(-22, 14, -19);

    const { map: woodMap } = createWoodTextures();
    const wickerMat = new THREE.MeshStandardMaterial({ map: woodMap, roughness: 0.85 });

    const envelopeGeo = new THREE.SphereGeometry(2.8, 24, 20);
    const pos = envelopeGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      if (y < 0) {
        const taper = 1 + y * 0.14;
        pos.setX(i, pos.getX(i) * Math.max(0.32, taper));
        pos.setZ(i, pos.getZ(i) * Math.max(0.32, taper));
      }
    }
    envelopeGeo.computeVertexNormals();

    const envMat = new THREE.MeshStandardMaterial({ color: 0xe8748d, roughness: 0.55 });
    const envelope = new THREE.Mesh(envelopeGeo, envMat);
    envelope.scale.set(1, 1.25, 1);
    envelope.position.y = 3.5;

    const goldBand = new THREE.Mesh(
      new THREE.TorusGeometry(2.76, 0.14, 10, 32),
      new THREE.MeshStandardMaterial({ color: 0xffd175, roughness: 0.4, metalness: 0.3 })
    );
    goldBand.rotation.x = Math.PI / 2;
    goldBand.position.y = 3.6;

    const basket = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.95, 1.15), wickerMat);
    basket.position.y = -0.6;

    const ropeMat = new THREE.MeshStandardMaterial({ color: 0xd4b896 });
    [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]].forEach(([rx, rz]) => {
      const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.8, 6), ropeMat);
      rope.position.set(rx, 0.7, rz);
      this.balloon.add(rope);
    });

    this.balloon.add(envelope, goldBand, basket);
    this.scene.add(this.balloon);
  }

  _buildRealisticCatAndRiggedAvatar() {
    this.character = new PustikaCharacter();
    this.pustika = this.character.root;
    this.pustika.position.set(0, 0, 7.4);
    this.scene.add(this.pustika);

    this.avatarLight = new THREE.PointLight(0xffd28a, 1.35, 8);
    this.avatarLight.position.set(0.35, 1.3, 0.45);
    this.pustika.add(this.avatarLight);

    // Lifelike Cute Black Cat Companion
    this.cat = new THREE.Group();
    this.cat.position.set(-1.15, 0, 8.3);
    const furMat = new THREE.MeshStandardMaterial({ color: 0x1e1a24, roughness: 0.78 });
    const innerEarMat = new THREE.MeshStandardMaterial({ color: 0xd98fa6, roughness: 0.7 });
    const eyeMat = new THREE.MeshStandardMaterial({ color: 0xffd166, emissive: 0xffaa00, emissiveIntensity: 0.55 });

    const cBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.3, 8, 14), furMat);
    cBody.rotation.x = Math.PI / 2;
    cBody.position.y = 0.22;
    cBody.castShadow = true;

    const cHead = new THREE.Mesh(new THREE.SphereGeometry(0.155, 16, 16), furMat);
    cHead.position.set(0, 0.38, 0.23);
    cHead.castShadow = true;

    const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 10), furMat);
    muzzle.position.set(0, 0.34, 0.35);

    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 8), innerEarMat);
    nose.position.set(0, 0.35, 0.41);

    [-1, 1].forEach((side) => {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.14, 6), furMat);
      ear.position.set(side * 0.085, 0.52, 0.22);
      ear.rotation.z = -side * 0.2;
      const earIn = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.09, 6), innerEarMat);
      earIn.position.set(side * 0.085, 0.51, 0.24);
      earIn.rotation.z = -side * 0.2;
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.025, 10, 10), eyeMat);
      eye.position.set(side * 0.058, 0.4, 0.36);
      const paw = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 0.12, 6, 8), furMat);
      paw.position.set(side * 0.08, 0.08, 0.16);
      const backPaw = paw.clone();
      backPaw.position.z = -0.14;
      this.cat.add(ear, earIn, eye, paw, backPaw);
    });

    this.catTail = new THREE.Group();
    this.catTail.position.set(0, 0.28, -0.2);
    const tailSeg = new THREE.Mesh(new THREE.CapsuleGeometry(0.026, 0.32, 6, 8), furMat);
    tailSeg.position.set(0, 0.16, -0.1);
    tailSeg.rotation.x = -0.65;
    this.catTail.add(tailSeg);

    this.cat.add(cBody, cHead, muzzle, nose, this.catTail);
    this.scene.add(this.cat);

    this.compassArrow = new THREE.Mesh(
      new THREE.ConeGeometry(0.14, 0.4, 12),
      new THREE.MeshStandardMaterial({ color: 0xffd479, emissive: 0xffa834, emissiveIntensity: 0.7, metalness: 0.6 })
    );
    this.compassArrow.rotation.x = Math.PI / 2;
    this.compassArrow.position.set(0, 2.0, 0);
    this.scene.add(this.compassArrow);
  }

  _loadAnimatedBirds() {
    const loader = new GLTFLoader();
    loader.load(
      "./assets/models/Flamingo.glb",
      (gltf) => {
        for (let i = 0; i < 3; i++) {
          const bird = gltf.scene.clone();
          bird.scale.setScalar(0.024);
          const mixer = new THREE.AnimationMixer(bird);
          if (gltf.animations[0]) {
            const act = mixer.clipAction(gltf.animations[0]);
            act.time = i * 0.45;
            act.play();
          }
          this.scene.add(bird);
          this.birds.push({
            mesh: bird,
            mixer,
            radius: 24 + i * 7,
            speed: 0.22 + i * 0.05,
            y: 12 + i * 3.2,
            phase: i * 2.1,
          });
        }
      },
      undefined,
      () => {}
    );
  }

  _updateCharacterAnimation(isMoving, dt, t, targetHeading) {
    this.character.update({
      isMoving,
      mode: this.mode,
      dt,
      elapsed: t,
      targetHeading,
    });
  }

  _bindEvents() {
    this.controls.addEventListener("start", () => {
      this.userDraggingCamera = true;
    });
    this.controls.addEventListener("end", () => {
      this.userDraggingCamera = false;
    });
    window.addEventListener("resize", () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    });

    window.addEventListener("keydown", (e) => {
      if (["INPUT", "TEXTAREA"].includes(document.activeElement?.tagName)) return;
      this.keys.add(e.key.toLowerCase());
    });
    window.addEventListener("keyup", (e) => {
      this.keys.delete(e.key.toLowerCase());
    });

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downPos = { x: 0, y: 0 };

    this.canvas.addEventListener("pointerdown", (e) => {
      downPos = { x: e.clientX, y: e.clientY };
    });
    this.canvas.addEventListener("pointerup", (e) => {
      const dist = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
      if (dist > 6 || this.mode === "sky") return;

      pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
      raycaster.setFromCamera(pointer, this.camera);
      const hits = raycaster.intersectObjects(this.walkableMeshes, false);
      if (hits.length > 0) {
        if (this.mode === "boat") {
          this.exitBoatToDock();
        }
        this.mode = "explore";
        this.walkTarget = hits[0].point.clone();
        this.walkTarget.y = 0;
        this.walkCallback = null;
      }
    });
  }

  setSkyTheme(themeName) {
    const t = SKY_THEMES[themeName] || SKY_THEMES.sunset;
    this.skyUniforms.topColor.value.copy(t.top);
    this.skyUniforms.midColor.value.copy(t.mid);
    this.skyUniforms.bottomColor.value.copy(t.bottom);
    this.scene.fog.color.copy(t.fog);
    this.cloudSpriteMat.color.setHex(t.cloudTint);
    this.sunLight.color.setHex(t.sun);
  }

  markChapterLit(chapterId) {
    this.litChapters.add(chapterId);
    const node = this.archNodes.find((n) => n.chapter.id === chapterId);
    if (node) {
      node.lanternMat.emissive.setHex(0xffb830);
      node.lanternMat.emissiveIntensity = 1.8;
    }
    const progress = this.litChapters.size / CHAPTERS.length;
    this.clockHand.rotation.z = -progress * Math.PI * 2;
    this.celestialOrb.material.emissiveIntensity = 0.85 + progress * 1.4;
    this.orbLight.intensity = 2.5 + progress * 3.0;
  }

  walkToChapter(chapterId, onArrive) {
    const node = this.archNodes.find((n) => n.chapter.id === chapterId);
    if (!node) return;
    if (this.mode === "boat") this.exitBoatToDock();
    this.mode = "explore";
    const v = new THREE.Vector3(node.x, 0, node.z).normalize().multiplyScalar(10.5);
    this.walkTarget = v;
    this.walkCallback = onArrive || (() => this.onChapterActivate(node.chapter));
  }

  goSitByFire(onArrive) {
    if (this.mode === "boat") this.exitBoatToDock();
    this.mode = "explore";
    this.walkTarget = new THREE.Vector3(this.firePos.x, 0, this.firePos.z + 1.65);
    this.walkCallback = () => {
      this.mode = "fire";
      this.pustika.lookAt(this.firePos.x, 0, this.firePos.z);
      if (onArrive) onArrive();
    };
  }

  goSailClouds(onArrive) {
    if (this.mode === "boat") return;
    this.mode = "explore";
    this.walkTarget = new THREE.Vector3(this.boatPos.x, 0, this.boatPos.z);
    this.walkCallback = () => {
      this.mode = "boat";
      this.sailAngle = 0;
      if (onArrive) onArrive();
    };
  }

  exitBoatToDock() {
    this.mode = "explore";
    this.cloudBoat.position.copy(this.boatHomePos);
    this.cloudBoat.rotation.y = -0.45;
    this.pustika.position.copy(this.boatPos);
    this.cat.position.set(this.boatPos.x - 1.0, 0, this.boatPos.z - 0.5);
    this._updateProximityTarget();
  }

  enterSkyDrawMode() {
    this.mode = "sky";
  }

  exitSpecialMode() {
    if (this.mode === "boat") {
      this.exitBoatToDock();
    } else {
      this.mode = "explore";
    }
  }

  triggerCelebration(kind = "dance") {
    if (this.mode === "boat") this.exitBoatToDock();
    this.mode = kind;
    this.modeTimer = kind === "dance" ? 4.5 : 3.4;
    this._spawnHearts(16);
  }

  spawnFireEmbers(count = 32) {
    const geo = new THREE.SphereGeometry(0.06, 6, 6);
    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? 0xffd066 : 0xff7b4d,
        transparent: true,
        opacity: 0.95,
      });
      const m = new THREE.Mesh(geo, mat);
      m.position.set(
        this.firePos.x + (Math.random() - 0.5) * 0.65,
        0.7 + Math.random() * 0.35,
        this.firePos.z + (Math.random() - 0.5) * 0.65
      );
      m.userData = {
        vy: 0.032 + Math.random() * 0.04,
        vx: (Math.random() - 0.5) * 0.015,
        vz: (Math.random() - 0.5) * 0.015,
        life: 1.0,
      };
      this.embers.push(m);
      this.scene.add(m);
    }
  }

  _spawnHearts(count = 14) {
    const geo = new THREE.SphereGeometry(0.09, 8, 8);
    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? 0xff8fab : 0xffd166,
        transparent: true,
        opacity: 0.95,
      });
      const m = new THREE.Mesh(geo, mat);
      m.position.set(
        this.pustika.position.x + (Math.random() - 0.5) * 1.4,
        1.4 + Math.random() * 0.6,
        this.pustika.position.z + (Math.random() - 0.5) * 1.4
      );
      m.userData = { vy: 0.025 + Math.random() * 0.02, life: 1.0 };
      this.hearts.push(m);
      this.scene.add(m);
    }
  }

  captureSnapshotDataUrl(quoteText = "") {
    this.renderer.render(this.scene, this.camera);
    const out = document.createElement("canvas");
    out.width = this.canvas.width;
    out.height = this.canvas.height;
    const ctx = out.getContext("2d");
    ctx.drawImage(this.canvas, 0, 0);

    const barH = Math.max(76, Math.floor(out.height * 0.11));
    ctx.fillStyle = "rgba(28, 17, 46, 0.82)";
    ctx.fillRect(0, out.height - barH, out.width, barH);
    ctx.fillStyle = "#ffdca8";
    ctx.font = `600 ${Math.max(18, Math.floor(out.width * 0.015))}px Georgia, serif`;
    ctx.textAlign = "center";
    const text = quoteText
      ? `"${quoteText.slice(0, 110)}${quoteText.length > 110 ? "..." : ""}" — Pustika 2027`
      : "Pustika's Sky Sanctuary — New Chapter 2027";
    ctx.fillText(text, out.width / 2, out.height - barH / 2 + 6);
    return out.toDataURL("image/png");
  }

  _clampPosition(pos) {
    const inPlaza = Math.hypot(pos.x, pos.z) <= 15.2;
    const onBridge = pos.x >= 14.5 && pos.x <= 20.5 && Math.abs(pos.z) <= 1.1;
    const inIsland = Math.hypot(pos.x - 26.5, pos.z) <= 7.8;
    const onDock = pos.x >= 29.5 && pos.x <= 32.8 && pos.z >= 3.2 && pos.z <= 5.8;
    return inPlaza || onBridge || inIsland || onDock;
  }

  _updateProximityTarget() {
    if (this.mode === "boat") {
      const boatTarget = { key: "act_boat_exit", kind: "boat_exit", label: "Return Boat to Dock", verb: "Dock" };
      if (this.lastTargetKey !== boatTarget.key) {
        this.lastTargetKey = boatTarget.key;
        this.onInteractTargetChange(boatTarget);
      }
      this.activeTarget = boatTarget;
      return;
    }

    const p = this.pustika.position;
    let best = null;
    let bestDist = 3.3;

    for (const node of this.archNodes) {
      const d = Math.hypot(p.x - node.x, p.z - node.z);
      if (d < bestDist) {
        bestDist = d;
        best = {
          key: `ch_${node.chapter.id}`,
          kind: "chapter",
          chapter: node.chapter,
          label: node.chapter.promptLabel,
          verb: node.chapter.promptVerb,
        };
      }
    }

    if (Math.hypot(p.x - this.firePos.x, p.z - this.firePos.z) < 3.1) {
      best = { key: "act_fire", kind: "fire", label: "Sit & Let Go by the Fire", verb: "Sit" };
    }
    if (Math.hypot(p.x - this.boatPos.x, p.z - this.boatPos.z) < 3.0) {
      best = { key: "act_boat", kind: "boat", label: "Sail on the Clouds", verb: "Sail" };
    }

    const newKey = best ? best.key : "";
    if (newKey !== this.lastTargetKey) {
      this.lastTargetKey = newKey;
      this.onInteractTargetChange(best);
    }
    this.activeTarget = best;
  }

  triggerActiveTarget() {
    if (!this.activeTarget) return;
    if (this.activeTarget.kind === "chapter") {
      this.onChapterActivate(this.activeTarget.chapter);
    } else if (this.activeTarget.kind === "boat_exit") {
      this.exitBoatToDock();
    } else {
      this.onActivityActivate(this.activeTarget.kind);
    }
  }

  _animate = () => {
    requestAnimationFrame(this._animate);
    const dt = Math.min(this.clock.getDelta(), 0.05);
    const t = this.clock.elapsedTime;

    const speed = 2.15 * dt; // Matched to 1.6 steps/sec so shoes never slide on ground
    let moveVec = new THREE.Vector3();
    let isMoving = false;
    let targetHeading = null;

    if (this.mode === "boat") {
      this.sailAngle += dt * 0.22;
      const bx = 34.7 + Math.sin(this.sailAngle) * 10.5;
      const bz = 6.1 + (1 - Math.cos(this.sailAngle)) * 9.5;
      const nextPos = new THREE.Vector3(bx, -0.22 + Math.sin(t * 1.6) * 0.16, bz);
      const heading = Math.atan2(nextPos.x - this.cloudBoat.position.x, nextPos.z - this.cloudBoat.position.z);
      this.cloudBoat.position.copy(nextPos);
      this.cloudBoat.rotation.y = heading - Math.PI / 2;

      const dirX = Math.sin(heading);
      const dirZ = Math.cos(heading);
      this.pustika.position.set(nextPos.x - dirX * 0.35, nextPos.y + 0.32, nextPos.z - dirZ * 0.35);
      targetHeading = heading;
      this.cat.position.set(nextPos.x + dirX * 0.65, nextPos.y + 0.32, nextPos.z + dirZ * 0.65);
      this.cat.rotation.y = heading;
    } else if (this.mode !== "sky") {
      const forward = new THREE.Vector3();
      this.camera.getWorldDirection(forward);
      forward.y = 0;
      forward.normalize();
      const right = new THREE.Vector3().crossVectors(forward, new THREE.Vector3(0, 1, 0)).normalize();

      if (this.keys.has("w") || this.keys.has("arrowup")) moveVec.add(forward);
      if (this.keys.has("s") || this.keys.has("arrowdown")) moveVec.sub(forward);
      if (this.keys.has("d") || this.keys.has("arrowright")) moveVec.add(right);
      if (this.keys.has("a") || this.keys.has("arrowleft")) moveVec.sub(right);

      if (moveVec.lengthSq() > 0.001) {
        this.mode = "explore";
        this.walkTarget = null;
        this.walkCallback = null;
        moveVec.normalize().multiplyScalar(speed);
        const next = this.pustika.position.clone().add(moveVec);
        if (this._clampPosition(next)) {
          this.pustika.position.copy(next);
          targetHeading = Math.atan2(moveVec.x, moveVec.z);
          isMoving = true;
        }
      } else if (this.walkTarget) {
        const diff = this.walkTarget.clone().sub(this.pustika.position);
        diff.y = 0;
        if (diff.length() < 0.2) {
          this.walkTarget = null;
          const cb = this.walkCallback;
          this.walkCallback = null;
          if (cb) cb();
        } else {
          diff.normalize().multiplyScalar(speed * 1.15);
          this.pustika.position.add(diff);
          targetHeading = Math.atan2(diff.x, diff.z);
          isMoving = true;
        }
      }
    }

    if ((this.mode === "dance" || this.mode === "hug") && this.modeTimer > 0) {
      this.modeTimer -= dt;
      if (this.modeTimer <= 0) {
        this.mode = "explore";
      }
    }

    if (this.mode === "fire") {
      targetHeading = Math.atan2(this.firePos.x - this.pustika.position.x, this.firePos.z - this.pustika.position.z);
    }

    this._updateCharacterAnimation(isMoving, dt, t, targetHeading);

    // Cat follows when walking on land
    if (this.mode !== "boat") {
      const followTarget = this.pustika.position
        .clone()
        .add(new THREE.Vector3(-Math.sin(this.pustika.rotation.y) * 1.3, 0, -Math.cos(this.pustika.rotation.y) * 1.3));
      const catDiff = followTarget.sub(this.cat.position);
      catDiff.y = 0;
      if (catDiff.length() > 0.16) {
        this.cat.position.addScaledVector(catDiff, Math.min(1, dt * 4.2));
        this.cat.lookAt(this.pustika.position.x, 0, this.pustika.position.z);
      }
      this.cloudBoat.position.y = this.boatHomePos.y + Math.sin(t * 1.3) * 0.14;
    }
    this.catTail.rotation.z = Math.sin(t * 5) * 0.35;

    const nextUnlit = this.archNodes.find((n) => !this.litChapters.has(n.chapter.id)) || this.archNodes[0];
    this.compassArrow.position.set(this.pustika.position.x, 2.0 + Math.sin(t * 2.5) * 0.05, this.pustika.position.z);
    if (nextUnlit) this.compassArrow.lookAt(nextUnlit.x, 2.0, nextUnlit.z);

    this.birds.forEach((b) => {
      b.mixer.update(dt);
      const a = t * b.speed + b.phase;
      b.mesh.position.set(Math.cos(a) * b.radius, b.y + Math.sin(t * 1.5 + b.phase) * 0.9, Math.sin(a) * b.radius);
      b.mesh.rotation.y = -a;
    });

    this.celestialOrb.position.y = 14.3 + Math.sin(t * 1.4) * 0.25;
    this.celestialRing.rotation.z += dt * 0.45;
    this.balloon.position.y = 14 + Math.sin(t * 0.7) * 0.65;
    this.balloon.rotation.y += dt * 0.06;

    this.fireFlames.forEach((f) => {
      f.scale.y = 0.88 + Math.sin(t * 14 + f.userData.phase) * 0.25;
      f.position.y = f.userData.baseY + Math.sin(t * 10 + f.userData.phase) * 0.04;
    });
    this.fireLight.intensity = 2.6 + Math.sin(t * 12) * 0.5;

    this.cloudSprites.forEach((sp) => {
      sp.position.y = sp.userData.baseY + Math.sin(t * 0.4 + sp.userData.phase) * 0.25;
    });

    for (let i = this.embers.length - 1; i >= 0; i--) {
      const e = this.embers[i];
      e.position.y += e.userData.vy;
      e.position.x += e.userData.vx;
      e.position.z += e.userData.vz;
      e.userData.life -= dt * 0.32;
      e.material.opacity = Math.max(0, e.userData.life);
      if (e.userData.life <= 0) {
        this.scene.remove(e);
        this.embers.splice(i, 1);
      }
    }
    for (let i = this.hearts.length - 1; i >= 0; i--) {
      const h = this.hearts[i];
      h.position.y += h.userData.vy;
      h.userData.life -= dt * 0.38;
      h.material.opacity = Math.max(0, h.userData.life);
      if (h.userData.life <= 0) {
        this.scene.remove(h);
        this.hearts.splice(i, 1);
      }
    }

    if (this.mode === "sky") {
      this.controls.target.lerp(new THREE.Vector3(0, 14, -20), dt * 3);
    } else if (this.mode === "boat") {
      this.controls.target.lerp(this.cloudBoat.position.clone().add(new THREE.Vector3(0, 1.1, 0)), dt * 5);
      if (!this.userDraggingCamera) {
        const boatBehind = this.pustika.rotation.y + Math.PI + 0.35;
        const boatCam = new THREE.Vector3(
          this.cloudBoat.position.x + Math.sin(boatBehind) * 9.5,
          this.cloudBoat.position.y + 4.8,
          this.cloudBoat.position.z + Math.cos(boatBehind) * 9.5
        );
        this.camera.position.lerp(boatCam, 1 - Math.exp(-2.4 * dt));
      }
    } else {
      this.controls.target.lerp(this.pustika.position.clone().add(new THREE.Vector3(0, 1.05, 0)), dt * 5);
      // Camera follows smoothly behind character at a slight angle while walking (when user isn't dragging)
      if (isMoving && !this.userDraggingCamera) {
        const behindAngle = this.pustika.rotation.y + Math.PI + 0.34;
        const desiredCam = new THREE.Vector3(
          this.pustika.position.x + Math.sin(behindAngle) * 7.8,
          this.pustika.position.y + 4.4,
          this.pustika.position.z + Math.cos(behindAngle) * 7.8
        );
        this.camera.position.lerp(desiredCam, 1 - Math.exp(-2.2 * dt));
      }
    }

    this._updateProximityTarget();
    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  };
}
