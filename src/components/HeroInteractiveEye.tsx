import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

interface HeroInteractiveEyeProps {
  label?: string;
}

/**
 * Lightweight procedural 3D human iris + optical gimbal lens widget for the Home Hero.
 * Rotates smoothly left/right/up/down following cursor movement across the viewport,
 * with natural autonomous glances when the cursor rests.
 */
export const HeroInteractiveEye: React.FC<HeroInteractiveEyeProps> = ({
  label = 'Interactive Pupil Lock',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [angles, setAngles] = useState({ yaw: 0, pitch: 0 });

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      const probe = document.createElement('canvas').getContext('webgl2');
      if (!probe) return true;
      const ext = probe.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
      const gpu = String(probe.getParameter(param));
      probe.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      return;
    }

    const size = Math.max(container.clientWidth, 260);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2)
    );
    renderer.setSize(size, size);
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 20);
    camera.position.set(0, 0, 3.6);

    // 3-Point studio lighting for realistic corneal & metallic catchlights
    const hemi = new THREE.HemisphereLight(0xf8fbff, 0x7b98b8, 1.35);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff9f2, 2.2);
    keyLight.position.set(2.4, 2.6, 3.4);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x5bb0f0, 1.25);
    rimLight.position.set(-2.6, -1.2, 1.8);
    scene.add(rimLight);

    // Procedural photorealistic high-resolution Eye Texture (sclera + limbus + fibrous blue-amber iris + pupil)
    const texCanvas = document.createElement('canvas');
    texCanvas.width = 1024;
    texCanvas.height = 512;
    const ctx = texCanvas.getContext('2d');
    if (ctx) {
      // Natural warm sclera base
      const scGrad = ctx.createRadialGradient(512, 256, 70, 512, 256, 512);
      scGrad.addColorStop(0, '#fbfbfd');
      scGrad.addColorStop(0.55, '#f2f3f6');
      scGrad.addColorStop(1, '#dce0e8');
      ctx.fillStyle = scGrad;
      ctx.fillRect(0, 0, 1024, 512);

      // Subtle organic sclera micro-vessels around outer perimeter
      let seed = 4242;
      const rand = () => {
        seed = (seed * 16807) % 2147483647;
        return (seed - 1) / 2147483646;
      };
      for (let i = 0; i < 42; i++) {
        const a = rand() * Math.PI * 2;
        const r0 = 165 + rand() * 55;
        const r1 = r0 + 50 + rand() * 90;
        ctx.strokeStyle = `rgba(182, 92, 92, ${0.06 + rand() * 0.08})`;
        ctx.lineWidth = 0.7 + rand() * 1.1;
        ctx.beginPath();
        ctx.moveTo(512 + Math.cos(a) * r0, 256 + Math.sin(a) * r0);
        ctx.quadraticCurveTo(
          512 + Math.cos(a + (rand() - 0.5) * 0.25) * ((r0 + r1) * 0.5),
          256 + Math.sin(a + (rand() - 0.5) * 0.25) * ((r0 + r1) * 0.5),
          512 + Math.cos(a + (rand() - 0.5) * 0.18) * r1,
          256 + Math.sin(a + (rand() - 0.5) * 0.18) * r1
        );
        ctx.stroke();
      }

      const cx = 512;
      const cy = 256;
      const irisR = 132;

      // Soft limbal dark blue-slate ring
      const limbus = ctx.createRadialGradient(cx, cy, irisR - 18, cx, cy, irisR + 10);
      limbus.addColorStop(0, 'rgba(13, 42, 71, 0)');
      limbus.addColorStop(0.65, 'rgba(13, 42, 71, 0.86)');
      limbus.addColorStop(1, 'rgba(240, 242, 246, 0)');
      ctx.fillStyle = limbus;
      ctx.beginPath();
      ctx.arc(cx, cy, irisR + 10, 0, Math.PI * 2);
      ctx.fill();

      // Rich cerulean / Wave Blue iris stroma gradient
      const irisGrad = ctx.createRadialGradient(cx, cy, 34, cx, cy, irisR);
      irisGrad.addColorStop(0, '#c89242'); // warm amber collarette
      irisGrad.addColorStop(0.24, '#2d76b3');
      irisGrad.addColorStop(0.65, '#195080');
      irisGrad.addColorStop(1, '#0c233a');
      ctx.fillStyle = irisGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, irisR, 0, Math.PI * 2);
      ctx.fill();

      // 180 radial iris crypts & collagen fibers
      for (let i = 0; i < 180; i++) {
        const ang = (i / 180) * Math.PI * 2 + (rand() - 0.5) * 0.03;
        const inner = 42 + rand() * 14;
        const outer = irisR - 4 - rand() * 12;
        ctx.strokeStyle =
          rand() > 0.35
            ? `rgba(146, 208, 255, ${0.12 + rand() * 0.22})`
            : `rgba(11, 32, 54, ${0.18 + rand() * 0.25})`;
        ctx.lineWidth = 0.8 + rand() * 1.4;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(ang) * inner, cy + Math.sin(ang) * inner);
        ctx.lineTo(
          cx + Math.cos(ang + (rand() - 0.5) * 0.05) * outer,
          cy + Math.sin(ang + (rand() - 0.5) * 0.05) * outer
        );
        ctx.stroke();
      }

      // Deep matte pupil + subtle bright corneal window glint
      ctx.fillStyle = '#03060b';
      ctx.beginPath();
      ctx.arc(cx, cy, 46, 0, Math.PI * 2);
      ctx.fill();
    }

    const eyeTex = new THREE.CanvasTexture(texCanvas);
    eyeTex.colorSpace = THREE.SRGBColorSpace;
    eyeTex.anisotropy = renderer.capabilities.getMaxAnisotropy();

    // 3D Eyeball Assembly
    const eyeGroup = new THREE.Group();
    scene.add(eyeGroup);

    const eyeSphere = new THREE.Mesh(
      new THREE.SphereGeometry(0.76, 48, 36),
      new THREE.MeshStandardMaterial({
        map: eyeTex,
        roughness: 0.16,
        metalness: 0.04,
      })
    );
    // Align U=0.5 (iris center) straight toward +Z camera
    eyeSphere.rotation.y = -Math.PI / 2;
    eyeGroup.add(eyeSphere);

    // Outer transparent glossy cornea shell for authentic wet specular highlight
    const corneaShell = new THREE.Mesh(
      new THREE.SphereGeometry(0.782, 42, 32),
      new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        roughness: 0.04,
        metalness: 0.05,
        transparent: true,
        opacity: 0.22,
        clearcoat: 1.0,
        clearcoatRoughness: 0.04,
        depthWrite: false,
      })
    );
    eyeGroup.add(corneaShell);

    // Outer Precision Wave Blue Anodized Optical Calibration Gimbal Rings
    const outerRingMat = new THREE.MeshStandardMaterial({
      color: 0x1d5b8c,
      roughness: 0.3,
      metalness: 0.78,
    });
    const outerGimbal = new THREE.Mesh(
      new THREE.TorusGeometry(0.96, 0.022, 16, 64),
      outerRingMat
    );
    scene.add(outerGimbal);

    const innerScaleRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.87, 0.008, 12, 64),
      new THREE.MeshStandardMaterial({
        color: 0x5bb0f0,
        roughness: 0.2,
        metalness: 0.85,
      })
    );
    scene.add(innerScaleRing);

    // 12 Recessed 850nm IR Emitter Micro-Dots on the outer optical ring
    const irGeo = new THREE.SphereGeometry(0.016, 12, 10);
    const irMat = new THREE.MeshStandardMaterial({
      color: 0x93c5fd,
      emissive: new THREE.Color(0x38bdf8),
      emissiveIntensity: 0.9,
      roughness: 0.15,
    });
    const irInstanced = new THREE.InstancedMesh(irGeo, irMat, 12);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      dummy.position.set(Math.cos(a) * 0.96, Math.sin(a) * 0.96, 0.028);
      dummy.updateMatrix();
      irInstanced.setMatrixAt(i, dummy.matrix);
    }
    irInstanced.computeBoundingSphere();
    outerGimbal.add(irInstanced);

    const pointer = { x: 0, y: 0, active: false, lastMoveMs: 0 };
    const onPointerMove = (e: PointerEvent) => {
      const nx = (e.clientX / Math.max(window.innerWidth, 1)) * 2 - 1;
      const ny = -((e.clientY / Math.max(window.innerHeight, 1)) * 2 - 1);
      pointer.x = THREE.MathUtils.clamp(nx, -1, 1);
      pointer.y = THREE.MathUtils.clamp(ny, -1, 1);
      pointer.active = true;
      pointer.lastMoveMs = performance.now();
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    const resizeObserver = new ResizeObserver(() => {
      if (!container) return;
      const s = Math.max(container.clientWidth, 220);
      renderer.setSize(s, s);
    });
    resizeObserver.observe(container);

    const clock = new THREE.Clock();
    let animTime = 0;
    let disposed = false;
    let frameId = 0;
    let curYaw = 0;
    let curPitch = 0;
    let lastUiSync = 0;

    function tick() {
      if (disposed) return;
      const delta = Math.min(clock.getDelta(), 0.08);
      animTime += delta;

      const nowMs = performance.now();
      const cursorFresh = pointer.active && nowMs - pointer.lastMoveMs < 2600;

      const targetX = cursorFresh
        ? pointer.x
        : Math.sin(animTime * 0.72) * 0.55 + Math.cos(animTime * 1.9) * 0.14;
      const targetY = cursorFresh
        ? pointer.y
        : Math.cos(animTime * 0.95) * 0.34;

      const targetYaw = targetX * 0.56; // Smooth left-right eye rotation
      const targetPitch = -targetY * 0.36; // Smooth up-down pitch

      curYaw = THREE.MathUtils.damp(curYaw, targetYaw, 9.5, delta);
      curPitch = THREE.MathUtils.damp(curPitch, targetPitch, 9.5, delta);

      eyeGroup.rotation.y = curYaw;
      eyeGroup.rotation.x = curPitch;

      // Subtle counter-gimbal tilt following eye tracking axis
      outerGimbal.rotation.y = curYaw * 0.32;
      outerGimbal.rotation.x = curPitch * 0.32;
      innerScaleRing.rotation.y = curYaw * 0.52;
      innerScaleRing.rotation.x = curPitch * 0.52;
      innerScaleRing.rotation.z = animTime * 0.18;

      if (animTime - lastUiSync > 0.14) {
        lastUiSync = animTime;
        setAngles({
          yaw: Math.round(THREE.MathUtils.radToDeg(curYaw) * 10) / 10,
          pitch: Math.round(THREE.MathUtils.radToDeg(-curPitch) * 10) / 10,
        });
      }

      renderer.render(scene, camera);
      if (isSoftwareGl) {
        frameId = window.setTimeout(tick, 90);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      window.removeEventListener('pointermove', onPointerMove);
      eyeTex.dispose();
      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.geometry?.dispose();
          if (Array.isArray(m.material)) m.material.forEach((x) => x.dispose());
          else m.material?.dispose();
        }
      });
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div className="relative flex flex-col items-center">
      <div className="relative w-[250px] h-[250px] sm:w-[320px] sm:h-[320px] lg:w-[360px] lg:h-[360px] rounded-full bg-white/65 border border-dawn-300/85 shadow-[0_24px_64px_-16px_rgba(29,91,140,0.22),inset_0_1px_0_rgba(255,255,255,0.9)] flex items-center justify-center overflow-hidden">
        {/* Precision SVG calibration hairlines behind 3D eye */}
        <svg
          viewBox="0 0 200 200"
          aria-hidden="true"
          className="pointer-events-none absolute inset-3 w-[calc(100%-1.5rem)] h-[calc(100%-1.5rem)] opacity-35"
        >
          <circle
            cx="100"
            cy="100"
            r="96"
            fill="none"
            stroke="#1D5B8C"
            strokeWidth="0.75"
            strokeDasharray="3 5"
          />
          <path
            d="M100 4 V16 M100 184 V196 M4 100 H16 M184 100 H196"
            stroke="#1D5B8C"
            strokeWidth="1.2"
          />
        </svg>

        <div
          ref={containerRef}
          className="relative z-10 w-full h-full flex items-center justify-center"
        />
      </div>

      {/* Live gaze vector coordinate caption below 3D eyeball */}
      <div className="mt-3 inline-flex items-center gap-3 px-3.5 py-1.5 rounded-lg border border-dawn-300 bg-white/90 text-[11px] font-medium text-dawn-800 shadow-xs tabular-nums">
        <span className="text-wave-700 font-semibold">{label}</span>
        <span aria-hidden="true" className="text-dawn-300">
          ·
        </span>
        <span>
          X {angles.yaw > 0 ? `+${angles.yaw}` : angles.yaw}°
        </span>
        <span aria-hidden="true" className="text-dawn-300">
          /
        </span>
        <span>
          Y {angles.pitch > 0 ? `+${angles.pitch}` : angles.pitch}°
        </span>
      </div>
    </div>
  );
};
