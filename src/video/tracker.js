// Finds the person's body in every frame of a video, using Google's MediaPipe Pose on this computer.
import { FilesetResolver, PoseLandmarker } from '@mediapipe/tasks-vision';

const MODEL = '/models/pose_landmarker_full.task';
const WASM = '/node_modules/@mediapipe/tasks-vision/wasm';
export const FRAMES_PER_SECOND = 30;
export const LONGEST = 12; // seconds

async function createTracker() {
  const model = await fetch(MODEL, { method: 'HEAD' });
  if (!model.ok || model.headers.get('content-type')?.includes('html')) {
    throw new Error('The body tracking model is missing. Run "npm run get-model" in the project folder.');
  }
  const files = await FilesetResolver.forVisionTasks(WASM);
  const make = (delegate) => PoseLandmarker.createFromOptions(files, {
    baseOptions: { modelAssetPath: MODEL, delegate }, runningMode: 'VIDEO', numPoses: 1,
  });
  try { return await make('GPU'); } catch (error) { console.info('Tracking on the processor instead of the graphics chip', error); return make('CPU'); }
}

const seekTo = (video, time) => new Promise((resolve, reject) => {
  const failed = setTimeout(() => reject(new Error('This video got stuck. Try converting it to MP4.')), 8000);
  video.addEventListener('seeked', () => { clearTimeout(failed); resolve(); }, { once: true });
  video.currentTime = time;
});

export async function trackVideo(video, onProgress) {
  // Some recorded videos do not say how long they are until you jump to the end.
  if (!Number.isFinite(video.duration)) await seekTo(video, 1e7);
  const length = Math.min(Number.isFinite(video.duration) ? video.duration : video.currentTime, LONGEST);
  const count = Math.floor(length * FRAMES_PER_SECOND);
  const tracker = await createTracker(); // a new one each time, so an old video cannot affect this one
  const frames = [];
  try {
    for (let i = 0; i < count; i++) {
      const t = i / FRAMES_PER_SECOND;
      await seekTo(video, t + 0.001);
      const found = tracker.detectForVideo(video, Math.round(t * 1000) + 1);
      frames.push({ t, points: found.worldLandmarks[0] ?? null, picture: found.landmarks[0] ?? null });
      onProgress((i + 1) / count);
    }
  } finally { tracker.close(); }
  return frames;
}
