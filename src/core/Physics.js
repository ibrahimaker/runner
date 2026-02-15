export class Physics {
  constructor() {
    this.gravity = -25;
    this.jumpForce = 12;
    this.groundY = 0; // model feet are at Y=0
  }

  applyGravity(entity, dt) {
    if (!entity.grounded) {
      entity.velocityY += this.gravity * dt;
      entity.position.y += entity.velocityY * dt;
      if (entity.position.y <= this.groundY) {
        entity.position.y = this.groundY;
        entity.velocityY = 0;
        entity.grounded = true;
      }
    }
  }

  jump(entity) {
    if (entity.grounded) {
      entity.velocityY = this.jumpForce;
      entity.grounded = false;
      return true;
    }
    return false;
  }

  checkAABB(a, b) {
    // a and b are { x, y, z, w, h, d } (center + half-extents)
    return (
      Math.abs(a.x - b.x) < (a.w + b.w) &&
      Math.abs(a.y - b.y) < (a.h + b.h) &&
      Math.abs(a.z - b.z) < (a.d + b.d)
    );
  }

  getPlayerBounds(player) {
    const p = player.mesh.position;
    // Ninja panda is ~1.6 tall, ~1.0 wide - collision box centered on body
    return {
      x: p.x, y: p.y + 0.8, z: p.z,
      w: 0.5, h: 0.7, d: 0.5
    };
  }

  getObstacleBounds(obstacle) {
    const p = obstacle.mesh.position;
    const s = obstacle.collisionSize || { w: 0.5, h: 0.5, d: 0.5 };
    return {
      x: p.x, y: p.y, z: p.z,
      w: s.w, h: s.h, d: s.d
    };
  }

  getCoinBounds(coin) {
    const p = coin.mesh.position;
    return {
      x: p.x, y: p.y, z: p.z,
      w: 0.5, h: 0.5, d: 0.5
    };
  }
}
