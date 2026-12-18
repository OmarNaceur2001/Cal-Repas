export async function compressImageFile(file: File, maxDimension = 1600): Promise<string> {
  const supportedTypes = ['image/jpeg', 'image/png', 'image/webp'];
  if (!supportedTypes.includes(file.type)) {
    throw new Error('Format non pris en charge. Utilise une image JPEG, PNG ou WebP.');
  }
  if (file.size > 15 * 1024 * 1024) {
    throw new Error('La photo dépasse 15 Mo. Choisis une image plus légère.');
  }
  if (!Number.isFinite(maxDimension) || maxDimension < 1) {
    throw new Error('Taille de compression invalide.');
  }

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error('Impossible de lire cette image. Essaie une photo JPEG ou PNG.');
  }

  try {
    const ratio = Math.min(1, maxDimension / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * ratio));
    canvas.height = Math.max(1, Math.round(bitmap.height * ratio));
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Le navigateur ne peut pas traiter cette image.');

    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.82));
    if (!blob) throw new Error('Impossible de compresser cette image.');
    if (blob.size > 4 * 1024 * 1024) {
      throw new Error('La photo reste trop volumineuse après compression. Choisis une image plus légère.');
    }

    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Impossible de préparer la photo.'));
      reader.onload = () => {
        if (typeof reader.result === 'string') resolve(reader.result);
        else reject(new Error('Format de photo invalide.'));
      };
      reader.readAsDataURL(blob);
    });
  } finally {
    bitmap.close();
  }
}
