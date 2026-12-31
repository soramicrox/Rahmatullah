import '@babylonjs/loaders/glTF';

import {AnimationGroup} from '@babylonjs/core/Animations/animationGroup';
import {SceneLoader} from '@babylonjs/core/Loading/sceneLoader';
import type {AbstractMesh} from '@babylonjs/core/Meshes/abstractMesh';
import {TransformNode} from '@babylonjs/core/Meshes/transformNode';
import type {Scene} from '@babylonjs/core/scene';

export interface GuardModelOptions {
  /** Public URL to a rigged .glb character containing skeletal animation clips. */
  url: string;
  /** Optional scale applied to the imported character root. */
  scale?: number;
  /** Optional root name used for debugging and scene inspection. */
  name?: string;
}

export interface LoadedGuardModel {
  root: TransformNode;
  meshes: AbstractMesh[];
  animationGroups: AnimationGroup[];
  playAnimation: (name: string, loop?: boolean, speedRatio?: number) => AnimationGroup | null;
  stopAnimations: () => void;
  dispose: () => void;
}

/**
 * Loads a real rigged GLB character through Babylon's glTF loader.
 *
 * This deliberately does not create fallback primitive body parts: if the GLB
 * or its skeletal clips are missing, the caller receives the loading error and
 * can report the missing asset instead of silently presenting a fake character.
 */
export async function loadGuardModel(
  scene: Scene,
  options: GuardModelOptions,
): Promise<LoadedGuardModel> {
  if (!options.url.trim()) {
    throw new Error('Guard model URL is required.');
  }

  const imported = await SceneLoader.ImportMeshAsync('', '', options.url, scene);
  const root = new TransformNode(options.name ?? 'empire-guard-root', scene);
  root.scaling.setAll(options.scale ?? 1);

  // Parent only top-level imported meshes. Their internal GLB hierarchy and
  // skeleton links remain intact beneath the new character root.
  for (const mesh of imported.meshes) {
    if (mesh.parent === null) {
      mesh.parent = root;
    }
  }

  const renderableMeshes = imported.meshes.filter((mesh) => mesh.getTotalVertices() > 0);
  if (renderableMeshes.length === 0) {
    for (const mesh of imported.meshes) mesh.dispose(false, false);
    throw new Error('The GLB loaded but contained no renderable character meshes.');
  }
  for (const mesh of renderableMeshes) mesh.setEnabled(true);

  const animationGroups = imported.animationGroups ?? [];
  let disposed = false;

  const stopAnimations = () => {
    for (const group of animationGroups) {
      group.stop();
    }
  };

  const playAnimation = (
    name: string,
    loop = true,
    speedRatio = 1,
  ): AnimationGroup | null => {
    const target = animationGroups.find(
      (group) => group.name.toLowerCase() === name.toLowerCase(),
    );

    if (!target) {
      return null;
    }

    stopAnimations();
    target.start(loop, speedRatio);
    return target;
  };

  return {
    root,
    meshes: imported.meshes,
    animationGroups,
    playAnimation,
    stopAnimations,
    dispose: () => {
      if (disposed) return;
      disposed = true;
      stopAnimations();
      for (const group of animationGroups) {
        group.dispose();
      }
      root.dispose(false, true);
    },
  };
}
