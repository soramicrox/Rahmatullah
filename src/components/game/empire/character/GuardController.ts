import {ArcRotateCamera} from '@babylonjs/core/Cameras/arcRotateCamera';
import {KeyboardEventTypes} from '@babylonjs/core/Events/keyboardEvents';
import {Vector3} from '@babylonjs/core/Maths/math.vector';
import type {Scene} from '@babylonjs/core/scene';
import type {TransformNode} from '@babylonjs/core/Meshes/transformNode';
import type {Engine} from '@babylonjs/core/Engines/engine';

export interface GuardControllerOptions {
  scene: Scene;
  engine: Engine;
  characterRoot: TransformNode;
  camera: ArcRotateCamera;
  walkSpeed?: number;
  runSpeed?: number;
  jumpSpeed?: number;
  gravity?: number;
  /** Height of the walkable courtyard, ramp, and wall-walk at a world position. */
  groundHeight?: (x: number, z: number, currentY: number) => number;
  canMoveTo?: (x: number, z: number, currentY: number) => boolean;
  bounds?: {minX: number; maxX: number; minZ: number; maxZ: number};
  onMotion?: (motion: 'idle' | 'walk' | 'run' | 'jump') => void;
}

/**
 * Minimal third-person movement controller for the first playable character
 * slice. It moves the imported GLB root; it does not generate a placeholder
 * character or assume a particular skeleton naming convention.
 *
 * Input: WASD / arrow keys to move, Shift to run, Space to jump.
 * The caller owns ground/castle collision integration and animation mapping.
 */
export class GuardController {
  private readonly keys = new Set<string>();
  private touchMoveX = 0;
  private touchMoveY = 0;
  private jumpRequested = false;
  private readonly walkSpeed: number;
  private readonly runSpeed: number;
  private readonly jumpSpeed: number;
  private readonly gravity: number;
  private verticalVelocity = 0;
  private grounded = true;
  private disposed = false;
  private currentMotion = '';

  private readonly onKeyboard = (info: {type: number; event: KeyboardEvent}) => {
    const key = info.event.key.toLowerCase();
    if (info.type === KeyboardEventTypes.KEYDOWN) this.keys.add(key);
    if (info.type === KeyboardEventTypes.KEYUP) this.keys.delete(key);
  };

  constructor(private readonly options: GuardControllerOptions) {
    this.walkSpeed = options.walkSpeed ?? 3.2;
    this.runSpeed = options.runSpeed ?? 5.4;
    this.jumpSpeed = options.jumpSpeed ?? 6.2;
    this.gravity = options.gravity ?? 18;

    options.scene.onKeyboardObservable.add(this.onKeyboard);
    options.scene.onBeforeRenderObservable.add(this.update);
  }

  private readonly update = () => {
    if (this.disposed) return;

    const {scene, engine, characterRoot, camera} = this.options;
    const dt = Math.min(engine.getDeltaTime() / 1000, 0.05);
    if (dt <= 0) return;

    const keyboardForward =
      Number(this.keys.has('w') || this.keys.has('arrowup')) -
      Number(this.keys.has('s') || this.keys.has('arrowdown'));
    const keyboardRight =
      Number(this.keys.has('d') || this.keys.has('arrowright')) -
      Number(this.keys.has('a') || this.keys.has('arrowleft'));
    const forwardInput = Math.max(-1, Math.min(1, keyboardForward + this.touchMoveY));
    const rightInput = Math.max(-1, Math.min(1, keyboardRight + this.touchMoveX));

    const inputLength = Math.hypot(forwardInput, rightInput);
    const previousX = characterRoot.position.x;
    const previousZ = characterRoot.position.z;
    if (inputLength > 0) {
      const forward = camera.getTarget().subtract(camera.position);
      forward.y = 0;
      forward.normalize();
      const right = Vector3.Cross(forward, Vector3.Up()).normalize();
      const direction = forward.scale(forwardInput / inputLength)
        .add(right.scale(rightInput / inputLength)).normalize();

      const speed = this.keys.has('shift') ? this.runSpeed : this.walkSpeed;
      characterRoot.position.addInPlace(direction.scale(speed * dt));

      // Face the direction of travel with a stable yaw-only rotation.
      characterRoot.rotation.y = Math.atan2(direction.x, direction.z);
    }

    const bounds = this.options.bounds;
    if (bounds) {
      characterRoot.position.x = Math.max(bounds.minX, Math.min(bounds.maxX, characterRoot.position.x));
      characterRoot.position.z = Math.max(bounds.minZ, Math.min(bounds.maxZ, characterRoot.position.z));
    }
    if (this.options.canMoveTo && !this.options.canMoveTo(
      characterRoot.position.x,
      characterRoot.position.z,
      characterRoot.position.y,
    )) {
      characterRoot.position.x = previousX;
      characterRoot.position.z = previousZ;
    }

    const floorAt = (x: number, z: number) =>
      Math.max(0, this.options.groundHeight?.(x, z, characterRoot.position.y) ?? 0);
    const floor = floorAt(characterRoot.position.x, characterRoot.position.z);
    if (this.grounded) {
      const previousFloor = floorAt(previousX, previousZ);
      if (Math.abs(floor - previousFloor) > 0.75) {
        characterRoot.position.x = previousX;
        characterRoot.position.z = previousZ;
        characterRoot.position.y = previousFloor;
      } else {
        // Follow shallow surfaces so the guard can walk up and down the ramp.
        characterRoot.position.y = floor;
      }
    }

    if ((this.keys.has(' ') || this.jumpRequested) && this.grounded) {
      this.verticalVelocity = this.jumpSpeed;
      this.grounded = false;
      this.jumpRequested = false;
    }

    if (!this.grounded) {
      this.verticalVelocity -= this.gravity * dt;
      characterRoot.position.y += this.verticalVelocity * dt;
    }

    const nextFloor = getFloor();
    if (characterRoot.position.y <= nextFloor && this.verticalVelocity <= 0) {
      characterRoot.position.y = nextFloor;
      this.verticalVelocity = 0;
      this.grounded = true;
    }

    const motion = !this.grounded
      ? 'jump'
      : inputLength > 0
        ? (this.keys.has('shift') ? 'run' : 'walk')
        : 'idle';
    if (motion !== this.currentMotion) {
      this.currentMotion = motion;
      this.options.onMotion?.(motion);
    }

    camera.setTarget(characterRoot.position.add(new Vector3(0, 1.35, 0)));
  };

  setTouchMove(x: number, y: number): void {
    this.touchMoveX = Math.max(-1, Math.min(1, x));
    this.touchMoveY = Math.max(-1, Math.min(1, y));
  }

  jump(): void {
    this.jumpRequested = true;
  }

  /** Call this from the scene's collision/ground system when the guard lands. */
  setGrounded(grounded: boolean): void {
    this.grounded = grounded;
    if (grounded && this.verticalVelocity < 0) this.verticalVelocity = 0;
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.options.scene.onKeyboardObservable.removeCallback(this.onKeyboard);
    this.options.scene.onBeforeRenderObservable.removeCallback(this.update);
    this.keys.clear();
    this.touchMoveX = 0;
    this.touchMoveY = 0;
    this.jumpRequested = false;
  }
}
