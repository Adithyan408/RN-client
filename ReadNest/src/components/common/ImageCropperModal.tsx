import { useEffect, useRef, useState } from 'react';
import Cropper from 'cropperjs';

interface ImageCropperModalProps {
  file: File | null;
  aspectRatio?: number;
  title?: string;
  onCancel: () => void;
  onConfirm: (croppedFile: File) => void;
}

function ImageCropperModalContent({
  file,
  aspectRatio = 1,
  title = 'Crop Image',
  onCancel,
  onConfirm,
}: Omit<ImageCropperModalProps, 'file'> & { file: File }) {
  const imageRef = useRef<HTMLImageElement | null>(null);
  const cropperRef = useRef<Cropper | null>(null);
  const [imageUrl] = useState<string>(() => URL.createObjectURL(file));

  useEffect(() => {
    return () => {
      URL.revokeObjectURL(imageUrl);
    };
  }, [imageUrl]);

  useEffect(() => {
    if (!imageRef.current) return;
    const instance = new Cropper(imageRef.current, {
      aspectRatio,
      viewMode: 1,
      autoCropArea: 0.9,
      responsive: true,
    });
    cropperRef.current = instance;

    return () => {
      instance.destroy();
      cropperRef.current = null;
    };
  }, [imageUrl, aspectRatio]);

  const handleApply = () => {
    const cropper = cropperRef.current;
    if (!cropper) return;
    const canvas = cropper.getCroppedCanvas({
      maxWidth: 1600,
      maxHeight: 1600,
    });
    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const cropped = new File([blob], file.name || 'cropped-image.jpg', {
          type: blob.type || 'image/jpeg',
        });
        onConfirm(cropped);
      },
      'image/jpeg',
      0.9,
    );
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
          <h3 className="text-lg font-bold text-gray-900">{title}</h3>
          <button
            type="button"
            onClick={onCancel}
            className="text-gray-400 hover:text-gray-700 cursor-pointer"
          >
            <i className="fas fa-times text-lg" />
          </button>
        </div>

        <div className="p-6 bg-gray-900 max-h-[60vh] flex items-center justify-center overflow-hidden">
          <img
            ref={imageRef}
            src={imageUrl}
            alt="Crop preview"
            className="max-w-full max-h-[52vh] block"
          />
        </div>

        <div className="px-6 py-4 bg-gray-50 flex justify-end gap-3 border-t border-gray-100">
          <button
            type="button"
            onClick={onCancel}
            className="px-5 py-2.5 rounded-xl border border-gray-300 text-gray-700 font-semibold text-sm hover:bg-gray-100 transition cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleApply}
            className="px-5 py-2.5 rounded-xl bg-indigo-600 text-white font-semibold text-sm hover:bg-indigo-700 transition cursor-pointer"
          >
            Apply Crop
          </button>
        </div>
      </div>
    </div>
  );
}

export function ImageCropperModal({ file, ...props }: ImageCropperModalProps) {
  if (!file) return null;
  return (
    <ImageCropperModalContent
      key={`${file.name}-${file.size}-${file.lastModified}`}
      file={file}
      {...props}
    />
  );
}
