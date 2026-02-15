import * as THREE from 'three';

export class BaseScene {
  constructor(name, config) {
    this.name = name;
    this.config = {
      groundColor: 0x44aa44,
      skyColor: 0x87ceeb,
      fogColor: 0x87ceeb,
      fogNear: 20,
      fogFar: 80,
      ambientColor: 0x666666,
      ambientIntensity: 0.6,
      dirLightColor: 0xffffff,
      dirLightIntensity: 1.0,
      obstacleColor: 0xff4444,
      speed: 10,
      maxSpeed: 20,
      speedIncrement: 0.3,
      obstacleSpawnRate: 1.5,
      coinSpawnRate: 0.8,
      friction: 1.0,
      availableObstacles: ['static_box', 'tall_wall'],
      levelLength: 500, // distance to complete level
      ...config
    };

    this.threeScene = null;
    this.ground = null;
    this.groundSegments = [];
    this.decorations = [];
  }

  create(threeScene) {
    this.threeScene = threeScene;
    this.groundSegments = [];
    this.decorations = [];

    // Clear scene
    while (threeScene.children.length > 0) {
      const child = threeScene.children[0];
      threeScene.remove(child);
      if (child.geometry) child.geometry.dispose();
      if (child.material) {
        if (Array.isArray(child.material)) child.material.forEach(m => m.dispose());
        else child.material.dispose();
      }
    }

    // Sky
    threeScene.background = new THREE.Color(this.config.skyColor);

    // Fog
    threeScene.fog = new THREE.Fog(this.config.fogColor, this.config.fogNear, this.config.fogFar);

    // Ambient light
    const ambient = new THREE.AmbientLight(this.config.ambientColor, this.config.ambientIntensity);
    threeScene.add(ambient);

    // Directional light
    const dirLight = new THREE.DirectionalLight(this.config.dirLightColor, this.config.dirLightIntensity);
    dirLight.position.set(5, 10, 5);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 1024;
    dirLight.shadow.mapSize.height = 1024;
    dirLight.shadow.camera.near = 0.5;
    dirLight.shadow.camera.far = 50;
    dirLight.shadow.camera.left = -10;
    dirLight.shadow.camera.right = 10;
    dirLight.shadow.camera.top = 10;
    dirLight.shadow.camera.bottom = -10;
    threeScene.add(dirLight);
    threeScene.add(dirLight.target);
    this.dirLight = dirLight;

    // Create ground segments
    this.createGround(threeScene);

    // Scene-specific decorations
    this.createDecorations(threeScene);
  }

  createGround(scene) {
    const segmentLength = 20;
    const segmentCount = 6;

    for (let i = 0; i < segmentCount; i++) {
      const geo = new THREE.PlaneGeometry(12, segmentLength);
      const mat = new THREE.MeshStandardMaterial({
        color: this.config.groundColor,
        roughness: 0.8,
        metalness: 0.1
      });
      const ground = new THREE.Mesh(geo, mat);
      ground.rotation.x = -Math.PI / 2;
      ground.position.z = -i * segmentLength + segmentLength;
      ground.position.y = 0;
      ground.receiveShadow = true;
      scene.add(ground);
      this.groundSegments.push(ground);

      // Lane markers
      for (let lane = -1; lane <= 1; lane++) {
        const lineGeo = new THREE.PlaneGeometry(0.05, segmentLength);
        const lineMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.2 });
        const line = new THREE.Mesh(lineGeo, lineMat);
        line.rotation.x = -Math.PI / 2;
        line.position.set(lane * 2, 0.01, -i * segmentLength + segmentLength);
        scene.add(line);
        this.groundSegments.push(line);
      }
    }
  }

  createDecorations(scene) {
    // Override in subclasses
  }

  updateGround(playerZ) {
    const segmentLength = 20;
    for (const seg of this.groundSegments) {
      if (seg.position.z > playerZ + segmentLength) {
        seg.position.z -= segmentLength * 6;
      }
    }
  }

  update(dt, playerZ) {
    this.updateGround(playerZ);
    if (this.dirLight) {
      this.dirLight.position.z = playerZ - 5;
      this.dirLight.target.position.z = playerZ - 15;
    }
  }

  dispose() {
    this.groundSegments = [];
    this.decorations = [];
  }
}
