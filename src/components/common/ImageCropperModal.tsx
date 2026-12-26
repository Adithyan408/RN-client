import { useEffect, useRef, useState } from 'react';
import Cropper from 'cropperjs';
import 'cropperjs/dist/cropper.css';

interface ImageCropperModalProps {
  file: File | null;
  aspectRatio?: number;
  title?: string;
  queueRemaining?: number;
  onCancel: () => void;
  onConfirm: (croppedFile: File) => void;
}

function ImageCropperModalContent({
  file,
  aspectRatio = 1,
  title = 'Crop Image',
  queueRemaining = 1,
  onCancel,
  onConfirm,
}: Omit<ImageCropperModalProps, 'file'> & { file: File }) {
  const imageRef = useRef<HTMLImageElement | null>(null);
  const cropperRef = useRef<Cropper | null>(null);
  const baseZoomRef = useRef<number>(1);
  const [isReady, setIsReady] = useState(false);
  const [applying, setApplying] = useState(false);
  const [zoomRatio, setZoomRatio] = useState(1);
  const [dragMode, setDragMode] = useState<'move' | 'crop'>('move');
  const [cropError, setCropError] = useState<string | null>(null);

  useEffect(() => {
    const imgEl = imageRef.current;
    if (!imgEl) return;

    const objectUrl = URL.createObjectURL(file);
    imgEl.src = objectUrl;

    const instance = new Cropper(imgEl, {
      aspectRatio,
      viewMode: 0,
      dragMode: 'move',
      autoCropArea: 0.85,
      checkOrientation: false,
      responsive: true,
      restore: false,
      guides: true,
      center: true,
      highlight: true,
      cropBoxMovable: true,
      cropBoxResizable: true,
      toggleDragModeOnDblclick: true,
      zoomOnWheel: true,
      zoomOnTouch: true,
      minContainerWidth: 260,
      minContainerHeight: 260,
      ready() {
        const imageData = instance.getImageData();
        const naturalWidth = imageData.naturalWidth || 1;
        const initialScale = imageData.width > 0 ? imageData.width / naturalWidth : 1;
        baseZoomRef.current = initialScale > 0 ? initialScale : 1;
        setZoomRatio(1);
        setIsReady(true);
      },
      zoom(event) {
        const minAbs = 0.4 * baseZoomRef.current;
        const maxAbs = 3 * baseZoomRef.current;
        if (event.detail.ratio < minAbs || event.detail.ratio > maxAbs) {
          event.preventDefault();
          return;
        }
        if (baseZoomRef.current > 0) {
          setZoomRatio(Number((event.detail.ratio / baseZoomRef.current).toFixed(2)));
        }
      },
    });
    cropperRef.current = instance;

    return () => {
      instance.destroy();
      cropperRef.current = null;
      imgEl.removeAttribute('src');
      URL.revokeObjectURL(objectUrl);
    };
  }, [file, aspectRatio]);

  const handleScaleTo = (nextRatio: number) => {
    const cropper = cropperRef.current;
    if (!cropper || !isReady) return;
    const clamped = Math.min(Math.max(nextRatio, 0.4), 3);
    setZoomRatio(Number(clamped.toFixed(2)));
    cropper.zoomTo(clamped * baseZoomRef.current);
  };

  const handleStepZoom = (delta: number) => {
    handleScaleTo(zoomRatio + delta);
  };

  const handleRotate = (degrees: number) => {
    const cropper = cropperRef.current;
    if (!cropper || !isReady) return;
    cropper.rotate(degrees);
  };

  const handleReset = () => {
    const cropper = cropperRef.current;
    if (!cropper || !isReady) return;
    cropper.reset();
    const imageData = cropper.getImageData();
    const naturalWidth = imageData.naturalWidth || 1;
    const resetScale = imageData.width > 0 ? imageData.width / naturalWidth : 1;
    baseZoomRef.current = resetScale > 0 ? resetScale : 1;
    setZoomRatio(1);
  };

  const handleToggleDragMode = () => {
    const cropper = cropperRef.current;
    const next = dragMode === 'move' ? 'crop' : 'move';
    setDragMode(next);
    cropper?.setDragMode(next);
  };

  const handleApply = () => {
    const cropper = cropperRef.current;
    if (!cropper || !isReady || applying) return;

    setCropError(null);
    setApplying(true);

    const canvas = cropper.getCroppedCanvas({
      maxWidth: 1600,
      maxHeight: 1600,
      fillColor: '#ffffff',
      imageSmoothingEnabled: true,
      imageSmoothingQuality: 'high',
    });

    if (!canvas) {
      setApplying(false);
      setCropError('Could not process this image. Please try another image file.');
      return;
    }

    const rawBase = (file.name || 'image').replace(/\.[^/.]+$/, '');
    const sanitizedBase = rawBase.replace(/[^a-zA-Z0-9_-]/g, '_') || 'image';
    const outputFilename = `${sanitizedBase}.jpg`;

    canvas.toBlob(
      (blob) => {
        setApplying(false);
        if (!blob) {
          setCropError('Failed to generate cropped JPEG. Please try again.');
          return;
        }
        const cropped = new File([blob], outputFilename, {
          type: 'image/jpeg',
          lastModified: Date.now(),
        });
        onConfirm(cropped);
      },
      'image/jpeg',
      0.9,
    );
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full overflow-hidden flex flex-col max-h-[92vh]">
        <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-gray-100 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-base sm:text-lg font-bold text-gray-900 truncate">{title}</h3>
            {queueRemaining > 1 && (
              <p className="text-xs font-medium text-indigo-600">
                {queueRemaining} images remaining in queue
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="text-gray-400 hover:text-gray-700 cursor-pointer p-1"
            aria-label="Close cropper"
          >
            <i className="fas fa-times text-lg" />
          </button>
        </div>

        {/* Block container (required by CropperJS for accurate layout measurement) */}
        <div className="p-3 sm:p-5 bg-gray-950">
          <div className="relative w-full h-[300px] sm:h-[380px] overflow-hidden rounded-lg bg-gray-900">
            {!isReady && (
              <div className="absolute inset-0 flex items-center justify-center text-gray-300 text-xs font-semibold z-10">
                Preparing cropper...
              </div>
            )}
            <img
              ref={imageRef}
              alt="Crop preview"
              className="block max-w-full"
            />
          </div>
        </div>

        {/* Scaling, Rotation & Drag Controls */}
        <div className="px-4 sm:px-6 py-3 bg-gray-50 border-t border-gray-100 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 flex-1 min-w-[200px]">
              <button
                type="button"
                disabled={!isReady}
                onClick={() => handleStepZoom(-0.15)}
                className="w-8 h-8 rounded-lg bg-white border border-gray-200 text-gray-700 hover:bg-gray-100 disabled:opacity-40 cursor-pointer text-xs font-bold shrink-0"
                title="Zoom Out"
                aria-label="Zoom out"
              >
                -
              </button>
              <input
                type="range"
                min={0.4}
                max={3}
                step={0.05}
                value={zoomRatio}
                disabled={!isReady}
                onChange={(e) => handleScaleTo(Number(e.target.value))}
                className="flex-1 accent-indigo-600 cursor-pointer"
                aria-label="Scale image"
              />
              <button
                type="button"
                disabled={!isReady}
                onClick={() => handleStepZoom(0.15)}
                className="w-8 h-8 rounded-lg bg-white border border-gray-200 text-gray-700 hover:bg-gray-100 disabled:opacity-40 cursor-pointer text-xs font-bold shrink-0"
                title="Zoom In"
                aria-label="Zoom in"
              >
                +
              </button>
              <span className="text-xs font-bold text-gray-600 w-12 text-right shrink-0">
                {Math.round(zoomRatio * 100)}%
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={!isReady}
                onClick={() => handleRotate(-90)}
                className="px-2.5 py-1.5 rounded-lg bg-white border border-gray-200 text-gray-700 hover:bg-gray-100 disabled:opacity-40 cursor-pointer text-xs font-semibold"
                title="Rotate Left 90°"
              >
                ↺ 90°
              </button>
              <button
                type="button"
                disabled={!isReady}
                onClick={() => handleRotate(90)}
                className="px-2.5 py-1.5 rounded-lg bg-white border border-gray-200 text-gray-700 hover:bg-gray-100 disabled:opacity-40 cursor-pointer text-xs font-semibold"
                title="Rotate Right 90°"
              >
                ↻ 90°
              </button>
              <button
                type="button"
                disabled={!isReady}
                onClick={handleToggleDragMode}
                className="px-2.5 py-1.5 rounded-lg bg-white border border-gray-200 text-gray-700 hover:bg-gray-100 disabled:opacity-40 cursor-pointer text-xs font-semibold"
                title="Toggle drag mode"
              >
                {dragMode === 'move' ? 'Drag: Image' : 'Drag: Box'}
              </button>
              <button
                type="button"
                disabled={!isReady}
                onClick={handleReset}
                className="px-2.5 py-1.5 rounded-lg bg-white border border-gray-200 text-gray-700 hover:bg-gray-100 disabled:opacity-40 cursor-pointer text-xs font-semibold"
              >
                Reset
              </button>
            </div>
          </div>

          {cropError && (
            <p className="text-xs font-semibold text-red-600">{cropError}</p>
          )}
        </div>

        <div className="px-4 sm:px-6 py-3.5 bg-white flex justify-end gap-3 border-t border-gray-100">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 sm:px-5 py-2.5 rounded-xl border border-gray-300 text-gray-700 font-semibold text-sm hover:bg-gray-100 transition cursor-pointer"
          >
            {queueRemaining > 1 ? 'Skip' : 'Cancel'}
          </button>
          <button
            type="button"
            disabled={!isReady || applying}
            onClick={handleApply}
            className="px-4 sm:px-5 py-2.5 rounded-xl bg-indigo-600 text-white font-semibold text-sm hover:bg-indigo-700 disabled:opacity-50 transition cursor-pointer"
          >
            {applying ? 'Applying...' : 'Apply Crop'}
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
