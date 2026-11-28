import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Camera, ImagePlus, RefreshCw, X } from 'lucide-react';
import { QrisParsedInfo } from '../types';
import { decodeQrFromCanvas, decodeQrFromImageDataUrl, parseQrisPayload } from '../utils/qrisParser';
import { compressQrisImage } from '../utils/storage';

interface QrisScannerModalProps {
  isOpen: boolean;
  fhName?: string;
  onClose: () => void;
  onScanSuccess: (result: { qrisImage: string; qrisData: QrisParsedInfo }) => void;
}

export const QrisScannerModal: React.FC<QrisScannerModalProps> = ({
  isOpen,
  fhName,
  onClose,
  onScanSuccess,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const scanTimerRef = useRef<number | null>(null);
  const handledRef = useRef(false);

  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [cameraState, setCameraState] = useState<'loading' | 'active' | 'error'>('loading');
  const [errorMessage, setErrorMessage] = useState('');
  const [processingFile, setProcessingFile] = useState(false);

  const stopCamera = useCallback(() => {
    if (scanTimerRef.current !== null) {
      window.clearInterval(scanTimerRef.current);
      scanTimerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const captureVideoFrameAsDataUrl = (video: HTMLVideoElement): string => {
    const vw = video.videoWidth;
    const vh = video.videoHeight;
    if (!vw || !vh) return '';

    const size = Math.min(vw, vh);
    const sx = Math.floor((vw - size) / 2);
    const sy = Math.floor((vh - size) / 2);
    const targetSize = Math.min(size, 720);

    const snapCanvas = document.createElement('canvas');
    snapCanvas.width = targetSize;
    snapCanvas.height = targetSize;
    const ctx = snapCanvas.getContext('2d');
    if (!ctx) return '';
    ctx.drawImage(video, sx, sy, size, size, 0, 0, targetSize, targetSize);
    return snapCanvas.toDataURL('image/jpeg', 0.88);
  };

  useEffect(() => {
    if (!isOpen) {
      stopCamera();
      return;
    }

    handledRef.current = false;
    let cancelled = false;

    const startCamera = async () => {
      stopCamera();
      setCameraState('loading');
      setErrorMessage('');

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraState('error');
        setErrorMessage(
          'Browser tidak mendukung akses kamera langsung. Gunakan tombol unggah gambar QRIS di bawah.'
        );
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: facingMode },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        });

        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
        setCameraState('active');

        scanTimerRef.current = window.setInterval(() => {
          if (handledRef.current || !videoRef.current || !canvasRef.current) return;
          const video = videoRef.current;
          if (video.readyState < 2 || !video.videoWidth || !video.videoHeight) return;

          const canvas = canvasRef.current;
          const maxScanDim = 640;
          const scale = Math.min(1, maxScanDim / Math.max(video.videoWidth, video.videoHeight));
          const w = Math.floor(video.videoWidth * scale);
          const h = Math.floor(video.videoHeight * scale);
          canvas.width = w;
          canvas.height = h;

          const ctx = canvas.getContext('2d', { willReadFrequently: true });
          if (!ctx) return;
          ctx.drawImage(video, 0, 0, w, h);

          const rawPayload = decodeQrFromCanvas(canvas);
          if (rawPayload) {
            handledRef.current = true;
            const parsed = parseQrisPayload(rawPayload);
            const snapshot = captureVideoFrameAsDataUrl(video);
            stopCamera();
            onScanSuccess({
              qrisImage: snapshot,
              qrisData: parsed,
            });
          }
        }, 180);
      } catch (err) {
        if (cancelled) return;
        setCameraState('error');
        const msg =
          err instanceof Error && err.name === 'NotAllowedError'
            ? 'Izin kamera ditolak. Aktifkan izin kamera di browser atau unggah gambar QRIS.'
            : 'Kamera tidak dapat diakses. Pastikan perangkat memiliki kamera atau unggah gambar QRIS.';
        setErrorMessage(msg);
      }
    };

    startCamera();

    return () => {
      cancelled = true;
      stopCamera();
    };
  }, [isOpen, facingMode, stopCamera, onScanSuccess]);

  const handleGalleryUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setErrorMessage('Mohon pilih file gambar (JPG, PNG, atau WebP).');
      return;
    }

    try {
      setProcessingFile(true);
      setErrorMessage('');
      const compressed = await compressQrisImage(file);
      const parsed = await decodeQrFromImageDataUrl(compressed);
      if (!parsed) {
        setErrorMessage(
          'Kode QR/QRIS tidak terdeteksi pada gambar tersebut. Coba gambar yang lebih jelas.'
        );
        return;
      }
      stopCamera();
      onScanSuccess({
        qrisImage: compressed,
        qrisData: parsed,
      });
    } catch {
      setErrorMessage('Gagal membaca gambar QRIS.');
    } finally {
      setProcessingFile(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#352630]/55 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="qris-scanner-title"
    >
      <div className="w-full max-w-lg bg-white rounded-3xl border border-[#EFE1E7] shadow-2xl overflow-hidden flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#EFE1E7] bg-[#FFFBF7] flex items-center justify-between gap-3">
          <div>
            <h2 id="qris-scanner-title" className="font-display text-lg font-bold text-[#7A284A]">
              Scan QRIS Supplier
            </h2>
            <p className="text-xs text-[#755F6D]">
              {fhName
                ? `Hasil scan otomatis tersimpan ke ${fhName}`
                : 'Arahkan kamera ke kode QRIS supplier'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              stopCamera();
              onClose();
            }}
            aria-label="Tutup scanner"
            className="w-9 h-9 rounded-xl flex items-center justify-center text-[#755F6D] hover:bg-[#F8DDE8] hover:text-[#7A284A] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Camera Viewport */}
        <div className="p-5 space-y-4">
          <div className="relative aspect-square w-full max-w-sm mx-auto rounded-2xl overflow-hidden bg-[#352630] border border-[#EFE1E7] flex items-center justify-center">
            <video
              ref={videoRef}
              playsInline
              muted
              className={`w-full h-full object-cover ${
                cameraState === 'active' ? 'opacity-100' : 'opacity-0'
              }`}
            />
            <canvas ref={canvasRef} className="hidden" />

            {/* Viewfinder Frame */}
            {cameraState === 'active' && (
              <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                <div className="w-56 h-56 relative">
                  <span className="absolute top-0 left-0 w-7 h-7 border-t-4 border-l-4 border-[#ECA9C4] rounded-tl-xl" />
                  <span className="absolute top-0 right-0 w-7 h-7 border-t-4 border-r-4 border-[#ECA9C4] rounded-tr-xl" />
                  <span className="absolute bottom-0 left-0 w-7 h-7 border-b-4 border-l-4 border-[#ECA9C4] rounded-bl-xl" />
                  <span className="absolute bottom-0 right-0 w-7 h-7 border-b-4 border-r-4 border-[#ECA9C4] rounded-br-xl" />
                </div>
              </div>
            )}

            {cameraState === 'loading' && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-white/90 text-xs">
                <Camera className="w-7 h-7 opacity-80" />
                <span>Mengaktifkan kamera...</span>
              </div>
            )}

            {cameraState === 'error' && (
              <div className="absolute inset-0 p-6 flex flex-col items-center justify-center text-center gap-2 bg-[#F8DDE8]/45 text-[#7A284A]">
                <Camera className="w-8 h-8 opacity-80" />
                <p className="text-xs font-medium leading-relaxed">{errorMessage}</p>
              </div>
            )}
          </div>

          {errorMessage && cameraState !== 'error' && (
            <div className="px-4 py-2.5 rounded-xl bg-[#F8DDE8] text-[#7A284A] text-xs font-medium text-center">
              {errorMessage}
            </div>
          )}

          {/* Controls */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
            <button
              type="button"
              onClick={() =>
                setFacingMode((prev) => (prev === 'environment' ? 'user' : 'environment'))
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#352630] bg-[#FFFBF7] border border-[#EFE1E7] hover:border-[#7A284A] rounded-xl transition-colors cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Ganti Kamera
            </button>

            <label className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#7A284A] bg-[#F8DDE8] hover:bg-[#ECA9C4]/65 rounded-xl transition-colors cursor-pointer">
              <ImagePlus className="w-3.5 h-3.5" />
              {processingFile ? 'Memindai...' : 'Scan dari Gambar'}
              <input
                type="file"
                accept="image/*"
                onChange={handleGalleryUpload}
                className="sr-only"
              />
            </label>
          </div>
        </div>
      </div>
    </div>
  );
};
