import React, { useEffect, useRef, useState } from 'react';
import { X, CameraOff } from 'lucide-react';

export type ScanStage = 'DETECTING' | 'LIVENESS' | 'MATCHING' | 'BLE_HANDSHAKE' | 'GRANTED' | 'DENIED';

interface BiometricHudModalProps {
  memberName: string;
  doorName: string;
  scanStage: ScanStage;
  onScan: (simulateFail?: boolean) => void;
  onClose: () => void;
}

export function BiometricHudModal({
  memberName,
  doorName,
  scanStage,
  onScan,
  onClose,
}: BiometricHudModalProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const leftCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const rightCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [hexLogs, setHexLogs] = useState<string[]>([
    '0x4326AB 11111100 [94.2%] • LANDMARKS_OK',
    '0x843833 10011110 [96.8%] • LIVENESS_PASS',
    '0x42AE07 01010110 [98.1%] • 1:1_MATCH_READY',
    '0xF4F7FF 10111100 [HMAC] • BLE_NONCE_ARMED',
  ]);

  // Start real webcam stream
  useEffect(() => {
    let stream: MediaStream | null = null;
    let active = true;

    async function startCamera() {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
          audio: false,
        });
        if (active && videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
      } catch {
        if (active) {
          setCameraError('Camera permission denied or no webcam found.');
        }
      }
    }

    startCamera();
    return () => {
      active = false;
      if (stream) {
        stream.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  // Live hex telemetry ticker
  useEffect(() => {
    const id = setInterval(() => {
      const randHex = () => '0x' + Math.floor(Math.random() * 0xffffff).toString(16).toUpperCase().padStart(6, '0');
      const conf = (92 + Math.random() * 7.5).toFixed(1);
      setHexLogs((prev) => [
        `${randHex()} 10110101 [${conf}%] • ${scanStage}`,
        ...prev.slice(0, 3),
      ]);
    }, 900);
    return () => clearInterval(id);
  }, [scanStage]);

  // 60fps Canvas HUD Overlay (Left: Camera HUD, Right: 3D Geometry Core)
  useEffect(() => {
    let rafId = 0;
    let t = 0;

    const draw = () => {
      t += 0.025;
      const isDenied = scanStage === 'DENIED';
      const isGranted = scanStage === 'GRANTED';
      const primary = isDenied ? '#f43f5e' : isGranted ? '#10b981' : '#22d3ee';
      const secondary = isDenied ? '#fb7185' : '#3b82f6';

      // 1. Left Canvas: Overlays on live webcam
      const lc = leftCanvasRef.current;
      if (lc) {
        const ctx = lc.getContext('2d');
        if (ctx) {
          const w = lc.width;
          const h = lc.height;
          const cx = w / 2;
          const cy = h / 2;
          ctx.clearRect(0, 0, w, h);

          // Sweeping laser scanline
          const scanY = ((Math.sin(t * 1.4) + 1) / 2) * (h - 24) + 12;
          const grad = ctx.createLinearGradient(0, scanY - 12, 0, scanY + 12);
          grad.addColorStop(0, 'transparent');
          grad.addColorStop(0.5, isDenied ? 'rgba(244,63,94,0.45)' : 'rgba(34,211,238,0.45)');
          grad.addColorStop(1, 'transparent');
          ctx.fillStyle = grad;
          ctx.fillRect(16, scanY - 12, w - 32, 24);

          // Rotating segmented HUD arcs
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(t * 0.6);
          ctx.strokeStyle = primary;
          ctx.lineWidth = 2;
          for (let i = 0; i < 4; i++) {
            ctx.beginPath();
            ctx.arc(0, 0, 86, i * (Math.PI / 2) + 0.15, i * (Math.PI / 2) + 1.15);
            ctx.stroke();
          }
          ctx.restore();

          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(-t * 0.8);
          ctx.strokeStyle = secondary;
          ctx.lineWidth = 1.2;
          ctx.setLineDash([6, 8]);
          ctx.beginPath();
          ctx.arc(0, 0, 72, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();

          // Dynamic 68-node-style facial landmark mesh
          const pulse = Math.sin(t * 2) * 1.5;
          const pts: [number, number][] = [
            [cx - 34, cy - 12], [cx + 34, cy - 12], // temples
            [cx - 24, cy - 28], [cx - 10, cy - 30], // left brow
            [cx + 10, cy - 30], [cx + 24, cy - 28], // right brow
            [cx - 18, cy - 16], [cx - 8, cy - 16],  // left eye
            [cx + 8, cy - 16], [cx + 18, cy - 16],  // right eye
            [cx, cy - 14], [cx, cy + 4],            // nose bridge & tip
            [cx - 8, cy + 8], [cx + 8, cy + 8],     // nostrils
            [cx - 16, cy + 24], [cx, cy + 20], [cx + 16, cy + 24], [cx, cy + 30], // mouth
            [cx - 26, cy + 16], [cx + 26, cy + 16], // cheeks
            [cx, cy + 48 + pulse],                  // chin
          ];

          const edges: [number, number][] = [
            [0, 2], [2, 3], [3, 10], [10, 4], [4, 5], [5, 1],
            [0, 18], [18, 20], [20, 19], [19, 1],
            [6, 7], [8, 9], [10, 11], [11, 12], [11, 13],
            [14, 15], [15, 16], [16, 17], [17, 14],
            [7, 11], [8, 11], [12, 14], [13, 16],
          ];

          ctx.strokeStyle = primary;
          ctx.lineWidth = 0.9;
          ctx.globalAlpha = 0.75;
          edges.forEach(([a, b]) => {
            ctx.beginPath();
            ctx.moveTo(pts[a][0], pts[a][1]);
            ctx.lineTo(pts[b][0], pts[b][1]);
            ctx.stroke();
          });

          ctx.globalAlpha = 1;
          ctx.fillStyle = isGranted ? '#34d399' : isDenied ? '#fb7185' : '#67e8f9';
          pts.forEach(([x, y]) => {
            ctx.beginPath();
            ctx.arc(x, y, 2, 0, Math.PI * 2);
            ctx.fill();
          });
        }
      }

      // 2. Right Canvas: 3D-style Face Geometry Core
      const rc = rightCanvasRef.current;
      if (rc) {
        const ctx = rc.getContext('2d');
        if (ctx) {
          const w = rc.width;
          const h = rc.height;
          const cx = w / 2;
          const cy = h / 2;
          ctx.clearRect(0, 0, w, h);

          // 3D wireframe meridian rings
          ctx.strokeStyle = primary;
          ctx.lineWidth = 1;
          for (let i = 0; i < 5; i++) {
            const rx = Math.abs(Math.cos(t * 0.7 + (i * Math.PI) / 5)) * 46 + 4;
            ctx.globalAlpha = 0.35;
            ctx.beginPath();
            ctx.ellipse(cx, cy, rx, 56, 0, 0, Math.PI * 2);
            ctx.stroke();
          }
          for (let j = -2; j <= 2; j++) {
            const yOff = j * 18;
            const rx = Math.sqrt(Math.max(0, 1 - (yOff / 56) ** 2)) * 46;
            ctx.beginPath();
            ctx.ellipse(cx, cy + yOff, rx, rx * 0.22, 0, 0, Math.PI * 2);
            ctx.stroke();
          }

          // Core glowing eyes & nose node
          ctx.globalAlpha = 0.95;
          ctx.strokeStyle = '#67e8f9';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.ellipse(cx - 16, cy - 10, 9, 5, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.beginPath();
          ctx.ellipse(cx + 16, cy - 10, 9, 5, 0, 0, Math.PI * 2);
          ctx.stroke();

          ctx.fillStyle = primary;
          ctx.beginPath();
          ctx.arc(cx, cy + 4, 3.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [scanStage]);

  return (
    <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-3 sm:p-6">
      <div className="w-full max-w-4xl rounded-3xl border border-slate-800 bg-[#0b1220] text-slate-100 p-5 sm:p-7 space-y-5">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-lg font-bold text-cyan-400">
              1:1 Face Verification: {memberName} → {doorName}
            </h3>
            <p className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
              LIVE WEBCAM • ON-DEVICE LIVENESS & BLE HMAC
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-[11px] font-mono text-cyan-400 uppercase tracking-wider">
              {scanStage === 'DETECTING' && 'AWAITING FACE ALIGNMENT...'}
              {scanStage === 'LIVENESS' && 'LIVENESS: BLINK TWICE...'}
              {scanStage === 'MATCHING' && '1:1 TEMPLATE MATCHING...'}
              {scanStage === 'BLE_HANDSHAKE' && 'BLE HMAC CHALLENGE...'}
              {scanStage === 'GRANTED' && 'ACCESS GRANTED • UNLOCKED'}
              {scanStage === 'DENIED' && 'ACCESS DENIED • MISMATCH'}
            </span>
            <button
              onClick={onClose}
              className="p-2 rounded-xl border border-slate-800 bg-[#060b16] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Dual-Panel Biometric HUD */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Left: Live Webcam + 60fps Canvas HUD */}
          <div className="rounded-2xl border border-cyan-500/30 bg-[#050a14] overflow-hidden flex flex-col">
            <div className="px-3.5 py-2 border-b border-cyan-500/20 flex items-center justify-between text-[10px] font-mono">
              <span className="text-cyan-300 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
                FACIAL BIOMETRIC HUD
              </span>
              <span className={scanStage === 'DENIED' ? 'text-rose-400' : 'text-emerald-400'}>
                {scanStage === 'DENIED' ? 'MISMATCH' : 'LIVE CAMERA'}
              </span>
            </div>

            <div className="relative h-64 bg-[#070e1c] flex items-center justify-center overflow-hidden">
              {cameraError ? (
                <div className="text-center px-4 space-y-2 z-10">
                  <CameraOff className="w-8 h-8 text-slate-500 mx-auto" />
                  <p className="text-xs text-slate-400">{cameraError}</p>
                </div>
              ) : (
                <video
                  ref={videoRef}
                  playsInline
                  muted
                  className="absolute inset-0 w-full h-full object-cover scale-x-[-1] opacity-85"
                />
              )}

              <canvas
                ref={leftCanvasRef}
                width={380}
                height={256}
                className="relative z-10 w-full h-full pointer-events-none"
              />

              {/* Corner Brackets */}
              <div className="absolute top-3 left-3 w-5 h-5 border-t-2 border-l-2 border-cyan-400 z-20" />
              <div className="absolute top-3 right-3 w-5 h-5 border-t-2 border-r-2 border-cyan-400 z-20" />
              <div className="absolute bottom-3 left-3 w-5 h-5 border-b-2 border-l-2 border-cyan-400 z-20" />
              <div className="absolute bottom-3 right-3 w-5 h-5 border-b-2 border-r-2 border-cyan-400 z-20" />

              <div className="absolute top-3 left-10 z-20 px-2.5 py-1 rounded bg-black/75 border border-cyan-500/30 text-[10px] font-mono text-cyan-300 leading-tight">
                <div>TARGET: {memberName.toUpperCase()}</div>
                <div>STATUS: {scanStage === 'GRANTED' ? 'VERIFIED' : scanStage === 'DENIED' ? 'REJECTED' : 'ALIGNED'}</div>
              </div>
            </div>
          </div>

          {/* Right: 3D Face Geometry Core */}
          <div className="rounded-2xl border border-cyan-500/30 bg-[#050a14] overflow-hidden flex flex-col">
            <div className="px-3.5 py-2 border-b border-cyan-500/20 flex items-center justify-between text-[10px] font-mono">
              <span className="text-cyan-300">FACE GEOMETRY CORE</span>
              <span className="text-cyan-400">ACTIVE</span>
            </div>

            <div
              className="relative h-44 flex items-center justify-center"
              style={{
                backgroundImage:
                  'linear-gradient(to right, rgba(34,211,238,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(34,211,238,0.08) 1px, transparent 1px)',
                backgroundSize: '16px 16px',
              }}
            >
              <canvas ref={rightCanvasRef} width={320} height={176} className="w-full h-full" />
              <div className="absolute bottom-2 right-3 text-right font-mono text-[10px] text-cyan-400">
                <div>NODES: 68</div>
                <div>MESH: ACTIVE</div>
              </div>
            </div>

            <div className="h-20 px-3.5 py-2 border-t border-cyan-500/20 bg-[#030710] font-mono text-[10px] text-cyan-400/80 space-y-0.5 overflow-hidden">
              {hexLogs.map((line, i) => (
                <div key={i}>{line}</div>
              ))}
            </div>
          </div>
        </div>

        {/* Bottom Action Bar */}
        <div className="flex flex-col sm:flex-row gap-3">
          <button
            onClick={() => onScan(false)}
            className="flex-1 py-3.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-sm tracking-wider uppercase transition cursor-pointer"
          >
            SCAN FACE
          </button>
          <button
            onClick={() => onScan(true)}
            className="px-5 py-3.5 rounded-xl border border-slate-700 bg-[#060b16] text-xs font-semibold cursor-pointer"
          >
            Simulate Mismatch
          </button>
        </div>
      </div>
    </div>
  );
}
