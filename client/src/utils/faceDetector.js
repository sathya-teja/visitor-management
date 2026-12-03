import { FaceDetector, FilesetResolver } from '@mediapipe/tasks-vision';

// Served from client/public/mediapipe (no external CDN).
const BASE = `${import.meta.env.BASE_URL}mediapipe`;
const WASM = `${BASE}/wasm`;
const MODEL = `${BASE}/blaze_face_short_range.tflite`;

let loading = null, lastTs = 0;

// Loaded once and cached. Retries if the first attempt failed.
export function loadFaceDetector() {
  if (!loading) {
    loading = (async () => {
      const fileset = await FilesetResolver.forVisionTasks(WASM);
      const make = delegate => FaceDetector.createFromOptions(fileset, {
        baseOptions: { modelAssetPath: MODEL, delegate },
        runningMode: 'VIDEO',
        minDetectionConfidence: 0.6
      });
      try { return await make('GPU'); } catch { return make('CPU'); }
    })().catch(e => { loading = null; throw e; });
  }
  return loading;
}

const MIN_FACE = 0.18; // a single face must fill at least 18% of frame width

// Returns: 'none' | 'multiple' | 'far' | 'ok'
export function checkFaces(detector, source, width) {
  const ts = Math.max(performance.now(), lastTs + 1); // timestamps must increase
  lastTs = ts;
  const faces = detector.detectForVideo(source, ts).detections;

  // Every detection counts, whatever its size. Two faces always block capture.
  if (faces.length === 0) return 'none';
  if (faces.length > 1) return 'multiple';

  // Size only matters for the one face we have: it must be close enough to be useful.
  return (faces[0].boundingBox?.width || 0) / width < MIN_FACE ? 'far' : 'ok';
}