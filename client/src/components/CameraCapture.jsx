import { useEffect, useRef, useState } from 'react';
import { Camera, RefreshCw } from 'lucide-react';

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
  const [error, setError] = useState(''), [photo, setPhoto] = useState(''), [active, setActive] = useState(false);

  const stop = () => { stream.current?.getTracks().forEach(t => t.stop()); stream.current = null; setActive(false); };

  const start = async () => {
    setError(''); setPhoto('');
    if (!navigator.mediaDevices?.getUserMedia) {
      setError('Camera is not available in this browser or connection. Open this page over HTTPS (or localhost) in an up-to-date browser.');
      return;
    }
    try {
      stop();
      stream.current = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'user' }, width: { ideal: 1280 }, height: { ideal: 960 } }, audio: false });
      if (video.current) video.current.srcObject = stream.current;
      setActive(true);
    } catch (e) { setError(cameraMessage(e)); }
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
      <div className="overflow-hidden rounded-xl bg-slate-900 aspect-[4/3] flex items-center justify-center">
        {photo ? <img src={photo} alt="Captured visitor" className="w-full h-full object-cover" /> : <video ref={video} autoPlay playsInline muted className="w-full h-full object-cover" />}
      </div>
      {error && <p className="text-sm text-red-600" role="alert">{error}</p>}
      <div className="flex flex-wrap gap-2">
        {!photo ? (
          <>
            <button type="button" onClick={start} className="btn btn-secondary"><Camera size={16} /> {stream.current ? 'Restart camera' : 'Enable camera'}</button>
            <button type="button" onClick={capture} disabled={!active} className="btn btn-primary">Capture photo</button>
          </>
        ) : (
          <button type="button" onClick={start} className="btn btn-secondary"><RefreshCw size={16} /> Retake photo</button>
        )}
      </div>
      <p className="text-xs muted">A live camera capture is required. Camera access works on localhost or an HTTPS deployment.</p>
    </div>
  );
}