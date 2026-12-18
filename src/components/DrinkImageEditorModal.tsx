import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Maximize2,
  Minimize2,
  Move,
  RotateCcw,
  RotateCw,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { AppLang } from '../types';

export type DrinkAspectMode = '4:3' | '1:1' | 'original';

interface DrinkImageEditorModalProps {
  lang: AppLang;
  isOpen: boolean;
  sourceUrl: string | null;
  onCancel: () => void;
  onApply: (dataUrl: string) => void;
  onToast?: (msg: string) => void;
}

const BG_CHOICES = [
  { value: '#FFFFFF', labelKm: 'ស', labelEn: 'White', swatchClass: 'bg-white border-slate-300' },
  { value: '#F4F6F5', labelKm: 'ប្រផេះស្រាល', labelEn: 'Soft', swatchClass: 'bg-[#F4F6F5] border-slate-300' },
  { value: '#18181B', labelKm: 'ខ្មៅ', labelEn: 'Dark', swatchClass: 'bg-zinc-900 border-zinc-700' },
] as const;

export const DrinkImageEditorModal: React.FC<DrinkImageEditorModalProps> = ({
  lang,
  isOpen,
  sourceUrl,
  onCancel,
  onApply,
  onToast,
}) => {
  const isEn = lang === 'en';
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const dragStartRef = useRef<{
    clientX: number;
    clientY: number;
    startPanX: number;
    startPanY: number;
  } | null>(null);

  const [imgLoaded, setImgLoaded] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const [naturalSize, setNaturalSize] = useState<{ w: number; h: number }>({ w: 800, h: 600 });

  const [aspectMode, setAspectMode] = useState<DrinkAspectMode>('4:3');
  const [sizePreset, setSizePreset] = useState<480 | 640 | 900>(640);
  const [zoom, setZoom] = useState<number>(1);
  const [panX, setPanX] = useState<number>(0); // normalized -1..1 of output width
  const [panY, setPanY] = useState<number>(0); // normalized -1..1 of output height
  const [rotation, setRotation] = useState<0 | 90 | 180 | 270>(0);
  const [bgColor, setBgColor] = useState<string>('#FFFFFF');
  const [saving, setSaving] = useState(false);

  // Compute rotated natural dimensions & cover multiplier
  const { rw, rh, outW, outH, coverMultiplier } = useMemo(() => {
    const effW = rotation % 180 === 0 ? naturalSize.w : naturalSize.h;
    const effH = rotation % 180 === 0 ? naturalSize.h : naturalSize.w;

    let targetW: number = sizePreset;
    let targetH: number = Math.round((sizePreset * 3) / 4);
    if (aspectMode === '1:1') {
      targetW = sizePreset;
      targetH = sizePreset;
    } else if (aspectMode === 'original') {
      if (effW >= effH) {
        targetW = sizePreset;
        targetH = Math.max(1, Math.round((sizePreset * effH) / Math.max(1, effW)));
      } else {
        targetH = sizePreset;
        targetW = Math.max(1, Math.round((sizePreset * effW) / Math.max(1, effH)));
      }
    }

    const fitScale = Math.min(targetW / Math.max(1, effW), targetH / Math.max(1, effH));
    const coverScale = Math.max(targetW / Math.max(1, effW), targetH / Math.max(1, effH));
    const mult = fitScale > 0 ? coverScale / fitScale : 1;

    return {
      rw: effW,
      rh: effH,
      outW: targetW,
      outH: targetH,
      coverMultiplier: Number(mult.toFixed(3)),
    };
  }, [naturalSize, rotation, aspectMode, sizePreset]);

  // Load image whenever sourceUrl changes or modal opens
  useEffect(() => {
    if (!isOpen || !sourceUrl) {
      setImgLoaded(false);
      setLoadFailed(false);
      return;
    }

    let cancelled = false;
    setImgLoaded(false);
    setLoadFailed(false);
    setAspectMode('4:3');
    setSizePreset(640);
    setRotation(0);
    setPanX(0);
    setPanY(0);
    setBgColor('#FFFFFF');

    const img = new Image();
    if (!sourceUrl.startsWith('blob:') && !sourceUrl.startsWith('data:')) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => {
      if (cancelled) return;
      const nw = img.naturalWidth || img.width;
      const nh = img.naturalHeight || img.height;
      if (!nw || !nh) {
        setLoadFailed(true);
        return;
      }
      imgRef.current = img;
      setNaturalSize({ w: nw, h: nh });

      // Default zoom smoothly covers 4:3 if close, or fits cleanly if portrait/tall
      const fitS = Math.min(640 / nw, 480 / nh);
      const covS = Math.max(640 / nw, 480 / nh);
      const ratio = covS / fitS;
      setZoom(ratio <= 1.25 ? Number(ratio.toFixed(2)) : 1);
      setImgLoaded(true);
    };
    img.onerror = () => {
      if (cancelled) return;
      setLoadFailed(true);
    };
    img.src = sourceUrl;

    return () => {
      cancelled = true;
    };
  }, [isOpen, sourceUrl]);

  const drawToCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    const img = imgRef.current;
    if (!canvas || !img || !imgLoaded) return;

    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, outW, outH);

    const fitScale = Math.min(outW / Math.max(1, rw), outH / Math.max(1, rh));
    const scale = fitScale * zoom;

    ctx.save();
    ctx.translate(outW / 2 + panX * outW, outH / 2 + panY * outH);
    ctx.rotate((rotation * Math.PI) / 180);
    ctx.scale(scale, scale);
    ctx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);
    ctx.restore();
  }, [imgLoaded, outW, outH, rw, rh, zoom, panX, panY, rotation, bgColor]);

  useEffect(() => {
    drawToCanvas();
  }, [drawToCanvas]);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!imgLoaded) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStartRef.current = {
      clientX: e.clientX,
      clientY: e.clientY,
      startPanX: panX,
      startPanY: panY,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const st = dragStartRef.current;
    const canvas = canvasRef.current;
    if (!st || !canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const dx = (e.clientX - st.clientX) / rect.width;
    const dy = (e.clientY - st.clientY) / rect.height;
    setPanX(Math.max(-1.2, Math.min(1.2, st.startPanX + dx)));
    setPanY(Math.max(-1.2, Math.min(1.2, st.startPanY + dy)));
  };

  const handlePointerUp = () => {
    dragStartRef.current = null;
  };

  const handleSave = () => {
    const canvas = canvasRef.current;
    if (!canvas || !imgLoaded || saving) return;
    setSaving(true);
    try {
      drawToCanvas();
      const quality = sizePreset >= 900 ? 0.86 : 0.84;
      const dataUrl = canvas.toDataURL('image/jpeg', quality);
      onApply(dataUrl);
    } catch {
      if (onToast) {
        onToast(
          isEn
            ? 'Cannot resize external URL image due to browser security. Please upload the image from your device.'
            : 'មិនអាចសារេរូបភាពពី Link ខាងក្រៅបានទេ! សូម Upload រូបពីទូរស័ព្ទ ឬកុំព្យូទ័រ។'
        );
      }
    } finally {
      setSaving(false);
    }
  };

  if (!isOpen || !sourceUrl) return null;

  return (
    <div
      className="fixed inset-0 z-[70] bg-slate-950/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div className="bg-white w-full max-w-lg rounded-t-2xl sm:rounded-2xl shadow-2xl overflow-hidden max-h-[94dvh] flex flex-col">
        {/* Header */}
        <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between gap-2 shrink-0">
          <div className="min-w-0">
            <h3 className="font-bold text-sm sm:text-base text-slate-900 truncate">
              {isEn ? 'Resize & Adjust Drink Photo' : 'សារេទំហំ និងទីតាំងរូបភេសជ្ជៈ'}
            </h3>
            <p className="text-[11px] text-slate-500 truncate">
              {isEn
                ? `Output: ${outW} × ${outH} px · Drag photo to center`
                : `ទំហំរូបចេញ៖ ${outW} × ${outH} px · អូសរូបដើម្បីតម្រឹមទីតាំង`}
            </p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label={isEn ? 'Close' : 'បិទ'}
            className="min-h-[40px] min-w-[40px] rounded-lg border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-slate-50 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 space-y-3.5 overflow-y-auto flex-1">
          {/* Interactive Preview Canvas Viewport */}
          <div className="relative bg-slate-100 rounded-xl border border-slate-200 p-2 flex items-center justify-center">
            {loadFailed ? (
              <div className="py-12 px-4 text-center space-y-1.5">
                <p className="text-xs font-semibold text-red-600">
                  {isEn ? 'Unable to load this image for editing.' : 'មិនអាចបើករូបភាពនេះដើម្បីសារេបានទេ។'}
                </p>
                <p className="text-[11px] text-slate-500">
                  {isEn
                    ? 'Try uploading an image file directly from your device.'
                    : 'សូមសាកល្បង Upload រូបភាពពីទូរស័ព្ទ ឬកុំព្យូទ័រ។'}
                </p>
              </div>
            ) : (
              <div className="relative w-full flex items-center justify-center">
                <canvas
                  ref={canvasRef}
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  onPointerCancel={handlePointerUp}
                  className="max-w-full max-h-[260px] sm:max-h-[290px] w-auto h-auto rounded-lg border border-slate-300 shadow-xs touch-none cursor-grab active:cursor-grabbing bg-white"
                />
                {/* Subtle rule-of-thirds guide lines */}
                {imgLoaded && (
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                    <span className="inline-flex items-center gap-1 bg-slate-900/55 text-white text-[10px] font-medium px-2 py-0.5 rounded-md opacity-80">
                      <Move className="w-3 h-3" />
                      {isEn ? 'Drag to position' : 'អូសរំកិល'}
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Zoom / Size Slider */}
          <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3 space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
              <span>{isEn ? 'Zoom / Image Size' : 'ពង្រីក / បង្រួមរូប'}</span>
              <span className="font-mono-num text-[#0D4A3E]">{Math.round(zoom * 100)}%</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(0.4, Number((z - 0.1).toFixed(2))))}
                aria-label={isEn ? 'Zoom out' : 'បង្រួម'}
                className="min-h-[38px] min-w-[38px] rounded-lg border border-slate-200 bg-white flex items-center justify-center text-slate-700 hover:bg-slate-100 shrink-0"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <input
                type="range"
                min={0.4}
                max={3}
                step={0.05}
                value={zoom}
                onChange={(e) => setZoom(Number(e.target.value))}
                className="flex-1 accent-[#0D4A3E] h-2 cursor-pointer"
              />
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(3, Number((z + 0.1).toFixed(2))))}
                aria-label={isEn ? 'Zoom in' : 'ពង្រីក'}
                className="min-h-[38px] min-w-[38px] rounded-lg border border-slate-200 bg-white flex items-center justify-center text-slate-700 hover:bg-slate-100 shrink-0"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
            </div>

            {/* Quick Fit / Fill / Rotate / Reset Actions */}
            <div className="grid grid-cols-4 gap-1.5 pt-1">
              <button
                type="button"
                onClick={() => {
                  setZoom(1);
                  setPanX(0);
                  setPanY(0);
                }}
                className="min-h-[38px] px-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-[11px] font-semibold text-slate-700 flex items-center justify-center gap-1"
              >
                <Minimize2 className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{isEn ? 'Fit All' : 'ពេញរូប'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setZoom(Math.max(1, coverMultiplier));
                  setPanX(0);
                  setPanY(0);
                }}
                className="min-h-[38px] px-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-[11px] font-semibold text-slate-700 flex items-center justify-center gap-1"
              >
                <Maximize2 className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{isEn ? 'Fill' : 'ពេញស៊ុម'}</span>
              </button>
              <button
                type="button"
                onClick={() => setRotation((r) => (((r + 90) % 360) as 0 | 90 | 180 | 270))}
                className="min-h-[38px] px-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-[11px] font-semibold text-slate-700 flex items-center justify-center gap-1"
              >
                <RotateCw className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{isEn ? 'Rotate' : 'បង្វិល'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setAspectMode('4:3');
                  setRotation(0);
                  setPanX(0);
                  setPanY(0);
                  setZoom(1);
                }}
                className="min-h-[38px] px-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-[11px] font-semibold text-slate-700 flex items-center justify-center gap-1"
              >
                <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{isEn ? 'Reset' : 'ដើម'}</span>
              </button>
            </div>
          </div>

          {/* Aspect Ratio + Output Size + Background Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {/* Frame Ratio */}
            <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-2.5 space-y-1.5">
              <p className="text-[11px] font-semibold text-slate-600">
                {isEn ? 'Frame Ratio' : 'សមាមាត្រស៊ុម'}
              </p>
              <div className="grid grid-cols-3 gap-1">
                {[
                  { id: '4:3' as const, labelEn: '4:3 Menu', labelKm: '4:3 ម៉ឺនុយ' },
                  { id: '1:1' as const, labelEn: '1:1 Square', labelKm: '1:1 ការេ' },
                  { id: 'original' as const, labelEn: 'Original', labelKm: 'ទំហំដើម' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setAspectMode(opt.id);
                      setPanX(0);
                      setPanY(0);
                    }}
                    className={`min-h-[36px] px-1.5 rounded-lg border text-[11px] font-semibold transition ${
                      aspectMode === opt.id
                        ? 'border-[#0D4A3E] bg-[#0D4A3E] text-white'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {isEn ? opt.labelEn : opt.labelKm}
                  </button>
                ))}
              </div>
            </div>

            {/* Output Resolution */}
            <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-2.5 space-y-1.5">
              <p className="text-[11px] font-semibold text-slate-600">
                {isEn ? 'Resolution Size' : 'កម្រិតទំហំរូប (px)'}
              </p>
              <div className="grid grid-cols-3 gap-1">
                {[
                  { px: 480 as const, labelEn: 'Compact', labelKm: 'តូច 480' },
                  { px: 640 as const, labelEn: 'Standard', labelKm: 'មធ្យម 640' },
                  { px: 900 as const, labelEn: 'HD 900', labelKm: 'ច្បាស់ 900' },
                ].map((opt) => (
                  <button
                    key={opt.px}
                    type="button"
                    onClick={() => setSizePreset(opt.px)}
                    className={`min-h-[36px] px-1.5 rounded-lg border text-[11px] font-semibold font-mono-num transition ${
                      sizePreset === opt.px
                        ? 'border-[#0D4A3E] bg-[#0D4A3E] text-white'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {isEn ? opt.labelEn : opt.labelKm}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Background Color for Fit/Zoomed-Out Padding */}
          <div className="flex items-center justify-between gap-2 bg-slate-50 border border-slate-200/80 rounded-xl px-3 py-2">
            <span className="text-[11px] font-semibold text-slate-600">
              {isEn ? 'Padding Background' : 'ពណ៌ផ្ទៃខាងក្រោយ'}
            </span>
            <div className="flex items-center gap-1.5">
              {BG_CHOICES.map((bg) => (
                <button
                  key={bg.value}
                  type="button"
                  onClick={() => setBgColor(bg.value)}
                  className={`min-h-[32px] px-2.5 rounded-lg border text-[11px] font-semibold flex items-center gap-1.5 transition ${
                    bgColor === bg.value
                      ? 'border-[#0D4A3E] ring-1 ring-[#0D4A3E] bg-white text-slate-900'
                      : 'border-slate-200 bg-white/80 text-slate-600'
                  }`}
                >
                  <span className={`w-3.5 h-3.5 rounded-full border ${bg.swatchClass}`} />
                  <span>{isEn ? bg.labelEn : bg.labelKm}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-4 py-3 border-t border-slate-100 bg-slate-50 flex items-center gap-2 shrink-0 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <button
            type="button"
            onClick={onCancel}
            className="min-h-[44px] px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-700"
          >
            {isEn ? 'Cancel' : 'បោះបង់'}
          </button>
          <button
            type="button"
            disabled={!imgLoaded || loadFailed || saving}
            onClick={handleSave}
            className="flex-1 min-h-[44px] px-4 rounded-xl bg-[#0D4A3E] hover:bg-[#09362D] text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 disabled:opacity-50"
          >
            <Check className="w-4 h-4 shrink-0" />
            <span>{isEn ? 'Use Resized Image' : 'ប្រើរូបភាពនេះ'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
