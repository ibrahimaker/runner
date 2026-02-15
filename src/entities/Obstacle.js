import * as THREE from 'three';

export const ObstacleType = {
  STATIC_BOX: 'static_box',       // Must jump over
  TALL_WALL: 'tall_wall',         // Must change lane
  MOVING: 'moving',               // Moves left-right
  ROTATING: 'rotating'            // Rotating barrier
};

export class Obstacle {
  constructor(scene) {
    this.scene = scene;
    this.mesh = new THREE.Group();
    this.innerMesh = null;
    this.type = ObstacleType.STATIC_BOX;
    this.collisionSize = { w: 0.5, h: 0.5, d: 0.5 };
    this.active = false;
    this.movingDir = 1;
    this.movingSpeed = 3;
    this.movingRange = 2;
    this.originX = 0;
    this.rotationSpeed = 2;

    scene.add(this.mesh);
    this.mesh.visible = false;
  }

  setup(type, x, z, sceneConfig) {
    this.type = type;
    this.active = true;
    this.mesh.visible = true;
    this.mesh.position.set(x, 0, z);
    this.mesh.rotation.set(0, 0, 0);
    this.originX = x;

    // Clear previous children
    while (this.mesh.children.length > 0) {
      const child = this.mesh.children[0];
      this.mesh.remove(child);
      child.geometry?.dispose();
      child.material?.dispose();
    }

    const color = sceneConfig?.obstacleColor || 0xff4444;

    switch (type) {
      case ObstacleType.STATIC_BOX: {
        const geo = new THREE.BoxGeometry(1, 0.8, 1);
        const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.6 });
        this.innerMesh = new THREE.Mesh(geo, mat);
        this.innerMesh.position.y = 0.4;
        this.innerMesh.castShadow = true;
        this.mesh.add(this.innerMesh);
        this.collisionSize = { w: 0.5, h: 0.4, d: 0.5 };
        this.mesh.position.y = 0;
        break;
      }
      case ObstacleType.TALL_WALL: {
        const geo = new THREE.BoxGeometry(1.2, 2.5, 0.4);
        const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.5 });
        this.innerMesh = new THREE.Mesh(geo, mat);
        this.innerMesh.position.y = 1.25;
        this.innerMesh.castShadow = true;
        this.mesh.add(this.innerMesh);
        this.collisionSize = { w: 0.6, h: 1.25, d: 0.2 };
        this.mesh.position.y = 0;
        break;
      }
      case ObstacleType.MOVING: {
        const geo = new THREE.BoxGeometry(0.8, 1, 0.8);
        const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.4, emissive: new THREE.Color(color).multiplyScalar(0.2) });
        this.innerMesh = new THREE.Mesh(geo, mat);
        this.innerMesh.position.y = 0.5;
        this.innerMesh.castShadow = true;
        this.mesh.add(this.innerMesh);
        this.collisionSize = { w: 0.4, h: 0.5, d: 0.4 };
        this.mesh.position.y = 0;
        this.movingDir = Math.random() > 0.5 ? 1 : -1;
        break;
      }
      case ObstacleType.ROTATING: {
        const geo = new THREE.BoxGeometry(2.5, 0.3, 0.3);
        const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.3, emissive: new THREE.Color(color).multiplyScalar(0.3) });
        this.innerMesh = new THREE.Mesh(geo, mat);
        this.innerMesh.position.y = 0.8;
        this.innerMesh.castShadow = true;
        this.mesh.add(this.innerMesh);
        // Rotating obstacle has a wider collision area
        this.collisionSize = { w: 1.2, h: 0.3, d: 0.3 };
        this.mesh.position.y = 0;
        break;
      }
    }
  }

  update(dt) {
    if (!this.active) return;

    switch (this.type) {
      case ObstacleType.MOVING: {
        this.mesh.position.x += this.movingDir * this.movingSpeed * dt;
        if (Math.abs(this.mesh.position.x - this.originX) > this.movingRange) {
          this.movingDir *= -1;
        }
        break;
      }
      case ObstacleType.ROTATING: {
        if (this.innerMesh) {
          this.innerMesh.rotation.y += this.rotationSpeed * dt;
        }
        break;
      }
    }
  }

  deactivate() {
    this.active = false;
    this.mesh.visible = false;
  }

  dispose() {
    this.deactivate();
    this.scene.remove(this.mesh);
  }
}
