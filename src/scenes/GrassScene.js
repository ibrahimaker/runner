import * as THREE from 'three';
import { BaseScene } from './BaseScene.js';

export class GrassScene extends BaseScene {
  constructor() {
    super('grass', {
      groundColor: 0x4caf50,
      skyColor: 0x87ceeb,
      fogColor: 0x87ceeb,
      fogNear: 25,
      fogFar: 80,
      ambientColor: 0x8899aa,
      ambientIntensity: 0.7,
      dirLightColor: 0xffeedd,
      dirLightIntensity: 1.2,
      obstacleColor: 0xcc4444,
      speed: 8,
      maxSpeed: 16,
      speedIncrement: 0.2,
      obstacleSpawnRate: 2.0,
      coinSpawnRate: 1.0,
      friction: 1.0,
      availableObstacles: ['static_box', 'tall_wall'],
      levelLength: 400
    });
  }

  createDecorations(scene) {
    // Trees on both sides
    const treeMat = new THREE.MeshStandardMaterial({ color: 0x2d7a2d, roughness: 0.8 });
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x8b5a2b, roughness: 0.9 });

    for (let i = 0; i < 30; i++) {
      const tree = new THREE.Group();

      // Trunk
      const trunkGeo = new THREE.CylinderGeometry(0.15, 0.2, 1.5, 6);
      const trunk = new THREE.Mesh(trunkGeo, trunkMat);
      trunk.position.y = 0.75;
      trunk.castShadow = true;
      tree.add(trunk);

      // Canopy
      const canopyGeo = new THREE.SphereGeometry(0.8, 8, 6);
      const canopy = new THREE.Mesh(canopyGeo, treeMat);
      canopy.position.y = 2;
      canopy.castShadow = true;
      tree.add(canopy);

      const side = i % 2 === 0 ? -1 : 1;
      tree.position.set(
        side * (5 + Math.random() * 3),
        0,
        -i * 6 - Math.random() * 4
      );

      scene.add(tree);
      this.decorations.push(tree);
    }

    // Flowers/bushes
    const bushMat = new THREE.MeshStandardMaterial({ color: 0x339944 });
    for (let i = 0; i < 20; i++) {
      const bushGeo = new THREE.SphereGeometry(0.3 + Math.random() * 0.3, 6, 4);
      const bush = new THREE.Mesh(bushGeo, bushMat);
      const side = Math.random() > 0.5 ? -1 : 1;
      bush.position.set(
        side * (4 + Math.random() * 2),
        0.2,
        -i * 8 - Math.random() * 6
      );
      bush.castShadow = true;
      scene.add(bush);
      this.decorations.push(bush);
    }
  }

  update(dt, playerZ) {
    super.update(dt, playerZ);

    // Move decorations that fall behind
    for (const dec of this.decorations) {
      if (dec.position.z > playerZ + 10) {
        dec.position.z -= 180;
      }
    }
  }
}
