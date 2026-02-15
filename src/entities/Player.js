import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export class Player {
  constructor(scene) {
    this.scene = scene;

    // Container group - this is the "mesh" that Game.js references for position
    this.mesh = new THREE.Group();
    scene.add(this.mesh);

    // Model reference (set after loading)
    this.model = null;
    this.mixer = null;
    this.animations = {};
    this.currentAction = null;
    this.currentActionName = null;
    this.modelLoaded = false;
    this.modelScale = 1;

    // Fallback cube (shown while model loads)
    const fallbackGeo = new THREE.BoxGeometry(0.8, 0.8, 0.8);
    const fallbackMat = new THREE.MeshStandardMaterial({
      color: 0xffdd00,
      roughness: 0.3,
      metalness: 0.1
    });
    this.fallbackMesh = new THREE.Mesh(fallbackGeo, fallbackMat);
    this.fallbackMesh.castShadow = true;
    this.fallbackMesh.position.y = 0;
    this.mesh.add(this.fallbackMesh);

    // State
    this.lane = 0; // -1, 0, 1
    this.targetX = 0;
    this.velocityY = 0;
    this.grounded = true;
    this.alive = true;
    this.laneWidth = 2;
    this.laneSwitchSpeed = 10;

    // Position - panda sits on ground, container Y = 0 (model offset handles feet)
    this.mesh.position.set(0, 0, 0);

    // Animation timers
    this.bobTime = 0;
    this.squashTime = 0;
    this.isSquashing = false;
    this.runBobTime = 0;
    this.wasGrounded = true;
  }

  async loadModel() {
    const loader = new GLTFLoader();

    try {
      const gltf = await new Promise((resolve, reject) => {
        loader.load(
          'assets/ninja_panda.glb',
          resolve,
          undefined,
          reject
        );
      });

      this.model = gltf.scene;

      // Calculate bounding box to auto-scale the model
      const box = new THREE.Box3().setFromObject(this.model);
      const size = box.getSize(new THREE.Vector3());
      const center = box.getCenter(new THREE.Vector3());

      // The ninja panda is a chunky character - scale to ~1.6 units tall
      // so it's nicely visible on the 3-lane road
      const targetHeight = 1.6;
      const scaleFactor = targetHeight / size.y;
      this.modelScale = scaleFactor;
      this.model.scale.setScalar(scaleFactor);

      // Center horizontally, place feet exactly on ground (y=0 of the group)
      this.model.position.set(
        -center.x * scaleFactor,
        -box.min.y * scaleFactor,
        -center.z * scaleFactor
      );

      // Face forward (negative Z = running direction)
      this.model.rotation.y = Math.PI;

      // Enable shadows and enhance materials for all meshes
      this.model.traverse((child) => {
        if (child.isMesh) {
          child.castShadow = true;
          child.receiveShadow = true;
          // Slight material enhancement for the low-poly style
          if (child.material) {
            child.material.roughness = Math.max(0.4, child.material.roughness || 0.5);
            child.material.metalness = Math.min(0.3, child.material.metalness || 0.1);
          }
        }
      });

      // Remove fallback cube and add the ninja panda model
      this.mesh.remove(this.fallbackMesh);
      this.fallbackMesh.geometry.dispose();
      this.fallbackMesh.material.dispose();
      this.fallbackMesh = null;

      this.mesh.add(this.model);

      // Cache the model's base Y offset for bobbing animation
      this.modelBaseY = -box.min.y * scaleFactor;

      // Set the container group Y so panda's feet touch the ground plane
      this.mesh.position.y = 0;

      // Setup animations if available
      if (gltf.animations && gltf.animations.length > 0) {
        this.mixer = new THREE.AnimationMixer(this.model);

        gltf.animations.forEach((clip) => {
          const name = clip.name.toLowerCase();
          this.animations[name] = this.mixer.clipAction(clip);
          console.log('Found animation:', clip.name, '| Duration:', clip.duration.toFixed(2) + 's');
        });

        // Try to play running animation by priority
        this.playBestAnimation(['run', 'running', 'jog', 'walk', 'idle']);
      }

      this.modelLoaded = true;
      console.log('🐼 Ninja Panda loaded!',
        'Original size:', size.x.toFixed(2), 'x', size.y.toFixed(2), 'x', size.z.toFixed(2),
        '| Scale:', scaleFactor.toFixed(3),
        '| Animations:', Object.keys(this.animations).join(', ') || 'none');

    } catch (error) {
      console.warn('Failed to load ninja panda model, using fallback cube:', error);
      // Keep the fallback cube, position it properly
      this.mesh.position.y = 0.5;
    }
  }

  playBestAnimation(namesList) {
    // First try exact matches
    for (const name of namesList) {
      if (this.playAnimation(name)) return true;
    }
    // Then try partial matches (e.g., animation named "NinjaPanda_Run" contains "run")
    const keys = Object.keys(this.animations);
    for (const name of namesList) {
      for (const key of keys) {
        if (key.includes(name)) {
          return this.playAnimation(key);
        }
      }
    }
    // Fallback: play first available animation
    if (keys.length > 0) {
      return this.playAnimation(keys[0]);
    }
    return false;
  }

  playAnimation(name) {
    if (!name || !this.animations[name]) return false;
    if (this.currentActionName === name) return true; // already playing

    if (this.currentAction) {
      this.currentAction.fadeOut(0.2);
    }

    const action = this.animations[name];
    action.reset();
    action.fadeIn(0.2);
    action.play();
    this.currentAction = action;
    this.currentActionName = name;
    return true;
  }

  moveLeft() {
    if (!this.alive) return;
    if (this.lane > -1) {
      this.lane--;
      this.targetX = this.lane * this.laneWidth;
    }
  }

  moveRight() {
    if (!this.alive) return;
    if (this.lane < 1) {
      this.lane++;
      this.targetX = this.lane * this.laneWidth;
    }
  }

  jump(physics) {
    if (!this.alive) return false;
    const jumped = physics.jump(this);
    if (jumped) {
      this.isSquashing = true;
      this.squashTime = 0;
      // Try jump animation
      this.playBestAnimation(['jump', 'jumping', 'leap']);
    }
    return jumped;
  }

  update(dt, physics, friction = 1.0) {
    if (!this.alive) return;

    // Apply gravity
    physics.applyGravity(this, dt);

    // Smooth lane switching
    const diff = this.targetX - this.mesh.position.x;
    const speed = this.laneSwitchSpeed * friction;
    if (Math.abs(diff) > 0.01) {
      this.mesh.position.x += diff * Math.min(1, speed * dt);
    } else {
      this.mesh.position.x = this.targetX;
    }

    // Update animation mixer
    if (this.mixer) {
      this.mixer.update(dt);
    }

    // Detect landing (was in air, now grounded)
    if (this.grounded && !this.wasGrounded) {
      this.isSquashing = true;
      this.squashTime = 0;
    }
    this.wasGrounded = this.grounded;

    // Switch back to run animation on landing
    if (this.grounded && this.isSquashing) {
      this.squashTime += dt * 8;
      if (this.squashTime >= 0.3) {
        this.isSquashing = false;
        this.currentActionName = null; // force re-play
        this.playBestAnimation(['run', 'running', 'jog', 'walk', 'idle']);
      }
    }

    if (this.modelLoaded && this.model) {
      // Lean into movement direction when switching lanes
      const leanTarget = THREE.MathUtils.clamp(-diff * 0.15, -0.3, 0.3);
      this.model.rotation.z = THREE.MathUtils.lerp(
        this.model.rotation.z,
        leanTarget,
        dt * 8
      );

      // Running body bob when grounded (subtle up-down + slight rotation)
      if (this.grounded && !this.isSquashing) {
        this.runBobTime += dt * 12;
        const bobY = Math.sin(this.runBobTime) * 0.03;
        const bobRotX = Math.sin(this.runBobTime * 0.5) * 0.015;
        this.model.position.y = (this.modelBaseY || 0) + bobY;
        this.model.rotation.x = bobRotX;
      }

      // In air: slight forward tilt
      if (!this.grounded) {
        this.model.rotation.x = THREE.MathUtils.lerp(
          this.model.rotation.x,
          -0.15,
          dt * 5
        );
      }
    }

    // Fallback cube animation (only when model not loaded)
    if (!this.modelLoaded) {
      this.bobTime += dt * 8;
      if (this.grounded) {
        this.mesh.rotation.z = Math.sin(this.bobTime) * 0.05;
        this.mesh.rotation.x = Math.sin(this.bobTime * 0.5) * 0.02;
      }

      if (!this.grounded) {
        const stretchFactor = 1 + Math.abs(this.velocityY) * 0.01;
        this.mesh.scale.set(1 / Math.sqrt(stretchFactor), stretchFactor, 1 / Math.sqrt(stretchFactor));
      } else {
        this.mesh.scale.lerp(new THREE.Vector3(1, 1, 1), dt * 5);
      }
    }
  }

  get position() {
    return this.mesh.position;
  }

  reset() {
    this.lane = 0;
    this.targetX = 0;
    this.velocityY = 0;
    this.grounded = true;
    this.alive = true;
    this.mesh.position.set(0, this.modelLoaded ? 0 : 0.5, 0);
    this.mesh.scale.set(1, 1, 1);
    this.mesh.rotation.set(0, 0, 0);
    this.mesh.visible = true;
    this.bobTime = 0;
    this.squashTime = 0;
    this.isSquashing = false;
    this.runBobTime = 0;
    this.wasGrounded = true;

    // Reset model rotation
    if (this.model) {
      this.model.rotation.z = 0;
      this.model.rotation.x = 0;
      this.model.rotation.y = Math.PI; // face forward
    }

    // Restart run animation
    if (this.modelLoaded) {
      this.currentActionName = null; // force re-play
      this.playBestAnimation(['run', 'running', 'jog', 'walk', 'idle']);
    }
  }

  die() {
    this.alive = false;
    if (this.modelLoaded) {
      this.currentActionName = null;
      // Try death animation, or stop all
      if (!this.playBestAnimation(['death', 'die', 'dead', 'hit', 'damage'])) {
        // No death anim: freeze current + tilt back as a "knocked out" effect
        if (this.mixer) this.mixer.stopAllAction();
      }
    }
  }

  dispose() {
    this.scene.remove(this.mesh);

    if (this.fallbackMesh) {
      this.fallbackMesh.geometry.dispose();
      this.fallbackMesh.material.dispose();
    }

    if (this.model) {
      this.model.traverse((child) => {
        if (child.isMesh) {
          child.geometry?.dispose();
          if (Array.isArray(child.material)) {
            child.material.forEach(m => m.dispose());
          } else {
            child.material?.dispose();
          }
        }
      });
    }

    if (this.mixer) {
      this.mixer.stopAllAction();
    }
  }
}
