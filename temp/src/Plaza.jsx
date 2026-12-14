import React, { useEffect, useState } from "react";
import { AbsoluteFill, staticFile, delayRender, continueRender, cancelRender,
  useCurrentFrame, interpolate, Easing } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { loadCharacter } from "./Lineup";

// Combines the thousands of Roblox parts into one mesh so it runs much lighter.
const loadPlaza = async () => {
  const gltf = await new GLTFLoader().loadAsync(staticFile("models/plaza/Export.gltf"));
  gltf.scene.updateMatrixWorld(true);
  const pieces = [];
  gltf.scene.traverse((mesh) => {
    if (!mesh.isMesh) return;
    const source = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", source.getAttribute("position").clone());
    geometry.setAttribute("normal", source.getAttribute("normal").clone());
    geometry.applyMatrix4(mesh.matrixWorld);
    const { r, g, b } = mesh.material.color;
    const colors = new Float32Array(geometry.getAttribute("position").count * 3);
    for (let i = 0; i < colors.length; i += 3) colors.set([r, g, b], i);
    geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    pieces.push(geometry);
  });
  const geometry = mergeGeometries(pieces);
  geometry.translate(500, 0, 0); // Move the plaza to the centre of the scene.
  const plaza = new THREE.Mesh(
    geometry,
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }),
  );
  plaza.castShadow = true;
  plaza.receiveShadow = true;
  return plaza;
};

const CameraRig = () => {
  const frame = useCurrentFrame();
  useFrame(({ camera }) => {
    const t = interpolate(frame, [0, 299], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.inOut(Easing.cubic),
    });
    camera.position.set(14 - 10 * t, 24 - 14 * t, 95 - 45 * t);
    camera.lookAt(0, 5, 5);
  });
  return null;
};

export const Plaza = () => {
  const [handle] = useState(() => delayRender("Loading plaza", { timeoutInMilliseconds: 120000 }));
  const [models, setModels] = useState(null);

  useEffect(() => {
    Promise.all([loadPlaza(), loadCharacter("kiko")])
      .then(([plaza, kiko]) => {
        kiko.traverse((child) => { child.receiveShadow = true; });
        setModels({ plaza, kiko });
        continueRender(handle);
      })
      .catch((error) => cancelRender(error));
  }, [handle]);

  return (
    <AbsoluteFill>
      {models && (
        <ThreeCanvas width={1080} height={1920} shadows camera={{ fov: 50, near: 1, far: 2000 }}>
          <CameraRig />
          <color attach="background" args={["#d9c3a5"]} />
          <fog attach="fog" args={["#d9c3a5", 150, 520]} />
          <hemisphereLight args={["#b9cde8", "#6b5a45", 1.1]} />
          <directionalLight
            position={[-70, 55, 45]}
            color="#ffd7a1"
            intensity={2.6}
            castShadow
            shadow-mapSize={[2048, 2048]}
            shadow-camera-left={-90}
            shadow-camera-right={90}
            shadow-camera-top={90}
            shadow-camera-bottom={-90}
            shadow-camera-far={300}
            shadow-bias={-0.0005}
            shadow-normalBias={0.05}
          />
          <primitive object={models.plaza} />
          <group position={[-4, 0.6, 30]}>
            <primitive object={models.kiko} />
          </group>
        </ThreeCanvas>
      )}
    </AbsoluteFill>
  );
};
