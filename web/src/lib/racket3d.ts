import type * as ThreeNS from 'three';

export interface Racket3DHandle {
  dispose(): void;
}

/** 参考实现画幅宽高比（1280×860 ≈ 1.49），用于窄画幅时补偿相机距离 */
const REF_ASPECT = 1.49;
/** 参考实现的速度滑块为 1.0，这里加快 20% 让颠球节奏更轻快 */
const SPEED = 1.2;

/**
 * 挂载 three.js 乒乓球拍颠球场景。
 * three 采用动态 import 以便打包器单独分包，不进入首屏主 chunk。
 * 任何初始化异常（WebGL 不可用等）都会 reject，由调用方回退到内联 SVG 加载动画。
 */
export async function mountRacket3D(container: HTMLElement): Promise<Racket3DHandle> {
  const THREE = await import('three');
  const { RoomEnvironment } = await import('three/addons/environments/RoomEnvironment.js');

  if (!container.isConnected) throw new Error('pp3d container detached');

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, REF_ASPECT, 0.1, 100);
  const camTarget = new THREE.Vector3(0, 0.62, 0.12);
  const camOffset = new THREE.Vector3(2.45, 3.35, 4.55).sub(camTarget);
  const camDist = camOffset.length();
  camOffset.normalize();

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = envRT.texture;
  scene.environmentIntensity = 0.72;

  scene.add(new THREE.AmbientLight(0xffffff, 0.72));
  const keyLight = new THREE.DirectionalLight(0xfff7ed, 2.25);
  keyLight.position.set(3.2, 7.6, 2.8);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.near = 1;
  keyLight.shadow.camera.far = 19;
  const d = 3.6;
  keyLight.shadow.camera.left = -d;
  keyLight.shadow.camera.right = d;
  keyLight.shadow.camera.top = d;
  keyLight.shadow.camera.bottom = -d;
  keyLight.shadow.bias = -0.0004;
  scene.add(keyLight);

  function makeRubberBump(): ThreeNS.Texture {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const ctx = c.getContext('2d');
    if (!ctx) throw new Error('2d canvas context unavailable');
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, 128, 128);
    for (let y = 4; y < 128; y += 8) {
      for (let x = 4; x < 128; x += 8) {
        ctx.fillStyle = '#c4c4c4';
        ctx.beginPath();
        ctx.arc(x, y, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(9, 9);
    return tex;
  }

  const rubberBump = makeRubberBump();

  function createTeardropBladeShape(): ThreeNS.Shape {
    const s = new THREE.Shape();
    s.moveTo(0, 1.24);
    s.bezierCurveTo(0.56, 1.24, 1.06, 0.92, 1.18, 0.25);
    // 板面底部不再是水滴尖收，而是收成一段近乎平直的「肩」：
    // 中间 0.84 宽的平肩正好承接手柄颈部，避免板面圆弧与手柄圆柱插接时的破口。
    s.bezierCurveTo(1.28, -0.45, 1.06, -1.12, 0.46, -1.27);
    s.bezierCurveTo(0.42, -1.3, -0.42, -1.3, -0.46, -1.27);
    s.bezierCurveTo(-1.06, -1.12, -1.28, -0.45, -1.18, 0.25);
    s.bezierCurveTo(-1.06, 0.92, -0.56, 1.24, 0, 1.24);
    return s;
  }

  const bladeShape = createTeardropBladeShape();

  const woodMat = new THREE.MeshStandardMaterial({
    color: 0xd4a16a,
    roughness: 0.68,
    metalness: 0.04
  });
  const edgeMat = new THREE.MeshStandardMaterial({
    color: 0x3b4252,
    roughness: 0.8,
    metalness: 0.06
  });
  const rubberMat = new THREE.MeshStandardMaterial({
    color: 0x1c2028,
    roughness: 0.54,
    metalness: 0.12,
    bumpMap: rubberBump,
    bumpScale: 0.018
  });

  const racketRoot = new THREE.Group();
  // 基础姿态：拍面接近水平（法线与竖直仅差约 1°），拍柄朝向屏幕右下约 32°。
  // 胶皮朝上、拍面基本水平是真实颠球的前提——球垂直弹起才不会看着斜飞。
  const baseRot = new THREE.Euler(THREE.MathUtils.degToRad(4), THREE.MathUtils.degToRad(70), THREE.MathUtils.degToRad(-4));
  racketRoot.rotation.copy(baseRot);
  scene.add(racketRoot);

  const handleGroup = new THREE.Group();

  /**
   * 手柄（含颈部）用一条连续的扁平轮廓整体挤出，贴着板面底部平肩长出：
   *   肩  z=1.18 半宽 0.43（藏在板面轮廓内，接缝被板边缘的深色 rim 自然分界）
   *       → 颈部收腰，z=1.62 半宽 0.30
   *       → 柄身等宽 0.30，末端圆头收口 z=2.33（留出画幅下沿余量，柄尾不被裁切）
   * 这样接合处既没有独立环箍/金属件，也没有「圆柱插薄板」的突兀破口，
   * 板面与手柄是同一木色、连续过渡的整体造型。
   * 形状画在 XY 平面（x=半宽，y=长度），旋转 -90° 后 y→-z、挤出方向→y（厚度）。
   */
  const HANDLE_THICKNESS = 0.19;
  const handleShape = new THREE.Shape();
  handleShape.moveTo(-0.43, -1.18);
  handleShape.bezierCurveTo(-0.41, -1.36, -0.35, -1.5, -0.3, -1.62);
  handleShape.lineTo(-0.3, -2.03);
  handleShape.bezierCurveTo(-0.3, -2.2, -0.165, -2.33, 0, -2.33);
  handleShape.bezierCurveTo(0.165, -2.33, 0.3, -2.2, 0.3, -2.03);
  handleShape.lineTo(0.3, -1.62);
  handleShape.bezierCurveTo(0.35, -1.5, 0.41, -1.36, 0.43, -1.18);
  handleShape.lineTo(-0.43, -1.18);

  const handleGeo = new THREE.ExtrudeGeometry(handleShape, {
    curveSegments: 48,
    depth: HANDLE_THICKNESS,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.016,
    bevelSegments: 5
  });
  const handleMesh = new THREE.Mesh(handleGeo, woodMat);
  handleMesh.rotation.x = -Math.PI / 2;
  handleMesh.castShadow = true;
  handleMesh.receiveShadow = true;
  handleGroup.add(handleMesh);
  racketRoot.add(handleGroup);

  const bladeGroup = new THREE.Group();
  racketRoot.add(bladeGroup);

  const woodGeo = new THREE.ExtrudeGeometry(bladeShape, {
    curveSegments: 96,
    depth: 0.11,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.025,
    bevelSegments: 8
  });
  const bladeWood = new THREE.Mesh(woodGeo, woodMat);
  bladeWood.rotation.x = -Math.PI / 2;
  bladeWood.castShadow = true;
  bladeWood.receiveShadow = true;
  bladeGroup.add(bladeWood);

  const rimGeo = new THREE.ExtrudeGeometry(bladeShape, {
    curveSegments: 96,
    depth: 0.05,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.012,
    bevelSegments: 4
  });
  const bladeRim = new THREE.Mesh(rimGeo, edgeMat);
  bladeRim.rotation.x = -Math.PI / 2;
  bladeRim.position.y = 0.115;
  bladeRim.scale.set(1.008, 1.008, 1);
  bladeRim.castShadow = true;
  bladeGroup.add(bladeRim);

  const rubberGeo = new THREE.ExtrudeGeometry(bladeShape, {
    curveSegments: 96,
    depth: 0.045,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.014,
    bevelSegments: 6
  });
  const topRubber = new THREE.Mesh(rubberGeo, rubberMat);
  topRubber.rotation.x = -Math.PI / 2;
  topRubber.position.y = 0.14;
  topRubber.castShadow = true;
  topRubber.receiveShadow = true;
  bladeGroup.add(topRubber);

  const RUBBER_TOP_Y = 0.14 + 0.045 + 0.014;
  const BALL_RADIUS = 0.27;
  const ball = new THREE.Mesh(
    new THREE.SphereGeometry(BALL_RADIUS, 64, 64),
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.22,
      metalness: 0.02
    })
  );
  ball.castShadow = true;
  scene.add(ball);

  /**
   * 胶皮顶面中心：球与拍面的实际接触点（相对 bladeGroup 的局部坐标）。
   * 颠球时球始终落在这一个点上，因此球的世界水平位置固定不动。
   */
  const CONTACT_LOCAL = new THREE.Vector3(0, RUBBER_TOP_Y, -0.18);
  racketRoot.position.set(0, 0, 0);
  racketRoot.rotation.copy(baseRot);
  handleGroup.position.set(0, 0, 0);
  handleGroup.rotation.set(0, 0, 0);
  bladeGroup.position.set(0, 0, 0);
  bladeGroup.rotation.set(0, 0, 0);
  racketRoot.updateMatrixWorld(true);
  /** 击球点世界坐标：球严格沿世界竖直方向在这条竖线上上下往返，不随拍面倾斜漂移 */
  const HIT_POINT = CONTACT_LOCAL.clone().applyMatrix4(bladeGroup.matrixWorld);

  const clock = new THREE.Clock();
  /** 弹跳高度（球心离开拍面的竖直距离），已按 176×124 画幅留出顶部余量 */
  const BOUNCE_HEIGHT = 1.25;
  /** 触球瞬间拍面做功：撞击让球获得高于入射速度的初速，随后指数回落到常规抛物线 */
  const LAUNCH_KICK = 0.4;
  const LAUNCH_TAU = 0.12;
  /** 拍面以柄尾为支点转动：触球后向上送拍，周期末尾下沉蓄力迎球 */
  const TIP_PIVOT_Z = 2.4;
  /** 触球后向上送拍的峰值角 */
  const TIP_LIFT = 0.2;
  /** 迎球前下沉蓄力角 */
  const TIP_DIP = 0.08;
  /** 0~1 平滑插值，保证拍面动作起止都有加减速，速度曲线不出现硬折点 */
  const smooth01 = (x: number): number => {
    const v = Math.min(1, Math.max(0, x));
    return v * v * (3 - 2 * v);
  };

  const reduceQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let reduced = reduceQuery.matches;
  let disposed = false;
  let rafId = 0;

  function renderFrame(): void {
    const t = clock.getElapsedTime() * SPEED;
    const cycle = (t * 0.78) % 1;

    // 重力弹道：cycle=0 触球，cycle≈0.5 到顶点，下一周期重新触球。
    // 4c(1-c) 是匀减速上升 + 匀加速下落的抛物线，顶点速度为 0。
    // launch 只在触球瞬间把球弹射出去，代表拍面撞击给球的初速增量。
    const launch = 1 + LAUNCH_KICK * Math.exp(-cycle / LAUNCH_TAU);
    const height = 4 * cycle * (1 - cycle) * launch;
    const distToHit = Math.min(cycle, 1 - cycle);
    const hitPulse = Math.exp(-Math.pow(distToHit / 0.14, 2));

    // 拍面动作按真实颠球节奏重排（cycle=0 即触球瞬间）：
    //   0.00~0.10 触球后继续向上送拍，起始最快随后减速；
    //   0.10~0.55 拍面回位到水平；
    //   0.55~0.95 拍面略微下沉，迎着落下的球蓄力；
    //   0.95~1.00 向上挥动，速度在 cycle=0 触球时最快。
    // 位置函数在 cycle 0/1 处连续，只有速度在触球瞬间达到峰值，符合击球物理。
    let tipAngle: number;
    if (cycle < 0.1) {
      const s = cycle / 0.1;
      tipAngle = TIP_LIFT * (1 - (1 - s) * (1 - s));
    } else if (cycle < 0.55) {
      tipAngle = TIP_LIFT * (1 - smooth01((cycle - 0.1) / 0.45));
    } else if (cycle < 0.95) {
      tipAngle = -TIP_DIP * smooth01((cycle - 0.55) / 0.4);
    } else {
      tipAngle = -TIP_DIP * (1 - smooth01((cycle - 0.95) / 0.05));
    }
    const tipShiftY = TIP_PIVOT_Z * Math.sin(tipAngle);
    const tipShiftZ = TIP_PIVOT_Z * (1 - Math.cos(tipAngle));

    racketRoot.position.set(0, 0, 0);
    racketRoot.rotation.copy(baseRot);

    // 手柄与拍面共用同一次绕柄尾轴的旋转，接缝不会错位
    handleGroup.position.set(0, tipShiftY, tipShiftZ);
    handleGroup.rotation.x = tipAngle;

    bladeGroup.position.set(0, tipShiftY, tipShiftZ);
    bladeGroup.rotation.x = tipAngle;

    racketRoot.updateMatrixWorld(true);

    // 球只在世界竖直方向运动：水平坐标锁死在击球点，高度由抛物线决定。
    // 触球瞬间 height=0，球底正好落在胶皮顶面 HIT_POINT 上。
    ball.position.set(HIT_POINT.x, HIT_POINT.y + BALL_RADIUS + height * BOUNCE_HEIGHT, HIT_POINT.z);

    // 撞击瞬间的弹性形变：沿法线压扁、切向鼓起，体积近似守恒
    const squash = 1 - hitPulse * 0.09;
    ball.scale.set(1 / Math.sqrt(squash), squash, 1 / Math.sqrt(squash));
    // 球的自转由时间驱动（不随帧率变化），缓慢回旋而不是抖动着猛转
    ball.rotation.x = t * 1.6;

    renderer.render(scene, camera);
  }

  function tick(): void {
    if (disposed) return;
    rafId = requestAnimationFrame(tick);
    renderFrame();
  }

  function layout(): void {
    if (disposed) return;
    const w = Math.max(1, Math.round(container.clientWidth));
    const h = Math.max(1, Math.round(container.clientHeight));
    const aspect = w / h;

    camera.aspect = aspect;
    const fit = Math.max(1, REF_ASPECT / aspect);
    camera.position.copy(camTarget).addScaledVector(camOffset, camDist * fit);
    camera.lookAt(camTarget);
    camera.updateProjectionMatrix();

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h, true);

    if (reduced) renderFrame();
  }

  const ro = new ResizeObserver(() => layout());
  ro.observe(container);

  function onReduceChange(): void {
    reduced = reduceQuery.matches;
    if (disposed) return;
    if (reduced) {
      cancelAnimationFrame(rafId);
      rafId = 0;
      renderFrame();
    } else if (!rafId) {
      tick();
    }
  }
  reduceQuery.addEventListener('change', onReduceChange);

  renderer.domElement.style.display = 'block';
  container.appendChild(renderer.domElement);
  layout();

  try {
    if (reduced) renderFrame();
    else tick();
  } catch (err) {
    ro.disconnect();
    reduceQuery.removeEventListener('change', onReduceChange);
    renderer.domElement.remove();
    renderer.dispose();
    renderer.forceContextLoss();
    throw err;
  }

  function disposeMaterial(mat: ThreeNS.Material): void {
    const rec = mat as unknown as Record<string, unknown>;
    for (const key of Object.keys(rec)) {
      const value = rec[key] as { isTexture?: boolean; dispose?: () => void } | null;
      if (value && typeof value === 'object' && value.isTexture && typeof value.dispose === 'function') {
        value.dispose();
      }
    }
    mat.dispose();
  }

  return {
    dispose(): void {
      if (disposed) return;
      disposed = true;
      cancelAnimationFrame(rafId);
      rafId = 0;
      ro.disconnect();
      reduceQuery.removeEventListener('change', onReduceChange);

      scene.traverse((obj) => {
        const mesh = obj as unknown as {
          isMesh?: boolean;
          geometry?: { dispose(): void };
          material?: ThreeNS.Material | ThreeNS.Material[];
        };
        if (!mesh.isMesh) return;
        if (mesh.geometry) mesh.geometry.dispose();
        const material = mesh.material;
        if (Array.isArray(material)) material.forEach(disposeMaterial);
        else if (material) disposeMaterial(material);
      });

      rubberBump.dispose();
      envRT.dispose();
      pmrem.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    }
  };
}
