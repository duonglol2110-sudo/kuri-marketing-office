/**
 * Đại Sứ Kuri HQ — True Interactive 3D WebGL Marketing Office Engine (Three.js 0.170)
 * Zero LLM tokens — pure 60fps interactive 3D architecture:
 * - Free 360° Orbit, Pan & Zoom (OrbitControls) + 4 Camera Presets
 * - 3D Raycasting: click ANY 3D character or desk directly to inspect, rate, approve, or send multimodal revision!
 * - 8 Animated 3D Chibi Employees physically walking between workstations, Meeting Table & CEO Desk
 * - Glowing 3D Curved Handoff Arcs + Energy Packets clearly showing WHO hands off to WHOM!
 * - Day / Cozy Night dynamic 3D lighting (sunlight + warm studio key-lights & glowing monitors)
 */
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

export class KuriOffice3D {
  constructor(containerEl, labelsEl, onSelectBot) {
    this.container = containerEl;
    this.labelsEl = labelsEl;
    this.onSelectBot = onSelectBot;
    this.night = false;
    this.replayOn = false;
    this.replayTimer = null;
    this.selectedBot = "riko";
    this.tasksByBot = {};
    this.clickTargets = [];
    this.actors = {};
    this.orbs = [];
    this.camTargetGoal = null;
    this.camPosGoal = null;

    this.DESK_POS = {
      riko: { x: -8.2, z: -5.2, rot: 0.25, color: 0x0d9488, hair: 0x1e293b, acc: "glasses", nick: "Riko", emoji: "🔍" },
      dato: { x: -8.2, z: -0.6, rot: 0.35, color: 0x2563eb, hair: 0x1e3a5f, acc: "headset", nick: "Dato", emoji: "📊" },
      sora: { x: -1.4, z: -5.5, rot: 0.0,  color: 0xd97706, hair: 0x7c2d12, acc: "scarf",   nick: "Sora", emoji: "🧭" },
      kuri: { x: -6.8, z:  4.8, rot: -0.2, color: 0xa73147, hair: 0x4a2c2a, acc: "kuri",    nick: "Kuri", emoji: "✍️" },
      vega: { x: -1.2, z:  4.8, rot: 0.0,  color: 0x7c3aed, hair: 0x312e81, acc: "beret",   nick: "Vega", emoji: "🎬" },
      kite: { x:  4.2, z:  4.8, rot: 0.15, color: 0xea580c, hair: 0x3f2a1d, acc: "cap",     nick: "Kite", emoji: "🎯" },
      vera: { x:  7.8, z: -4.8, rot: -0.4, color: 0xdc2626, hair: 0x111827, acc: "shield",  nick: "Vera", emoji: "🛡️" },
      mana: { x:  7.8, z: -0.2, rot: -0.3, color: 0x0a52a8, hair: 0x27272a, acc: "pin",     nick: "Mana", emoji: "👩‍💼" },
    };

    this.WAYPOINTS = {
      meeting: new THREE.Vector3(-1.0, 0, -1.2),
      ceoFront: new THREE.Vector3(7.4, 0, 3.6),
      coffee: new THREE.Vector3(3.6, 0, -4.6),
    };

    this._initScene();
    this._buildArchitecture();
    this._buildFurnitureAndDesks();
    this._buildHandoffArcs();
    this._buildCharacters();
    this._bindEvents();
    this._startLoop();
  }

  _initScene() {
    const w = this.container.clientWidth || 860;
    const h = this.container.clientHeight || 540;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xefe6d5);
    this.scene.fog = new THREE.Fog(0xefe6d5, 34, 68);

    this.camera = new THREE.PerspectiveCamera(40, w / h, 0.1, 120);
    this.camera.position.set(0.5, 17.5, 20.5);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.container.appendChild(this.renderer.domElement);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.07;
    this.controls.maxPolarAngle = Math.PI / 2.18;
    this.controls.minDistance = 8;
    this.controls.maxDistance = 38;
    this.controls.target.set(0, 0.4, 0);

    // Studio Lighting Rig
    this.hemiLight = new THREE.HemisphereLight(0xfff7e6, 0xcabca4, 1.05);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff3d6, 1.45);
    this.sunLight.position.set(14, 24, 14);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.left = -18;
    this.sunLight.shadow.camera.right = 18;
    this.sunLight.shadow.camera.top = 15;
    this.sunLight.shadow.camera.bottom = -15;
    this.sunLight.shadow.bias = -0.0005;
    this.scene.add(this.sunLight);

    // Cozy Studio Accent Point Lights (brighter in Night Mode!)
    this.studioLamp = new THREE.PointLight(0xf9c54b, 0.6, 18);
    this.studioLamp.position.set(-1.2, 4.2, 4.5);
    this.scene.add(this.studioLamp);

    this.ceoLamp = new THREE.PointLight(0xffd275, 0.6, 15);
    this.ceoLamp.position.set(8.2, 4.0, 5.2);
    this.scene.add(this.ceoLamp);

    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.downPos = { x: 0, y: 0 };
  }

  _buildArchitecture() {
    // Main Architectural Wooden Floor Platform
    const baseMat = new THREE.MeshStandardMaterial({ color: 0xe7d8bf, roughness: 0.78, metalness: 0.04 });
    const floor = new THREE.Mesh(new THREE.BoxGeometry(24.8, 0.6, 16.8), baseMat);
    floor.position.set(0, -0.3, 0);
    floor.receiveShadow = true;
    this.scene.add(floor);
    this.floorMesh = floor;

    // Subtle dark timber rim under floor
    const rim = new THREE.Mesh(
      new THREE.BoxGeometry(25.2, 0.45, 17.2),
      new THREE.MeshStandardMaterial({ color: 0x0b254a, roughness: 0.55 })
    );
    rim.position.set(0, -0.62, 0);
    this.scene.add(rim);

    // Subtle floor tile grid
    const grid = new THREE.GridHelper(24, 24, 0xc7b290, 0xd8c8ac);
    grid.position.set(0, 0.015, 0);
    grid.scale.set(1, 1, 0.68);
    grid.material.opacity = 0.35;
    grid.material.transparent = true;
    this.scene.add(grid);

    // 4 Color-Coded Architectural Zone Rugs
    const addRug = (x, z, w, d, color) => {
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(w, 0.06, d),
        new THREE.MeshStandardMaterial({ color, roughness: 0.9 })
      );
      m.position.set(x, 0.03, z);
      m.receiveShadow = true;
      this.scene.add(m);
    };
    addRug(-8.2, -2.9, 6.2, 9.2, 0xdcf7f1); // Research & Data (Teal soft)
    addRug(-0.8, -3.2, 7.6, 8.2, 0xfff3d1); // Strategy & Meeting (Amber soft)
    addRug(-1.4,  4.8, 17.2, 5.6, 0xfce7ee); // Super Studio Content/Image/Video (Rose/Violet soft)
    addRug( 8.2,  0.4,  6.8, 14.4, 0xe4efff); // Command, Vera QA & CEO Executive Wing (Navy soft)

    // Back Architectural Wall + Glass Partition Dividers
    const wallMat = new THREE.MeshStandardMaterial({ color: 0xf8f3e9, roughness: 0.7 });
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(24.8, 3.6, 0.35), wallMat);
    backWall.position.set(0, 1.8, -8.25);
    backWall.receiveShadow = true;
    this.scene.add(backWall);

    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.35, 3.6, 16.8), wallMat);
    leftWall.position.set(-12.25, 1.8, 0);
    leftWall.receiveShadow = true;
    this.scene.add(leftWall);

    // Sleek Frosted Glass Partitions between departments
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0xdbeafe, transparent: true, opacity: 0.28, roughness: 0.12, metalness: 0.05
    });
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x0b254a, roughness: 0.4, metalness: 0.3 });
    const addGlassWall = (x, z, w, d) => {
      const g = new THREE.Mesh(new THREE.BoxGeometry(w, 2.3, d), glassMat);
      g.position.set(x, 1.15, z);
      this.scene.add(g);
      const topRail = new THREE.Mesh(new THREE.BoxGeometry(w + 0.06, 0.09, d + 0.06), frameMat);
      topRail.position.set(x, 2.32, z);
      this.scene.add(topRail);
    };
    addGlassWall(-4.8, -4.4, 0.12, 6.2); // Research | Strategy
    addGlassWall( 4.6, -4.4, 0.12, 6.2); // Strategy | Command
    addGlassWall(-2.5,  1.6, 13.5, 0.12); // Studio Glass Front

    // Wall Accent Brand Banner ("ĐẠI SỨ KURI HQ · GALAXY EDUCATION")
    const banner = new THREE.Mesh(
      new THREE.BoxGeometry(6.8, 1.1, 0.14),
      new THREE.MeshStandardMaterial({ color: 0x0a52a8, roughness: 0.35 })
    );
    banner.position.set(-1.2, 2.55, -8.02);
    this.scene.add(banner);
    const goldStrip = new THREE.Mesh(
      new THREE.BoxGeometry(6.9, 0.14, 0.18),
      new THREE.MeshStandardMaterial({ color: 0xf9c54b, emissive: 0xf9c54b, emissiveIntensity: 0.25 })
    );
    goldStrip.position.set(-1.2, 1.96, -8.0);
    this.scene.add(goldStrip);
  }

  _buildFurnitureAndDesks() {
    const woodMat = new THREE.MeshStandardMaterial({ color: 0xc89d6c, roughness: 0.6 });
    const legMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.4 });
    const screenBodyMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.3, metalness: 0.5 });

    // Build all 8 Employee 3D Workstations
    for (const [id, cfg] of Object.entries(this.DESK_POS)) {
      const grp = new THREE.Group();
      grp.position.set(cfg.x, 0, cfg.z);
      grp.rotation.y = cfg.rot;

      // Desk surface
      const top = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.14, 1.35), woodMat);
      top.position.y = 1.02;
      top.castShadow = true;
      top.receiveShadow = true;
      top.userData.botId = id;
      grp.add(top);
      this.clickTargets.push(top);

      // 4 legs
      [[-1.08, -0.52], [1.08, -0.52], [-1.08, 0.52], [1.08, 0.52]].forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.0, 0.1), legMat);
        leg.position.set(lx, 0.5, lz);
        leg.castShadow = true;
        grp.add(leg);
      });

      // Dual/Wide Curved Monitor with Glowing Screen
      const mon = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.72, 0.08), screenBodyMat);
      mon.position.set(0, 1.56, -0.35);
      mon.castShadow = true;
      grp.add(mon);
      const glowMat = new THREE.MeshStandardMaterial({
        color: cfg.color, emissive: cfg.color, emissiveIntensity: 0.55, roughness: 0.2
      });
      const scr = new THREE.Mesh(new THREE.PlaneGeometry(1.22, 0.62), glowMat);
      scr.position.set(0, 1.56, -0.3);
      grp.add(scr);

      // Monitor stand & keyboard
      const stand = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.26, 0.14), legMat);
      stand.position.set(0, 1.18, -0.35);
      grp.add(stand);
      const kb = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.04, 0.26), screenBodyMat);
      kb.position.set(0, 1.11, 0.12);
      grp.add(kb);

      // Office Chair
      const seat = new THREE.Mesh(
        new THREE.BoxGeometry(0.74, 0.12, 0.7),
        new THREE.MeshStandardMaterial({ color: cfg.color, roughness: 0.65 })
      );
      seat.position.set(0, 0.62, 0.92);
      seat.castShadow = true;
      grp.add(seat);

      this.scene.add(grp);
    }

    // 3D Round Brainstorm Conference Table (Strategy Zone)
    const tblTop = new THREE.Mesh(
      new THREE.CylinderGeometry(1.55, 1.55, 0.14, 28),
      new THREE.MeshStandardMaterial({ color: 0xf4dfb9, roughness: 0.55 })
    );
    tblTop.position.set(-1.0, 1.0, -1.2);
    tblTop.castShadow = true;
    tblTop.receiveShadow = true;
    this.scene.add(tblTop);
    const tblBase = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.7, 1.0, 16), legMat);
    tblBase.position.set(-1.0, 0.5, -1.2);
    this.scene.add(tblBase);

    // 3D Studio Softbox Key-Light & Camera Tripod next to Vega!
    const tripod = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 2.3, 10), legMat);
    tripod.position.set(-3.4, 1.15, 3.3);
    this.scene.add(tripod);
    const softbox = new THREE.Mesh(
      new THREE.BoxGeometry(0.9, 0.65, 0.35),
      new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff5d6, emissiveIntensity: 0.85 })
    );
    softbox.position.set(-3.4, 2.35, 3.3);
    softbox.rotation.y = 0.7;
    this.scene.add(softbox);

    // 3D Research Whiteboard with Colorful Sticky Notes
    const wb = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 1.45, 0.12),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 })
    );
    wb.position.set(-8.2, 2.0, -8.0);
    this.scene.add(wb);
    [0xfde68a, 0x93c5fd, 0xf9a8d4, 0x6ee7b7].forEach((c, i) => {
      const note = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.05), new THREE.MeshStandardMaterial({ color: c }));
      note.position.set(-9.0 + i * 0.55, 2.1, -7.91);
      this.scene.add(note);
    });

    // 3D Vera QA Traffic Pillar (Glowing Green PASS Beacon!)
    const qaPillar = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 1.8, 16), screenBodyMat);
    qaPillar.position.set(10.4, 0.9, -4.8);
    this.scene.add(qaPillar);
    this.qaBeacon = new THREE.Mesh(
      new THREE.SphereGeometry(0.32, 16, 16),
      new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x10b981, emissiveIntensity: 0.9 })
    );
    this.qaBeacon.position.set(10.4, 2.0, -4.8);
    this.scene.add(this.qaBeacon);

    // 3D Cozy Espresso Coffee Counter
    const bar = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.05, 1.0), new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.7 }));
    bar.position.set(3.4, 0.52, -6.5);
    bar.castShadow = true;
    this.scene.add(bar);
    const espresso = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.55, 0.5), new THREE.MeshStandardMaterial({ color: 0xdc2626, metalness: 0.4, roughness: 0.3 }));
    espresso.position.set(3.4, 1.32, -6.5);
    this.scene.add(espresso);

    // 👑 GRAND 3D CEO EXECUTIVE DESK (DƯƠNG NGUYỄN)
    const ceoDesk = new THREE.Mesh(
      new THREE.BoxGeometry(3.8, 0.2, 1.8),
      new THREE.MeshStandardMaterial({ color: 0x5c3317, roughness: 0.35, metalness: 0.12 })
    );
    ceoDesk.position.set(8.2, 1.08, 5.2);
    ceoDesk.castShadow = true;
    ceoDesk.receiveShadow = true;
    ceoDesk.userData.botId = "mana";
    this.scene.add(ceoDesk);
    this.clickTargets.push(ceoDesk);

    const ceoTrim = new THREE.Mesh(
      new THREE.BoxGeometry(3.88, 0.08, 1.88),
      new THREE.MeshStandardMaterial({ color: 0xf9c54b, emissive: 0xf9c54b, emissiveIntensity: 0.3, metalness: 0.6, roughness: 0.25 })
    );
    ceoTrim.position.set(8.2, 1.18, 5.2);
    this.scene.add(ceoTrim);

    const ceoBase = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.0, 1.4), new THREE.MeshStandardMaterial({ color: 0x0b254a, roughness: 0.5 }));
    ceoBase.position.set(8.2, 0.5, 5.2);
    this.scene.add(ceoBase);

    const ceoScreen = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.85, 0.08), screenBodyMat);
    ceoScreen.position.set(8.2, 1.66, 5.55);
    this.scene.add(ceoScreen);
    const ceoGlow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.98, 0.74),
      new THREE.MeshStandardMaterial({ color: 0xf9c54b, emissive: 0xf9c54b, emissiveIntensity: 0.55 })
    );
    ceoGlow.position.set(8.2, 1.66, 5.5);
    ceoGlow.rotation.y = Math.PI;
    this.scene.add(ceoGlow);

    // Lush 3D Potted Plants
    const addPlant = (x, z) => {
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.3, 0.65, 14), new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.8 }));
      pot.position.set(x, 0.33, z);
      pot.castShadow = true;
      this.scene.add(pot);
      const leafMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.65 });
      [[0, 1.05, 0, 0.55], [0.28, 1.35, 0.15, 0.38], [-0.25, 1.32, -0.15, 0.4]].forEach(([dx, dy, dz, r]) => {
        const lf = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), leafMat);
        lf.position.set(x + dx, dy, z + dz);
        lf.castShadow = true;
        this.scene.add(lf);
      });
    };
    addPlant(-11.2, -7.2);
    addPlant(-11.2,  7.2);
    addPlant( 11.2, -7.2);
    addPlant( 11.2,  7.2);
    addPlant(  4.5,  1.0);
  }

  _buildHandoffArcs() {
    // Glowing 3D Curved Handoff Tubes showing exact WHO -> WHOM workflow!
    const pairs = [
      ["riko", "sora", 0x0d9488],
      ["sora", "kuri", 0xd97706],
      ["kuri", "vega", 0xa73147],
      ["vega", "vera", 0x7c3aed],
      ["kite", "dato", 0xea580c],
      ["vera", "mana", 0xdc2626],
      ["mana", "ceo",  0xf9c54b],
    ];
    for (const [a, b, col] of pairs) {
      const pa = this.DESK_POS[a];
      const pb = b === "ceo" ? { x: 8.2, z: 5.2 } : this.DESK_POS[b];
      const v1 = new THREE.Vector3(pa.x, 1.75, pa.z);
      const v3 = new THREE.Vector3(pb.x, 1.75, pb.z);
      const mid = v1.clone().add(v3).multiplyScalar(0.5);
      mid.y = 3.6 + (a === "vega" ? 0.9 : 0);
      const curve = new THREE.CatmullRomCurve3([v1, mid, v3]);

      const tube = new THREE.Mesh(
        new THREE.TubeGeometry(curve, 28, 0.045, 8, false),
        new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.45, transparent: true, opacity: 0.55 })
      );
      this.scene.add(tube);

      // Traveling 3D glowing data orb along the handoff arc
      const orb = new THREE.Mesh(
        new THREE.SphereGeometry(0.16, 12, 12),
        new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: col, emissiveIntensity: 1.4 })
      );
      this.scene.add(orb);
      this.orbs.push({ mesh: orb, curve, t: Math.random(), speed: 0.18 + Math.random() * 0.08 });
    }
  }

  _buildCharacters() {
    // Golden selection ground ring
    this.selRing = new THREE.Mesh(
      new THREE.RingGeometry(0.85, 1.15, 32),
      new THREE.MeshBasicMaterial({ color: 0xf9c54b, side: THREE.DoubleSide })
    );
    this.selRing.rotation.x = -Math.PI / 2;
    this.selRing.position.y = 0.09;
    this.scene.add(this.selRing);

    for (const [id, cfg] of Object.entries(this.DESK_POS)) {
      const root = new THREE.Group();
      const homeX = cfg.x;
      const homeZ = cfg.z + 0.92;
      root.position.set(homeX, 0, homeZ);

      // Chibi Body
      const bodyMat = new THREE.MeshStandardMaterial({ color: id === "kuri" ? 0xffffff : cfg.color, roughness: 0.55 });
      const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.34, 0.45, 8, 16), bodyMat);
      torso.position.y = 1.15;
      torso.castShadow = true;
      torso.userData.botId = id;
      root.add(torso);
      this.clickTargets.push(torso);

      // Kuri burgundy ribbon bow!
      if (id === "kuri") {
        const bow = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), new THREE.MeshStandardMaterial({ color: 0xa73147 }));
        bow.position.set(0, 1.38, -0.32);
        root.add(bow);
      }

      // Chibi Head
      const head = new THREE.Mesh(
        new THREE.SphereGeometry(0.42, 20, 20),
        new THREE.MeshStandardMaterial({ color: 0xfde0c6, roughness: 0.5 })
      );
      head.position.y = 1.92;
      head.castShadow = true;
      head.userData.botId = id;
      root.add(head);
      this.clickTargets.push(head);

      // Hair Cap
      const hair = new THREE.Mesh(
        new THREE.SphereGeometry(0.445, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.62),
        new THREE.MeshStandardMaterial({ color: cfg.hair, roughness: 0.7 })
      );
      hair.position.y = 1.97;
      hair.rotation.x = 0.2;
      root.add(hair);

      // Vega Artist Beret
      if (id === "vega") {
        const beret = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.36, 0.14, 16), new THREE.MeshStandardMaterial({ color: 0x7c3aed }));
        beret.position.set(0.08, 2.38, 0.05);
        beret.rotation.z = -0.18;
        root.add(beret);
      }

      // Animated Arms
      const armGeo = new THREE.CapsuleGeometry(0.1, 0.34, 6, 10);
      const lArm = new THREE.Mesh(armGeo, bodyMat);
      lArm.position.set(-0.42, 1.18, -0.1);
      lArm.rotation.x = -0.8;
      root.add(lArm);
      const rArm = new THREE.Mesh(armGeo, bodyMat);
      rArm.position.set(0.42, 1.18, -0.1);
      rArm.rotation.x = -0.8;
      root.add(rArm);

      // Glowing 3D Status Crystal hovering above head!
      const crystal = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.18, 0),
        new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x10b981, emissiveIntensity: 0.9 })
      );
      crystal.position.y = 2.75;
      root.add(crystal);

      // Golden Dossier Briefcase (visible when walking to hand off work!)
      const dossier = new THREE.Mesh(
        new THREE.BoxGeometry(0.36, 0.26, 0.08),
        new THREE.MeshStandardMaterial({ color: 0xf9c54b, emissive: 0xf9c54b, emissiveIntensity: 0.35 })
      );
      dossier.position.set(0.48, 1.1, -0.22);
      dossier.visible = false;
      root.add(dossier);

      // Invisible generous hit-cylinder for effortless 3D clicking
      const hitBox = new THREE.Mesh(
        new THREE.CylinderGeometry(0.75, 0.75, 2.6, 12),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hitBox.position.y = 1.3;
      hitBox.userData.botId = id;
      root.add(hitBox);
      this.clickTargets.push(hitBox);

      this.scene.add(root);

      // Create crisp 2D projected floating label element
      const lbl = document.createElement("div");
      lbl.className = "tag3d";
      lbl.dataset.bot = id;
      lbl.onclick = () => this.selectBot(id, true);
      this.labelsEl.appendChild(lbl);

      this.actors[id] = {
        id, root, head, lArm, rArm, crystal, dossier, lbl,
        home: new THREE.Vector3(homeX, 0, homeZ),
        target: new THREE.Vector3(homeX, 0, homeZ),
        phase: Math.random() * Math.PI * 2,
        walking: false,
      };
    }
  }

  _bindEvents() {
    const dom = this.renderer.domElement;
    dom.addEventListener("pointerdown", (e) => { this.downPos = { x: e.clientX, y: e.clientY }; });
    dom.addEventListener("pointerup", (e) => {
      if (Math.hypot(e.clientX - this.downPos.x, e.clientY - this.downPos.y) > 6) return;
      const rect = dom.getBoundingClientRect();
      this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      this.raycaster.setFromCamera(this.pointer, this.camera);
      const hits = this.raycaster.intersectObjects(this.clickTargets, false);
      if (hits.length > 0 && hits[0].object.userData.botId) {
        this.selectBot(hits[0].object.userData.botId, true);
      }
    });
    window.addEventListener("resize", () => this.resize());
  }

  resize() {
    if (!this.container) return;
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    if (w < 40 || h < 40) return;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  setNight(isNight) {
    this.night = isNight;
    const bg = isNight ? 0x0b1222 : 0xefe6d5;
    this.scene.background.setHex(bg);
    this.scene.fog.color.setHex(bg);
    this.hemiLight.intensity = isNight ? 0.45 : 1.05;
    this.sunLight.intensity = isNight ? 0.55 : 1.45;
    this.studioLamp.intensity = isNight ? 2.6 : 0.6;
    this.ceoLamp.intensity = isNight ? 2.4 : 0.6;
  }

  setCameraPreset(preset) {
    const map = {
      overview: { pos: [0.5, 17.5, 20.5], tgt: [0, 0.4, 0] },
      research: { pos: [-11.5, 10.5, 6.2], tgt: [-7.5, 1.0, -3.0] },
      studio:   { pos: [-1.5, 9.5, 14.5],  tgt: [-1.5, 1.0, 4.5] },
      ceo:      { pos: [12.5, 9.5, 13.5],  tgt: [8.0, 1.0, 3.2] },
    };
    const p = map[preset] || map.overview;
    this.camPosGoal = new THREE.Vector3(...p.pos);
    this.camTargetGoal = new THREE.Vector3(...p.tgt);
  }

  selectBot(botId, notify = false) {
    this.selectedBot = botId;
    const a = this.actors[botId];
    if (a) {
      this.camTargetGoal = new THREE.Vector3(a.home.x, 1.2, a.home.z);
    }
    if (notify && this.onSelectBot) this.onSelectBot(botId);
  }

  updateTasks(tasksByBot) {
    this.tasksByBot = tasksByBot || {};
    const statusColors = { approved: 0x10b981, done: 0x0ea5e9, in_progress: 0x3b82f6, revision: 0xea580c, pending: 0x94a3b8 };
    const statusText = { approved: "✅ Đã duyệt", done: "🔵 Chờ duyệt", in_progress: "⚡ Đang chạy", revision: "🔄 Đang sửa", pending: "⏳ Chờ" };

    for (const [id, a] of Object.entries(this.actors)) {
      const t = this.tasksByBot[id];
      const st = t?.status || "done";
      const col = statusColors[st] || 0x10b981;
      a.crystal.material.color.setHex(col);
      a.crystal.material.emissive.setHex(col);
      const pct = t?.progress ?? 100;
      const cfg = this.DESK_POS[id];
      a.lbl.className = `tag3d st-${st} ${this.selectedBot === id ? "active" : ""}`;
      a.lbl.innerHTML = `<span class="t3-top">${cfg.emoji} ${cfg.nick} <b>${pct}%</b></span><span class="t3-sub">${statusText[st] || ""}</span>`;
    }
  }

  triggerWalk(botId, targetVec) {
    const a = this.actors[botId];
    if (!a) return;
    a.target.copy(targetVec);
    a.dossier.visible = true;
  }

  toggleReplay() {
    this.replayOn = !this.replayOn;
    if (!this.replayOn) {
      clearInterval(this.replayTimer);
      for (const a of Object.values(this.actors)) { a.target.copy(a.home); a.dossier.visible = false; }
      return false;
    }
    const seq = [
      ["riko", this.WAYPOINTS.meeting],
      ["sora", new THREE.Vector3(-4.2, 0, 3.2)],
      ["kuri", new THREE.Vector3(-2.6, 0, 5.2)],
      ["vega", new THREE.Vector3(5.8, 0, -3.5)],
      ["kite", this.WAYPOINTS.coffee],
      ["vera", new THREE.Vector3(7.4, 0, 0.8)],
      ["mana", this.WAYPOINTS.ceoFront],
      ["dato", new THREE.Vector3(6.6, 0, 4.2)],
    ];
    let i = 0;
    const step = () => {
      for (const a of Object.values(this.actors)) { a.target.copy(a.home); a.dossier.visible = false; }
      const [bid, pt] = seq[i % seq.length];
      this.selectBot(bid, true);
      this.triggerWalk(bid, pt);
      i++;
    };
    step();
    this.replayTimer = setInterval(step, 3400);
    return true;
  }

  _startLoop() {
    const clock = new THREE.Clock();
    const tmpV = new THREE.Vector3();
    const tick = () => {
      requestAnimationFrame(tick);
      const dt = Math.min(clock.getDelta(), 0.05);
      const t = clock.elapsedTime;

      // Smooth camera glide when clicking preset or desk
      if (this.camTargetGoal) {
        this.controls.target.lerp(this.camTargetGoal, 0.08);
        if (this.controls.target.distanceTo(this.camTargetGoal) < 0.08) this.camTargetGoal = null;
      }
      if (this.camPosGoal) {
        this.camera.position.lerp(this.camPosGoal, 0.08);
        if (this.camera.position.distanceTo(this.camPosGoal) < 0.15) this.camPosGoal = null;
      }
      this.controls.update();

      // Animate 3D handoff energy orbs
      for (const o of this.orbs) {
        o.t = (o.t + dt * o.speed) % 1;
        o.mesh.position.copy(o.curve.getPointAt(o.t));
      }

      // Animate all 8 3D Characters
      const w = this.container.clientWidth || 860;
      const h = this.container.clientHeight || 540;
      for (const [id, a] of Object.entries(this.actors)) {
        const dist = a.root.position.distanceTo(a.target);
        if (dist > 0.12) {
          a.walking = true;
          const dir = a.target.clone().sub(a.root.position).normalize();
          a.root.position.addScaledVector(dir, Math.min(dist, dt * 3.8));
          a.root.rotation.y = Math.atan2(dir.x, dir.z);
          a.root.position.y = Math.abs(Math.sin(t * 11 + a.phase)) * 0.16;
          a.lArm.rotation.x = Math.sin(t * 11) * 0.6;
          a.rArm.rotation.x = -Math.sin(t * 11) * 0.6;
        } else {
          a.walking = false;
          a.root.position.y = Math.sin(t * 2.4 + a.phase) * 0.03;
          a.root.rotation.y = this.DESK_POS[id].rot;
          a.lArm.rotation.x = -0.85 + Math.sin(t * 8 + a.phase) * 0.12;
          a.rArm.rotation.x = -0.85 + Math.cos(t * 8 + a.phase) * 0.12;
        }
        a.crystal.rotation.y = t * 2.2;
        a.crystal.position.y = 2.75 + Math.sin(t * 3 + a.phase) * 0.09;

        if (this.selectedBot === id) {
          this.selRing.position.x = a.root.position.x;
          this.selRing.position.z = a.root.position.z;
          this.selRing.scale.setScalar(1 + Math.sin(t * 5) * 0.06);
        }

        // Project 3D position -> crisp 2D HTML tag
        tmpV.set(a.root.position.x, a.root.position.y + 3.25, a.root.position.z);
        tmpV.project(this.camera);
        if (tmpV.z < 1) {
          const sx = (tmpV.x * 0.5 + 0.5) * w;
          const sy = (-tmpV.y * 0.5 + 0.5) * h;
          a.lbl.style.transform = `translate(-50%, -50%) translate(${sx.toFixed(1)}px, ${sy.toFixed(1)}px)`;
          a.lbl.style.display = "flex";
        } else {
          a.lbl.style.display = "none";
        }
      }

      if (this.qaBeacon) {
        this.qaBeacon.scale.setScalar(1 + Math.sin(t * 4) * 0.08);
      }

      this.renderer.render(this.scene, this.camera);
    };
    tick();
  }
}
