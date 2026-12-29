if (!window.AFRAME) addEventListener('DOMContentLoaded', () => document.body.insertAdjacentHTML('beforeend',
  '<p style="position:fixed;top:40%;left:16px;right:16px;z-index:99;font:18px sans-serif;text-align:center;color:#000;background:#fff">Библиотека A-Frame не загрузилась. Проверьте интернет или откройте страницу в другом браузере.</p>'));
// fit: подгоняет модель под нужный размер, ставит на «землю», запускает анимацию
AFRAME.registerComponent('fit', {
  schema: {size: {default: 1}, clip: {default: 0}},
  init() {
    this.el.addEventListener('model-loaded', e => {
      const m = e.detail.model, parent = m.parent;
      parent.remove(m); m.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(m);
      const s = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
      const k = this.data.size / Math.max(s.x, s.y, s.z);
      const wrap = new THREE.Group();
      wrap.scale.setScalar(k);
      wrap.position.set(-c.x * k, -box.min.y * k, -c.z * k);
      wrap.add(m); parent.add(wrap);
      if (m.animations.length) {
        this.mixer = new THREE.AnimationMixer(m);
        this.mixer.clipAction(m.animations[this.data.clip] || m.animations[0]).play();
      }
    });
  },
  tick(t, dt) { if (this.mixer) this.mixer.update(dt / 1000); }
});
// grass: текстура травы, нарисованная кодом
AFRAME.registerComponent('grass', {
  init() {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const g = c.getContext('2d'); g.fillStyle = '#4f7d3a'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 2500; i++) {
      g.fillStyle = ['#3f6b2e', '#649447', '#7aa651'][i % 3];
      g.fillRect(Math.random() * 256, Math.random() * 256, 2, 6);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(12, 12);
    const apply = () => { const mat = this.el.getObject3D('mesh').material; mat.map = tex; mat.needsUpdate = true; };
    this.el.getObject3D('mesh') ? apply() : this.el.addEventListener('loaded', apply);
  }
});
// turn: вращение пальцем/мышью, масштаб колесом или двумя пальцами
AFRAME.registerComponent('turn', {
  init() {
    const o = this.el.object3D, p = new Map(); let gap = 0;
    this.auto = true;
    const zoom = k => o.scale.setScalar(THREE.MathUtils.clamp(o.scale.x * k, 0.4, 2.5));
    addEventListener('pointerdown', e => { if (e.target.tagName === 'CANVAS') { p.set(e.pointerId, [e.clientX, e.clientY]); this.auto = false; } });
    addEventListener('pointermove', e => {
      const a = p.get(e.pointerId); if (!a) return;
      if (p.size === 1) o.rotation.y += (e.clientX - a[0]) * 0.01;
      p.set(e.pointerId, [e.clientX, e.clientY]);
      if (p.size === 2) { const [m, n] = [...p.values()], d = Math.hypot(m[0] - n[0], m[1] - n[1]); if (gap) zoom(d / gap); gap = d; }
    });
    const up = e => { p.delete(e.pointerId); gap = 0; };
    addEventListener('pointerup', up); addEventListener('pointercancel', up);
    addEventListener('wheel', e => zoom(e.deltaY < 0 ? 1.08 : 0.92));
  },
  tick(t, dt) { if (this.auto) this.el.object3D.rotation.y += dt * 0.0004; }
});
