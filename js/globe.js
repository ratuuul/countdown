import * as THREE from 'https://unpkg.com/three@0.165.0/build/three.module.js';
import { OrbitControls } from 'https://unpkg.com/three@0.165.0/examples/jsm/controls/OrbitControls.js';
import { createStars, createMotes } from './particles.js';

function latLngToVector3(lat, lng, radius = 1.02) {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lng + 180) * (Math.PI / 180);
  return new THREE.Vector3(
    -radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta)
  );
}

function buildEarthMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: {
      uSunDirection: { value: new THREE.Vector3(-1, 0.3, 1).normalize() }
    },
    vertexShader: `
      varying vec3 vNormal;
      varying vec3 vWorld;
      void main() {
        vNormal = normalize(normalMatrix * normal);
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorld = worldPos.xyz;
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uSunDirection;
      varying vec3 vNormal;
      varying vec3 vWorld;
      void main() {
        float sun = clamp(dot(normalize(vNormal), normalize(uSunDirection)) * 0.5 + 0.5, 0.0, 1.0);
        vec3 day = mix(vec3(0.08, 0.22, 0.36), vec3(0.16, 0.44, 0.67), sun);
        vec3 land = mix(vec3(0.08, 0.18, 0.12), vec3(0.18, 0.34, 0.14), sun);
        float continents = smoothstep(0.15, 0.65, sin(vWorld.x * 5.0) * cos(vWorld.y * 4.0) + sin(vWorld.z * 6.0));
        vec3 color = mix(day, land, continents * 0.55);
        color += vec3(1.0, 0.7, 0.3) * pow(1.0 - sun, 6.0) * 0.18;
        gl_FragColor = vec4(color, 1.0);
      }
    `
  });
}

function buildAtmosphere() {
  return new THREE.ShaderMaterial({
    blending: THREE.AdditiveBlending,
    transparent: true,
    side: THREE.BackSide,
    vertexShader: `
      varying vec3 vNormal;
      void main() {
        vNormal = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec3 vNormal;
      void main() {
        float fresnel = pow(1.0 - dot(vNormal, vec3(0.0, 0.0, 1.0)), 3.0);
        gl_FragColor = vec4(0.23, 0.52, 1.0, fresnel * 0.7);
      }
    `
  });
}

function baseScene(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(canvas.clientWidth || window.innerWidth, canvas.clientHeight || window.innerHeight, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.2;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, (canvas.clientWidth || window.innerWidth) / (canvas.clientHeight || window.innerHeight), 0.1, 1000);
  scene.add(new THREE.AmbientLight(0x333355, 0.8));
  const sun = new THREE.DirectionalLight(0xfff5e0, 2.4);
  sun.position.set(-5, 3, 5);
  scene.add(sun);
  scene.add(createStars(THREE));
  return { THREE, renderer, scene, camera };
}

export function createHeroGlobe(canvas) {
  const { renderer, scene, camera } = baseScene(canvas);
  camera.position.set(0.3, 0.25, 3.6);

  const globe = new THREE.Group();
  globe.position.set(1.15, -0.55, 0);
  const earth = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 64), buildEarthMaterial());
  const atmosphere = new THREE.Mesh(new THREE.SphereGeometry(1.05, 64, 64), buildAtmosphere());
  const motes = createMotes(THREE, 120);
  globe.add(earth, atmosphere, motes);
  scene.add(globe);

  const resize = () => {
    renderer.setSize(canvas.clientWidth || window.innerWidth, canvas.clientHeight || window.innerHeight, false);
    camera.aspect = (canvas.clientWidth || window.innerWidth) / (canvas.clientHeight || window.innerHeight);
    camera.updateProjectionMatrix();
  };

  const render = () => {
    earth.rotation.y += 0.0012;
    atmosphere.rotation.y += 0.0006;
    motes.userData.animate();
    renderer.render(scene, camera);
  };

  renderer.setAnimationLoop(render);
  window.addEventListener('resize', resize);
  document.addEventListener('visibilitychange', () => {
    renderer.setAnimationLoop(document.hidden ? null : render);
  });
  resize();
  return { destroy: () => renderer.dispose() };
}

export function createJourneyGlobe(canvas, user) {
  const { renderer, scene, camera } = baseScene(canvas);
  camera.position.set(0, 0, 4);
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.minDistance = 2;
  controls.maxDistance = 6;

  const earth = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 64), buildEarthMaterial());
  const atmosphere = new THREE.Mesh(new THREE.SphereGeometry(1.05, 64, 64), buildAtmosphere());
  scene.add(earth, atmosphere);

  const currentPoint = latLngToVector3(user.currentLat, user.currentLng);
  const homePoint = latLngToVector3(user.homeLat, user.homeLng);

  const addPin = (position, color) => {
    const group = new THREE.Group();
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.03, 16, 16), new THREE.MeshBasicMaterial({ color }));
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.05, 0.08, 32), new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, transparent: true, opacity: 0.75 }));
    ring.lookAt(position.clone().multiplyScalar(2));
    group.position.copy(position);
    group.add(core, ring);
    group.userData.ring = ring;
    scene.add(group);
    return group;
  };

  const start = addPin(currentPoint, 0x63b3ed);
  const end = addPin(homePoint, 0xf5a623);
  const mid = currentPoint.clone().add(homePoint).normalize().multiplyScalar(1.55);
  const curve = new THREE.QuadraticBezierCurve3(currentPoint, mid, homePoint);
  const points = curve.getPoints(120);
  const geometry = new THREE.BufferGeometry().setFromPoints(points);
  const material = new THREE.LineBasicMaterial({ color: 0xf5a623, transparent: true, opacity: 0.9 });
  const line = new THREE.Line(geometry, material);
  geometry.setDrawRange(0, 0);
  scene.add(line);

  const plane = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.12, 8), new THREE.MeshBasicMaterial({ color: 0xfff5e0 }));
  plane.rotation.z = Math.PI / 2;
  scene.add(plane);

  let progress = 0;
  const resize = () => {
    renderer.setSize(canvas.clientWidth || canvas.offsetWidth || window.innerWidth, canvas.clientHeight || canvas.offsetHeight || window.innerHeight, false);
    camera.aspect = (canvas.clientWidth || canvas.offsetWidth || window.innerWidth) / (canvas.clientHeight || canvas.offsetHeight || window.innerHeight);
    camera.updateProjectionMatrix();
  };

  const render = () => {
    earth.rotation.y += 0.0009;
    atmosphere.rotation.y += 0.0004;
    controls.update();
    progress = (progress + 0.004) % 1;
    const visiblePoints = Math.max(2, Math.floor(progress * points.length));
    geometry.setDrawRange(0, visiblePoints);
    plane.position.copy(curve.getPointAt(progress));
    const lookAhead = curve.getPointAt((progress + 0.01) % 1);
    plane.lookAt(lookAhead);
    [start, end].forEach((pin, index) => {
      const pulse = 1 + Math.sin(Date.now() * 0.004 + index) * 0.2;
      pin.userData.ring.scale.setScalar(pulse);
      pin.userData.ring.lookAt(camera.position);
    });
    renderer.render(scene, camera);
  };

  renderer.setAnimationLoop(render);
  window.addEventListener('resize', resize);
  resize();
  return { destroy: () => renderer.dispose() };
}
