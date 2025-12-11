import React, { useState, useEffect, useRef } from 'react';
import { getLiveClient } from '../services/geminiService';
import { LiveStatus } from '../types';
import { base64ToUint8Array, createPCM16Blob, decodeAudioData } from '../services/audioUtils';
import { IconMic, IconPhone, IconPhoneOff } from '../components/Icons';
import { LiveServerMessage, Modality } from '@google/genai';

const LiveView: React.FC = () => {
  const [status, setStatus] = useState<LiveStatus>(LiveStatus.DISCONNECTED);
  const [volume, setVolume] = useState(0);
  
  // Audio Context Refs
  const inputContextRef = useRef<AudioContext | null>(null);
  const outputContextRef = useRef<AudioContext | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const sessionRef = useRef<any>(null);
  
  // Animation Ref
  const animationFrameRef = useRef<number>(0);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const connect = async () => {
    setStatus(LiveStatus.CONNECTING);
    try {
      const liveClient = getLiveClient();
      
      // Setup Audio Contexts
      inputContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
      outputContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      nextStartTimeRef.current = 0;

      // Microphone Stream
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const source = inputContextRef.current.createMediaStreamSource(stream);
      const processor = inputContextRef.current.createScriptProcessor(4096, 1, 1);
      
      // Visualizer logic (simple volume meter)
      const analyzer = inputContextRef.current.createAnalyser();
      analyzer.fftSize = 256;
      source.connect(analyzer);
      const dataArray = new Uint8Array(analyzer.frequencyBinCount);
      
      const updateVolume = () => {
        analyzer.getByteFrequencyData(dataArray);
        let sum = 0;
        for(let i=0; i<dataArray.length; i++) sum += dataArray[i];
        const avg = sum / dataArray.length;
        setVolume(avg);
        animationFrameRef.current = requestAnimationFrame(updateVolume);
      };
      updateVolume();

      // Connect to Gemini
      const sessionPromise = liveClient.connect({
        model: 'gemini-2.5-flash-native-audio-preview-09-2025',
        callbacks: {
          onopen: () => {
            console.log("Live Session Opened");
            setStatus(LiveStatus.CONNECTED);
            
            // Start processing audio input
            processor.onaudioprocess = (e) => {
              const inputData = e.inputBuffer.getChannelData(0);
              const pcmBlob = createPCM16Blob(inputData);
              sessionPromise.then(session => session.sendRealtimeInput({ media: pcmBlob }));
            };
            source.connect(processor);
            processor.connect(inputContextRef.current!.destination);
          },
          onmessage: async (msg: LiveServerMessage) => {
             const base64Audio = msg.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
             
             if (base64Audio && outputContextRef.current) {
                const ctx = outputContextRef.current;
                const audioData = base64ToUint8Array(base64Audio);
                const audioBuffer = await decodeAudioData(audioData, ctx, 24000, 1);
                
                // Scheduling
                nextStartTimeRef.current = Math.max(nextStartTimeRef.current, ctx.currentTime);
                
                const sourceNode = ctx.createBufferSource();
                sourceNode.buffer = audioBuffer;
                sourceNode.connect(ctx.destination);
                
                sourceNode.addEventListener('ended', () => {
                   sourcesRef.current.delete(sourceNode);
                });
                
                sourceNode.start(nextStartTimeRef.current);
                sourcesRef.current.add(sourceNode);
                nextStartTimeRef.current += audioBuffer.duration;
             }

             if (msg.serverContent?.interrupted) {
                 // Stop all playing sources immediately
                 sourcesRef.current.forEach(node => {
                     try { node.stop(); } catch(e) {}
                 });
                 sourcesRef.current.clear();
                 nextStartTimeRef.current = 0;
             }
          },
          onclose: () => {
            console.log("Live Session Closed");
            setStatus(LiveStatus.DISCONNECTED);
          },
          onerror: (err) => {
            console.error("Live Session Error", err);
            setStatus(LiveStatus.ERROR);
          }
        },
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Zephyr' } }
          },
          systemInstruction: "You are Nexus, a highly intelligent and conversational AI assistant.",
        }
      });
      
      sessionPromise.then(session => {
        sessionRef.current = session;
      });

    } catch (e) {
      console.error("Connection Failed", e);
      setStatus(LiveStatus.ERROR);
    }
  };

  const disconnect = () => {
    if (sessionRef.current) {
      try {
        sessionRef.current.close();
      } catch (e) {
        console.error("Error closing session", e);
      }
      sessionRef.current = null;
    }

    if (inputContextRef.current) {
      inputContextRef.current.close();
      inputContextRef.current = null;
    }
    if (outputContextRef.current) {
      outputContextRef.current.close();
      outputContextRef.current = null;
    }
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
    }
    sourcesRef.current.forEach(node => {
        try { node.stop(); } catch(e) {}
    });
    sourcesRef.current.clear();
    
    setStatus(LiveStatus.DISCONNECTED);
  };

  const toggleConnection = () => {
    if (status === LiveStatus.CONNECTED || status === LiveStatus.CONNECTING) {
      disconnect();
    } else {
      connect();
    }
  };

  return (
    <div className="h-full flex flex-col items-center justify-center bg-dark p-6 relative overflow-hidden">
      
      {/* Background Pulse Effect */}
      {status === LiveStatus.CONNECTED && (
        <div 
          className="absolute rounded-full bg-primary/20 blur-3xl transition-all duration-100"
          style={{
             width: `${200 + volume * 2}px`,
             height: `${200 + volume * 2}px`,
             opacity: 0.5 + (volume / 255)
          }}
        />
      )}

      <div className="z-10 flex flex-col items-center space-y-12">
        <div className="text-center space-y-2">
           <h2 className="text-2xl font-bold text-white tracking-wide">Gemini Live</h2>
           <p className="text-slate-400">Real-time voice conversation</p>
        </div>

        <div className="relative">
             {/* Status Ring */}
             <div className={`w-48 h-48 rounded-full border-4 flex items-center justify-center transition-all duration-500 ${
                 status === LiveStatus.CONNECTED ? 'border-primary shadow-[0_0_50px_rgba(59,130,246,0.5)]' :
                 status === LiveStatus.CONNECTING ? 'border-yellow-500 animate-pulse' :
                 status === LiveStatus.ERROR ? 'border-red-500' :
                 'border-slate-700'
             }`}>
                {status === LiveStatus.CONNECTED ? (
                     <IconMic className="w-16 h-16 text-white" />
                ) : (
                     <IconMic className="w-16 h-16 text-slate-600" />
                )}
             </div>
        </div>

        <div className="flex flex-col items-center space-y-4">
             <div className="h-8 flex items-center justify-center">
                 {status === LiveStatus.CONNECTED && (
                     <div className="flex space-x-1 items-end h-full">
                         {[...Array(5)].map((_, i) => (
                             <div 
                                key={i}
                                className="w-1 bg-accent rounded-full transition-all duration-75"
                                style={{ height: `${Math.max(10, Math.random() * volume * 0.8)}%` }}
                             />
                         ))}
                     </div>
                 )}
                 {status === LiveStatus.CONNECTING && <span className="text-yellow-500 text-sm">Connecting...</span>}
                 {status === LiveStatus.ERROR && <span className="text-red-500 text-sm">Connection Failed</span>}
                 {status === LiveStatus.DISCONNECTED && <span className="text-slate-500 text-sm">Ready to connect</span>}
             </div>

             <button
                onClick={toggleConnection}
                className={`flex items-center space-x-3 px-8 py-4 rounded-full font-bold text-lg transition-all transform active:scale-95 shadow-xl ${
                    status === LiveStatus.CONNECTED 
                    ? 'bg-red-500/10 text-red-500 border border-red-500/50 hover:bg-red-500/20' 
                    : 'bg-primary text-white hover:bg-blue-600 hover:shadow-blue-500/30'
                }`}
             >
                {status === LiveStatus.CONNECTED ? (
                    <>
                        <IconPhoneOff className="w-6 h-6" />
                        <span>End Call</span>
                    </>
                ) : (
                    <>
                        <IconPhone className="w-6 h-6" />
                        <span>Start Call</span>
                    </>
                )}
             </button>
        </div>
      </div>
    </div>
  );
};

export default LiveView;