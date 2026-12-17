import { NationalIdAttachment } from '../types/marketplace';

export async function processNationalIdFile(file: File): Promise<NationalIdAttachment> {
  const fileSizeKb = Math.max(1, Math.round(file.size / 1024));
  const uploadedAt = new Date().toISOString().slice(0, 10);

  if (!file.type.startsWith('image/')) {
    return {
      fileName: file.name,
      fileSizeKb,
      previewDataUrl: '',
      uploadedAt,
    };
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('تعذر قراءة الملف المرفق'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => {
        resolve({
          fileName: file.name,
          fileSizeKb,
          previewDataUrl: typeof reader.result === 'string' ? reader.result : '',
          uploadedAt,
        });
      };
      img.onload = () => {
        const maxWidth = 720;
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve({
            fileName: file.name,
            fileSizeKb,
            previewDataUrl: '',
            uploadedAt,
          });
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const compressed = canvas.toDataURL('image/jpeg', 0.78);
        resolve({
          fileName: file.name,
          fileSizeKb,
          previewDataUrl: compressed,
          uploadedAt,
        });
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
