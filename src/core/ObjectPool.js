export class ObjectPool {
  constructor(factory, initialSize = 20) {
    this.factory = factory;
    this.pool = [];
    this.active = [];

    for (let i = 0; i < initialSize; i++) {
      const obj = this.factory();
      obj.poolActive = false;
      this.pool.push(obj);
    }
  }

  get() {
    let obj;
    if (this.pool.length > 0) {
      obj = this.pool.pop();
    } else {
      obj = this.factory();
    }
    obj.poolActive = true;
    this.active.push(obj);
    return obj;
  }

  release(obj) {
    const idx = this.active.indexOf(obj);
    if (idx !== -1) {
      this.active.splice(idx, 1);
    }
    obj.poolActive = false;
    this.pool.push(obj);
  }

  releaseAll() {
    while (this.active.length > 0) {
      const obj = this.active.pop();
      obj.poolActive = false;
      this.pool.push(obj);
    }
  }

  getActiveCount() { return this.active.length; }
  getPoolSize() { return this.pool.length; }
}
