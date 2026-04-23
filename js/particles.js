export function createStars(THREE, count = 2400, spread = 40) {
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i += 1) {
    positions[i * 3] = (Math.random() - 0.5) * spread;
    positions[i * 3 + 1] = (Math.random() - 0.5) * spread;
    positions[i * 3 + 2] = (Math.random() - 0.5) * spread;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const material = new THREE.PointsMaterial({
    color: 0xffffff,
    size: 0.08,
    sizeAttenuation: true,
    transparent: true,
    opacity: 0.85
  });
  return new THREE.Points(geometry, material);
}

export function createMotes(THREE, count = 200) {
  const group = new THREE.Group();
  for (let i = 0; i < count; i += 1) {
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.008, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xffdbb1, transparent: true, opacity: Math.random() * 0.6 + 0.2 })
    );
    mesh.position.set((Math.random() - 0.5) * 8, (Math.random() - 0.5) * 4, (Math.random() - 0.5) * 3);
    mesh.userData.speed = Math.random() * 0.003 + 0.0015;
    group.add(mesh);
  }
  group.userData.animate = () => {
    group.children.forEach((child) => {
      child.position.y += child.userData.speed;
      if (child.position.y > 2.4) child.position.y = -2.4;
    });
  };
  return group;
}
