import React, { useRef, useCallback, useState } from 'react';
import Webcam from 'react-webcam';
import axios from 'axios';
import { Camera, RefreshCcw, CheckCircle2, X, Loader2 } from 'lucide-react';

interface WebcamCaptureProps {
  onCaptureSuccess: (data: any, image: string) => void;
  onCaptureError: (error: string) => void;
  onClose: () => void;
}

const videoConstraints = {
  width: 1280,
  height: 720,
  facingMode: "environment"
};

export const WebcamCapture: React.FC<WebcamCaptureProps> = ({ onCaptureSuccess, onCaptureError, onClose }) => {
  const webcamRef = useRef<Webcam>(null);
  const [imgSrc, setImgSrc] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const capture = useCallback(() => {
    const imageSrc = webcamRef.current?.getScreenshot();
    if (imageSrc) {
      setImgSrc(imageSrc);
    }
  }, [webcamRef]);

  const retake = () => {
    setImgSrc(null);
  };

  const confirmAndUpload = async () => {
    if (!imgSrc) return;
    
    setIsAnalyzing(true);
    try {
      const response = await axios.post('/api/predict', { image: imgSrc });
      onCaptureSuccess(response.data, imgSrc);
    } catch (error) {
      console.error("Webcam upload error:", error);
      onCaptureError("Failed to analyze captured image.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="relative w-full h-full bg-black flex flex-col items-center justify-center overflow-hidden rounded-3xl">
      <button 
        onClick={onClose}
        className="absolute top-4 right-4 z-50 p-2 bg-white/20 backdrop-blur-md text-white rounded-full hover:bg-white/30 transition-colors"
      >
        <X size={24} />
      </button>

      {imgSrc ? (
        <div className="relative w-full h-full">
          <img src={imgSrc} alt="Captured" className="w-full h-full object-cover" />
          
          <div className="absolute bottom-8 left-0 right-0 flex justify-center gap-6 px-4">
            <button 
              onClick={retake}
              disabled={isAnalyzing}
              className="flex items-center gap-2 bg-white/20 backdrop-blur-md text-white px-6 py-3 rounded-2xl font-semibold hover:bg-white/30 transition-all active:scale-95 disabled:opacity-50"
            >
              <RefreshCcw size={20} />
              Retake
            </button>
            <button 
              onClick={confirmAndUpload}
              disabled={isAnalyzing}
              className="flex items-center gap-2 bg-emerald-600 text-white px-8 py-3 rounded-2xl font-bold hover:bg-emerald-700 transition-all shadow-xl shadow-emerald-900/20 active:scale-95 disabled:opacity-50"
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="animate-spin" size={20} />
                  Analyzing...
                </>
              ) : (
                <>
                  <CheckCircle2 size={20} />
                  Analyze Photo
                </>
              )}
            </button>
          </div>
        </div>
      ) : (
        <div className="relative w-full h-full">
          <Webcam
            audio={false}
            ref={webcamRef}
            screenshotFormat="image/jpeg"
            videoConstraints={videoConstraints}
            className="w-full h-full object-cover"
            disablePictureInPicture={false}
            forceScreenshotSourceSize={false}
            imageSmoothing={true}
            mirrored={false}
            onUserMedia={() => {}}
            onUserMediaError={() => {}}
            screenshotQuality={0.92}
          />
          
          <div className="absolute bottom-8 left-0 right-0 flex justify-center">
            <button 
              onClick={capture}
              className="w-20 h-20 bg-white rounded-full border-8 border-emerald-500/30 flex items-center justify-center shadow-2xl active:scale-90 transition-transform group"
            >
              <div className="w-14 h-14 bg-emerald-600 rounded-full group-hover:bg-emerald-500 transition-colors" />
            </button>
          </div>
          
          <div className="absolute top-4 left-4 bg-black/40 backdrop-blur-md px-3 py-1.5 rounded-full flex items-center gap-2">
            <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
            <span className="text-white text-xs font-bold uppercase tracking-widest">Live Feed</span>
          </div>
        </div>
      )}
    </div>
  );
};
