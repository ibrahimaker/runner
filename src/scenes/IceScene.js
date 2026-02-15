import * as THREE from 'three';
import { BaseScene } from './BaseScene.js';

export class IceScene extends BaseScene {
  constructor() {
    super('ice', {
      groundColor: 0x88ccee,
      skyColor: 0xc8e6f0,
      fogColor: 0xd0e8f0,
      fogNear: 20,
      fogFar: 70,
      ambientColor: 0xaaccee,
      ambientIntensity: 0.7,
      dirLightColor: 0xeeeeff,
      dirLightIntensity: 1.1,
      obstacleColor: 0x4488cc,
      speed: 14,
      maxSpeed: 24,
      speedIncrement: 0.35,
      obstacleSpawnRate: 1.2,
      coinSpawnRate: 0.8,
      friction: 0.5, // Slippery!
      availableObstacles: ['static_box', 'tall_wall', 'moving'],
      levelLength: 550
    });
    this.snowflakes = [];
  }

  createGround(scene) {
    super.createGround(scene);

    // Ice-like ground
    for (const seg of this.groundSegments) {
      if (seg.material && seg.material.color) {
        seg.material.color.set(0x88ccee);
        seg.material.roughness = 0.1;
        seg.material.metalness = 0.4;
      }
    }
  }

  createDecorations(scene) {
    // Ice crystals
    const crystalMat = new THREE.MeshStandardMaterial({
      color: 0xaaddff,
      transparent: true,
      opacity: 0.7,
      roughness: 0.1,
      metalness: 0.5
    });

    for (let i = 0; i < 25; i++) {
      const h = 1 + Math.random() * 3;
      const crystalGeo = new THREE.ConeGeometry(0.3 + Math.random() * 0.3, h, 5);
      const crystal = new THREE.Mesh(crystalGeo, crystalMat);
      const side = Math.random() > 0.5 ? -1 : 1;
      crystal.position.set(
        side * (4.5 + Math.random() * 3),
        h / 2,
        -i * 7 - Math.random() * 5
      );
      crystal.castShadow = true;
      scene.add(crystal);
      this.decorations.push(crystal);
    }

    // Snow mounds
    const snowMat = new THREE.MeshStandardMaterial({ color: 0xeeeeff, roughness: 0.9 });
    for (let i = 0; i < 15; i++) {
      const snowGeo = new THREE.SphereGeometry(0.5 + Math.random() * 0.8, 8, 6);
      const snow = new THREE.Mesh(snowGeo, snowMat);
      const side = i % 2 === 0 ? -1 : 1;
      snow.position.set(
        side * (5 + Math.random() * 2),
        0.2,
        -i * 10 - Math.random() * 8
      );
      snow.scale.y = 0.5;
      scene.add(snow);
      this.decorations.push(snow);
    }

    // Snowflake particles
    const snowGeo = new THREE.BufferGeometry();
    const snowCount = 200;
    const positions = new Float32Array(snowCount * 3);
    for (let i = 0; i < snowCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 20;
      positions[i * 3 + 1] = Math.random() * 15;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 60;
    }
    snowGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const snowPointMat = new THREE.PointsMaterial({
      color: 0xffffff,
      size: 0.1,
      transparent: true,
      opacity: 0.8
    });
    this.snowParticles = new THREE.Points(snowGeo, snowPointMat);
    scene.add(this.snowParticles);
    this.decorations.push(this.snowParticles);
  }

  update(dt, playerZ) {
    super.update(dt, playerZ);

    // Animate snowflakes falling
    if (this.snowParticles) {
      const pos = this.snowParticles.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        pos.array[i * 3 + 1] -= dt * 2; // fall
        pos.array[i * 3] += Math.sin(Date.now() * 0.001 + i) * dt * 0.5; // drift

        if (pos.array[i * 3 + 1] < 0) {
          pos.array[i * 3 + 1] = 15;
        }
      }
      pos.needsUpdate = true;
      this.snowParticles.position.z = playerZ;
    }

    // Recycle decorations
    for (const dec of this.decorations) {
      if (dec === this.snowParticles) continue;
      if (dec.position.z > playerZ + 10) {
        dec.position.z -= 180;
      }
    }
  }
}
