import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'public', 'mediapipe');
const wasmSrc = join(root, 'node_modules', '@mediapipe', 'tasks-vision', 'wasm');
const modelFile = join(out, 'blaze_face_short_range.tflite');
const MODEL_URL = 'https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite';

mkdirSync(out, { recursive: true });

if (existsSync(wasmSrc)) {
  cpSync(wasmSrc, join(out, 'wasm'), { recursive: true });
  console.log('MediaPipe WASM copied to public/mediapipe/wasm');
} else {
  console.warn('MediaPipe WASM not found. Run "npm i @mediapipe/tasks-vision@0.10.14" first.');
}

if (!existsSync(modelFile)) {
  try {
    const res = await fetch(MODEL_URL);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    writeFileSync(modelFile, Buffer.from(await res.arrayBuffer()));
    console.log('Face detector model downloaded to public/mediapipe/');
  } catch (e) {
    console.warn(`Could not download the face model (${e.message}). Download it manually from:\n${MODEL_URL}\nand save it as ${modelFile}`);
  }
}