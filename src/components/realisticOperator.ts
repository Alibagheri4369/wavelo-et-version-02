import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export interface RealisticOperatorRig {
  root: THREE.Group;
  updateGazeAndBlink: (
    gazeTargetWorld: THREE.Vector3,
    elapsed: number,
    delta: number
  ) => void;
  getEyeWorldPositions: (
    outLeft: THREE.Vector3,
    outRight: THREE.Vector3,
    outCenter: THREE.Vector3
  ) => void;
  isLoaded: () => boolean;
  dispose: () => void;
}

// Reusable scratch math objects (zero per-frame GC allocation)
const _worldX = new THREE.Vector3(1, 0, 0);
const _worldY = new THREE.Vector3(0, 1, 0);
const _worldZ = new THREE.Vector3(0, 0, 1);
const _tmpHeadWorld = new THREE.Vector3();
const _tmpEuler = new THREE.Euler();
const _tmpQuat = new THREE.Quaternion();
const _parentWorldQuat = new THREE.Quaternion();
const _curWorldQuat = new THREE.Quaternion();
const _axisQuat = new THREE.Quaternion();

function rotateBoneAroundWorldAxis(
  bone: THREE.Object3D | undefined,
  worldAxis: THREE.Vector3,
  angleRad: number
) {
  if (!bone) return;
  bone.updateWorldMatrix(true, false);
  if (bone.parent) {
    bone.parent.getWorldQuaternion(_parentWorldQuat);
  } else {
    _parentWorldQuat.identity();
  }
  _axisQuat.setFromAxisAngle(worldAxis, angleRad);
  bone.getWorldQuaternion(_curWorldQuat);
  _curWorldQuat.premultiply(_axisQuat);
  bone.quaternion.copy(_parentWorldQuat.invert().multiply(_curWorldQuat));
}

function disposeObjectTree(root: THREE.Object3D) {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.isMesh) {
      mesh.geometry?.dispose();
      const mats = Array.isArray(mesh.material)
        ? mesh.material
        : [mesh.material];
      for (let i = 0; i < mats.length; i++) {
        const mat = mats[i] as THREE.MeshStandardMaterial | undefined;
        if (!mat) continue;
        mat.map?.dispose();
        mat.normalMap?.dispose();
        mat.roughnessMap?.dispose();
        mat.metalnessMap?.dispose();
        mat.emissiveMap?.dispose();
        mat.aoMap?.dispose();
        mat.dispose();
      }
    }
  });
}

/**
 * Loads the realistic full-body 3D operator (`/models/operator.glb`), poses her
 * stationary in the ergonomic chair at the desk, and animates only neck/head,
 * realistic eyes (`LeftEye`/`RightEye`), subtle breathing, and natural blinks.
 */
export function createRealisticOperator(
  isSoftwareGl: boolean,
  onProgress?: (percent: number) => void,
  onLoaded?: () => void
): RealisticOperatorRig {
  const root = new THREE.Group();
  root.position.set(0, 0, 0);

  const chairDisposables: Array<{ dispose: () => void }> = [];

  const chairFabricMat = new THREE.MeshStandardMaterial({
    color: 0x1d2530,
    roughness: 0.72,
    metalness: 0.14,
  });
  const chairMetalMat = new THREE.MeshStandardMaterial({
    color: 0xc8d2dc,
    roughness: 0.28,
    metalness: 0.86,
  });
  chairDisposables.push(chairFabricMat, chairMetalMat);

  // =========================================================================
  // 1. ERGONOMIC STUDIO CHAIR (Grounded at y = -0.74, pulled back at z = 0.84)
  // =========================================================================
  const chairGroup = new THREE.Group();
  chairGroup.position.set(0, 0, 0.84);
  root.add(chairGroup);

  const seatGeo = new THREE.BoxGeometry(0.46, 0.065, 0.44);
  const seatCushion = new THREE.Mesh(seatGeo, chairFabricMat);
  seatCushion.position.set(0, -0.195, 0.0);
  seatCushion.castShadow = !isSoftwareGl;
  seatCushion.receiveShadow = !isSoftwareGl;
  chairGroup.add(seatCushion);
  chairDisposables.push(seatGeo);

  const cylGeo = new THREE.CylinderGeometry(0.026, 0.03, 0.51, 20);
  const gasCylinder = new THREE.Mesh(cylGeo, chairMetalMat);
  gasCylinder.position.set(0, -0.475, 0.02);
  chairGroup.add(gasCylinder);
  chairDisposables.push(cylGeo);

  const legArmGeo = new THREE.BoxGeometry(0.032, 0.022, 0.26);
  const wheelGeo = new THREE.CylinderGeometry(0.022, 0.022, 0.018, 16);
  chairDisposables.push(legArmGeo, wheelGeo);

  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const arm = new THREE.Mesh(legArmGeo, chairMetalMat);
    arm.position.set(Math.sin(a) * 0.13, -0.71, 0.02 + Math.cos(a) * 0.13);
    arm.rotation.y = a;
    chairGroup.add(arm);

    const wheel = new THREE.Mesh(wheelGeo, chairFabricMat);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(Math.sin(a) * 0.25, -0.72, 0.02 + Math.cos(a) * 0.25);
    chairGroup.add(wheel);
  }

  const spineBarGeo = new THREE.BoxGeometry(0.06, 0.48, 0.035);
  const spineBar = new THREE.Mesh(spineBarGeo, chairMetalMat);
  spineBar.position.set(0, 0.04, 0.23);
  spineBar.rotation.x = 0.08;
  chairGroup.add(spineBar);
  chairDisposables.push(spineBarGeo);

  const backrestGeo = new THREE.BoxGeometry(0.42, 0.48, 0.045);
  const backrest = new THREE.Mesh(backrestGeo, chairFabricMat);
  backrest.position.set(0, 0.17, 0.22);
  backrest.rotation.x = 0.08;
  backrest.castShadow = !isSoftwareGl;
  chairGroup.add(backrest);
  chairDisposables.push(backrestGeo);

  // =========================================================================
  // 2. LOADED GLB CHARACTER STATE & ANCHORS
  // =========================================================================
  const modelWrapper = new THREE.Group();
  // Positioned behind desk front edge (desk edge z = +0.65):
  // Hips sit at (0, -0.123, 0.80), chest/belly clear desk edge,
  // eyes sit at (y ≈ 0.468, z ≈ 0.80), wrists/hands rest ON TOP of desk (y ≈ 0.032, z ≈ 0.40..0.52)
  modelWrapper.position.set(0, -1.16, 0.84);
  modelWrapper.rotation.y = Math.PI;
  root.add(modelWrapper);

  let disposed = false;
  let loadedModelRoot: THREE.Object3D | null = null;

  let spine2Bone: THREE.Object3D | undefined;
  let neckBone: THREE.Object3D | undefined;
  let headBone: THREE.Object3D | undefined;
  let leftEyeBone: THREE.Object3D | undefined;
  let rightEyeBone: THREE.Object3D | undefined;

  const baseSpine2Quat = new THREE.Quaternion();
  const baseNeckQuat = new THREE.Quaternion();
  const baseHeadQuat = new THREE.Quaternion();

  const leftPupilAnchor = new THREE.Object3D();
  const rightPupilAnchor = new THREE.Object3D();
  // Fallback positions until GLB completes initial local parse (~30ms)
  const fallbackLeftEye = new THREE.Vector3(-0.034, 0.468, 0.8);
  const fallbackRightEye = new THREE.Vector3(0.034, 0.468, 0.8);

  let headMeshWithMorphs: THREE.Mesh | null = null;
  let blinkLeftIdx = -1;
  let blinkRightIdx = -1;

  let currentHeadYaw = 0;
  let currentHeadPitch = 0;

  const loader = new GLTFLoader();
  loader.load(
    '/models/operator.glb',
    (gltf) => {
      if (disposed) {
        disposeObjectTree(gltf.scene);
        return;
      }

      const avatar = gltf.scene;
      loadedModelRoot = avatar;
      modelWrapper.add(avatar);

      const boneMap = new Map<string, THREE.Object3D>();
      avatar.traverse((obj) => {
        if (obj.name) {
          boneMap.set(obj.name, obj);
        }

        // Hide glasses so the realistic eyes & tracking ray stay 100% clear
        if (obj.name === 'Wolf3D_Glasses') {
          obj.visible = false;
        }

        const mesh = obj as THREE.Mesh;
        if (mesh.isMesh) {
          const isMainSilhouette =
            obj.name === 'Wolf3D_Head' ||
            obj.name === 'Wolf3D_Outfit_Top' ||
            obj.name === 'Wolf3D_Outfit_Bottom' ||
            obj.name === 'Wolf3D_Hair';
          mesh.castShadow = !isSoftwareGl && isMainSilhouette;
          mesh.receiveShadow = !isSoftwareGl;
          // Prevent posed limbs from getting culled against standing bind bounds
          mesh.frustumCulled = false;

          if (obj.name === 'Wolf3D_Head' && mesh.morphTargetDictionary) {
            headMeshWithMorphs = mesh;
            const dict = mesh.morphTargetDictionary;
            if (typeof dict.eyeBlinkLeft === 'number') {
              blinkLeftIdx = dict.eyeBlinkLeft;
            }
            if (typeof dict.eyeBlinkRight === 'number') {
              blinkRightIdx = dict.eyeBlinkRight;
            }
          }
        }
      });

      // Apply verified seated typing posture (torso behind desk z=0.65, hands ON desk y>0.025)
      const spine = boneMap.get('Spine');
      spine2Bone = boneMap.get('Spine2');
      neckBone = boneMap.get('Neck');
      headBone = boneMap.get('Head');
      leftEyeBone = boneMap.get('LeftEye');
      rightEyeBone = boneMap.get('RightEye');

      rotateBoneAroundWorldAxis(spine, _worldX, 0.14);
      rotateBoneAroundWorldAxis(spine2Bone, _worldX, 0.08);
      rotateBoneAroundWorldAxis(neckBone, _worldX, -0.18);

      // Thighs forward under desk, shins vertical so feet rest cleanly at floor y=-0.71
      rotateBoneAroundWorldAxis(
        boneMap.get('LeftUpLeg'),
        _worldX,
        Math.PI * 0.43
      );
      rotateBoneAroundWorldAxis(
        boneMap.get('RightUpLeg'),
        _worldX,
        Math.PI * 0.43
      );
      rotateBoneAroundWorldAxis(boneMap.get('LeftUpLeg'), _worldY, 0.05);
      rotateBoneAroundWorldAxis(boneMap.get('RightUpLeg'), _worldY, -0.05);

      rotateBoneAroundWorldAxis(
        boneMap.get('LeftLeg'),
        _worldX,
        -Math.PI * 0.43
      );
      rotateBoneAroundWorldAxis(
        boneMap.get('RightLeg'),
        _worldX,
        -Math.PI * 0.43
      );
      rotateBoneAroundWorldAxis(boneMap.get('LeftFoot'), _worldX, 0.08);
      rotateBoneAroundWorldAxis(boneMap.get('RightFoot'), _worldX, 0.08);

      // Upper arms relaxed beside torso, elbows above tabletop (y ≈ +0.04)
      rotateBoneAroundWorldAxis(boneMap.get('LeftArm'), _worldZ, 0.34);
      rotateBoneAroundWorldAxis(boneMap.get('LeftArm'), _worldX, 0.38);
      rotateBoneAroundWorldAxis(boneMap.get('RightArm'), _worldZ, -0.34);
      rotateBoneAroundWorldAxis(boneMap.get('RightArm'), _worldX, 0.38);

      // Forearms reach cleanly over front desk edge onto keyboard & sculpted mouse
      rotateBoneAroundWorldAxis(boneMap.get('LeftForeArm'), _worldX, 0.56);
      rotateBoneAroundWorldAxis(boneMap.get('LeftForeArm'), _worldY, -0.32);
      rotateBoneAroundWorldAxis(boneMap.get('RightForeArm'), _worldX, 0.56);
      rotateBoneAroundWorldAxis(boneMap.get('RightForeArm'), _worldY, -0.06);

      // Pronate hands flat over keyboard keys (y ≈ +0.028) and mouse crown (y ≈ +0.036)
      rotateBoneAroundWorldAxis(boneMap.get('LeftHand'), _worldZ, -0.55);
      rotateBoneAroundWorldAxis(boneMap.get('LeftHand'), _worldX, 0.04);
      rotateBoneAroundWorldAxis(boneMap.get('RightHand'), _worldZ, 0.55);
      rotateBoneAroundWorldAxis(boneMap.get('RightHand'), _worldX, 0.02);

      // Soft natural finger curl resting lightly on keycaps & mouse buttons
      const fingerNames = ['Index', 'Middle', 'Ring', 'Pinky'];
      for (const side of ['Left', 'Right']) {
        for (const f of fingerNames) {
          rotateBoneAroundWorldAxis(
            boneMap.get(`${side}Hand${f}1`),
            _worldX,
            -0.12
          );
          rotateBoneAroundWorldAxis(
            boneMap.get(`${side}Hand${f}2`),
            _worldX,
            -0.18
          );
        }
      }

      // Snapshot base neutral rotations for Spine2, Neck, Head before live gaze offsets
      if (spine2Bone) baseSpine2Quat.copy(spine2Bone.quaternion);
      if (neckBone) baseNeckQuat.copy(neckBone.quaternion);
      if (headBone) baseHeadQuat.copy(headBone.quaternion);

      // Attach exact corneal pupil anchors to the GLB eye bones (front pole = +0.014 Z)
      if (leftEyeBone) {
        leftPupilAnchor.position.set(0, 0, 0.014);
        leftEyeBone.add(leftPupilAnchor);
      }
      if (rightEyeBone) {
        rightPupilAnchor.position.set(0, 0, 0.014);
        rightEyeBone.add(rightPupilAnchor);
      }

      modelWrapper.updateMatrixWorld(true);
      onProgress?.(100);
      onLoaded?.();
    },
    (xhr) => {
      if (xhr.lengthComputable && xhr.total > 0) {
        const pct = Math.min(95, Math.round((xhr.loaded / xhr.total) * 95));
        onProgress?.(pct);
      }
    },
    (err) => {
      console.error('Failed to load /models/operator.glb:', err);
      onProgress?.(100);
      onLoaded?.();
    }
  );

  const updateGazeAndBlink = (
    gazeTargetWorld: THREE.Vector3,
    elapsed: number,
    delta: number
  ) => {
    if (!loadedModelRoot || !headBone) return;

    // 1. Rotate Neck + Head cleanly toward gaze target (body remains fixed)
    headBone.getWorldPosition(_tmpHeadWorld);
    const hdx = gazeTargetWorld.x - _tmpHeadWorld.x;
    const hdy = gazeTargetWorld.y - (_tmpHeadWorld.y + 0.075);
    const hdz = gazeTargetWorld.z - _tmpHeadWorld.z;

    // Verified axis signs for ReadyPlayerMe GLB rotated PI around Y:
    // +Y rotation rotates forward face toward -X (Left monitor);
    // +X rotation pitches forward face DOWN (-Y).
    const desiredHeadYaw = THREE.MathUtils.clamp(
      Math.atan2(-hdx, -hdz) * 0.48,
      -0.46,
      0.46
    );
    const desiredHeadPitch = THREE.MathUtils.clamp(
      -Math.atan2(hdy, Math.max(Math.hypot(hdx, hdz), 0.01)) * 0.34,
      -0.18,
      0.18
    );

    currentHeadYaw = THREE.MathUtils.damp(
      currentHeadYaw,
      desiredHeadYaw,
      5.8,
      delta
    );
    currentHeadPitch = THREE.MathUtils.damp(
      currentHeadPitch,
      desiredHeadPitch,
      5.8,
      delta
    );

    if (spine2Bone) {
      const breath = Math.sin(elapsed * 1.4) * 0.01;
      _tmpEuler.set(breath, 0, 0);
      _tmpQuat.setFromEuler(_tmpEuler);
      spine2Bone.quaternion.copy(baseSpine2Quat).multiply(_tmpQuat);
    }

    if (neckBone) {
      _tmpEuler.set(currentHeadPitch * 0.35, currentHeadYaw * 0.35, 0);
      _tmpQuat.setFromEuler(_tmpEuler);
      neckBone.quaternion.copy(baseNeckQuat).multiply(_tmpQuat);
    }

    _tmpEuler.set(currentHeadPitch * 0.65, currentHeadYaw * 0.65, 0);
    _tmpQuat.setFromEuler(_tmpEuler);
    headBone.quaternion.copy(baseHeadQuat).multiply(_tmpQuat);

    // 2. Update only the head/eye chain & rotate real LeftEye & RightEye bones onto gaze target
    headBone.updateWorldMatrix(true, false);
    if (leftEyeBone) {
      leftEyeBone.lookAt(gazeTargetWorld);
      leftPupilAnchor.updateWorldMatrix(true, false);
    }
    if (rightEyeBone) {
      rightEyeBone.lookAt(gazeTargetWorld);
      rightPupilAnchor.updateWorldMatrix(true, false);
    }

    // 3. Natural physiological blinking via GLB ARKit morph targets
    if (
      headMeshWithMorphs &&
      headMeshWithMorphs.morphTargetInfluences &&
      (blinkLeftIdx >= 0 || blinkRightIdx >= 0)
    ) {
      const cycle = elapsed % 4.4;
      let blinkAmount = 0;
      if (cycle > 4.15 && cycle < 4.33) {
        const t = (cycle - 4.15) / 0.18;
        blinkAmount = Math.sin(t * Math.PI);
      }
      if (blinkLeftIdx >= 0) {
        headMeshWithMorphs.morphTargetInfluences[blinkLeftIdx] = blinkAmount;
      }
      if (blinkRightIdx >= 0) {
        headMeshWithMorphs.morphTargetInfluences[blinkRightIdx] = blinkAmount;
      }
    }
  };

  const getEyeWorldPositions = (
    outLeft: THREE.Vector3,
    outRight: THREE.Vector3,
    outCenter: THREE.Vector3
  ) => {
    if (loadedModelRoot && leftEyeBone && rightEyeBone) {
      leftPupilAnchor.getWorldPosition(outLeft);
      rightPupilAnchor.getWorldPosition(outRight);
    } else {
      outLeft.copy(fallbackLeftEye);
      outRight.copy(fallbackRightEye);
    }
    outCenter.addVectors(outLeft, outRight).multiplyScalar(0.5);
  };

  const dispose = () => {
    disposed = true;
    if (loadedModelRoot) {
      disposeObjectTree(loadedModelRoot);
      loadedModelRoot = null;
    }
    chairDisposables.forEach((d) => d.dispose());
  };

  return {
    root,
    updateGazeAndBlink,
    getEyeWorldPositions,
    isLoaded: () => loadedModelRoot !== null,
    dispose,
  };
}
