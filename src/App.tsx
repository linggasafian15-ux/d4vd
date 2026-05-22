/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { GoogleGenAI } from "@google/genai";
import { 
  Check, 
  Download, 
  Image as ImageIcon, 
  Info, 
  Loader2, 
  Palette, 
  RefreshCw, 
  Upload, 
  Zap,
  ChevronRight,
  X,
  RotateCcw,
  Eraser,
  Brush
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import React, { useCallback, useState, useRef, ChangeEvent } from "react";

// Types
type ProcessingStatus = 'idle' | 'uploading' | 'processing' | 'completed' | 'error';

interface RecolorState {
  sourceImage: string | null;
  colorSample: string | null;
  patternSample: string | null;
  customBackground: string | null;
  targetHex: string;
  targetPose: string;
  resultImage: string | null;
  maskImage: string | null;
  status: ProcessingStatus;
  errorMessage: string | null;
  removeWatermark: boolean;
  onlyRemoveWatermark: boolean;
  changeBackground: boolean;
  highResolution: boolean;
  patternFidelity: boolean;
  targetBackground: string;
  savedPalette: string[];
}

const BACKGROUNDS = [
  { id: 'studio', name: 'Studio', desc: 'Minimalist clean studio background', image: 'https://images.unsplash.com/photo-1542037104857-6bc251f27170?q=80&w=500&auto=format&fit=crop' },
  { id: 'nature', name: 'Nature', desc: 'Serene outdoor garden context', image: 'https://images.unsplash.com/photo-1585320806297-9794b3e4eeae?q=80&w=500&auto=format&fit=crop' },
  { id: 'urban', name: 'Urban', desc: 'Modern city street environment', image: 'https://images.unsplash.com/photo-1470770841072-f978cf4d019e?q=80&w=500&auto=format&fit=crop' },
  { id: 'luxury', name: 'Luxury', desc: 'High-end interior setting', image: 'https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?q=80&w=500&auto=format&fit=crop' },
  { id: 'abstract', name: 'Abstract', desc: 'Artistic textured background', image: 'https://images.unsplash.com/photo-1541701494587-cb58502866ab?q=80&w=500&auto=format&fit=crop' },
  { id: 'beach', name: 'Tropical Beach', desc: 'Sunny beach with palms and ocean', image: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?q=80&w=500&auto=format&fit=crop' },
  { id: 'desert', name: 'Desert Oasis', desc: 'Warm sand dunes under clear sky', image: 'https://images.unsplash.com/photo-1473580044384-7ba9967e16a0?q=80&w=500&auto=format&fit=crop' },
  { id: 'mountains', name: 'Alpine Mountains', desc: 'Snowy peaks and fresh air', image: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?q=80&w=500&auto=format&fit=crop' },
  { id: 'office', name: 'Modern Office', desc: 'Sleek corporate environment', image: 'https://images.unsplash.com/photo-1497215728101-856f4ea42174?q=80&w=500&auto=format&fit=crop' },
  { id: 'neon', name: 'Neon Night', desc: 'Cyberpunk inspired urban night', image: 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?q=80&w=500&auto=format&fit=crop' },
  { id: 'custom', name: 'Custom', desc: 'Background pilihan kamu', image: '' },
];

const POSES = [
  { id: 'original', name: 'Original', desc: 'Preservasi pose asli 100%' },
  { id: 'fashion', name: 'Editorial', desc: 'Pose majalah fashion premium' },
  { id: 'walk', name: 'Dynamic', desc: 'Pose berjalan (catwalk effect)' },
  { id: 'lifestyle', name: 'Candid', desc: 'Pose natural gaya hidup' },
  { id: 'sitting', name: 'Sitting', desc: 'Pose duduk elegan' },
  { id: 'jumping', name: 'Jumping', desc: 'Pose melompat penuh energi' },
  { id: 'posing', name: 'Posing', desc: 'Pose percaya diri di depan kamera' },
];

const FABRIC_PALETTES = {
  basic: {
    label: 'Warna Dasar (Solid)',
    colors: [
      { name: 'Hitam Pekat', hex: '#000000' },
      { name: 'Putih Bersih', hex: '#FFFFFF' },
      { name: 'Merah Cabai', hex: '#E60000' },
      { name: 'Biru Elektrik', hex: '#0047AB' },
      { name: 'Kuning Kunyit', hex: '#FFC300' },
      { name: 'Hijau Daun', hex: '#228B22' },
      { name: 'Abu-abu', hex: '#808080' },
      { name: 'Cokelat Tua', hex: '#4B2C20' },
    ]
  },
  satin_velvet: {
    label: 'Koleksi Satin & Velvet Premium',
    colors: [
      { name: 'Hitam', hex: '#1C1C1E' },
      { name: 'Putih', hex: '#F8F9FA' },
      { name: 'Maroon', hex: '#520f28' },
      { name: 'Navy', hex: '#202B4F' },
      { name: 'Emerald Blue', hex: '#005D6E' },
      { name: 'Hijau Botol', hex: '#004030' },
      { name: 'Lillac', hex: '#9B7FA8' },
      { name: 'Sage', hex: '#99bba1' },
      { name: 'Salem', hex: '#F69288' },
      { name: 'Silver', hex: '#C0C2C5' },
      { name: 'Army', hex: '#4B5138' },
      { name: 'Coksu', hex: '#B89D86' },
      { name: 'Nude', hex: '#D9C5B2' },
      { name: 'Gold', hex: '#f1b86f' },
      { name: 'Ice Blue', hex: '#A4C5E5' },
      { name: 'Bata', hex: '#A55B53' },
      { name: 'Denim A', hex: '#617182' },
      { name: 'Denim B', hex: '#526270' },
      { name: 'Dusty', hex: '#B69195' },
      { name: 'Pink', hex: '#DB6196' },
      { name: 'Burgundy', hex: '#66095c' },
      { name: 'Mahogany', hex: '#614139' },
    ]
  }
};

// Mask Editor Component
interface MaskEditorProps {
  imageUrl: string;
  initialMask: string | null;
  onClose: () => void;
  onSave: (mask: string) => void;
}

function MaskEditor({ imageUrl, initialMask, onClose, onSave }: MaskEditorProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [mode, setMode] = useState<'brush' | 'eraser'>('brush');
  const [brushSize, setBrushSize] = useState(30);

  React.useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      // Fit image to canvas maintaining aspect ratio
      const maxWidth = window.innerWidth * 0.8;
      const maxHeight = window.innerHeight * 0.7;
      let width = img.width;
      let height = img.height;

      if (width > maxWidth) {
        height = (maxWidth / width) * height;
        width = maxWidth;
      }
      if (height > maxHeight) {
        width = (maxHeight / height) * width;
        height = maxHeight;
      }

      canvas.width = width;
      canvas.height = height;
      
      // Fill black background (unselected)
      ctx.fillStyle = 'black';
      ctx.fillRect(0, 0, width, height);

      if (initialMask) {
        const maskImg = new Image();
        maskImg.onload = () => {
          ctx.drawImage(maskImg, 0, 0, width, height);
        };
        maskImg.src = initialMask;
      }
    };
    img.src = imageUrl;
  }, [imageUrl, initialMask]);

  const startDrawing = (e: React.MouseEvent | React.TouchEvent) => {
    setIsDrawing(true);
    draw(e);
  };

  const stopDrawing = () => {
    setIsDrawing(false);
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      ctx?.beginPath(); // reset path
    }
  };

  const draw = (e: any) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX || e.touches?.[0].clientX) - rect.left;
    const y = (e.clientY || e.touches?.[0].clientY) - rect.top;

    ctx.lineWidth = brushSize;
    ctx.lineCap = 'round';
    ctx.strokeStyle = mode === 'brush' ? 'white' : 'black';

    ctx.lineTo(x, y);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x, y);
  };

  const handleSave = () => {
    const canvas = canvasRef.current;
    if (canvas) {
      onSave(canvas.toDataURL('image/png'));
    }
  };

  const handleClear = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (canvas && ctx) {
      ctx.fillStyle = 'black';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[100] bg-black/90 flex flex-col items-center justify-center p-4 backdrop-blur-md"
    >
      <div className="bg-white rounded-lg overflow-hidden shadow-2xl flex flex-col border border-border-theme w-full max-w-4xl max-h-[90vh]">
        <div className="p-4 border-b border-[#EEEEEE] flex items-center justify-between bg-white">
          <div className="flex flex-col">
            <span className="text-xs font-black uppercase tracking-widest text-[#111111]">Masking Editor</span>
            <span className="text-[9px] font-bold text-text-muted uppercase tracking-tighter">Warnai area pakaian yang ingin diubah (putih=ubah, hitam=tetap)</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex bg-gray-100 rounded-md p-1">
              <button 
                onClick={() => setMode('brush')}
                className={`p-2 rounded transition-all ${mode === 'brush' ? 'bg-white shadow-sm text-accent-theme' : 'text-text-muted hover:text-[#111111]'}`}
              >
                <Brush className="w-4 h-4" />
              </button>
              <button 
                onClick={() => setMode('eraser')}
                className={`p-2 rounded transition-all ${mode === 'eraser' ? 'bg-white shadow-sm text-accent-theme' : 'text-text-muted hover:text-[#111111]'}`}
              >
                <Eraser className="w-4 h-4" />
              </button>
            </div>
            <div className="h-4 w-[1px] bg-[#EEEEEE] mx-2" />
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold text-text-muted uppercase">Size</span>
              <input 
                type="range" 
                min="5" 
                max="100" 
                value={brushSize} 
                onChange={(e) => setBrushSize(parseInt(e.target.value))}
                className="w-24 accent-accent-theme"
              />
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-full transition-colors"
          >
            <X className="w-5 h-5 text-text-muted" />
          </button>
        </div>

        <div className="flex-1 overflow-auto bg-[#1a1a1a] flex items-center justify-center p-12 relative cursor-crosshair">
          <div className="relative shadow-2xl ring-1 ring-white/10">
            {/* Reference image behind canvas */}
            <img 
              src={imageUrl} 
              className="absolute inset-0 w-full h-full object-contain pointer-events-none opacity-30" 
              alt="Ref"
            />
            <canvas 
              ref={canvasRef}
              onMouseDown={startDrawing}
              onMouseUp={stopDrawing}
              onMouseMove={draw}
              onMouseLeave={stopDrawing}
              onTouchStart={startDrawing}
              onTouchEnd={stopDrawing}
              onTouchMove={draw}
              className="relative z-10 opacity-70 mix-blend-screen"
              style={{ touchAction: 'none' }}
            />
          </div>
          
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-4">
            <button 
              onClick={handleClear}
              className="px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-md flex items-center gap-2 text-[10px] font-black uppercase tracking-widest backdrop-blur-sm transition-all"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Clear Mask
            </button>
            <button 
              onClick={handleSave}
              className="px-8 py-2 bg-accent-theme hover:bg-accent-theme/90 text-white rounded-md flex items-center gap-2 text-[10px] font-black uppercase tracking-widest shadow-xl shadow-accent-theme/20 transition-all"
            >
              <Check className="w-3.5 h-3.5 stroke-[4]" />
              Save Masking
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

export default function App() {
  const [state, setState] = useState<RecolorState>({
    sourceImage: null,
    colorSample: null,
    patternSample: null,
    customBackground: null,
    targetHex: "#1C1C1E", 
    targetPose: "original",
    resultImage: null,
    maskImage: null,
    status: 'idle',
    errorMessage: null,
    removeWatermark: false,
    onlyRemoveWatermark: false,
    changeBackground: false,
    highResolution: false,
    patternFidelity: false,
    targetBackground: "studio",
    savedPalette: JSON.parse(localStorage.getItem('recollor_palette') || '[]'),
  });

  const [processingProgress, setProcessingProgress] = useState(0);
  const [activeStepIndex, setActiveStepIndex] = useState(0);
  const [showMaskEditor, setShowMaskEditor] = useState(false);

  const processingSteps = [
    { label: "Menganalisis Geometri Serat", detail: "Mendeteksi tekstur material..." },
    { label: "Isolasi Objek Cerdas", detail: "Memisahkan pakaian dari latar belakang..." },
    { label: "Pemetaan Ruang Warna", detail: "Menyesuaikan gamut warna target..." },
    { label: "Sintesis Tekstur AI", detail: "Mempertahankan detail jahitan & kancing..." },
    { label: "Finalisasi Rendering HD", detail: "Menyempurnakan bayangan & pencahayaan..." },
  ];

  React.useEffect(() => {
    let interval: NodeJS.Timeout;
    if (state.status === 'processing') {
      setProcessingProgress(0);
      setActiveStepIndex(0);
      
      interval = setInterval(() => {
        setProcessingProgress(prev => {
          const next = prev + Math.random() * 2;
          if (next >= 100) return 99;
          
          // Update active step based on progress
          const stepIndex = Math.floor((next / 100) * processingSteps.length);
          if (stepIndex !== activeStepIndex && stepIndex < processingSteps.length) {
            setActiveStepIndex(stepIndex);
          }
          
          return next;
        });
      }, 150);
    } else {
      setProcessingProgress(0);
      setActiveStepIndex(0);
    }
    return () => clearInterval(interval);
  }, [state.status]);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const colorInputRef = useRef<HTMLInputElement>(null);
  const patternInputRef = useRef<HTMLInputElement>(null);
  const hexInputRef = useRef<HTMLInputElement>(null);
  const customBgInputRef = useRef<HTMLInputElement>(null);

  const saveToPalette = (hex: string) => {
    setState(prev => {
      if (prev.savedPalette.includes(hex)) return prev;
      const newPalette = [...prev.savedPalette, hex].slice(-24); // Keep last 24
      localStorage.setItem('recollor_palette', JSON.stringify(newPalette));
      return { ...prev, savedPalette: newPalette };
    });
  };

  const removeFromPalette = (hex: string) => {
    setState(prev => {
      const newPalette = prev.savedPalette.filter(c => c !== hex);
      localStorage.setItem('recollor_palette', JSON.stringify(newPalette));
      return { ...prev, savedPalette: newPalette };
    });
  };

  const handleSourceUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (loadEvent) => {
        setState(prev => ({ 
          ...prev, 
          sourceImage: loadEvent.target?.result as string,
          resultImage: null,
          status: 'idle' 
        }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleColorSampleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (loadEvent) => {
        setState(prev => ({ ...prev, colorSample: loadEvent.target?.result as string }));
      };
      reader.readAsDataURL(file);
    }
  };
  
  const handlePatternSampleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (loadEvent) => {
        setState(prev => ({ ...prev, patternSample: loadEvent.target?.result as string }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleCustomBackgroundUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (loadEvent) => {
        setState(prev => ({ 
          ...prev, 
          customBackground: loadEvent.target?.result as string,
          targetBackground: 'custom'
        }));
      };
      reader.readAsDataURL(file);
    }
  };

  const processRecoloring = useCallback(async () => {
    if (!state.sourceImage) return;

    setState(prev => ({ ...prev, status: 'processing', errorMessage: null }));

    try {
      if (!process.env.GEMINI_API_KEY) {
        throw new Error("API Key tidak ditemukan. Pastikan environment variable GEMINI_API_KEY telah diatur.");
      }
      
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      
      // Extract base64 and mime type
      const sourceMatches = state.sourceImage.match(/^data:(image\/[a-zA-Z+]+);base64,(.+)$/);
      if (!sourceMatches) throw new Error("Format gambar utama tidak didukung. Gunakan file JPG atau PNG.");
      
      const sourceMime = sourceMatches[1];
      const sourceBase64 = sourceMatches[2];

      // Basic size check (roughly)
      if (sourceBase64.length > 5 * 1024 * 1024 * 1.33) { // ~5MB limit heuristic
        throw new Error("Ukuran foto terlalu besar. Gunakan foto di bawah 5MB untuk performa optimal.");
      }
      
      const contents: any[] = [
        {
          inlineData: {
            data: sourceBase64,
            mimeType: sourceMime,
          },
        }
      ];

      let nextImageIndex = 2;
      const imageDescriptions: string[] = ["GAMBAR 1: Foto pakaian utama."];
      let colorInstruction = `Ubah warna pakaian menjadi ${state.targetHex}.`;
      let patternInstruction = "Pertahankan tekstur asli jika tidak ada sampel motif.";
      
      if (state.maskImage) {
        const maskMatches = state.maskImage.match(/^data:(image\/[a-zA-Z+]+);base64,(.+)$/);
        if (maskMatches) {
          contents.push({
            inlineData: {
              data: maskMatches[2],
              mimeType: maskMatches[1],
            },
          });
          imageDescriptions.push(`GAMBAR ${nextImageIndex}: Masking area (putih adalah area yang ingin diubah, hitam adalah area yang ingin dipertahankan).`);
          nextImageIndex++;
        }
      }

      if (state.onlyRemoveWatermark) {
        colorInstruction = "Pertahankan warna asli pakaian di GAMBAR 1 tanpa perubahan.";
        patternInstruction = "Pertahankan motif/pola asli pakaian di GAMBAR 1 tanpa perubahan.";
      } else {
        if (state.colorSample) {
          const sampleMatches = state.colorSample.match(/^data:(image\/[a-zA-Z+]+);base64,(.+)$/);
          if (sampleMatches) {
            contents.push({
              inlineData: {
                data: sampleMatches[2],
                mimeType: sampleMatches[1],
              },
            });
            const indexWord = nextImageIndex === 2 ? "kedua" : "ketiga";
            imageDescriptions.push(`GAMBAR ${nextImageIndex}: Sampel warna referensi.`);
            colorInstruction = `Ubah warna pakaian di GAMBAR 1 agar identik dengan nada warna pada GAMBAR ${nextImageIndex} (${indexWord}/sampel).`;
            nextImageIndex++;
          }
        }

        if (state.patternSample) {
          const patternMatches = state.patternSample.match(/^data:(image\/[a-zA-Z+]+);base64,(.+)$/);
          if (patternMatches) {
            contents.push({
              inlineData: {
                data: patternMatches[2],
                mimeType: patternMatches[1],
              },
            });
            const indexWord = nextImageIndex === 2 ? "kedua" : (nextImageIndex === 3 ? "ketiga" : "keempat");
            imageDescriptions.push(`GAMBAR ${nextImageIndex}: Sampel motif/pola referensi.`);
            patternInstruction = `Ubah pakaian di GAMBAR 1 yang polos menjadi bermotif dengan mengambil pola dari GAMBAR ${nextImageIndex} (${indexWord}). Terapkan motif secara alami mengikuti lekukan kain.`;
            nextImageIndex++;
          }
        }
      }

      const poseDesc = POSES.find(p => p.id === state.targetPose)?.desc;
      const poseInstruction = state.targetPose === 'original' 
        ? 'Pertahankan pose asli GAMBAR 1.' 
        : `Ubah pose model menjadi ${poseDesc}.`;

      let backgroundInstruction = "";
      if (state.changeBackground) {
        if (state.targetBackground === 'custom' && state.customBackground) {
          const bgMatches = state.customBackground.match(/^data:(image\/[a-zA-Z+]+);base64,(.+)$/);
          if (bgMatches) {
            contents.push({
              inlineData: {
                data: bgMatches[2],
                mimeType: bgMatches[1],
              },
            });
            imageDescriptions.push(`GAMBAR ${nextImageIndex}: Latar belakang baru.`);
            backgroundInstruction = `Pindahkan model ke environment GAMBAR ${nextImageIndex}.`;
            nextImageIndex++;
          } else {
            const bgDesc = BACKGROUNDS.find(b => b.id === state.targetBackground)?.desc;
            backgroundInstruction = `Ubah latar belakang menjadi ${bgDesc}.`;
          }
        } else {
          const bgDesc = BACKGROUNDS.find(b => b.id === state.targetBackground)?.desc;
          backgroundInstruction = `Ubah latar belakang menjadi ${bgDesc}. Selesaikan integrasi pencahayaan secara halus.`;
        }
      } else {
        backgroundInstruction = "Pertahankan latar belakang asli GAMBAR 1.";
      }

      const watermarkInstruction = state.removeWatermark 
        ? "Bersihkan watermark atau logo pada foto asli."
        : "";

      const integrityInstruction = state.patternFidelity 
        ? "Analisis micro-texture pada GAMBAR 1 secara mendalam. Pertahankan weave (anyaman serat), pola benang, ketebalan kain, dan tekstur material secara mikroskopis. Pastikan motif baru yang diterapkan mengikuti setiap lekukan serat kain dengan presisi tinggi."
        : "Pertahankan detail serat kain, jahitan, kancing, dan bayangan lipatan dari GAMBAR 1 agar tetap terlihat 100% fotorealistik meskipun warna/motif berubah.";

      const maskInfo = state.maskImage 
        ? "Gunakan GAMBAR MASKING sebagai panduan ketat: terapkan perubahan warna/motif HANYA pada area putih di masking tersebut. Area hitam tidak boleh berubah sedikitpun."
        : "";

      const prompt = `INSTRUKSI EDITOR FOTOREALISTIK:
      ${imageDescriptions.join('\n      ')}

      Tugas Anda:
      1. WARNA & MOTIF: ${colorInstruction} ${patternInstruction} ${maskInfo}
      2. POSE: ${poseInstruction}
      3. BACKGROUND: ${backgroundInstruction}
      4. INTEGRITAS: ${integrityInstruction}
      ${watermarkInstruction}
      
      OUTPUT: Hasilkan hanya foto hasil akhir tanpa teks.`;

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: {
          parts: [
            ...contents,
            { text: prompt }
          ]
        },
        config: {
          imageConfig: {
            aspectRatio: "1:1",
            imageSize: state.highResolution ? "1K" : undefined
          }
        }
      });

      let foundImage = false;
      let aiTextResponse = "";

      if (response.candidates?.[0]?.content?.parts) {
        for (const part of response.candidates[0].content.parts) {
          if (part.inlineData) {
            const imageUrl = `data:image/png;base64,${part.inlineData.data}`;
            setState(prev => ({ ...prev, resultImage: imageUrl, status: 'completed' }));
            foundImage = true;
            break;
          } else if (part.text) {
            aiTextResponse += part.text + " ";
          }
        }
      }

      if (!foundImage) {
        console.warn("AI responded with text instead of image:", aiTextResponse);
        const lowerRes = aiTextResponse.toLowerCase();
        
        if (lowerRes.includes("safety") || lowerRes.includes("violate") || lowerRes.includes("kebijakan")) {
          throw new Error("AI memblokir permintaan ini karena terdeteksi melanggar kebijakan keamanan atau konten sensitif.");
        }
        
        if (lowerRes.includes("cannot") || lowerRes.includes("unable") || lowerRes.includes("tidak dapat")) {
          throw new Error("AI kesulitan memahami instruksi pada foto ini. Pastikan subjek pakaian terlihat jelas dan tidak terlalu rumit.");
        }

        if (aiTextResponse.trim().length > 0) {
          throw new Error(`Respons AI: ${aiTextResponse.slice(0, 100)}... (AI tidak mengirimkan gambar)`);
        }

        throw new Error("AI tidak mengembalikan gambar. Hal ini mungkin terjadi karena resolusi terlalu rendah atau subjek tidak terdeteksi.");
      }

    } catch (error: any) {
      console.error("Recoloring failed:", error);
      let errorMessage = error.message || "Terjadi kesalahan sistem yang tidak diketahui.";
      
      // Categorize errors
      if (errorMessage.includes("429") || errorMessage.includes("RESOURCE_EXHAUSTED") || errorMessage.includes("quota")) {
        errorMessage = "Limit harian AI telah tercapai (Quota Exceeded). Silakan coba lagi besok atau dalam beberapa jam.";
      } else if (errorMessage.includes("401") || errorMessage.includes("403") || errorMessage.includes("API Key")) {
        errorMessage = "Masalah autentikasi: API Key tidak valid atau tidak memiliki izin akses.";
      } else if (errorMessage.includes("fetch") || errorMessage.includes("network") || errorMessage.includes("Internet")) {
        errorMessage = "Koneksi internet terputus. Pastikan jaringan Anda stabil dan coba lagi.";
      } else if (errorMessage.includes("timeout") || errorMessage.includes("deadline")) {
        errorMessage = "Waktu pemrosesan berakhir (Timeout). Server mungkin sedang sibuk, coba gunakan foto dengan ukuran lebih kecil.";
      }

      setState(prev => ({ 
        ...prev, 
        status: 'error', 
        errorMessage: errorMessage
      }));
    }
  }, [
    state.sourceImage, 
    state.colorSample, 
    state.patternSample,
    state.targetHex, 
    state.targetPose, 
    state.targetBackground, 
    state.changeBackground, 
    state.removeWatermark,
    state.onlyRemoveWatermark,
    state.highResolution,
    state.patternFidelity,
    state.customBackground,
    state.maskImage
  ]);

  const downloadResult = () => {
    if (!state.resultImage) return;
    const link = document.createElement('a');
    link.href = state.resultImage;
    link.download = `chameleon-closet-result.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const reset = () => {
    setState(prev => ({
      ...prev,
      sourceImage: null,
      colorSample: null,
      patternSample: null,
      customBackground: null,
      targetHex: "#1C1C1E",
      targetPose: "original",
      resultImage: null,
      maskImage: null,
      status: 'idle',
      errorMessage: null,
      removeWatermark: false,
      onlyRemoveWatermark: false,
      changeBackground: false,
      highResolution: false,
      patternFidelity: false,
      targetBackground: "studio",
    }));
  };

  return (
    <div className="min-h-screen bg-[#FDFDFD] text-text-main font-sans selection:bg-accent-theme/10">
      <div className="flex flex-col lg:flex-row min-h-screen">
        {/* Sidebar Concept (using the left column) */}
        <aside className="w-full lg:w-[400px] bg-white border-b lg:border-b-0 lg:border-r border-[#EEEEEE] flex flex-col z-10 shadow-[4px_0_24px_rgba(0,0,0,0.02)] lg:sticky lg:top-0 lg:h-screen">
          <div className="p-6 lg:p-8 flex flex-col h-full overflow-y-auto custom-scrollbar">
            <div className="flex items-center gap-4 mb-8 lg:mb-12">
            <div className="w-10 h-10 rounded-sm shadow-sm overflow-hidden border border-[#EEEEEE] bg-bg-primary">
              <img 
                src="/src/assets/images/regenerated_image_1779162928859.png" 
                className="w-full h-full object-cover" 
                alt="Logo"
                referrerPolicy="no-referrer"
              />
            </div>
            <div className="flex flex-col gap-1">
              <span className="font-black tracking-tighter text-2xl leading-none text-[#111111]">recollor</span>
              <div className="relative inline-block w-fit">
                <span 
                  className="font-bold text-[12px] uppercase tracking-[0.4em] text-white bg-[#191b1b] px-2 py-0.5 text-justify block"
                  style={{ fontFamily: 'Georgia', lineHeight: '10.5px' }}
                >
                  By D4VD
                </span>
              </div>
            </div>
          </div>

          <div className="space-y-10 flex-1">
            {/* Step 01: Source */}
            <div className="space-y-4">
              <h3 className="text-[12px] uppercase tracking-[1px] font-bold text-text-muted">Pilih Foto Utama</h3>
                <div 
                onClick={() => fileInputRef.current?.click()}
                className={`group relative aspect-video sm:aspect-square w-full rounded-[6px] border border-border-theme hover:border-accent-theme transition-all cursor-pointer overflow-hidden flex flex-col items-center justify-center bg-bg-primary ${state.sourceImage ? 'border-none' : ''}`}
              >
                {state.sourceImage ? (
                  <>
                    <img 
                      src={state.sourceImage} 
                      className="w-full h-full object-cover transition-all duration-300" 
                      alt="Source" 
                      referrerPolicy="no-referrer"
                    />
                    <div className="absolute inset-0 bg-accent-theme/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                      <RefreshCw className="text-white w-6 h-6" />
                    </div>
                  </>
                ) : (
                  <>
                    <Upload className="w-6 h-6 text-text-muted mb-2 group-hover:scale-110 transition-transform" />
                    <span className="text-[11px] font-bold uppercase text-text-muted">Unggah Foto</span>
                  </>
                )}
                <input 
                  type="file" 
                  ref={fileInputRef} 
                  onChange={handleSourceUpload} 
                  className="hidden" 
                  accept="image/*"
                />
              </div>

              {state.sourceImage && (
                <button
                  onClick={() => setShowMaskEditor(true)}
                  className={`w-full py-3 rounded-[6px] border border-dashed transition-all flex items-center justify-center gap-2 group ${state.maskImage ? 'border-accent-theme bg-accent-theme/5 text-accent-theme' : 'border-[#EEEEEE] bg-white text-text-muted hover:border-accent-theme/50'}`}
                >
                  <Palette className={`w-3.5 h-3.5 ${state.maskImage ? 'text-accent-theme' : 'text-text-muted'}`} />
                  <span className="text-[11px] font-black uppercase tracking-tight">
                    {state.maskImage ? 'Edit Masking' : 'Fine-tune Selection (Masking)'}
                  </span>
                </button>
              )}
            </div>

            {/* Step 02: Color Swatches & Picker */}
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h3 className="text-[10px] uppercase tracking-[0.2em] font-black text-text-muted/80">Tentukan Warna Baru</h3>
                <div className="flex gap-1.5">
                  <div className="flex items-center bg-white border border-[#EEEEEE] rounded-[4px] shadow-sm hover:border-accent-theme/50 focus-within:border-accent-theme transition-all overflow-hidden group">
                    <span className="pl-2 pr-1 text-[9px] font-black text-text-muted/40 font-mono">HEX</span>
                    <input 
                      type="text"
                      maxLength={7}
                      value={state.targetHex}
                      onChange={(e) => {
                        let val = e.target.value.toUpperCase();
                        if (!val.startsWith('#')) val = '#' + val;
                        val = val.slice(0, 7).replace(/[^#0-9A-F]/g, '#');
                        setState(prev => ({ ...prev, targetHex: val, colorSample: null }));
                      }}
                      className="w-16 py-1 text-[9px] font-black text-text-main font-mono outline-none uppercase placeholder:text-text-muted/30"
                      placeholder="#FFFFFF"
                    />
                    <button 
                      onClick={() => hexInputRef.current?.click()}
                      className="p-1 px-1.5 bg-gray-50/50 border-l border-[#EEEEEE] hover:bg-gray-100 transition-colors flex items-center justify-center"
                      title="Buka Panel Warna"
                    >
                      <div 
                        className="w-3 h-3 rounded-full ring-1 ring-black/5" 
                        style={{ backgroundColor: state.targetHex }} 
                      />
                    </button>
                  </div>
                  <input 
                    type="color" 
                    ref={hexInputRef} 
                    className="hidden" 
                    value={state.targetHex}
                    onChange={(e) => setState(prev => ({ ...prev, targetHex: e.target.value.toUpperCase(), colorSample: null }))}
                  />
                  <div className="flex items-center pl-1">
                    <Palette className="w-3.5 h-3.5 text-text-muted/40" />
                  </div>
                </div>
              </div>
              
              {/* Personal Palette */}
              {state.savedPalette.length > 0 && (
                <div className="space-y-2 animate-in fade-in slide-in-from-top-1 duration-500">
                  <div className="flex items-center justify-between">
                    <span className="text-[9px] font-bold text-text-muted uppercase tracking-tighter">Personal Palette</span>
                    <span className="text-[8px] text-text-muted/40 font-mono">{state.savedPalette.length}/24</span>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {state.savedPalette.map((color, i) => (
                      <div 
                        key={`saved-${color}-${i}`}
                        className="group relative"
                      >
                        <div 
                          onClick={() => setState(prev => ({ ...prev, targetHex: color, colorSample: null }))}
                          style={{ backgroundColor: color }}
                          className={`w-5 h-5 rounded-[4px] cursor-pointer transition-all hover:scale-110 border border-border-theme/20 shadow-sm ${state.targetHex === color && !state.colorSample ? 'ring-1 ring-accent-theme scale-110 z-10' : ''}`}
                        />
                        <button 
                          onClick={(e) => {
                            e.stopPropagation();
                            removeFromPalette(color);
                          }}
                          className="absolute -top-1.5 -right-1.5 bg-black text-white rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition-opacity z-20 scale-75"
                        >
                          <RefreshCw className="w-2 h-2" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Prominent Custom Sample Button */}
              <div className="relative">
                <div 
                  onClick={() => colorInputRef.current?.click()}
                  className={`group relative w-full p-4 rounded-sm border border-[#EEEEEE] cursor-pointer flex items-center gap-4 transition-all hover:border-accent-theme bg-[#FAFAFA] ${state.colorSample ? 'ring-1 ring-accent-theme/20 border-accent-theme/50 shadow-sm bg-white' : ''}`}
                >
                  {state.colorSample ? (
                    <div className="relative">
                      <img src={state.colorSample} className="w-12 h-12 rounded-sm object-cover shadow-sm border border-white" alt="Sample" referrerPolicy="no-referrer" />
                      <div className="absolute -top-1.5 -right-1.5 bg-accent-theme text-white rounded-full p-1 shadow-md">
                        <Check className="w-2.5 h-2.5 stroke-[4]" />
                      </div>
                    </div>
                  ) : (
                    <div className="w-12 h-12 rounded-sm bg-white flex items-center justify-center border border-[#EEEEEE] group-hover:scale-105 transition-transform shadow-inner">
                      <div className="w-6 h-6 rounded-full bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 opacity-80" />
                    </div>
                  )}
                  <div className="flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[11px] font-black uppercase tracking-tight text-[#111111]">
                        {state.colorSample ? 'Sampel Aktif' : 'Ambil Warna dari Foto'}
                      </span>
                      {!state.colorSample && <div className="w-1.5 h-1.5 rounded-full bg-accent-theme animate-pulse" />}
                    </div>
                    <p className="text-[9px] text-text-muted font-bold uppercase tracking-tighter opacity-60">Unggah foto kain/referensi</p>
                  </div>
                  <input type="file" ref={colorInputRef} onChange={handleColorSampleUpload} className="hidden" accept="image/*" />
                </div>

                {/* Add Current to Palette Action */}
                <button 
                  onClick={() => saveToPalette(state.targetHex)}
                  disabled={state.savedPalette.includes(state.targetHex)}
                  className="w-full mt-2 py-2 border border-dashed border-[#EEEEEE] rounded-[4px] text-[9px] font-bold uppercase tracking-widest text-text-muted hover:border-accent-theme hover:text-accent-theme transition-all flex items-center justify-center gap-2 group disabled:opacity-30 disabled:cursor-not-allowed"
                >
                  <Palette className="w-3 h-3 group-hover:rotate-12 transition-transform" />
                  {state.savedPalette.includes(state.targetHex) ? 'Color Saved' : 'Save current to palette'}
                </button>
                
                {state.colorSample && (
                  <button 
                    onClick={(e) => {
                      e.stopPropagation();
                      setState(prev => ({ ...prev, colorSample: null }));
                    }}
                    className="absolute -top-2 -right-2 bg-red-500 text-white p-1 rounded-full shadow-lg hover:bg-red-600 transition-colors z-20"
                    title="Hapus Sampel"
                  >
                    <RefreshCw className="w-3 h-3" />
                  </button>
                )}
              </div>

              {/* Pattern Sample Upload */}
              <div className="relative">
                <div 
                  onClick={() => patternInputRef.current?.click()}
                  className={`group relative w-full p-4 rounded-sm border border-[#EEEEEE] cursor-pointer flex items-center gap-4 transition-all hover:border-accent-theme bg-[#FAFAFA] ${state.patternSample ? 'ring-1 ring-accent-theme/20 border-accent-theme/50 shadow-sm bg-white' : ''}`}
                >
                  {state.patternSample ? (
                    <div className="relative">
                      <img src={state.patternSample} className="w-12 h-12 rounded-sm object-cover shadow-sm border border-white" alt="Pattern" referrerPolicy="no-referrer" />
                      <div className="absolute -top-1.5 -right-1.5 bg-accent-theme text-white rounded-full p-1 shadow-md">
                        <Check className="w-2.5 h-2.5 stroke-[4]" />
                      </div>
                    </div>
                  ) : (
                    <div className="w-12 h-12 rounded-sm bg-white flex items-center justify-center border border-[#EEEEEE] group-hover:scale-105 transition-transform shadow-inner">
                      <div className="w-6 h-6 border-2 border-dashed border-text-muted/20 rotate-45" />
                    </div>
                  )}
                  <div className="flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[11px] font-black uppercase tracking-tight text-[#111111]">
                        {state.patternSample ? 'Motif Aktif' : 'Ganti Motif Polos'}
                      </span>
                      {!state.patternSample && <div className="w-1.5 h-1.5 rounded-full bg-accent-theme animate-pulse" />}
                    </div>
                    <p className="text-[9px] text-text-muted font-bold uppercase tracking-tighter opacity-60">Unggah foto motif/pattern</p>
                  </div>
                  <input type="file" ref={patternInputRef} onChange={handlePatternSampleUpload} className="hidden" accept="image/*" />
                </div>
                
                {state.patternSample && (
                  <button 
                    onClick={(e) => {
                      e.stopPropagation();
                      setState(prev => ({ ...prev, patternSample: null }));
                    }}
                    className="absolute -top-2 -right-2 bg-red-500 text-white p-1 rounded-full shadow-lg hover:bg-red-600 transition-colors z-20"
                    title="Hapus Motif"
                  >
                    <RefreshCw className="w-3 h-3" />
                  </button>
                )}
              </div>

              <div className="space-y-3">
                {/* Pose Category */}
                <div className="space-y-2">
                  <h3 className="text-[11px] uppercase tracking-[1px] font-bold text-text-muted">Ganti Pose Model</h3>
                  <div className="grid grid-cols-2 gap-2">
                    {POSES.map(pose => (
                      <div 
                        key={pose.id}
                        onClick={() => setState(prev => ({ ...prev, targetPose: pose.id }))}
                        className={`p-2 rounded-[6px] border cursor-pointer transition-all flex flex-col gap-1 ${state.targetPose === pose.id ? 'border-accent-theme bg-accent-theme/5' : 'border-border-theme bg-white hover:border-accent-theme/50'}`}
                      >
                        <span className={`text-[10px] font-bold uppercase tracking-tight ${state.targetPose === pose.id ? 'text-accent-theme' : 'text-text-main'}`}>
                          {pose.name}
                        </span>
                        <span className="text-[8px] text-text-muted leading-tight">{pose.desc}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Background Category */}
                <div className="space-y-3 pt-2">
                  <div 
                    onClick={() => setState(prev => ({ ...prev, changeBackground: !prev.changeBackground }))}
                    className={`p-3 rounded-sm border cursor-pointer transition-all flex items-center justify-between ${state.changeBackground ? 'border-accent-theme bg-accent-theme/5' : 'border-[#EEEEEE] bg-[#FAFAFA] hover:border-accent-theme/50'}`}
                  >
                    <div className="flex flex-col gap-0.5">
                      <span className={`text-[10px] font-black uppercase tracking-tight ${state.changeBackground ? 'text-accent-theme' : 'text-text-main'}`}>
                        Custom Environment
                      </span>
                      <span className="text-[8px] text-text-muted font-bold uppercase tracking-tighter opacity-70">Ganti Latar Belakang Foto</span>
                    </div>
                    <div className={`w-8 h-4 rounded-full relative transition-colors ${state.changeBackground ? 'bg-accent-theme' : 'bg-gray-200'}`}>
                      <div className={`absolute top-0.5 w-3 h-3 bg-white rounded-full transition-all shadow-sm ${state.changeBackground ? 'left-4.5' : 'left-0.5'}`} />
                    </div>
                  </div>

                  {state.changeBackground && (
                    <motion.div 
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      className="space-y-4 pt-1"
                    >
                      <div className="grid grid-cols-3 gap-2 overflow-y-auto max-h-[300px] pr-1 custom-scrollbar">
                        {/* Custom Upload Card */}
                        <div 
                          onClick={() => customBgInputRef.current?.click()}
                          className={`aspect-[4/5] rounded-[6px] border border-dashed cursor-pointer transition-all flex flex-col items-center justify-center gap-1 group relative overflow-hidden ${state.targetBackground === 'custom' ? 'border-accent-theme bg-accent-theme/5' : 'border-[#EEEEEE] bg-[#FAFAFA] hover:border-accent-theme/50'}`}
                        >
                          {state.customBackground ? (
                            <img src={state.customBackground} className="absolute inset-0 w-full h-full object-cover" alt="Custom" referrerPolicy="no-referrer" />
                          ) : (
                            <Upload className="w-4 h-4 text-text-muted group-hover:scale-110 transition-transform" />
                          )}
                          <div className={`absolute inset-0 flex flex-col items-center justify-center bg-black/40 backdrop-blur-[2px] transition-opacity ${state.customBackground ? 'opacity-0 group-hover:opacity-100' : 'opacity-0'}`}>
                            <Upload className="w-4 h-4 text-white" />
                          </div>
                          <span className={`text-[8px] font-black uppercase tracking-tight z-10 text-center px-1 ${state.customBackground ? 'text-white' : 'text-text-muted'}`}>
                            {state.customBackground ? 'Ganti Custom' : 'Upload BG'}
                          </span>
                          
                          <input 
                            type="file" 
                            ref={customBgInputRef} 
                            onChange={handleCustomBackgroundUpload} 
                            className="hidden" 
                            accept="image/*"
                          />

                          {state.targetBackground === 'custom' && (
                             <div className="absolute top-1 right-1 bg-accent-theme text-white rounded-full p-0.5 z-20 shadow-md">
                               <Check className="w-2 h-2 stroke-[4]" />
                             </div>
                          )}
                        </div>

                        {BACKGROUNDS.filter(bg => bg.id !== 'custom').map(bg => (
                          <div 
                            key={bg.id}
                            onClick={() => setState(prev => ({ ...prev, targetBackground: bg.id }))}
                            className={`aspect-[4/5] rounded-[6px] border cursor-pointer transition-all relative overflow-hidden group ${state.targetBackground === bg.id ? 'border-accent-theme' : 'border-border-theme hover:border-accent-theme/50'}`}
                          >
                            <img 
                              src={bg.image} 
                              className={`w-full h-full object-cover transition-transform duration-500 group-hover:scale-110 ${state.targetBackground === bg.id ? 'opacity-90' : 'opacity-70'}`} 
                              alt={bg.name}
                              referrerPolicy="no-referrer" 
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                            <div className="absolute bottom-1.5 left-2 right-2">
                              <p className="text-[8px] font-black uppercase tracking-tighter text-white leading-none truncate">{bg.name}</p>
                            </div>
                            
                            {state.targetBackground === bg.id && (
                              <div className="absolute top-1 right-1 bg-accent-theme text-white rounded-full p-0.5 z-10 shadow-md">
                                <Check className="w-2 h-2 stroke-[4]" />
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                      
                      {state.targetBackground === 'custom' && !state.customBackground && (
                        <p className="text-[8px] text-red-500 font-bold uppercase tracking-tight text-center">Silakan unggah background kustom anda terlebih dahulu.</p>
                      )}
                    </motion.div>
                  )}
                </div>

                {Object.entries(FABRIC_PALETTES).map(([key, category]) => (
                  <div key={key} className="space-y-1.5">
                    <div className="flex items-center gap-2">
                      <span className="text-[9px] font-bold text-text-muted uppercase tracking-tighter">{category.label}</span>
                      <div className="flex-1 h-[1px] bg-border-theme/50"></div>
                    </div>
                    <div className="grid grid-cols-5 sm:grid-cols-7 lg:grid-cols-10 gap-1 p-0.5">
                      {category.colors.map((color, index) => (
                        <div 
                          key={`${key}-${color.hex}-${index}`}
                          onClick={() => setState(prev => ({ ...prev, targetHex: color.hex, colorSample: null }))}
                          style={{ background: color.hex }}
                          title={color.name}
                          className={`aspect-square rounded-[3px] border border-border-theme/20 cursor-pointer transition-all hover:scale-125 relative group ${state.targetHex === color.hex && !state.colorSample ? 'ring-1 ring-accent-theme scale-110 z-10' : ''}`}
                        >
                          <span className="absolute -top-7 left-1/2 -translate-x-1/2 bg-accent-theme text-white text-[9px] px-1.5 py-0.5 rounded opacity-0 group-hover:opacity-100 transition-opacity z-50 pointer-events-none whitespace-nowrap">
                            {color.name}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}

              </div>

                  {/* Advanced Processing & AI Enhancements */}
                  <div className="pt-4 space-y-4 border-t border-[#EEEEEE]/50">
                    <div className="flex items-center gap-2 mb-2">
                      <Zap className="w-3.5 h-3.5 text-accent-theme" />
                      <h3 className="text-[11px] uppercase tracking-[1.5px] font-black text-[#111111]">Advanced Processing</h3>
                    </div>

                    <div className="grid grid-cols-1 gap-2">
                      {/* Main Remove Watermark Toggle */}
                      <div 
                        onClick={() => setState(prev => ({ 
                          ...prev, 
                          removeWatermark: !prev.removeWatermark,
                          onlyRemoveWatermark: !prev.removeWatermark ? prev.onlyRemoveWatermark : false
                        }))}
                        className={`p-4 rounded-[6px] border cursor-pointer transition-all flex items-center justify-between group ${state.removeWatermark ? 'border-accent-theme bg-accent-theme/[0.03] shadow-sm' : 'border-[#EEEEEE] bg-white hover:border-accent-theme/40'}`}
                      >
                        <div className="flex items-start gap-3">
                          <div className={`mt-0.5 p-1.5 rounded-full transition-colors ${state.removeWatermark ? 'bg-accent-theme text-white' : 'bg-gray-100 text-text-muted'}`}>
                            <RefreshCw className={`w-3 h-3 ${state.removeWatermark ? 'animate-spin-slow' : ''}`} />
                          </div>
                          <div className="flex flex-col">
                            <span className={`text-[11px] font-black uppercase tracking-tight ${state.removeWatermark ? 'text-accent-theme' : 'text-[#111111]'}`}>
                              Remove Watermark
                            </span>
                            <span className="text-[9px] text-text-muted font-bold opacity-60 leading-tight">Bersihkan logo & watermark mengganggu</span>
                          </div>
                        </div>
                        <div className={`w-10 h-5 rounded-full relative transition-colors ${state.removeWatermark ? 'bg-accent-theme' : 'bg-gray-200'}`}>
                          <motion.div 
                            animate={{ x: state.removeWatermark ? 20 : 0 }}
                            className="absolute top-1 left-1 w-3 h-3 bg-white rounded-full shadow-sm"
                          />
                        </div>
                      </div>

                      {/* Sub-option: ONLY Remove Watermark */}
                      <AnimatePresence>
                        {state.removeWatermark && (
                          <motion.div 
                            initial={{ opacity: 0, y: -10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -10 }}
                            onClick={() => setState(prev => ({ ...prev, onlyRemoveWatermark: !prev.onlyRemoveWatermark }))}
                            className={`p-3 ml-4 rounded-[6px] border cursor-pointer transition-all flex items-center justify-between ${state.onlyRemoveWatermark ? 'border-accent-theme/60 bg-accent-theme/[0.02]' : 'border-dashed border-[#EEEEEE] bg-[#FAFAFA] hover:border-accent-theme/30'}`}
                          >
                            <div className="flex flex-col">
                              <span className={`text-[10px] font-bold uppercase tracking-tight ${state.onlyRemoveWatermark ? 'text-accent-theme' : 'text-text-main'}`}>
                                Clean Only Mode
                              </span>
                              <span className="text-[8px] text-text-muted font-bold uppercase tracking-tighter opacity-70">Tanpa ganti warna/motif</span>
                            </div>
                            <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center transition-colors ${state.onlyRemoveWatermark ? 'bg-accent-theme border-accent-theme' : 'border-[#EEEEEE] bg-white'}`}>
                              {state.onlyRemoveWatermark && <Check className="w-2.5 h-2.5 text-white stroke-[4]" />}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>

                      {/* High Resolution Render */}
                      <div 
                        onClick={() => setState(prev => ({ ...prev, highResolution: !prev.highResolution }))}
                        className={`p-4 rounded-[6px] border cursor-pointer transition-all flex items-center justify-between ${state.highResolution ? 'border-accent-theme bg-accent-theme/[0.03] shadow-sm' : 'border-[#EEEEEE] bg-white hover:border-accent-theme/40'}`}
                      >
                        <div className="flex items-start gap-3">
                          <div className={`mt-0.5 p-1.5 rounded-full transition-colors ${state.highResolution ? 'bg-accent-theme text-white' : 'bg-gray-100 text-text-muted'}`}>
                            <Zap className="w-3 h-3" />
                          </div>
                          <div className="flex flex-col">
                            <span className={`text-[11px] font-black uppercase tracking-tight ${state.highResolution ? 'text-accent-theme' : 'text-text-main'}`}>
                              Ultra High Definition
                            </span>
                            <span className="text-[9px] text-text-muted font-bold opacity-60 leading-tight">Optimasi ketajaman serat kain (1K)</span>
                          </div>
                        </div>
                        <div className={`w-10 h-5 rounded-full relative transition-colors ${state.highResolution ? 'bg-accent-theme' : 'bg-gray-200'}`}>
                          <motion.div 
                            animate={{ x: state.highResolution ? 20 : 0 }}
                            className="absolute top-1 left-1 w-3 h-3 bg-white rounded-full shadow-sm"
                          />
                        </div>
                      </div>

                      {/* Pattern Fidelity Render */}
                      <div 
                        onClick={() => setState(prev => ({ ...prev, patternFidelity: !prev.patternFidelity }))}
                        className={`p-4 rounded-[6px] border cursor-pointer transition-all flex items-center justify-between ${state.patternFidelity ? 'border-accent-theme bg-accent-theme/[0.03] shadow-sm' : 'border-[#EEEEEE] bg-white hover:border-accent-theme/40'}`}
                      >
                        <div className="flex items-start gap-3">
                          <div className={`mt-0.5 p-1.5 rounded-full transition-colors ${state.patternFidelity ? 'bg-accent-theme text-white' : 'bg-gray-100 text-text-muted'}`}>
                            <Palette className="w-3 h-3" />
                          </div>
                          <div className="flex flex-col">
                            <span className={`text-[11px] font-black uppercase tracking-tight ${state.patternFidelity ? 'text-accent-theme' : 'text-text-main'}`}>
                              HD Pattern Fidelity
                            </span>
                            <span className="text-[9px] text-text-muted font-bold opacity-60 leading-tight">Preservasi anyaman benang & tekstur mikro</span>
                          </div>
                        </div>
                        <div className={`w-10 h-5 rounded-full relative transition-colors ${state.patternFidelity ? 'bg-accent-theme' : 'bg-gray-200'}`}>
                          <motion.div 
                            animate={{ x: state.patternFidelity ? 20 : 0 }}
                            className="absolute top-1 left-1 w-3 h-3 bg-white rounded-full shadow-sm"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
              </div>
            </div>

            {/* Info Box */}
            <div className="p-4 bg-bg-primary rounded-[8px] mt-auto border border-border-theme/50">
              <p className="text-[11px] leading-relaxed text-text-muted">
                <strong className="text-text-main font-bold">DIGITAL LAB V4.2</strong><br />
                Algoritma pemetaan warna adaptif yang mempertahankan integritas tekstur makro dan mikro.
              </p>
            </div>

            <div className="pt-8 border-t border-[#EEEEEE] mt-auto space-y-3">
              <button 
                onClick={reset}
                className="w-full py-2 border border-[#EEEEEE] rounded-sm font-bold text-[9px] uppercase tracking-[0.2em] text-text-muted hover:bg-gray-50 transition-colors flex items-center justify-center gap-2"
              >
                <RefreshCw className="w-3 h-3" />
                Reset Editor
              </button>
              
              <button 
                disabled={!state.sourceImage || state.status === 'processing'}
                onClick={processRecoloring}
                className={`w-full py-5 bg-[#111111] text-white rounded-sm font-black text-[12px] uppercase tracking-[0.3em] flex flex-col items-center justify-center gap-1 hover:bg-[#222222] active:scale-[0.98] transition-all disabled:opacity-20 disabled:cursor-not-allowed shadow-xl relative overflow-hidden group`}
              >
                <div className="absolute inset-0 bg-gradient-to-r from-accent-theme/0 via-accent-theme/10 to-accent-theme/0 -translate-x-full group-hover:translate-x-full transition-transform duration-1000" />
                <div className="flex items-center gap-3">
                  {state.status === 'processing' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-accent-theme" />
                  ) : (
                    <Zap className="w-3.5 h-3.5 text-accent-theme fill-accent-theme" />
                  )}
                  <span>{state.status === 'processing' ? 'Calculating...' : 'Commit Changes'}</span>
                </div>
              </button>
            </div>
          </div>
          <AnimatePresence>
            {showMaskEditor && state.sourceImage && (
              <MaskEditor 
                imageUrl={state.sourceImage} 
                initialMask={state.maskImage}
                onClose={() => setShowMaskEditor(false)}
                onSave={(mask) => {
                  setState(prev => ({ ...prev, maskImage: mask }));
                  setShowMaskEditor(false);
                }}
              />
            )}
          </AnimatePresence>
        </aside>

        {/* Main Editor Area */}
        <main className="flex-1 p-4 sm:p-6 lg:p-10 flex flex-col min-h-[60vh] lg:min-h-screen bg-[#FAFAFA]">
          <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6 lg:mb-8">
            <div className="space-y-1">
              <h1 className="text-lg lg:text-xl font-black uppercase tracking-[0.2em] text-[#111111]">Laboratory View</h1>
              <p className="text-text-muted text-[10px] font-bold uppercase tracking-widest flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-accent-theme animate-pulse" />
                Live Processing Node: 0x82C
              </p>
            </div>
            <div className="px-4 py-1.5 border border-[#EEEEEE] bg-white text-[#111111] text-[9px] font-black rounded-sm uppercase tracking-[0.2em] shadow-sm">
              Surface Integrity: 100%
            </div>
          </header>

          <div className="flex-1 bg-[#F9F9FA] rounded-sm border border-[#E5E5E5] flex items-center justify-center relative overflow-hidden">
            <div className="absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-[#E5E5E5] to-transparent opacity-50" />
            <AnimatePresence mode="wait">
              {(state.status === 'idle' || state.status === 'uploading') ? (
                state.sourceImage ? (
                  <motion.div 
                    key="source-preview"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="w-full h-full relative p-4 flex items-center justify-center"
                  >
                    <img 
                      src={state.sourceImage} 
                      className="max-w-full max-h-full object-contain rounded-lg shadow-lg transition-all duration-300" 
                      alt="Source Preview" 
                      referrerPolicy="no-referrer"
                    />
                    <div className="absolute top-4 right-4 z-10 flex gap-2">
                      <button 
                        onClick={() => setState(prev => ({ ...prev, sourceImage: null, resultImage: null, status: 'idle' }))}
                        className="bg-white/90 backdrop-blur-sm border border-border-theme px-3 py-1.5 rounded-full text-[11px] font-bold uppercase tracking-tight shadow-sm hover:bg-white transition-colors flex items-center gap-2"
                      >
                        <RefreshCw className="w-3 h-3" />
                        Ganti Foto
                      </button>
                    </div>
                  </motion.div>
                ) : (
                  <motion.div 
                    key="idle"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="text-center p-12"
                  >
                    <div className="w-20 h-20 bg-bg-primary rounded-full mx-auto flex items-center justify-center mb-6">
                      <ImageIcon className="w-8 h-8 text-border-theme" />
                    </div>
                    <p className="text-text-muted font-bold uppercase text-[12px] tracking-widest">Preview Area</p>
                  </motion.div>
                )
              ) : state.status === 'processing' ? (
                <motion.div 
                  key="processing"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="w-full h-full flex flex-col items-center justify-center relative p-8"
                >
                  {/* Background Reference with Scanning Effect */}
                  <div className="absolute inset-0 z-0 opacity-20 pointer-events-none overflow-hidden">
                    <img src={state.sourceImage!} className="w-full h-full object-contain blur-[2px]" alt="processing ref" />
                    <motion.div 
                      animate={{ top: ['-20%', '120%'] }}
                      transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
                      className="absolute left-0 right-0 h-40 z-10"
                      style={{ background: `linear-gradient(to bottom, transparent, ${state.targetHex}40, transparent)` }}
                    />
                  </div>

                  <div className="z-10 w-full max-w-lg flex flex-col items-center gap-12">
                    {/* Visual Progress Hub */}
                    <div className="relative">
                      {/* Floating Chromatic Elements */}
                      {[...Array(6)].map((_, i) => (
                        <motion.div
                          key={i}
                          animate={{ 
                            x: [0, Math.cos(i * 60 * Math.PI / 180) * 120, 0],
                            y: [0, Math.sin(i * 60 * Math.PI / 180) * 120, 0],
                            opacity: [0, 0.4, 0],
                            scale: [0.5, 1, 0.5]
                          }}
                          transition={{ 
                            duration: 4 + i, 
                            repeat: Infinity, 
                            ease: "easeInOut",
                            delay: i * 0.5
                          }}
                          className="absolute left-1/2 top-1/2 w-3 h-3 rounded-full blur-[2px]"
                          style={{ backgroundColor: state.targetHex }}
                        />
                      ))}

                      {/* Outer Rings */}
                      <motion.div 
                        animate={{ rotate: 360 }}
                        transition={{ duration: 15, repeat: Infinity, ease: "linear" }}
                        className="absolute -inset-12 rounded-full border border-dashed"
                        style={{ borderColor: `${state.targetHex}20` }}
                      />
                      <motion.div 
                        animate={{ rotate: -360 }}
                        transition={{ duration: 25, repeat: Infinity, ease: "linear" }}
                        className="absolute -inset-6 rounded-full border"
                        style={{ borderColor: `${state.targetHex}10` }}
                      />

                      {/* Main Progress Circle */}
                      <div className="relative w-48 h-48 rounded-full bg-white shadow-2xl flex items-center justify-center p-4 border border-[#EEEEEE]">
                        <svg className="absolute inset-0 w-full h-full -rotate-90">
                          <circle 
                            cx="50%" 
                            cy="50%" 
                            r="44%" 
                            fill="none" 
                            stroke="#F3F4F6" 
                            strokeWidth="8"
                          />
                          <motion.circle 
                            cx="50%" 
                            cy="50%" 
                            r="44%" 
                            fill="none" 
                            stroke={state.targetHex} 
                            strokeWidth="10"
                            strokeDasharray="100 100"
                            strokeLinecap="round"
                            animate={{ strokeDashoffset: 100 - processingProgress }}
                            style={{ filter: `drop-shadow(0 0 12px ${state.targetHex}60)` }}
                          />
                        </svg>

                        <div className="flex flex-col items-center text-center">
                          <span className="text-3xl font-black text-[#111111] leading-none mb-1">
                            {Math.round(processingProgress)}%
                          </span>
                          <span className="text-[10px] font-black uppercase tracking-widest" style={{ color: state.targetHex }}>Processing</span>
                          
                          {/* Pulsing Color Swatch */}
                          <motion.div 
                            animate={{ 
                              backgroundColor: [state.targetHex, '#FFFFFF', state.targetHex],
                              scale: [1, 1.2, 1],
                              boxShadow: [`0 0 25px ${state.targetHex}60`, '0 0 5px #00000010', `0 0 25px ${state.targetHex}60`]
                            }}
                            transition={{ duration: 2, repeat: Infinity }}
                            className="w-5 h-5 rounded-sm mt-4 border-2 border-white rotate-45"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Step Indicators */}
                    <div className="w-full space-y-4">
                      <div className="flex flex-col items-center gap-1 mb-6">
                        <AnimatePresence mode="wait">
                          <motion.p 
                            key={activeStepIndex}
                            initial={{ y: 5, opacity: 0 }}
                            animate={{ y: 0, opacity: 1 }}
                            exit={{ y: -5, opacity: 0 }}
                            className="text-sm font-black uppercase tracking-[0.2em] text-[#111111] text-center"
                          >
                            {processingSteps[activeStepIndex].label}
                          </motion.p>
                        </AnimatePresence>
                        <p className="text-[10px] text-text-muted font-bold uppercase tracking-widest">{processingSteps[activeStepIndex].detail}</p>
                      </div>

                      <div className="flex justify-between px-2">
                        {processingSteps.map((_, i) => (
                          <div key={i} className="flex flex-col items-center gap-2 flex-1 group">
                            <div className="relative w-full flex items-center justify-center">
                              {/* Connector Line */}
                              {i < processingSteps.length - 1 && (
                                <div className="absolute left-[50%] right-[-50%] top-[9px] h-[2px] bg-[#EEEEEE]">
                                  <motion.div 
                                    initial={{ width: 0 }}
                                    animate={{ width: activeStepIndex > i ? '100%' : 0 }}
                                    className="h-full"
                                    style={{ backgroundColor: state.targetHex }}
                                  />
                                </div>
                              )}
                              
                              <div 
                                className={`w-5 h-5 rounded-full z-10 flex items-center justify-center border-2 transition-all duration-500`}
                                style={{ 
                                  backgroundColor: activeStepIndex >= i ? state.targetHex : 'white',
                                  borderColor: activeStepIndex >= i ? state.targetHex : '#EEEEEE'
                                }}
                              >
                                {activeStepIndex > i ? (
                                  <Check className="w-2.5 h-2.5 text-white stroke-[4]" />
                                ) : activeStepIndex === i ? (
                                  <div className="w-1.5 h-1.5 bg-white rounded-full animate-pulse" />
                                ) : (
                                  <div className="w-1 h-1 bg-gray-200 rounded-full" />
                                )}
                              </div>
                            </div>
                            <span 
                              className={`text-[8px] font-black uppercase tracking-tighter text-center max-w-[60px] leading-tight transition-colors duration-500`}
                              style={{ color: activeStepIndex >= i ? state.targetHex : '#999999', opacity: activeStepIndex >= i ? 1 : 0.4 }}
                            >
                              Step 0{i+1}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Scientific Data Accents */}
                  <div className="absolute top-8 left-8 space-y-4 hidden md:block opacity-40">
                    <div className="flex flex-col gap-1">
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-[1px]" style={{ backgroundColor: state.targetHex }} />
                        <span className="text-[8px] font-mono font-bold tracking-widest">LAYER_EXTRACTION_NODE</span>
                      </div>
                      <span className="text-[10px] font-mono font-bold" style={{ color: state.targetHex }}>STATUS: ACTIVE</span>
                    </div>
                  </div>
                  <div className="absolute bottom-8 right-8 text-right space-y-4 hidden md:block opacity-40">
                    <div className="flex flex-col gap-1 items-end">
                      <div className="flex items-center gap-2">
                        <span className="text-[8px] font-mono font-bold tracking-widest">CHROMATIC_RECONSTRUCTION</span>
                        <div className="w-2 h-[1px]" style={{ backgroundColor: state.targetHex }} />
                      </div>
                      <span className="text-[10px] font-mono font-bold" style={{ color: state.targetHex }}>DELTA_E: 0.002</span>
                    </div>
                  </div>
                </motion.div>
              ) : state.status === 'completed' ? (
                <motion.div 
                  key="result"
                  initial={{ opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="w-full h-full relative p-1"
                >
                  <img 
                    src={state.resultImage!} 
                    className="w-full h-full object-contain rounded-[8px]" 
                    alt="Result"
                    referrerPolicy="no-referrer"
                  />
                  <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex gap-8 whitespace-nowrap text-[11px] font-bold uppercase tracking-wider text-text-muted">
                    <span>Original</span>
                    <span className="text-accent-theme">Preview Warna</span>
                  </div>
                </motion.div>
              ) : (
                  <motion.div 
                    key="error"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="text-center p-12 max-w-md"
                  >
                    <div className="w-16 h-16 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-6">
                      <Info className="w-8 h-8 text-red-500" />
                    </div>
                    <h3 className="font-black text-[16px] text-[#111111] uppercase tracking-wider mb-3">Kegagalan Digital Lab</h3>
                    <div className="bg-white border border-red-100 p-4 rounded-sm shadow-sm mb-8 text-left">
                       <p className="text-[11px] text-red-600 font-bold uppercase tracking-tighter mb-1">Error Code: {state.errorMessage?.includes("Quota") ? "0x429" : "0xERR"}</p>
                       <p className="text-[13px] text-text-muted leading-relaxed">
                         {state.errorMessage || "Sistem mengalami gangguan teknis yang tidak teridentifikasi."}
                       </p>
                    </div>
                    <div className="flex flex-col gap-3">
                      <button 
                        onClick={() => setState(prev => ({ ...prev, status: 'idle', errorMessage: null }))}
                        className="w-full py-3 bg-[#111111] text-white rounded-sm text-[11px] font-black uppercase tracking-[0.2em] hover:bg-[#222222] transition-colors"
                      >
                        Mulai Ulang Sesi
                      </button>
                      <p className="text-[9px] text-text-muted font-bold uppercase tracking-widest leading-relaxed">
                        Tips: Coba gunakan foto dengan pencahayaan studio<br />dan subjek tunggal yang jelas.
                      </p>
                    </div>
                  </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-6 sm:gap-12 lg:gap-16">
            <div className="min-w-[120px]">
              <h4 className="text-[12px] uppercase tracking-wider font-bold mb-2">Info File</h4>
              <p className="text-[13px] text-text-muted">
                {state.sourceImage ? "Source Image Loaded" : "No file uploaded"}
              </p>
            </div>
            <div className="min-w-[140px]">
               <h4 className="text-[12px] uppercase tracking-wider font-bold mb-2">Target Warna</h4>
               <div className="flex items-center gap-3">
                 <div className="w-6 h-6 rounded-sm border border-border-theme shadow-sm flex-shrink-0" style={{ backgroundColor: state.targetHex }}></div>
                 <div className="flex flex-col">
                   <p className="text-[13px] text-text-muted uppercase font-black tracking-tighter leading-none">{state.targetHex}</p>
                   <button 
                     onClick={() => saveToPalette(state.targetHex)}
                     className="text-[9px] font-bold text-accent-theme uppercase tracking-tight hover:underline mt-1 text-left"
                   >
                     {state.savedPalette.includes(state.targetHex) ? 'Saved' : '+ Add to Palette'}
                   </button>
                 </div>
               </div>
            </div>
            {state.status === 'completed' && (
              <div className="flex flex-col gap-1 min-w-[80px]">
                <h4 className="text-[12px] uppercase tracking-wider font-bold">Pose</h4>
                <p className="text-[13px] text-text-muted font-bold uppercase tracking-tight">{POSES.find(p => p.id === state.targetPose)?.name}</p>
              </div>
            )}
            {state.status === 'completed' && state.changeBackground && (
              <div className="flex flex-col gap-1 min-w-[100px]">
                <h4 className="text-[12px] uppercase tracking-wider font-bold">Environment</h4>
                <p className="text-[13px] text-text-muted font-bold uppercase tracking-tight">{BACKGROUNDS.find(b => b.id === state.targetBackground)?.name}</p>
              </div>
            )}
            {state.status === 'completed' && (
              <button 
                onClick={downloadResult}
                className="w-full sm:w-auto bg-accent-theme text-white px-6 py-2 rounded-[6px] text-[13px] font-bold uppercase flex items-center justify-center gap-2 sm:ml-auto"
              >
                <Download className="w-4 h-4" />
                Simpan (HD)
              </button>
            )}
          </div>
        </main>
      </div>

      {/* Footer Branding */}
      <footer className="w-full bg-sidebar-bg border-t border-border-theme p-6 sm:p-8 lg:p-10 flex flex-col lg:flex-row justify-between items-start gap-12">
        <div className="space-y-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-[6px] shadow-md border border-white overflow-hidden flex-shrink-0">
               <img 
                src="/src/assets/images/regenerated_image_1779162937276.png" 
                className="w-full h-full object-cover" 
                alt="Logo"
                referrerPolicy="no-referrer"
              />
            </div>
            <div className="flex flex-col">
              <span className="font-black text-lg leading-none">recollor product</span>
              <span className="font-bold uppercase tracking-wider text-[#ffffff] bg-[#000000] text-[12px] px-1.5 py-0.5 rounded-sm">by dvd</span>
            </div>
          </div>
          <p className="text-xs text-text-muted max-w-xs leading-relaxed uppercase tracking-wider">
            Laboratorium Warna Digital untuk Industri Fashion. Mengoptimalkan alur kerja sampling produk.
          </p>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-8 sm:gap-16">
          <FooterCol title="Product" links={["Fiber Detection", "Color Sync", "API Access"]} />
          <FooterCol title="Studio" links={["Showcase", "Integration", "Security"]} />
          <FooterCol title="Support" links={["Documentation", "Release Notes", "Terms"]} />
        </div>
      </footer>
    </div>
  );
}

function FeatureCard({ title, desc, icon }: { title: string, desc: string, icon: React.ReactNode }) {
  return (
    <div className="bg-sidebar-bg p-4 rounded-[6px] border border-border-theme flex items-start gap-3">
      <div className="w-6 h-6 rounded-[4px] bg-bg-primary flex items-center justify-center mt-0.5">
        {icon}
      </div>
      <div className="space-y-0.5">
        <p className="text-[10px] uppercase font-black tracking-tight text-text-main">{title}</p>
        <p className="text-[10px] text-text-muted font-medium">{desc}</p>
      </div>
    </div>
  );
}

function FooterCol({ title, links }: { title: string, links: string[] }) {
  return (
    <div className="space-y-4">
      <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-text-main">{title}</h4>
      <ul className="space-y-2">
        {links.map(l => (
          <li key={l} className="text-xs text-text-muted hover:text-text-main transition-colors cursor-pointer">{l}</li>
        ))}
      </ul>
    </div>
  );
}

function ImagePlaceholder({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
      <circle cx="8.5" cy="8.5" r="1.5"/>
      <polyline points="21 15 16 10 5 21"/>
    </svg>
  );
}
