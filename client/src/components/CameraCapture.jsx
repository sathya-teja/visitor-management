import { useEffect, useRef, useState } from 'react';
import { Camera, Check, RefreshCw } from 'lucide-react';
import { loadFaceDetector, checkFaces } from '../utils/faceDetector';

const cameraMessage = e => {
  switch (e?.name) {
    case 'NotAllowedError': return 'Camera permission was denied. Allow camera access in your browser settings, then try again.';
    case 'NotFoundError':
    case 'DevicesNotFoundError': return 'No camera was found on this device.';
    case 'NotReadableError':
    case 'TrackStartError': return 'The camera is in use by another app. Close it and try again.';
    case 'OverconstrainedError': return 'This camera does not support the requested settings. Try a different device.';
    default: return 'Unable to access the camera. Use HTTPS or localhost and check that no other app is using it.';
  }
};

const FACE_UI = {
  loading:  { text: 'Preparing face check…',                 cls: 'bg-slate-700/90' },
  none:     { text: 'No face detected',                      cls: 'bg-red-600/90' },
  multiple: { text: 'Only one person can be in the photo',   cls: 'bg-red-600/90' },
  far:      { text: 'Move closer to the camera',             cls: 'bg-amber-600/90' },
  ok:       { text: 'Face detected. Ready to capture',       cls: 'bg-emerald-600/90' },
  error:    { text: 'Face check unavailable',                cls: 'bg-red-600/90' }
};

const CAPTURE_ERRORS = {
  none: 'No face was found in the photo. Face the camera in good light and try again.',
  multiple: 'More than one face was found. Only the visitor should be in the photo.',
  far: 'Your face is too small in the photo. Move closer and try again.'
};

export default function CameraCapture({ onCapture }) {
  const video = useRef(null), stream = useRef(null), detector = useRef(null), timer = useRef(0);
  const attempt = useRef(0); // identifies the latest start(); stale async work checks it and cleans up after itself
  const [error, setError] = useState(''), [photo, setPhoto] = useState(''), [active, setActive] = useState(false), [starting, setStarting] = useState(false);
  const [face, setFace] = useState('loading');

  // Stops the detection loop and releases every camera track. Safe to call repeatedly.
  const releaseCamera = () => {
    clearTimeout(timer.current); timer.current = 0;
    stream.current?.getTracks().forEach(t => t.stop());
    stream.current = null;
    if (video.current) video.current.srcObject = null;
  };
  const stop = () => { releaseCamera(); setActive(false); };

  const start = async () => {
    const id = ++attempt.current;
    setError(''); setPhoto(''); onCapture(''); setFace('loading');
    releaseCamera(); setActive(false);

    if (!navigator.mediaDevices?.getUserMedia) {
      setError('Camera is not available in this browser or connection. Open this page over HTTPS (or localhost) in an up-to-date browser.');
      return;
    }

    setStarting(true);
    const detectorReady = loadFaceDetector();   // loads in parallel with the permission prompt
    detectorReady.catch(() => {});              // handled below; avoids an unhandled rejection if the camera fails first

    try {
      let s;
      try {
        s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'user' }, width: { ideal: 1280 }, height: { ideal: 960 } }, audio: false });
      } catch (e) {
        if (id === attempt.current) setError(cameraMessage(e));
        return;
      }

      // Component unmounted or start() called again while waiting: free this stream immediately.
      if (id !== attempt.current) { s.getTracks().forEach(t => t.stop()); return; }

      // Track the stream right away so any failure below can release it.
      stream.current = s;

      try {
        detector.current = await detectorReady;
      } catch {
        if (id === attempt.current) {
          releaseCamera();
          setFace('error');
          setError('The face check could not load. Check your connection and try again.');
        }
        return;
      }

      if (id !== attempt.current) return; // superseded or unmounted; the newer owner already released this stream
      if (video.current) video.current.srcObject = s;
      setActive(true);
    } finally {
      if (id === attempt.current) setStarting(false);
    }
  };

  // Live face check while the camera is on.
  useEffect(() => {
    if (!active || photo) return;
    let cancelled = false;
    const loop = () => {
      const v = video.current;
      if (!cancelled && v && detector.current && v.readyState >= 2 && v.videoWidth) {
        try {
          const r = checkFaces(detector.current, v, v.videoWidth);
          setFace(prev => (prev === r ? prev : r));
        } catch { /* skip this frame */ }
      }
      if (!cancelled) timer.current = setTimeout(loop, 250);
    };
    loop();
    return () => { cancelled = true; clearTimeout(timer.current); timer.current = 0; };
  }, [active, photo]);

  // On unmount: invalidate any in-flight start() and release the camera.
  useEffect(() => () => { attempt.current++; releaseCamera(); }, []);

  const capture = () => {
    const v = video.current;
    if (!v || !v.videoWidth) { setError('The camera is still starting. Wait a second and try again.'); return; }
    const c = document.createElement('canvas');
    c.width = v.videoWidth; c.height = v.videoHeight;
    c.getContext('2d').drawImage(v, 0, 0);

    // Re-verify the exact frame being saved.
    let result;
    try { result = checkFaces(detector.current, c, c.width); }
    catch { setError('Could not verify the photo. Please try again.'); return; }
    if (result !== 'ok') { setError(CAPTURE_ERRORS[result]); return; }

    const data = c.toDataURL('image/jpeg', .86);
    setError(''); setPhoto(data); onCapture(data); stop();
  };

  const ready = active && face === 'ok';
  const ui = FACE_UI[face];

  return (
    <div className="space-y-3 w-full min-w-0">
      <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl bg-slate-900 aspect-[4/3] w-full ring-1 ring-slate-200">
        {photo
          ? <img src={photo} alt="Captured visitor" className="w-full h-full object-cover" />
          : <video ref={video} autoPlay playsInline muted className="w-full h-full object-cover" />}

        {!photo && !active && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 sm:gap-2 p-3 sm:p-4 text-center text-slate-300">
            <div className="p-2.5 sm:p-3 rounded-full bg-white/10"><Camera size={24} /></div>
            <p className="text-sm font-medium">{starting ? 'Starting camera…' : 'Camera is off'}</p>
            {!starting && <p className="text-xs text-slate-400">Tap “Enable camera” to take your photo</p>}
          </div>
        )}

        {active && !photo && (
          <>
            <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
              <div className={`h-[78%] sm:h-[85%] aspect-[3/4] rounded-[50%] border-2 border-dashed transition-colors ${ready ? 'border-emerald-400' : 'border-white/60'}`} />
            </div>
            <span role="status" className={`absolute bottom-2 sm:bottom-3 left-1/2 -translate-x-1/2 w-max max-w-[92%] text-center leading-snug rounded-full text-white text-[11px] sm:text-xs font-semibold px-3 py-1.5 ${ui.cls}`}>
              {ui.text}
            </span>
          </>
        )}

        {photo && (
          <span className="absolute top-2.5 left-2.5 sm:top-3 sm:left-3 inline-flex items-center gap-1.5 rounded-full bg-emerald-600 text-white text-xs font-semibold px-2.5 py-1">
            <Check size={13} strokeWidth={3} /> Photo captured
          </span>
        )}
      </div>

      {error && <p className="text-[13px] sm:text-sm text-red-600 break-words" role="alert">{error}</p>}

      <div className="flex gap-2">
        {photo ? (
          <button type="button" onClick={start} className="btn btn-secondary w-full"><RefreshCw size={16} /> Retake photo</button>
        ) : active ? (
          <>
            <button type="button" onClick={capture} disabled={!ready} className="btn btn-primary flex-1 min-w-0 !px-4"><Camera size={16} /> Capture photo</button>
            <button type="button" onClick={start} className="btn btn-secondary shrink-0 !px-4" aria-label="Restart camera"><RefreshCw size={16} /><span className="hidden min-[380px]:inline"> Restart</span></button>
          </>
        ) : (
          <button type="button" onClick={start} disabled={starting} className="btn btn-primary w-full"><Camera size={16} /> {starting ? 'Starting…' : 'Enable camera'}</button>
        )}
      </div>

      <p className="text-[11px] sm:text-xs muted leading-relaxed">A live camera capture with exactly one face is required. Camera access works on localhost or an HTTPS deployment.</p>
    </div>
  );
}