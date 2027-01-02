const REAR: MediaStreamConstraints = { audio: false, video: { facingMode: { ideal: 'environment' } } };
const REAR_LABEL = /back|rear|environment|arrière|خلف/i;

const stop = (stream: MediaStream) => stream.getTracks().forEach((track) => track.stop());

export function trackHasTorch(track: MediaStreamTrack): boolean {
  const capabilities = track.getCapabilities?.() as { torch?: boolean } | undefined;
  return Boolean(capabilities?.torch);
}

// Android Chrome can report the torch shortly after the camera starts.
async function streamHasTorch(stream: MediaStream): Promise<boolean> {
  const track = stream.getVideoTracks()[0];
  if (!track?.getCapabilities) return false;
  if (trackHasTorch(track)) return true;
  await new Promise((resolve) => setTimeout(resolve, 500));
  return trackHasTorch(track);
}

// Phones with several rear lenses may open one without a torch: prefer a lens that has it.
export async function openRearCamera(): Promise<MediaStream> {
  const first = await navigator.mediaDevices.getUserMedia(REAR);
  const firstTrack = first.getVideoTracks()[0];
  if (!firstTrack?.getCapabilities || (await streamHasTorch(first))) return first;

  const currentId = firstTrack.getSettings?.().deviceId;
  const devices = await navigator.mediaDevices.enumerateDevices().catch((): MediaDeviceInfo[] => []);
  const others = devices.filter(
    (device) => device.kind === 'videoinput' && device.deviceId !== currentId && REAR_LABEL.test(device.label),
  );
  if (others.length === 0) return first;

  // Many phones cannot open two cameras at once.
  stop(first);
  for (const device of others) {
    try {
      const candidate = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { deviceId: { exact: device.deviceId } },
      });
      if (await streamHasTorch(candidate)) return candidate;
      stop(candidate);
    } catch {
      // This lens cannot be opened; try the next one.
    }
  }
  return navigator.mediaDevices.getUserMedia(REAR);
}
