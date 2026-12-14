
import React from "react";
import { ThreeCanvas } from "@remotion/three";
import { useFrame } from "@react-three/fiber";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { interpolate } from "remotion";

// Sets the camera from the Remotion frame, so any frame can be shown on its own.
const CameraRig: React.FC = () => {
  const frame = useCurrentFrame();

  useFrame(({ camera }) => {
    const cameraX = interpolate(frame, [0, 299], [8, 5], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
    camera.position.set(cameraX, 7, 13);
    camera.lookAt(0, 0, 0);
  });

  return null;
};

export const Scene: React.FC = () => {
  return (
    <AbsoluteFill>
      <ThreeCanvas
        width={1080}
        height={1920}
        shadows
        camera={{
          position: [8, 7, 13],
          fov: 42,
        }}
      >
        <CameraRig />

        <color attach="background" args={["#9b9a91"]} />
        <fog attach="fog" args={["#9b9a91", 18, 42]} />

        <ambientLight intensity={0.45} />

        <directionalLight
          position={[-8, 12, 5]}
          intensity={2.2}
          castShadow
          shadow-mapSize-width={1024}
          shadow-mapSize-height={1024}
        />

        {/* Ground */}
        <mesh
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, -0.1, 0]}
          receiveShadow
        >
          <planeGeometry args={[100, 100]} />
          <meshStandardMaterial color="#716b55" roughness={1} />
        </mesh>

        {/* Main building */}
        <mesh position={[0, 2, -5]} castShadow receiveShadow>
          <boxGeometry args={[7, 4, 3]} />
          <meshStandardMaterial color="#74604c" roughness={0.95} />
        </mesh>

        {/* Roof */}
        <mesh
          position={[0, 4.6, -5]}
          rotation={[0, 0, 0]}
          castShadow
        >
          <coneGeometry args={[5.3, 2, 4]} />
          <meshStandardMaterial color="#453d35" roughness={1} />
        </mesh>

        {/* Entrance */}
        <mesh position={[0, 1.1, -3.45]}>
          <boxGeometry args={[1.4, 2.2, 0.1]} />
          <meshStandardMaterial color="#302820" roughness={1} />
        </mesh>

        {/* Dirt path */}
        <mesh
          position={[0, 0.01, 2]}
          rotation={[-Math.PI / 2, 0, 0]}
          receiveShadow
        >
          <planeGeometry args={[3, 14]} />
          <meshStandardMaterial color="#554b39" roughness={1} />
        </mesh>

        {/* Foreground trees */}
        {[-7, -5, 5, 7].map((x, i) => (
          <group key={i} position={[x, 0, -7 + (i % 2) * 3]}>
            <mesh position={[0, 1.8, 0]} castShadow>
              <cylinderGeometry args={[0.25, 0.4, 3.6, 5]} />
              <meshStandardMaterial color="#46392c" />
            </mesh>
            <mesh position={[0, 4, 0]} castShadow>
              <icosahedronGeometry args={[2, 0]} />
              <meshStandardMaterial
                color="#344333"
                roughness={1}
              />
            </mesh>
          </group>
        ))}
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
