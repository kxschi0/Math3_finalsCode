// Environments.tsx — drop into src/ next to your Plaza component.
// Assumes: @remotion/three + @react-three/fiber + three + @react-three/drei (useGLTF)
// Files: public/models/hall/hall.gltf, public/models/vault/vault.gltf
//
// Both exports keep ORIGINAL Roblox world coordinates (1 unit = 1 stud, Y-up),
// so each is re-centered here. Centers measured from the files:
//   Hall : x 252.3..746.3, y -65.8..35.4, z -251.9..272.7  -> center (499.3, _, 10.4)
//   Vault: x 468..517,     y 0..16,       z 182..223        -> center (492.5, _, 202.5)
// Y is left alone (floor height matters for camera/characters).

import React, {useMemo} from 'react';
import {ThreeCanvas} from '@remotion/three';
import {useGLTF} from '@react-three/drei';
import {staticFile, useVideoConfig} from 'remotion';
import * as THREE from 'three';

export type EnvName = 'hall' | 'vault';

const ENV = {
  hall: {
    url: staticFile('models/hall/hall.gltf'),
    center: new THREE.Vector3(499.3, 0, 10.4),
    // classroom daylight (post-credits): bright warm sun + cool violet fill
    sun: {color: '#fff1d6', intensity: 3.2, pos: [-120, 160, 90] as const},
    fill: {sky: '#cfd8ff', ground: '#8a7fb0', intensity: 0.9},
    bg: '#bcd0ee',
  },
  vault: {
    url: staticFile('models/vault/vault.gltf'),
    center: new THREE.Vector3(492.5, 0, 202.5),
    // Scene 8: low orange sunset through the basement window, cool dark fill
    sun: {color: '#ff9a3c', intensity: 3.6, pos: [60, 14, 40] as const},
    fill: {sky: '#3a3f6b', ground: '#1b1830', intensity: 0.5},
    bg: '#120f1f',
  },
} as const;

const Model: React.FC<{env: EnvName}> = ({env}) => {
  const cfg = ENV[env];
  const {scene} = useGLTF(cfg.url);

  // Clone so Plaza/other scenes never share mutated state; share geometry.
  const root = useMemo(() => {
    const s = scene.clone(true);
    s.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh) {
        m.castShadow = true;
        m.receiveShadow = true;
        const mat = m.material as THREE.MeshStandardMaterial;
        // Roblox export = flat colors only; give them a slightly matte, realistic response.
        mat.roughness = 0.85;
        mat.metalness = 0.0;
      }
    });
    return s;
  }, [scene]);

  return <primitive object={root} position={[-cfg.center.x, 0, -cfg.center.z]} />;
};

export const Environment: React.FC<{env: EnvName; children?: React.ReactNode}> = ({env, children}) => {
  const {width, height} = useVideoConfig(); // 1080x1920
  const cfg = ENV[env];
  return (
    <ThreeCanvas
      width={width}
      height={height}
      shadows
      camera={{fov: 40, position: [0, 6, 18], near: 0.1, far: 2000}}
      gl={{antialias: true}}
    >
      <color attach="background" args={[cfg.bg]} />
      <hemisphereLight args={[cfg.fill.sky, cfg.fill.ground, cfg.fill.intensity]} />
      <directionalLight
        color={cfg.sun.color}
        intensity={cfg.sun.intensity}
        position={[...cfg.sun.pos]}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-40}
        shadow-camera-right={40}
        shadow-camera-top={40}
        shadow-camera-bottom={-40}
        shadow-bias={-0.0005}
      />
      <Model env={env} />
      {children /* camera rig, characters: drive everything from useCurrentFrame() */}
    </ThreeCanvas>
  );
};

// Only the active environment mounts (8 GB RAM): wrap each in <Sequence> and render ONE <Environment>.
// Preload only the one you are previewing:
//   useGLTF.preload(ENV.vault.url)
