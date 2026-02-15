import * as THREE from 'three';
import { BaseScene } from './BaseScene.js';

export class NeonScene extends BaseScene {
  constructor() {
    super('neon', {
      groundColor: 0x111122,
      skyColor: 0x050510,
      fogColor: 0x0a0a1a,
      fogNear: 15,
      fogFar: 60,
      ambientColor: 0x222244,
      ambientIntensity: 0.3,
      dirLightColor: 0x8844ff,
      dirLightIntensity: 0.6,
      obstacleColor: 0xff00ff,
      speed: 16,
      maxSpeed: 28,
      speedIncrement: 0.4,
      obstacleSpawnRate: 1.0,
      coinSpawnRate: 0.7,
      friction: 1.0,
      availableObstacles: ['static_box', 'tall_wall', 'moving', 'rotating'],
      levelLength: 600
    });
    this.neonTime = 0;
    this.neonLights = [];
  }

  createGround(scene) {
    // Custom neon grid ground
    const segmentLength = 20;
    const segmentCount = 6;

    for (let i = 0; i < segmentCount; i++) {
      const geo = new THREE.PlaneGeometry(12, segmentLength);
      const mat = new THREE.MeshStandardMaterial({
        color: 0x111122,
        roughness: 0.5,
        metalness: 0.5
      });
      const ground = new THREE.Mesh(geo, mat);
      ground.rotation.x = -Math.PI / 2;
      ground.position.z = -i * segmentLength + segmentLength;
      ground.position.y = 0;
      ground.receiveShadow = true;
      scene.add(ground);
      this.groundSegments.push(ground);

      // Neon grid lines
      const gridColor = 0x4400ff;
      for (let lane = -1; lane <= 1; lane++) {
        const lineGeo = new THREE.PlaneGeometry(0.08, segmentLength);
        const lineMat = new THREE.MeshBasicMaterial({
          color: gridColor,
          transparent: true,
          opacity: 0.6
        });
        const line = new THREE.Mesh(lineGeo, lineMat);
        line.rotation.x = -Math.PI / 2;
        line.position.set(lane * 2, 0.01, -i * segmentLength + segmentLength);
        scene.add(line);
        this.groundSegments.push(line);
      }

      // Cross grid lines
      for (let j = 0; j < 4; j++) {
        const crossGeo = new THREE.PlaneGeometry(12, 0.05);
        const crossMat = new THREE.MeshBasicMaterial({
          color: 0x220088,
          transparent: true,
          opacity: 0.3
        });
        const crossLine = new THREE.Mesh(crossGeo, crossMat);
        crossLine.rotation.x = -Math.PI / 2;
        crossLine.position.set(0, 0.01, -i * segmentLength + j * 5 + segmentLength);
        scene.add(crossLine);
        this.groundSegments.push(crossLine);
      }
    }
  }

  createDecorations(scene) {
    this.neonLights = [];
    // Neon pillars on sides
    const neonColors = [0xff00ff, 0x00ffff, 0xff0066, 0x6600ff, 0x00ff66];

    for (let i = 0; i < 20; i++) {
      const color = neonColors[i % neonColors.length];
      const pillarGroup = new THREE.Group();

      const pillarGeo = new THREE.BoxGeometry(0.3, 4, 0.3);
      const pillarMat = new THREE.MeshStandardMaterial({
        color: 0x222233,
        roughness: 0.5
      });
      const pillar = new THREE.Mesh(pillarGeo, pillarMat);
      pillar.position.y = 2;
      pillarGroup.add(pillar);

      // Neon strip on pillar
      const stripGeo = new THREE.BoxGeometry(0.05, 3.5, 0.35);
      const stripMat = new THREE.MeshBasicMaterial({ color });
      const strip = new THREE.Mesh(stripGeo, stripMat);
      strip.position.y = 2;
      pillarGroup.add(strip);

      // Point light
      const light = new THREE.PointLight(color, 1.5, 8);
      light.position.y = 3;
      pillarGroup.add(light);
      this.neonLights.push(light);

      const side = i % 2 === 0 ? -1 : 1;
      pillarGroup.position.set(
        side * 5.5,
        0,
        -i * 8
      );
      scene.add(pillarGroup);
      this.decorations.push(pillarGroup);
    }

    // Floating neon rings
    const ringMat = new THREE.MeshBasicMaterial({ color: 0x00ffff, transparent: true, opacity: 0.6 });
    for (let i = 0; i < 10; i++) {
      const ringGeo = new THREE.TorusGeometry(0.5 + Math.random() * 0.5, 0.03, 8, 16);
      const ring = new THREE.Mesh(ringGeo, ringMat.clone());
      ring.position.set(
        (Math.random() - 0.5) * 10,
        2 + Math.random() * 3,
        -i * 15 - Math.random() * 10
      );
      ring.rotation.x = Math.random() * Math.PI;
      ring.rotation.y = Math.random() * Math.PI;
      scene.add(ring);
      this.decorations.push(ring);
    }
  }

  update(dt, playerZ) {
    super.update(dt, playerZ);
    this.neonTime += dt;

    // Pulse neon lights
    for (let i = 0; i < this.neonLights.length; i++) {
      const light = this.neonLights[i];
      light.intensity = 1.0 + Math.sin(this.neonTime * 2 + i * 0.5) * 0.5;
    }

    // Rotate neon rings and recycle decorations
    for (const dec of this.decorations) {
      if (dec.position.z > playerZ + 10) {
        dec.position.z -= 160;
      }
      // Rotate rings
      if (dec.geometry && dec.geometry.type === 'TorusGeometry') {
        dec.rotation.x += dt * 0.5;
        dec.rotation.y += dt * 0.3;
      }
    }
  }
}
