import * as THREE from 'three';
import {createRacingLiveryTexture, ensurePlanarUVs} from './liveryGenerator';
import {SHIP_LIVERIES} from './shipCatalog';

export function applyShipLivery(
  obj: THREE.Object3D,
  liveryId: string,
  generatedTextures: THREE.Texture[],
) {
  generatedTextures.forEach((t) => t.dispose());
  generatedTextures.length = 0;

  const livery = SHIP_LIVERIES.find((l) => l.id === liveryId) ?? SHIP_LIVERIES[0];
  const isCustomLivery = livery.id !== 'original';

  let sharedBlankTex: THREE.CanvasTexture | null = null;
  if (isCustomLivery) {
    sharedBlankTex = createRacingLiveryTexture(livery, null);
    generatedTextures.push(sharedBlankTex);
  }

  obj.traverse((child) => {
    if (!(child instanceof THREE.Mesh)) return;
    child.frustumCulled = false;

    if (isCustomLivery) {
      ensurePlanarUVs(child.geometry);
    }

    const mats = Array.isArray(child.material) ? child.material : [child.material];
    mats.forEach((mat) => {
      if (!mat) return;
      const std = mat as THREE.MeshStandardMaterial;
      const matName = (mat.name || '').toLowerCase();

      if (!mat.userData.cachedOriginals) {
        mat.userData.cachedOriginals = true;
        mat.userData.origColor =
          'color' in std && std.color instanceof THREE.Color ? std.color.clone() : null;
        mat.userData.origMap = 'map' in std ? std.map : null;
        mat.userData.origEmissive =
          'emissive' in std && std.emissive instanceof THREE.Color
            ? std.emissive.clone()
            : null;
      }

      const origMap = mat.userData.origMap as THREE.Texture | null;
      const origColor = mat.userData.origColor as THREE.Color | null;
      const origEmissive = mat.userData.origEmissive as THREE.Color | null;

      const isGlass = matName.includes('glass') || matName.includes('canopy');
      const isEngine =
        matName.includes('emmision') ||
        matName.includes('emission') ||
        matName.includes('motor') ||
        matName.includes('engine');
      const isSensor = matName.includes('sensores');
      const isTrim =
        matName === 'phong1' ||
        matName.includes('aile_2') ||
        matName.includes('f_wings') ||
        matName === 'material.004';

      if (isGlass) {
        mat.transparent = true;
        mat.opacity = 0.42;
        if ('roughness' in std) std.roughness = 0.08;
        if ('metalness' in std) std.metalness = 0.25;
      } else if (isEngine || isSensor) {
        if ('emissive' in std && std.emissive instanceof THREE.Color) {
          if (isCustomLivery) {
            std.emissive.set(isSensor ? livery.accentHex : livery.secondaryHex);
          } else if (origEmissive && origEmissive.getHex() !== 0) {
            std.emissive.copy(origEmissive);
          } else {
            std.emissive.set(isSensor ? '#38BDF8' : '#22D3EE');
          }
          std.emissiveIntensity = isSensor ? 1.8 : 2.5;
        }
        if (!origMap && 'color' in std) std.color.set('#1E293B');
      } else if (isCustomLivery) {
        if (isTrim) {
          if ('map' in std) std.map = null;
          if ('color' in std) std.color.set(livery.secondaryHex);
          if ('metalness' in std) std.metalness = 0.65;
          if ('roughness' in std) std.roughness = 0.25;
        } else if (origMap && origMap.image) {
          try {
            const composited = createRacingLiveryTexture(
              livery,
              origMap.image as CanvasImageSource,
            );
            generatedTextures.push(composited);
            std.map = composited;
            if ('color' in std) std.color.set('#FFFFFF');
          } catch {
            if ('color' in std && livery.primaryHex) std.color.set(livery.primaryHex);
          }
        } else {
          if ('map' in std) std.map = sharedBlankTex;
          if ('color' in std) std.color.set('#FFFFFF');
          if ('metalness' in std) std.metalness = 0.55;
          if ('roughness' in std) std.roughness = 0.28;
        }
      } else {
        if ('map' in std) std.map = origMap;
        if (matName === 'blanco') {
          std.color.set('#DCE4EE');
          std.metalness = 0.65;
          std.roughness = 0.28;
        } else if (matName === 'blinn1') {
          std.color.set('#334155');
          std.metalness = 0.78;
          std.roughness = 0.26;
        } else if (matName === 'phong1') {
          std.color.set('#94A3B8');
          std.metalness = 0.72;
          std.roughness = 0.22;
        } else if (origColor && 'color' in std) {
          std.color.copy(origColor);
        }
      }

      if ('envMapIntensity' in std) std.envMapIntensity = 1.45;
      mat.needsUpdate = true;
    });
  });
}
