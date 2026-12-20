import React, { useState, useRef, useEffect } from 'react';
import { useWorkshop } from '../context/WorkshopContext';
import { RepairOrder, TransmissionType } from '../types';
import { decodeVinFromNHTSA, extractVinCandidate, isValidVIN, DecodedVehicleInfo } from '../utils/vinDecoder';
import { 
  Camera, X, Flashlight, RefreshCw, CheckCircle2, AlertCircle, Sparkles, 
  Upload, Scan, Car, User, Phone, ShieldCheck, Search, ArrowRight, FileText
} from 'lucide-react';

export interface ScannedVehicleResult {
  chassisNumber: string;
  carMake: string;
  carModel: string;
  carYear: number;
  transmissionType: TransmissionType;
  plateNumber?: string;
  ownerName?: string;
  ownerPhone?: string;
  ownerIdNumber?: string;
  previousOrderCount?: number;
  matchedOrder?: RepairOrder;
}

interface VinScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onApply: (data: ScannedVehicleResult) => void;
}

export const VinScannerModal: React.FC<VinScannerModalProps> = ({
  isOpen,
  onClose,
  onApply
}) => {
  const { repairOrders } = useWorkshop();

  const [activeTab, setActiveTab] = useState<'camera' | 'upload' | 'manual'>('camera');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [torchOn, setTorchOn] = useState(false);
  const [scanning, setScanning] = useState(false);

  const [scannedVin, setScannedVin] = useState<string>('');
  const [manualInput, setManualInput] = useState<string>('');
  const [decodedInfo, setDecodedInfo] = useState<DecodedVehicleInfo | null>(null);
  const [matchedOrder, setMatchedOrder] = useState<RepairOrder | null>(null);
  const [matchedOrdersCount, setMatchedOrdersCount] = useState<number>(0);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const scanIntervalRef = useRef<any>(null);

  // Initialize camera when modal opens in 'camera' tab
  useEffect(() => {
    if (isOpen && activeTab === 'camera') {
      startCamera();
    } else {
      stopCamera();
    }

    return () => {
      stopCamera();
    };
  }, [isOpen, activeTab, facingMode]);

  const startCamera = async () => {
    setCameraError(null);
    stopCamera();

    try {
      const constraints: MediaStreamConstraints = {
        video: {
          facingMode: { ideal: facingMode },
          width: { ideal: 1280 },
          height: { ideal: 720 }
        }
      };

      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }

      // Try setting up continuous barcode scanner if BarcodeDetector API exists
      setupNativeBarcodeDetector();
    } catch (err: any) {
      console.warn("Camera start error:", err);
      setCameraError("تعذر الوصول لكاميرا الجهاز. يرجى التأكد من سماح المتصفح بإذن الكاميرا أو تجربة رفع صورة من المعرض.");
    }
  };

  const stopCamera = () => {
    if (scanIntervalRef.current) {
      clearInterval(scanIntervalRef.current);
      scanIntervalRef.current = null;
    }

    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }

    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  };

  const toggleCameraFacing = () => {
    setFacingMode(prev => (prev === 'environment' ? 'user' : 'environment'));
  };

  const toggleTorch = async () => {
    if (!streamRef.current) return;
    const videoTrack = streamRef.current.getVideoTracks()[0];
    if (videoTrack) {
      try {
        const capabilities: any = videoTrack.getCapabilities ? videoTrack.getCapabilities() : {};
        if (capabilities.torch) {
          const newTorchState = !torchOn;
          await (videoTrack as any).applyConstraints({
            advanced: [{ torch: newTorchState }]
          });
          setTorchOn(newTorchState);
        } else {
          setStatusMessage('الكشاف (Flashlight) غير مدعوم على هذه الكاميرا.');
        }
      } catch (e) {
        console.warn('Torch toggle failed:', e);
      }
    }
  };

  // Setup Browser Native BarcodeDetector if available
  const setupNativeBarcodeDetector = () => {
    if ('BarcodeDetector' in window) {
      try {
        const barcodeDetector = new (window as any).BarcodeDetector({
          formats: ['code_128', 'code_39', 'qr_code', 'data_matrix', 'pdf417', 'ean_13']
        });

        scanIntervalRef.current = setInterval(async () => {
          if (videoRef.current && videoRef.current.readyState === 4) {
            try {
              const barcodes = await barcodeDetector.detect(videoRef.current);
              if (barcodes && barcodes.length > 0) {
                for (const barcode of barcodes) {
                  const rawValue = barcode.rawValue;
                  const candidate = extractVinCandidate(rawValue);
                  if (candidate) {
                    processDetectedVin(candidate);
                    break;
                  }
                }
              }
            } catch {
              // Ignore frame errors
            }
          }
        }, 600);
      } catch (e) {
        console.warn('BarcodeDetector setup warning:', e);
      }
    }
  };

  // Process detected or entered VIN
  const processDetectedVin = async (vinCandidate: string) => {
    const cleanVin = vinCandidate.trim().toUpperCase();
    if (!cleanVin) return;

    setScannedVin(cleanVin);
    setScanning(true);
    setStatusMessage('جاري تحليل رقم الشاسيه واستدعاء بيانات السيارة والعميل...');

    // 1. Search in existing workshop repair orders first
    const existingMatches = repairOrders.filter(order => 
      (order.chassisNumber && order.chassisNumber.trim().toUpperCase() === cleanVin) ||
      (order.plateNumber && order.plateNumber.trim().toUpperCase() === cleanVin)
    );

    setMatchedOrdersCount(existingMatches.length);
    if (existingMatches.length > 0) {
      setMatchedOrder(existingMatches[0]);
    } else {
      setMatchedOrder(null);
    }

    // 2. Decode locally (100% offline WMI & model year lookup)
    const decoded = await decodeVinFromNHTSA(cleanVin);
    if (decoded) {
      setDecodedInfo({
        ...decoded,
        carMake: decoded.carMake === 'غير محدد' && existingMatches[0]?.carMake ? existingMatches[0].carMake : decoded.carMake,
        carModel: decoded.carModel || existingMatches[0]?.carModel || '',
        carYear: existingMatches[0]?.carYear || decoded.carYear,
        transmissionType: existingMatches[0]?.transmissionType || decoded.transmissionType || 'automatic'
      });
    } else {
      setDecodedInfo({
        vin: cleanVin,
        carMake: existingMatches[0]?.carMake || 'تويوتا',
        carModel: existingMatches[0]?.carModel || '',
        carYear: existingMatches[0]?.carYear || new Date().getFullYear(),
        transmissionType: existingMatches[0]?.transmissionType || 'automatic',
        source: 'local_regex'
      });
    }

    setScanning(false);
    setStatusMessage('تم تحليل رقم الشاسيه محلياً بنجاح!');
  };

  // Detect barcode locally from an image element/canvas using native BarcodeDetector
  const detectBarcodeOffline = async (source: ImageBitmapSource): Promise<string | null> => {
    if (!('BarcodeDetector' in window)) return null;
    try {
      const detector = new (window as any).BarcodeDetector({
        formats: ['code_128', 'code_39', 'qr_code', 'data_matrix', 'pdf417', 'ean_13']
      });
      const barcodes = await detector.detect(source);
      if (Array.isArray(barcodes)) {
        for (const barcode of barcodes) {
          const candidate = extractVinCandidate(barcode.rawValue || '');
          if (candidate) return candidate;
        }
      }
    } catch {
      // Native detector unavailable or could not decode this frame
    }
    return null;
  };

  // Capture frame from live video camera & perform offline barcode scan
  const captureAndScanOffline = async () => {
    if (!videoRef.current) return;

    setScanning(true);
    setStatusMessage('جاري فحص اللقطة محلياً للبحث عن باركود الشاسيه...');

    const canvas = canvasRef.current || document.createElement('canvas');
    canvas.width = videoRef.current.videoWidth || 640;
    canvas.height = videoRef.current.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
      const foundVin = await detectBarcodeOffline(canvas);
      if (foundVin) {
        await processDetectedVin(foundVin);
        return;
      }
    }

    setScanning(false);
    setStatusMessage('الوضع المحلي (Offline): لم يتم رصد باركود واضح في اللقطة. قرّب الكاميرا من الباركود أو انتقل لتبويب «إدخال الشاسيه يدوياً».');
  };

  // File Upload scanner (offline native barcode detection + filename fallback)
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setScanning(true);
    setStatusMessage('جاري فحص الصورة محلياً بدون إنترنت...');

    const reader = new FileReader();
    reader.onload = async (evt) => {
      const dataUrl = String(evt.target?.result || '');
      try {
        const img = new Image();
        await new Promise<void>((resolve, reject) => {
          img.onload = () => resolve();
          img.onerror = () => reject(new Error('invalid image'));
          img.src = dataUrl;
        });

        const foundVin = await detectBarcodeOffline(img);
        if (foundVin) {
          await processDetectedVin(foundVin);
          return;
        }
      } catch {
        // Fallback to manual message below
      }

      const fileNameCandidate = extractVinCandidate(file.name);
      if (fileNameCandidate) {
        await processDetectedVin(fileNameCandidate);
        return;
      }

      setScanning(false);
      setStatusMessage('الوضع المحلي (Offline): لم يُكتشف باركود واضح داخل الصورة. يرجى إدخال رقم الشاسيه يدوياً من تبويب «إدخال الشاسيه يدوياً».');
    };
    reader.readAsDataURL(file);
  };

  // Handle Manual Apply
  const handleApplyResult = () => {
    const vinToUse = scannedVin || manualInput.trim().toUpperCase();
    if (!vinToUse) {
      setStatusMessage('يرجى قراءة أو إدخال رقم الشاسيه (VIN) للسيارة أولاً.');
      return;
    }

    const finalMake = decodedInfo?.carMake || matchedOrder?.carMake || 'تويوتا';
    const finalModel = decodedInfo?.carModel || matchedOrder?.carModel || '';
    const finalYear = decodedInfo?.carYear || matchedOrder?.carYear || new Date().getFullYear();
    const finalTrans = decodedInfo?.transmissionType || matchedOrder?.transmissionType || 'automatic';

    onApply({
      chassisNumber: vinToUse,
      carMake: finalMake,
      carModel: finalModel,
      carYear: finalYear,
      transmissionType: finalTrans,
      plateNumber: matchedOrder?.plateNumber,
      ownerName: matchedOrder?.ownerName,
      ownerPhone: matchedOrder?.ownerPhone,
      ownerIdNumber: matchedOrder?.ownerIdNumber,
      previousOrderCount: matchedOrdersCount,
      matchedOrder: matchedOrder || undefined
    });

    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-3 sm:p-6 overflow-y-auto">
      <div className="bg-slate-900 text-white rounded-3xl shadow-2xl w-full max-w-2xl overflow-hidden border border-slate-800 flex flex-col max-h-[92vh]">
        
        {/* Header */}
        <div className="bg-slate-950 px-6 py-4 flex items-center justify-between border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/20 text-amber-400 flex items-center justify-center font-bold">
              <Scan className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-black text-white">ماسح رمز ورقم شاسيه السيارة (VIN Scanner)</h2>
              <p className="text-xs text-slate-400">قراءة باركود الشاسيه تلقائياً واستخراج مواصفات السيارة والعميل</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="w-9 h-9 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white flex items-center justify-center transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Selection Navigation */}
        <div className="flex border-b border-slate-800 bg-slate-950/60 p-1.5 shrink-0 gap-1">
          <button
            onClick={() => setActiveTab('camera')}
            className={`flex-1 py-2.5 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition ${
              activeTab === 'camera' 
                ? 'bg-amber-500 text-slate-950 shadow-md' 
                : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
            }`}
          >
            <Camera className="w-4 h-4" />
            <span>مسح بحساس الكاميرا</span>
          </button>
          <button
            onClick={() => setActiveTab('upload')}
            className={`flex-1 py-2.5 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition ${
              activeTab === 'upload' 
                ? 'bg-amber-500 text-slate-950 shadow-md' 
                : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
            }`}
          >
            <Upload className="w-4 h-4" />
            <span>رفع صورة الاستمارة</span>
          </button>
          <button
            onClick={() => setActiveTab('manual')}
            className={`flex-1 py-2.5 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition ${
              activeTab === 'manual' 
                ? 'bg-amber-500 text-slate-950 shadow-md' 
                : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
            }`}
          >
            <Search className="w-4 h-4" />
            <span>إدخال الشاسيه يدوياً</span>
          </button>
        </div>

        {/* Main Body */}
        <div className="p-5 overflow-y-auto space-y-5">

          {/* TAB 1: LIVE CAMERA */}
          {activeTab === 'camera' && (
            <div className="space-y-4">
              {cameraError ? (
                <div className="bg-red-500/10 border border-red-500/30 text-red-300 p-4 rounded-2xl text-xs font-bold flex items-center gap-3">
                  <AlertCircle className="w-5 h-5 shrink-0 text-red-400" />
                  <div>
                    <p>{cameraError}</p>
                    <button
                      onClick={startCamera}
                      className="mt-2 text-amber-400 underline font-black"
                    >
                      إعادة محاولة تشغيل الكاميرا
                    </button>
                  </div>
                </div>
              ) : (
                <div className="relative rounded-2xl overflow-hidden bg-black border border-slate-800 h-64 sm:h-72 flex items-center justify-center">
                  <video 
                    ref={videoRef} 
                    playsInline 
                    muted 
                    className="w-full h-full object-cover"
                  />
                  <canvas ref={canvasRef} className="hidden" />

                  {/* Scanning Target Box Overlay */}
                  <div className="absolute inset-0 pointer-events-none border-2 border-dashed border-amber-400/50 m-6 rounded-2xl flex flex-col items-center justify-between p-4 bg-slate-950/20 backdrop-blur-[1px]">
                    <div className="flex justify-between w-full">
                      <div className="w-4 h-4 border-t-2 border-r-2 border-amber-400"></div>
                      <div className="w-4 h-4 border-t-2 border-l-2 border-amber-400"></div>
                    </div>
                    
                    {/* Laser Scanner Line Animation */}
                    <div className="w-full h-0.5 bg-gradient-to-r from-amber-500 via-amber-300 to-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.8)] animate-pulse"></div>

                    <p className="text-[11px] font-bold text-amber-300 bg-slate-950/80 px-3 py-1 rounded-full border border-amber-500/30">
                      وجّه الكاميرا نحو باركود الشاسيه أو الاستمارة
                    </p>

                    <div className="flex justify-between w-full">
                      <div className="w-4 h-4 border-b-2 border-r-2 border-amber-400"></div>
                      <div className="w-4 h-4 border-b-2 border-l-2 border-amber-400"></div>
                    </div>
                  </div>

                  {/* Controls overlay buttons */}
                  <div className="absolute top-3 right-3 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={toggleCameraFacing}
                      className="p-2.5 rounded-xl bg-slate-900/80 text-white hover:bg-slate-800 backdrop-blur-xs border border-slate-700 transition"
                      title="تبديل الكاميرا (الأمامية/الخلفية)"
                    >
                      <RefreshCw className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={toggleTorch}
                      className={`p-2.5 rounded-xl backdrop-blur-xs border transition ${
                        torchOn ? 'bg-amber-500 text-slate-950 border-amber-400' : 'bg-slate-900/80 text-white border-slate-700'
                      }`}
                      title="تشغيل الكشاف"
                    >
                      <Flashlight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              {/* Action: Take Snapshot Offline Barcode Scan */}
              <button
                type="button"
                onClick={captureAndScanOffline}
                disabled={scanning}
                className="w-full py-3 rounded-2xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-xs transition flex items-center justify-center gap-2 shadow-lg shadow-amber-500/10 cursor-pointer"
              >
                <Scan className="w-4 h-4" />
                <span>{scanning ? 'جاري الفحص محلياً...' : 'التقاط صورة وفحص باركود الشاسيه محلياً'}</span>
              </button>
            </div>
          )}

          {/* TAB 2: UPLOAD IMAGE */}
          {activeTab === 'upload' && (
            <div className="border-2 border-dashed border-slate-800 rounded-2xl p-8 text-center bg-slate-950/40 space-y-4">
              <div className="w-14 h-14 bg-amber-500/20 text-amber-400 rounded-2xl flex items-center justify-center mx-auto">
                <Upload className="w-7 h-7" />
              </div>
              <div>
                <h3 className="font-bold text-sm text-white">قم برفع صورة استمارة السيارة أو الباركود</h3>
                <p className="text-xs text-slate-400 mt-1">يُدعم ملفات JPG, PNG حتى 10 ميجابايت</p>
              </div>
              <label className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-xs cursor-pointer transition">
                <Upload className="w-4 h-4" />
                <span>اختر صورة من الجهاز</span>
                <input type="file" accept="image/*" onChange={handleFileUpload} className="hidden" />
              </label>
            </div>
          )}

          {/* TAB 3: MANUAL INPUT */}
          {activeTab === 'manual' && (
            <div className="space-y-3">
              <label className="block text-xs font-bold text-slate-300">أدخل رقم الشاسيه (VIN) أو رقم اللوحة للبحث</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="مثال: 1HGCR2F83HA000000"
                  value={manualInput}
                  onChange={e => setManualInput(e.target.value)}
                  className="flex-1 p-3 bg-slate-950 border border-slate-800 rounded-xl font-bold text-sm text-amber-400 focus:border-amber-500 dir-ltr uppercase"
                />
                <button
                  type="button"
                  onClick={() => processDetectedVin(manualInput)}
                  className="px-5 py-3 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-xs transition"
                >
                  تحليل وفحص
                </button>
              </div>
            </div>
          )}

          {/* Status Alert Banner */}
          {statusMessage && (
            <div className="p-3 bg-amber-500/10 border border-amber-500/30 text-amber-300 rounded-xl text-xs font-bold flex items-center gap-2">
              <Sparkles className="w-4 h-4 shrink-0" />
              <span>{statusMessage}</span>
            </div>
          )}

          {/* DETECTED VEHICLE RESULTS CARD */}
          {(scannedVin || decodedInfo || matchedOrder) && (
            <div className="bg-slate-950 rounded-2xl p-4 border border-amber-500/40 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <div className="flex items-center gap-2 text-amber-400">
                  <Car className="w-5 h-5" />
                  <h3 className="font-black text-sm text-white">بيانات السيارة المستخرجة</h3>
                </div>
                {scannedVin && (
                  <span className="bg-slate-800 text-amber-400 text-xs font-mono font-bold px-3 py-1 rounded-lg border border-slate-700 dir-ltr">
                    {scannedVin}
                  </span>
                )}
              </div>

              {/* Specs Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="bg-slate-900 p-2.5 rounded-xl border border-slate-800">
                  <span className="text-slate-400 block text-[10px] font-medium">الشركة المصنعة</span>
                  <span className="font-bold text-white block mt-0.5">{decodedInfo?.carMake || matchedOrder?.carMake || 'تويوتا'}</span>
                </div>

                <div className="bg-slate-900 p-2.5 rounded-xl border border-slate-800">
                  <span className="text-slate-400 block text-[10px] font-medium">الموديل</span>
                  <span className="font-bold text-white block mt-0.5">{decodedInfo?.carModel || matchedOrder?.carModel || 'غير محدد'}</span>
                </div>

                <div className="bg-slate-900 p-2.5 rounded-xl border border-slate-800">
                  <span className="text-slate-400 block text-[10px] font-medium">سنة الصنع</span>
                  <span className="font-bold text-white block mt-0.5">{decodedInfo?.carYear || matchedOrder?.carYear || new Date().getFullYear()}</span>
                </div>

                <div className="bg-slate-900 p-2.5 rounded-xl border border-slate-800">
                  <span className="text-slate-400 block text-[10px] font-medium">نوع القير (الجير)</span>
                  <span className="font-bold text-amber-400 block mt-0.5">
                    {(decodedInfo?.transmissionType || matchedOrder?.transmissionType) === 'manual' ? 'عادي (مانوال)' : 'أوتوماتيك'}
                  </span>
                </div>
              </div>

              {/* Matched Workshop Order (If client previously registered) */}
              {matchedOrder && (
                <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-xl p-3 text-xs text-emerald-300 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-black flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                      عميل ورشة سابق مسجل بالنظام (إجمالي {matchedOrdersCount} زيارات)
                    </span>
                    <span className="bg-emerald-400/20 text-emerald-300 text-[10px] font-bold px-2 py-0.5 rounded-full">
                      سجل سابق متوفر
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-[11px] pt-1 border-t border-emerald-500/20">
                    <div><span className="text-emerald-400 font-semibold">اسم مالك السيارة:</span> {matchedOrder.ownerName}</div>
                    <div><span className="text-emerald-400 font-semibold">رقم الجوال:</span> {matchedOrder.ownerPhone}</div>
                    {matchedOrder.plateNumber && <div><span className="text-emerald-400 font-semibold">رقم اللوحة:</span> {matchedOrder.plateNumber}</div>}
                  </div>
                </div>
              )}

            </div>
          )}

        </div>

        {/* Modal Footer Actions */}
        <div className="bg-slate-950 px-6 py-4 flex items-center justify-between border-t border-slate-800 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl border border-slate-700 text-slate-300 hover:bg-slate-800 font-bold text-xs transition"
          >
            إلغاء
          </button>

          <button
            type="button"
            onClick={handleApplyResult}
            disabled={!scannedVin && !manualInput && !decodedInfo}
            className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 font-black text-xs transition shadow-lg shadow-amber-500/20 flex items-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>اعتماد وتعبئة بيانات كرت الصيانة</span>
          </button>
        </div>

      </div>
    </div>
  );
};
