import React, { useRef, useState, useCallback } from 'react';
import Webcam from 'react-webcam';
import { analyzeImage } from '../services/geminiService';
import { IconCamera, IconRefresh, IconX, IconSend } from '../components/Icons';

const VisionView: React.FC = () => {
  const webcamRef = useRef<Webcam>(null);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [prompt, setPrompt] = useState('');
  
  const videoConstraints = {
    width: { ideal: 1920 },
    height: { ideal: 1080 },
    facingMode: "environment"
  };

  const capture = useCallback(() => {
    const imageSrc = webcamRef.current?.getScreenshot();
    if (imageSrc) {
      setCapturedImage(imageSrc);
    }
  }, [webcamRef]);

  const handleAnalyze = async () => {
    if (!capturedImage) return;
    setIsAnalyzing(true);
    setAnalysis(null);
    
    // Remove data:image/jpeg;base64, prefix
    const base64Data = capturedImage.split(',')[1];
    const result = await analyzeImage(base64Data, prompt);
    
    setAnalysis(result);
    setIsAnalyzing(false);
  };

  const reset = () => {
    setCapturedImage(null);
    setAnalysis(null);
    setPrompt('');
  };

  return (
    <div className="h-full flex flex-col bg-black relative">
      {!capturedImage ? (
        <>
          <div className="relative flex-1 flex flex-col">
            <Webcam
              audio={false}
              ref={webcamRef}
              screenshotFormat="image/jpeg"
              videoConstraints={videoConstraints}
              className="absolute inset-0 w-full h-full object-cover"
            />
             {/* Overlay UI */}
            <div className="absolute inset-0 flex flex-col justify-between p-6 z-10 bg-gradient-to-b from-black/60 via-transparent to-black/60 pointer-events-none">
                <div className="text-center">
                    <h2 className="text-white font-medium drop-shadow-md">Point at anything</h2>
                </div>
            </div>
            
            {/* Capture Button */}
            <div className="absolute bottom-24 left-0 right-0 flex justify-center z-20">
              <button
                onClick={capture}
                className="w-20 h-20 rounded-full border-4 border-white flex items-center justify-center bg-white/20 backdrop-blur-sm active:scale-95 transition-transform shadow-lg"
              >
                <div className="w-16 h-16 bg-white rounded-full" />
              </button>
            </div>
          </div>
        </>
      ) : (
        <div className="flex-1 flex flex-col bg-dark overflow-y-auto pb-24">
           {/* Image Preview Header */}
           <div className="relative w-full h-64 md:h-96 shrink-0">
             <img src={capturedImage} alt="Captured" className="w-full h-full object-cover" />
             <button 
                onClick={reset}
                className="absolute top-4 left-4 p-2 bg-black/50 text-white rounded-full backdrop-blur-md"
             >
                <IconX className="w-6 h-6" />
             </button>
           </div>

           {/* Analysis Controls */}
           <div className="p-5 flex-1 flex flex-col">
                {!analysis ? (
                    <div className="flex flex-col space-y-4">
                        <label className="text-sm text-slate-400 font-medium ml-1">Ask Nexus about this image</label>
                        <div className="flex space-x-2">
                             <input 
                                type="text" 
                                value={prompt}
                                onChange={(e) => setPrompt(e.target.value)}
                                placeholder="What is this? / Describe details..."
                                className="flex-1 bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-primary"
                             />
                             <button 
                                onClick={handleAnalyze}
                                disabled={isAnalyzing}
                                className="bg-primary text-white p-3 rounded-xl font-semibold shadow-lg shadow-blue-900/20 disabled:opacity-50 flex items-center justify-center min-w-[3rem]"
                             >
                                 {isAnalyzing ? (
                                     <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                 ) : (
                                     <IconSend className="w-5 h-5" />
                                 )}
                             </button>
                        </div>
                        {isAnalyzing && (
                            <div className="text-center py-8">
                                <p className="text-accent animate-pulse font-medium">Analyzing visual data...</p>
                            </div>
                        )}
                    </div>
                ) : (
                    <div className="animate-fade-in-up">
                        <div className="flex items-center justify-between mb-2">
                            <h3 className="text-lg font-bold text-white">Analysis Result</h3>
                            <button onClick={() => setAnalysis(null)} className="text-primary text-sm font-medium">Ask again</button>
                        </div>
                        <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-4 text-slate-200 leading-relaxed whitespace-pre-wrap shadow-sm">
                            {analysis}
                        </div>
                    </div>
                )}
           </div>
        </div>
      )}
    </div>
  );
};

export default VisionView;