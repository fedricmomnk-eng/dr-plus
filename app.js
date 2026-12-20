const menuButton = document.querySelector('.menu-toggle');
const nav = document.querySelector('.main-nav');
menuButton?.addEventListener('click', () => {
  const open = nav.classList.toggle('open');
  menuButton.setAttribute('aria-expanded', String(open));
});
nav?.querySelectorAll('a').forEach(link => link.addEventListener('click', () => {
  nav.classList.remove('open');
  menuButton?.setAttribute('aria-expanded', 'false');
}));

const observer = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');
      observer.unobserve(entry.target);
    }
  });
}, { threshold: 0.12 });
document.querySelectorAll('.reveal').forEach(el => observer.observe(el));

const form = document.querySelector('#appointment-form');
form?.addEventListener('submit', event => {
  event.preventDefault();
  const message = form.querySelector('.form-message');
  message.textContent = 'تم استلام بيانات النموذج محليًا للعرض فقط. اربط النموذج بخدمة آمنة قبل استقبال حجوزات حقيقية.';
  form.reset();
});

// Procedural 3D medical emblem. Uses Three.js from jsDelivr; fallback remains visible if WebGL/CDN is unavailable.
async function initMedicalScene() {
  const host = document.querySelector('#medical-scene');
  if (!host) return;
  try {
    const THREE = await import('https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js');
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(35, host.clientWidth / host.clientHeight, 0.1, 100);
    camera.position.set(0, 0, 7);
    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.7));
    renderer.setSize(host.clientWidth, host.clientHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setClearColor(0x000000, 0);
    host.appendChild(renderer.domElement);
    renderer.domElement.style.position = 'absolute';
    renderer.domElement.style.inset = '0';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    host.querySelector('.scene-fallback')?.remove();

    scene.add(new THREE.HemisphereLight(0xdffaff, 0x244b72, 2.1));
    const key = new THREE.DirectionalLight(0xffffff, 3.2);
    key.position.set(3, 4, 5); scene.add(key);
    const rim = new THREE.PointLight(0x58d9ef, 22, 12);
    rim.position.set(-3, -1, 3); scene.add(rim);

    // Build the medical plus as one continuous beveled 3D solid.
    // The previous two-box construction made the arms read as separate blocks.
    const crossShape = new THREE.Shape();
    crossShape.moveTo(-0.38, 1.28);
    crossShape.lineTo(0.38, 1.28);
    crossShape.lineTo(0.38, 0.38);
    crossShape.lineTo(1.28, 0.38);
    crossShape.lineTo(1.28, -0.38);
    crossShape.lineTo(0.38, -0.38);
    crossShape.lineTo(0.38, -1.28);
    crossShape.lineTo(-0.38, -1.28);
    crossShape.lineTo(-0.38, -0.38);
    crossShape.lineTo(-1.28, -0.38);
    crossShape.lineTo(-1.28, 0.38);
    crossShape.lineTo(-0.38, 0.38);
    crossShape.closePath();

    const crossGeometry = new THREE.ExtrudeGeometry(crossShape, {
      depth: 0.42,
      steps: 1,
      bevelEnabled: true,
      bevelSegments: 5,
      bevelSize: 0.075,
      bevelThickness: 0.075,
      curveSegments: 12
    });
    crossGeometry.center();

    const emblem = new THREE.Group();
    const crossMaterial = new THREE.MeshPhysicalMaterial({
      color: 0x1689c8,
      metalness: 0.24,
      roughness: 0.24,
      clearcoat: 1,
      clearcoatRoughness: 0.16
    });
    const cross = new THREE.Mesh(crossGeometry, crossMaterial);
    cross.castShadow = true;
    cross.receiveShadow = true;
    emblem.add(cross);
    emblem.rotation.set(-0.16, -0.34, -0.08);
    scene.add(emblem);

    const ringMaterial = new THREE.MeshBasicMaterial({ color: 0x5ebed7, transparent: true, opacity: 0.45 });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(2.05, 0.012, 8, 120), ringMaterial);
    ring.rotation.set(1.15, 0.3, 0.3); scene.add(ring);
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(1.7, 0.009, 8, 120), new THREE.MeshBasicMaterial({ color: 0x1689c8, transparent: true, opacity: 0.3 }));
    ring2.rotation.set(0.2, 1.1, 0.4); scene.add(ring2);

    const particles = new THREE.Group();
    for (let i = 0; i < 26; i++) {
      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.025 + Math.random() * 0.025, 12, 12), new THREE.MeshBasicMaterial({ color: i % 3 ? 0x2c9bc9 : 0x8cecf3 }));
      const angle = Math.random() * Math.PI * 2, radius = 2.2 + Math.random() * 0.65;
      dot.position.set(Math.cos(angle) * radius, (Math.random() - 0.5) * 3.3, Math.sin(angle) * radius * 0.45);
      particles.add(dot);
    }
    scene.add(particles);

    let pointerX = 0, pointerY = 0, targetX = 0, targetY = 0;
    host.addEventListener('pointermove', e => {
      const r = host.getBoundingClientRect();
      pointerX = ((e.clientX - r.left) / r.width - 0.5) * 0.35;
      pointerY = ((e.clientY - r.top) / r.height - 0.5) * 0.25;
    }, { passive: true });
    host.addEventListener('pointerleave', () => { pointerX = 0; pointerY = 0; }, { passive: true });

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const clock = new THREE.Clock();
    function animate() {
      requestAnimationFrame(animate);
      const t = clock.getElapsedTime();
      targetX += (pointerY - targetX) * 0.035;
      targetY += (pointerX - targetY) * 0.035;
      if (!reduced) {
        emblem.rotation.x = -0.12 + targetX + Math.sin(t * 0.45) * 0.035;
        emblem.rotation.y = -0.42 + targetY + Math.sin(t * 0.32) * 0.08;
        ring.rotation.z += 0.0018;
        ring2.rotation.x += 0.001;
        particles.rotation.y = t * 0.045;
      }
      renderer.render(scene, camera);
    }
    animate();
    const resize = () => {
      const w = host.clientWidth, h = host.clientHeight;
      camera.aspect = w / h; camera.updateProjectionMatrix(); renderer.setSize(w, h);
    };
    new ResizeObserver(resize).observe(host);
  } catch (error) {
    console.warn('3D scene unavailable; showing static fallback.', error);
  }
}
initMedicalScene();