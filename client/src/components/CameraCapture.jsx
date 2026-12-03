import { useEffect, useRef, useState } from 'react';
import { Camera, Check, RefreshCw } from 'lucide-react';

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

export default function CameraCapture({ onCapture }) {
  const video = useRef(null), stream = useRef(null);
  const [error, setError] = useState(''), [photo, setPhoto] = useState(''), [active, setActive] = useState(false), [starting, setStarting] = useState(false);

  const stop = () => { stream.current?.getTracks().forEach(t => t.stop()); stream.current = null; setActive(false); };

  const start = async () => {
    setError(''); setPhoto(''); onCapture('');
    if (!navigator.mediaDevices?.getUserMedia) {
      setError('Camera is not available in this browser or connection. Open this page over HTTPS (or localhost) in an up-to-date browser.');
      return;
    }
    setStarting(true);
    try {
      stop();
      stream.current = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'user' }, width: { ideal: 1280 }, height: { ideal: 960 } }, audio: false });
      if (video.current) video.current.srcObject = stream.current;
      setActive(true);
    } catch (e) { setError(cameraMessage(e)); }
    finally { setStarting(false); }
  };

  useEffect(() => () => stop(), []);

  const capture = () => {
    const v = video.current;
    if (!v || !v.videoWidth) { setError('The camera is still starting. Wait a second and try again.'); return; }
    const c = document.createElement('canvas');
    c.width = v.videoWidth; c.height = v.videoHeight;
    c.getContext('2d').drawImage(v, 0, 0);
    const data = c.toDataURL('image/jpeg', .86);
    setPhoto(data); onCapture(data); stop();
  };

  return (
    <div className="space-y-3">
      <div className="relative overflow-hidden rounded-2xl bg-slate-900 aspect-[4/3] ring-1 ring-slate-200">
        {photo
          ? <img src={photo} alt="Captured visitor" className="w-full h-full object-cover" />
          : <video ref={video} autoPlay playsInline muted className="w-full h-full object-cover" />}

        {!photo && !active && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-4 text-center text-slate-300">
            <div className="p-3 rounded-full bg-white/10"><Camera size={26} /></div>
            <p className="text-sm font-medium">{starting ? 'Starting camera…' : 'Camera is off'}</p>
            {!starting && <p className="text-xs text-slate-400">Tap “Enable camera” to take your photo</p>}
          </div>
        )}

        {active && !photo && (
          <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
            <div className="h-[85%] aspect-[3/4] rounded-[50%] border-2 border-dashed border-white/60" />
          </div>
        )}

        {photo && (
          <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-emerald-600 text-white text-xs font-semibold px-2.5 py-1">
            <Check size={13} strokeWidth={3} /> Photo captured
          </span>
        )}
      </div>

      {error && <p className="text-sm text-red-600" role="alert">{error}</p>}

      <div className="flex gap-2">
        {photo ? (
          <button type="button" onClick={start} className="btn btn-secondary w-full"><RefreshCw size={16} /> Retake photo</button>
        ) : active ? (
          <>
            <button type="button" onClick={capture} className="btn btn-primary flex-1"><Camera size={16} /> Capture photo</button>
            <button type="button" onClick={start} className="btn btn-secondary"><RefreshCw size={16} /> Restart</button>
          </>
        ) : (
          <button type="button" onClick={start} disabled={starting} className="btn btn-primary w-full"><Camera size={16} /> {starting ? 'Starting…' : 'Enable camera'}</button>
        )}
      </div>

      <p className="text-xs muted">A live camera capture is required. Camera access works on localhost or an HTTPS deployment.</p>
    </div>
  );
}