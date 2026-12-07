/*
  Standalone stand-in for XIAR's desktop state (the full OS version also syncs settings with the XIAR desktop server).
  Only the motion clock the 3D scenes use is kept here: animation is always on.
*/
export function motionOn(): boolean { return true }
export function motionNow(): number { return performance.now() }
export function motionFrame(cb: FrameRequestCallback): number { return requestAnimationFrame(cb) }
export function cancelMotionFrame(id: number) { cancelAnimationFrame(id) }
