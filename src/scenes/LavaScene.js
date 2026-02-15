import * as THREE from 'three';
import { BaseScene } from './BaseScene.js';

export class LavaScene extends BaseScene {
  constructor() {
    super('lava', {
      groundColor: 0x8b2500,
      skyColor: 0x1a0a00,
      fogColor: 0x331100,
      fogNear: 15,
      fogFar: 60,
      ambientColor: 0xff4400,
      ambientIntensity: 0.4,
      dirLightColor: 0xff6633,
      dirLightIntensity: 1.0,
      obstacleColor: 0xff6600,
      speed: 12,
      maxSpeed: 22,
      speedIncrement: 0.3,
      obstacleSpawnRate: 1.5,
      coinSpawnRate: 0.9,
      friction: 1.0,
      availableObstacles: ['static_box', 'tall_wall', 'moving'],
      levelLength: 500
    });
    this.lavaTime = 0;
    this.lavaPlanes = [];
  }

  createGround(scene) {
    super.createGround(scene);

    // Override ground material to dark red
    for (const seg of this.groundSegments) {
      if (seg.material && seg.material.color) {
        seg.material.color.set(0x8b2500);
        seg.material.emissive = new THREE.Color(0x330000);
        seg.material.emissiveIntensity = 0.3;
      }
    }
  }

  createDecorations(scene) {
    this.lavaPlanes = [];
    // Lava pools on both sides
    const lavaMat = new THREE.MeshStandardMaterial({
      color: 0xff4400,
      emissive: 0xff2200,
      emissiveIntensity: 0.8,
      roughness: 0.3,
      metalness: 0.1
    });

    for (let i = 0; i < 15; i++) {
      const lavaGeo = new THREE.PlaneGeometry(2 + Math.random() * 2, 3 + Math.random() * 3);
      const lava = new THREE.Mesh(lavaGeo, lavaMat.clone());
      lava.rotation.x = -Math.PI / 2;
      const side = i % 2 === 0 ? -1 : 1;
      lava.position.set(
        side * (5 + Math.random() * 2),
        0.02,
        -i * 12 - Math.random() * 8
      );
      scene.add(lava);
      this.lavaPlanes.push(lava);
      this.decorations.push(lava);
    }

    // Rock pillars
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x3d2b1f, roughness: 0.9 });
    for (let i = 0; i < 20; i++) {
      const h = 1 + Math.random() * 3;
      const rockGeo = new THREE.CylinderGeometry(0.3, 0.5, h, 6);
      const rock = new THREE.Mesh(rockGeo, rockMat);
      const side = Math.random() > 0.5 ? -1 : 1;
      rock.position.set(
        side * (5 + Math.random() * 3),
        h / 2,
        -i * 8 - Math.random() * 6
      );
      rock.castShadow = true;
      scene.add(rock);
      this.decorations.push(rock);
    }

    // Point lights for lava glow
    for (let i = 0; i < 6; i++) {
      const light = new THREE.PointLight(0xff4400, 2, 15);
      const side = i % 2 === 0 ? -1 : 1;
      light.position.set(side * 5, 2, -i * 20);
      scene.add(light);
      this.decorations.push(light);
    }
  }

  update(dt, playerZ) {
    super.update(dt, playerZ);

    this.lavaTime += dt;

    // Animate lava glow
    for (const lava of this.lavaPlanes) {
      if (lava.material && lava.material.emissiveIntensity !== undefined) {
        lava.material.emissiveIntensity = 0.6 + Math.sin(this.lavaTime * 2 + lava.position.x) * 0.3;
      }
    }

    // Recycle decorations
    for (const dec of this.decorations) {
      if (dec.position.z > playerZ + 10) {
        dec.position.z -= 180;
      }
    }
  }
}
