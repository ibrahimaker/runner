import * as THREE from 'three';

export class Coin {
  constructor(scene) {
    this.scene = scene;

    const geo = new THREE.CylinderGeometry(0.3, 0.3, 0.08, 16);
    const mat = new THREE.MeshStandardMaterial({
      color: 0xffd700,
      roughness: 0.2,
      metalness: 0.8,
      emissive: 0xffa500,
      emissiveIntensity: 0.3
    });

    this.mesh = new THREE.Mesh(geo, mat);
    this.mesh.castShadow = true;
    this.mesh.rotation.x = Math.PI / 2;
    this.mesh.visible = false;
    this.active = false;
    this.baseY = 1.2;
    this.floatTime = Math.random() * Math.PI * 2;

    scene.add(this.mesh);
  }

  activate(x, z) {
    this.active = true;
    this.mesh.visible = true;
    this.mesh.position.set(x, this.baseY, z);
    this.floatTime = Math.random() * Math.PI * 2;
  }

  update(dt) {
    if (!this.active) return;

    // Rotate
    this.mesh.rotation.z += dt * 3;

    // Float up and down
    this.floatTime += dt * 3;
    this.mesh.position.y = this.baseY + Math.sin(this.floatTime) * 0.15;
  }

  deactivate() {
    this.active = false;
    this.mesh.visible = false;
  }

  dispose() {
    this.deactivate();
    this.scene.remove(this.mesh);
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}
