import * as THREE from 'three';

class Particle {
  constructor() {
    this.position = new THREE.Vector3();
    this.velocity = new THREE.Vector3();
    this.life = 0;
    this.maxLife = 1;
    this.size = 0.1;
    this.color = new THREE.Color(1, 1, 1);
    this.active = false;
  }

  reset(pos, vel, life, size, color) {
    this.position.copy(pos);
    this.velocity.copy(vel);
    this.life = life;
    this.maxLife = life;
    this.size = size;
    this.color.copy(color);
    this.active = true;
  }
}

export class ParticleSystem {
  constructor(scene, maxParticles = 200) {
    this.scene = scene;
    this.maxParticles = maxParticles;
    this.particles = [];
    for (let i = 0; i < maxParticles; i++) {
      this.particles.push(new Particle());
    }

    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(maxParticles * 3);
    const colors = new Float32Array(maxParticles * 3);
    const sizes = new Float32Array(maxParticles);

    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));

    const material = new THREE.PointsMaterial({
      size: 0.2,
      vertexColors: true,
      transparent: true,
      opacity: 0.8,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true
    });

    this.mesh = new THREE.Points(geometry, material);
    this.mesh.frustumCulled = false;
    scene.add(this.mesh);
  }

  getParticle() {
    for (const p of this.particles) {
      if (!p.active) return p;
    }
    return null;
  }

  emitCoinPickup(position) {
    const count = 12;
    const color = new THREE.Color(1, 0.84, 0);
    for (let i = 0; i < count; i++) {
      const p = this.getParticle();
      if (!p) break;
      const vel = new THREE.Vector3(
        (Math.random() - 0.5) * 6,
        Math.random() * 5 + 2,
        (Math.random() - 0.5) * 6
      );
      p.reset(position, vel, 0.6 + Math.random() * 0.3, 0.15, color);
    }
  }

  emitCrash(position) {
    const count = 30;
    for (let i = 0; i < count; i++) {
      const p = this.getParticle();
      if (!p) break;
      const color = new THREE.Color().setHSL(Math.random() * 0.1, 1, 0.5 + Math.random() * 0.5);
      const vel = new THREE.Vector3(
        (Math.random() - 0.5) * 10,
        Math.random() * 8 + 2,
        (Math.random() - 0.5) * 10
      );
      p.reset(position, vel, 0.8 + Math.random() * 0.5, 0.2, color);
    }
  }

  update(dt) {
    const posAttr = this.mesh.geometry.attributes.position;
    const colAttr = this.mesh.geometry.attributes.color;
    const sizeAttr = this.mesh.geometry.attributes.size;
    let visibleCount = 0;

    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      if (!p.active) {
        sizeAttr.array[i] = 0;
        continue;
      }

      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        sizeAttr.array[i] = 0;
        continue;
      }

      p.velocity.y -= 10 * dt;
      p.position.addScaledVector(p.velocity, dt);

      const lifeRatio = p.life / p.maxLife;
      posAttr.array[i * 3] = p.position.x;
      posAttr.array[i * 3 + 1] = p.position.y;
      posAttr.array[i * 3 + 2] = p.position.z;
      colAttr.array[i * 3] = p.color.r;
      colAttr.array[i * 3 + 1] = p.color.g;
      colAttr.array[i * 3 + 2] = p.color.b;
      sizeAttr.array[i] = p.size * lifeRatio;
      visibleCount++;
    }

    posAttr.needsUpdate = true;
    colAttr.needsUpdate = true;
    sizeAttr.needsUpdate = true;
  }

  dispose() {
    this.scene.remove(this.mesh);
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}
