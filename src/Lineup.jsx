import React, { useEffect, useState } from "react";
import { AbsoluteFill, staticFile, delayRender, continueRender, cancelRender } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import * as THREE from "three";
import { OBJLoader } from "three/examples/jsm/loaders/OBJLoader.js";

const NAMES = ["pia", "kiko", "renz", "jordan", "augie", "tito"];

// Loads one character: reads which image each material uses, then applies it.
export const loadCharacter = async (name) => {
  const base = `models/${name}/`;
  const mtl = await (await fetch(staticFile(`${base}${name}.mtl`))).text();
  const materials = {};
  let current = null;
  for (const line of mtl.split(/\r?\n/)) {
    const [key, value] = line.trim().split(/\s+/);
    if (key === "newmtl") current = value;
    if (key === "map_Kd") {
      const map = await new THREE.TextureLoader().loadAsync(staticFile(base + value));
      map.colorSpace = THREE.SRGBColorSpace;
      materials[current] = new THREE.MeshStandardMaterial({
        map,
        alphaTest: 0.5,
        roughness: 0.9,
        side: THREE.DoubleSide,
      });
    }
  }

  const model = await new OBJLoader().loadAsync(staticFile(`${base}${name}.obj`));
  const swap = (m) => materials[m.name] ?? m;
  model.traverse((child) => {
    if (!child.isMesh) return;
    child.material = Array.isArray(child.material)
      ? child.material.map(swap)
      : swap(child.material);
    child.castShadow = true;
  });

  // Put the feet at height 0, centred, and turned to face the camera.
  const box = new THREE.Box3().setFromObject(model);
  const center = box.getCenter(new THREE.Vector3());
  model.position.set(-center.x, -box.min.y, -center.z);
  const character = new THREE.Group();
  character.add(model);
  character.rotation.y = Math.PI;
  return character;
};

export const Lineup = () => {
  const [handle] = useState(() => delayRender("Loading characters"));
  const [characters, setCharacters] = useState(null);

  useEffect(() => {
    Promise.all(NAMES.map(loadCharacter))
      .then((loaded) => {
        setCharacters(loaded);
        continueRender(handle);
      })
      .catch((error) => cancelRender(error));
  }, [handle]);

  return (
    <AbsoluteFill style={{ backgroundColor: "#8f9296" }}>
      {characters && (
        <ThreeCanvas width={1080} height={1920} camera={{ position: [0, 0, 50], fov: 28 }}>
          <ambientLight intensity={1.6} />
          <directionalLight position={[-6, 10, 12]} intensity={1.6} />
          {characters.map((character, i) => (
            <group key={NAMES[i]} position={[i % 2 ? 3.3 : -3.3, 4 - Math.floor(i / 2) * 7.5, 0]}>
              <primitive object={character} />
            </group>
          ))}
        </ThreeCanvas>
      )}
    </AbsoluteFill>
  );
};
