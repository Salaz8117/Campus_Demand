import * as THREE from 'three';

function createBrandAccentMaterial(roughness = 0.28, metalness = 0.25) {
  return new THREE.MeshStandardMaterial({
    color: 0xf36b24,
    emissive: 0xc24910,
    emissiveIntensity: 0.32,
    roughness,
    metalness,
  });
}

/**
 * Central Food Intelligence Core (7-part composite group)
 */
export function createIntelligenceCore(): {
  group: THREE.Group;
  innerCore: THREE.Mesh;
  ringA: THREE.Mesh;
  ringB: THREE.Mesh;
} {
  const group = new THREE.Group();

  // 1. Inner luminous intelligence sphere
  const innerCore = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.62, 2),
    new THREE.MeshStandardMaterial({
      color: 0xff8b47,
      emissive: 0xf36b24,
      emissiveIntensity: 1.05,
      roughness: 0.2,
      metalness: 0.15,
    })
  );
  group.add(innerCore);

  // 2. Wireframe intelligence lattice shell
  const lattice = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.95, 1),
    new THREE.MeshStandardMaterial({
      color: 0xe6e8ed,
      wireframe: true,
      transparent: true,
      opacity: 0.28,
      roughness: 0.4,
      metalness: 0.8,
    })
  );
  group.add(lattice);

  // 3. Brushed titanium equatorial gyro ring
  const ringA = new THREE.Mesh(
    new THREE.TorusGeometry(1.18, 0.032, 18, 72),
    new THREE.MeshStandardMaterial({
      color: 0x3b414d,
      roughness: 0.26,
      metalness: 0.88,
    })
  );
  ringA.rotation.x = Math.PI * 0.38;
  group.add(ringA);

  // 4. Anodized orange secondary gyro ring
  const ringB = new THREE.Mesh(
    new THREE.TorusGeometry(1.36, 0.02, 16, 80),
    createBrandAccentMaterial(0.32, 0.55)
  );
  ringB.rotation.y = Math.PI * 0.25;
  ringB.rotation.x = -Math.PI * 0.22;
  group.add(ringB);

  // 5. Outer fine precision halo
  const halo = new THREE.Mesh(
    new THREE.TorusGeometry(1.58, 0.008, 12, 96),
    new THREE.MeshStandardMaterial({
      color: 0x8e96a3,
      roughness: 0.5,
      metalness: 0.6,
      transparent: true,
      opacity: 0.45,
    })
  );
  halo.rotation.x = Math.PI * 0.5;
  group.add(halo);

  // 6. North/south polar caps
  const capMat = new THREE.MeshStandardMaterial({
    color: 0x222730,
    roughness: 0.42,
    metalness: 0.75,
  });
  const capGeo = new THREE.CylinderGeometry(0.11, 0.16, 0.09, 20);
  const topCap = new THREE.Mesh(capGeo, capMat);
  topCap.position.y = 0.96;
  group.add(topCap);

  const bottomCap = new THREE.Mesh(capGeo, capMat);
  bottomCap.position.y = -0.96;
  bottomCap.rotation.z = Math.PI;
  group.add(bottomCap);

  return { group, innerCore, ringA, ringB };
}

/**
 * Stylized Ramen / Rice Bowl (7-part composite group)
 */
export function createBowlModel(): THREE.Group {
  const group = new THREE.Group();

  // Lathe ceramic bowl profile
  const pts = [
    new THREE.Vector2(0.0, -0.26),
    new THREE.Vector2(0.28, -0.26),
    new THREE.Vector2(0.32, -0.2),
    new THREE.Vector2(0.56, 0.06),
    new THREE.Vector2(0.62, 0.24),
    new THREE.Vector2(0.58, 0.26),
    new THREE.Vector2(0.52, 0.18),
    new THREE.Vector2(0.0, 0.06),
  ];
  const bowl = new THREE.Mesh(
    new THREE.LatheGeometry(pts, 32),
    new THREE.MeshStandardMaterial({
      color: 0xf4f2ee,
      roughness: 0.22,
      metalness: 0.05,
    })
  );
  group.add(bowl);

  // Exterior orange band
  const band = new THREE.Mesh(
    new THREE.TorusGeometry(0.57, 0.025, 12, 36),
    createBrandAccentMaterial(0.3, 0.12)
  );
  band.rotation.x = Math.PI / 2;
  band.position.y = 0.12;
  group.add(band);

  // Warm broth / rice surface
  const broth = new THREE.Mesh(
    new THREE.CylinderGeometry(0.52, 0.5, 0.04, 28),
    new THREE.MeshStandardMaterial({
      color: 0xd98a4e,
      roughness: 0.18,
      metalness: 0.02,
    })
  );
  broth.position.y = 0.14;
  group.add(broth);

  // Protein / paneer cubes
  const cubeGeo = new THREE.BoxGeometry(0.14, 0.09, 0.14);
  const cubeMat = new THREE.MeshStandardMaterial({ color: 0xfbf8f1, roughness: 0.72, metalness: 0.0 });
  const positions: [number, number, number][] = [
    [-0.14, 0.19, -0.08],
    [0.08, 0.19, -0.14],
    [0.14, 0.19, 0.09],
  ];
  positions.forEach(([x, y, z], i) => {
    const c = new THREE.Mesh(cubeGeo, cubeMat);
    c.position.set(x, y, z);
    c.rotation.y = i * 0.55;
    group.add(c);
  });

  // Chopsticks pair
  const stickGeo = new THREE.CylinderGeometry(0.012, 0.02, 0.95, 8);
  const stickMat = new THREE.MeshStandardMaterial({ color: 0x3b2f26, roughness: 0.65, metalness: 0.05 });
  const s1 = new THREE.Mesh(stickGeo, stickMat);
  s1.rotation.z = Math.PI * 0.42;
  s1.rotation.y = 0.25;
  s1.position.set(0.12, 0.29, 0.12);
  group.add(s1);

  const s2 = new THREE.Mesh(stickGeo, stickMat);
  s2.rotation.z = Math.PI * 0.42;
  s2.rotation.y = 0.14;
  s2.position.set(0.12, 0.29, 0.02);
  group.add(s2);

  // Soft green garnish leaf disc
  const herb = new THREE.Mesh(
    new THREE.CylinderGeometry(0.09, 0.09, 0.02, 12),
    new THREE.MeshStandardMaterial({ color: 0x2f8f5b, roughness: 0.8, metalness: 0.0 })
  );
  herb.position.set(-0.18, 0.175, 0.15);
  group.add(herb);

  return group;
}

/**
 * Stylized Gourmet Burger (6-part composite group)
 */
export function createBurgerModel(): THREE.Group {
  const group = new THREE.Group();

  // Bottom bun
  const bottomBun = new THREE.Mesh(
    new THREE.CylinderGeometry(0.46, 0.42, 0.16, 28),
    new THREE.MeshStandardMaterial({ color: 0xd99b52, roughness: 0.78, metalness: 0.0 })
  );
  bottomBun.position.y = -0.22;
  group.add(bottomBun);

  // Grilled patty
  const patty = new THREE.Mesh(
    new THREE.CylinderGeometry(0.48, 0.47, 0.13, 28),
    new THREE.MeshStandardMaterial({ color: 0x4c2f21, roughness: 0.9, metalness: 0.0 })
  );
  patty.position.y = -0.07;
  group.add(patty);

  // Melted cheese slice
  const cheese = new THREE.Mesh(
    new THREE.BoxGeometry(0.76, 0.035, 0.76),
    new THREE.MeshStandardMaterial({ color: 0xf4b63e, roughness: 0.45, metalness: 0.05 })
  );
  cheese.position.y = 0.02;
  cheese.rotation.y = Math.PI * 0.25;
  group.add(cheese);

  // Crisp lettuce ruffle ring
  const lettuce = new THREE.Mesh(
    new THREE.TorusGeometry(0.41, 0.055, 8, 28),
    new THREE.MeshStandardMaterial({ color: 0x3b9b5e, roughness: 0.72, metalness: 0.0 })
  );
  lettuce.rotation.x = Math.PI / 2;
  lettuce.position.y = 0.08;
  group.add(lettuce);

  // Tomato accent slice
  const tomato = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.42, 0.05, 24),
    createBrandAccentMaterial(0.32, 0.04)
  );
  tomato.position.y = 0.12;
  group.add(tomato);

  // Domed top bun
  const topBunGeo = new THREE.SphereGeometry(0.46, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.55);
  const topBun = new THREE.Mesh(
    topBunGeo,
    new THREE.MeshStandardMaterial({ color: 0xe3a458, roughness: 0.68, metalness: 0.0 })
  );
  topBun.scale.set(1, 0.72, 1);
  topBun.position.y = 0.14;
  group.add(topBun);

  return group;
}

/**
 * Stylized Iced Coffee Cup (5-part composite group)
 */
export function createCoffeeModel(): THREE.Group {
  const group = new THREE.Group();

  // Outer translucent cup
  const cup = new THREE.Mesh(
    new THREE.CylinderGeometry(0.34, 0.23, 0.92, 28),
    new THREE.MeshStandardMaterial({
      color: 0xeef2f7,
      roughness: 0.15,
      metalness: 0.1,
      transparent: true,
      opacity: 0.46,
      depthWrite: false,
    })
  );
  group.add(cup);

  // Espresso / cold coffee interior
  const liquid = new THREE.Mesh(
    new THREE.CylinderGeometry(0.3, 0.21, 0.72, 24),
    new THREE.MeshStandardMaterial({
      color: 0x6b4128,
      roughness: 0.25,
      metalness: 0.05,
    })
  );
  liquid.position.y = -0.07;
  group.add(liquid);

  // Kraft sleeve with brand orange accent
  const sleeve = new THREE.Mesh(
    new THREE.CylinderGeometry(0.31, 0.27, 0.34, 28),
    new THREE.MeshStandardMaterial({
      color: 0x262b35,
      roughness: 0.85,
      metalness: 0.05,
    })
  );
  sleeve.position.y = -0.06;
  group.add(sleeve);

  // Lid
  const lid = new THREE.Mesh(
    new THREE.CylinderGeometry(0.35, 0.36, 0.08, 28),
    new THREE.MeshStandardMaterial({ color: 0xf4f5f7, roughness: 0.3, metalness: 0.05 })
  );
  lid.position.y = 0.49;
  group.add(lid);

  // Straw
  const straw = new THREE.Mesh(
    new THREE.CylinderGeometry(0.025, 0.025, 0.56, 12),
    createBrandAccentMaterial(0.3, 0.15)
  );
  straw.position.set(0.07, 0.66, 0);
  straw.rotation.z = -0.22;
  group.add(straw);

  return group;
}

/**
 * Stylized Meal Bento Container (6-part composite group)
 */
export function createBentoModel(): THREE.Group {
  const group = new THREE.Group();

  // Outer charcoal meal tray
  const tray = new THREE.Mesh(
    new THREE.BoxGeometry(0.98, 0.2, 0.72),
    new THREE.MeshStandardMaterial({ color: 0x20252e, roughness: 0.55, metalness: 0.22 })
  );
  group.add(tray);

  // Orange rim collar
  const rim = new THREE.Mesh(
    new THREE.BoxGeometry(1.03, 0.05, 0.77),
    createBrandAccentMaterial(0.35, 0.15)
  );
  rim.position.y = 0.09;
  group.add(rim);

  // Rice compartment
  const rice = new THREE.Mesh(
    new THREE.BoxGeometry(0.4, 0.09, 0.52),
    new THREE.MeshStandardMaterial({ color: 0xf3f1eb, roughness: 0.85, metalness: 0.0 })
  );
  rice.position.set(-0.22, 0.1, 0);
  group.add(rice);

  // Curry compartment
  const curry = new THREE.Mesh(
    new THREE.BoxGeometry(0.38, 0.08, 0.24),
    new THREE.MeshStandardMaterial({ color: 0xd96828, roughness: 0.3, metalness: 0.05 })
  );
  curry.position.set(0.22, 0.095, -0.14);
  group.add(curry);

  // Fresh greens compartment
  const greens = new THREE.Mesh(
    new THREE.BoxGeometry(0.38, 0.08, 0.24),
    new THREE.MeshStandardMaterial({ color: 0x258858, roughness: 0.78, metalness: 0.0 })
  );
  greens.position.set(0.22, 0.095, 0.14);
  group.add(greens);

  // Clasp latch detail
  const latch = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.09, 0.06),
    new THREE.MeshStandardMaterial({ color: 0xc2c8d2, roughness: 0.3, metalness: 0.8 })
  );
  latch.position.set(0, 0.04, 0.38);
  group.add(latch);

  return group;
}
