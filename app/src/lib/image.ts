export async function compressImageFile(file: File, maxDimension = 1600): Promise<string> {
  const supportedTypes = ['image/jpeg', 'image/png', 'image/webp'];
  if (!supportedTypes.includes(file.type)) {
    throw new Error('CALREPAS_IMAGE_UNSUPPORTED');
  }
  if (file.size > 15 * 1024 * 1024) {
    throw new Error('CALREPAS_IMAGE_TOO_LARGE');
  }
  if (!Number.isFinite(maxDimension) || maxDimension < 1) {
    throw new Error('CALREPAS_IMAGE_BAD_SIZE');
  }

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error('CALREPAS_IMAGE_READ');
  }

  try {
    const ratio = Math.min(1, maxDimension / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * ratio));
    canvas.height = Math.max(1, Math.round(bitmap.height * ratio));
    const context = canvas.getContext('2d');
    if (!context) throw new Error('CALREPAS_IMAGE_PROCESS');

    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.82));
    if (!blob) throw new Error('CALREPAS_IMAGE_COMPRESS');
    if (blob.size > 4 * 1024 * 1024) {
      throw new Error('CALREPAS_IMAGE_COMPRESSED_LARGE');
    }

    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('CALREPAS_IMAGE_PREPARE'));
      reader.onload = () => {
        if (typeof reader.result === 'string') resolve(reader.result);
        else reject(new Error('CALREPAS_IMAGE_BAD_FORMAT'));
      };
      reader.readAsDataURL(blob);
    });
  } finally {
    bitmap.close();
  }
}
