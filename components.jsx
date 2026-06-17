import React, { useRef, useState, useEffect } from 'react';
import {
  Move,
  CheckSquare,
  Sparkles,
  Maximize2,
  RotateCcw,
  Paintbrush,
  ShieldCheck,
  FileUp,
  Link2,
  Eye,
  Award,
  Download,
  Smartphone,
  Monitor
} from 'lucide-react';

// --- CANVASDRAW COMPONENT ---
export const CanvasDraw = ({ onSave, onCancel }) => {
  const canvasRef = useRef(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [strokeColor, setStrokeColor] = useState('#002952'); // Default dark blue
  const [lineWidth, setLineWidth] = useState(3);
  const [hasDrawn, setHasDrawn] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = lineWidth;
  }, [strokeColor, lineWidth]);

  const startDrawing = (e) => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const { x, y } = getCoordinates(e);

    ctx.beginPath();
    ctx.moveTo(x, y);
    setIsDrawing(true);
    setHasDrawn(true);
  };

  const draw = (e) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const { x, y } = getCoordinates(e);

    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const stopDrawing = () => {
    setIsDrawing(false);
  };

  const getCoordinates = (e) => {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();

    if (e.touches && e.touches.length > 0) {
      return {
        x: e.touches[0].clientX - rect.left,
        y: e.touches[0].clientY - rect.top,
      };
    }

    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasDrawn(false);
  };

  const handleSave = () => {
    if (!hasDrawn) return;
    const canvas = canvasRef.current;
    const dataUrl = canvas.toDataURL('image/png');
    onSave(dataUrl);
  };

  return (
    <div className="flex flex-col space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 p-3 rounded-lg border border-slate-200">
        <div className="flex items-center space-x-3">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Color:</span>
          <div className="flex items-center space-x-2">
            {[
              { label: 'Black', value: '#000000' },
              { label: 'Royal Blue', value: '#0052a3' },
              { label: 'Dark Navy', value: '#002952' },
              { label: 'Charcoal', value: '#334155' },
            ].map((color) => (
              <button
                key={color.value}
                type="button"
                onClick={() => setStrokeColor(color.value)}
                className={`w-6 h-6 rounded-full border transition-all duration-200 ${
                  strokeColor === color.value
                    ? 'ring-2 ring-brand-500 scale-110 border-white'
                    : 'border-slate-300 hover:scale-105'
                }`}
                style={{ backgroundColor: color.value }}
                title={color.label}
              />
            ))}
          </div>
        </div>

        <div className="flex items-center space-x-3">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Width:</span>
          <input
            type="range"
            min="1"
            max="6"
            value={lineWidth}
            onChange={(e) => setLineWidth(Number(e.target.value))}
            className="w-24 h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-brand-500"
          />
          <span className="text-xs font-semibold text-slate-600 w-4">{lineWidth}px</span>
        </div>

        <button
          type="button"
          onClick={clearCanvas}
          className="flex items-center space-x-1 px-3 py-1.5 bg-white border border-slate-200 rounded-md text-xs font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Clear</span>
        </button>
      </div>

      <div className="relative border-2 border-dashed border-slate-300 rounded-xl bg-white overflow-hidden shadow-inner group">
        <canvas
          ref={canvasRef}
          width={500}
          height={200}
          onMouseDown={startDrawing}
          onMouseMove={draw}
          onMouseUp={stopDrawing}
          onMouseLeave={stopDrawing}
          onTouchStart={startDrawing}
          onTouchMove={draw}
          onTouchEnd={stopDrawing}
          className="w-full h-[200px] cursor-crosshair touch-none"
        />
        {!hasDrawn && (
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-slate-400 group-hover:text-slate-500 transition-colors">
            <Paintbrush className="w-8 h-8 mb-2 animate-bounce" />
            <p className="text-sm font-medium">Draw your signature here</p>
            <p className="text-xs mt-1">Press down to sketch, release to stop</p>
          </div>
        )}
      </div>

      <div className="flex items-center justify-between">
        <div className="flex items-center text-[10px] text-slate-500 font-medium space-x-1">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
          <span>Secured with SignFlow digital trust audit system</span>
        </div>
        
        <div className="flex items-center space-x-3">
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="px-4 py-2 border border-slate-200 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-50 transition-colors"
            >
              Cancel
            </button>
          )}
          <button
            type="button"
            onClick={handleSave}
            disabled={!hasDrawn}
            className={`px-5 py-2 rounded-lg text-sm font-semibold shadow-md transition-all duration-200 ${
              hasDrawn
                ? 'bg-brand-500 text-white hover:bg-brand-600 shadow-brand-500/20 active:scale-95'
                : 'bg-slate-100 text-slate-400 cursor-not-allowed shadow-none'
            }`}
          >
            Use Signature
          </button>
        </div>
      </div>
    </div>
  );
};

// --- AUDITTRAIL COMPONENT ---
export const AuditTrail = ({ logs = [] }) => {
  const getActionBadge = (action) => {
    switch (action) {
      case 'created':
        return {
          icon: <FileUp className="w-4 h-4 text-slate-600" />,
          color: 'bg-slate-100 border-slate-200 text-slate-700',
          title: 'Document Uploaded',
        };
      case 'link_generated':
        return {
          icon: <Link2 className="w-4 h-4 text-purple-600" />,
          color: 'bg-purple-100 border-purple-200 text-purple-700',
          title: 'Signing Link Generated',
        };
      case 'viewed':
        return {
          icon: <Eye className="w-4 h-4 text-amber-600" />,
          color: 'bg-amber-100 border-amber-200 text-amber-700',
          title: 'Document Opened',
        };
      case 'signed':
        return {
          icon: <Award className="w-4 h-4 text-emerald-600" />,
          color: 'bg-emerald-100 border-emerald-200 text-emerald-700',
          title: 'Document Sealed & Signed',
        };
      case 'downloaded':
        return {
          icon: <Download className="w-4 h-4 text-sky-600" />,
          color: 'bg-sky-100 border-sky-200 text-sky-700',
          title: 'Document Downloaded',
        };
      default:
        return {
          icon: <Link2 className="w-4 h-4 text-slate-600" />,
          color: 'bg-slate-100 border-slate-200 text-slate-700',
          title: action,
        };
    }
  };

  const getDeviceIcon = (ua) => {
    if (!ua) return <Monitor className="w-3.5 h-3.5" />;
    const userAgent = ua.toLowerCase();
    if (userAgent.includes('mobi') || userAgent.includes('android') || userAgent.includes('iphone')) {
      return <Smartphone className="w-3.5 h-3.5" title="Mobile Device" />;
    }
    return <Monitor className="w-3.5 h-3.5" title="Desktop Device" />;
  };

  const formatBrowserName = (ua) => {
    if (!ua) return 'Unknown Browser';
    if (ua.includes('Chrome')) return 'Google Chrome';
    if (ua.includes('Safari') && !ua.includes('Chrome')) return 'Apple Safari';
    if (ua.includes('Firefox')) return 'Mozilla Firefox';
    if (ua.includes('Edg')) return 'Microsoft Edge';
    return 'Web Browser';
  };

  if (logs.length === 0) {
    return (
      <div className="text-center py-8 text-slate-400 font-medium text-sm">
        No activities logged yet
      </div>
    );
  }

  return (
    <div className="relative border-l border-slate-200 ml-4 py-2 space-y-8">
      {logs.map((log, index) => {
        const badge = getActionBadge(log.action);
        const logDate = new Date(log.timestamp);
        
        return (
          <div key={log._id || index} className="relative pl-8 group">
            <span className={`absolute left-0 -translate-x-1/2 top-1.5 flex h-8 w-8 items-center justify-center rounded-full border shadow-sm transition-all duration-200 group-hover:scale-110 ${badge.color}`}>
              {badge.icon}
            </span>

            <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-sm transition-all duration-200 hover:border-slate-300 hover:shadow">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <h4 className="text-sm font-semibold text-slate-900">{badge.title}</h4>
                <time className="text-[11px] font-semibold text-slate-500 bg-slate-50 px-2 py-0.5 rounded border border-slate-100">
                  {logDate.toLocaleString()}
                </time>
              </div>

              <p className="text-sm text-slate-600 mb-3 leading-relaxed">{log.details}</p>

              <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs font-medium text-slate-400">
                <span className="flex items-center space-x-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-slate-300" />
                  <span>IP: {log.ipAddress}</span>
                </span>
                
                {log.userAgent && (
                  <span className="flex items-center space-x-1">
                    {getDeviceIcon(log.userAgent)}
                    <span>{formatBrowserName(log.userAgent)}</span>
                  </span>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};

// --- PDFVIEWER COMPONENT ---
export const PDFViewer = ({
  pdfUrl,
  mode = 'view',
  placement = { page: 1, x: 40, y: 70, width: 160, height: 60 },
  onChangePlacement,
  onSignClick,
  signatureImage,
}) => {
  const containerRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [showGuidelines, setShowGuidelines] = useState(false);

  const handleOverlayClick = (e) => {
    if (mode !== 'prepare') return;
    if (e.target.closest('.signature-box')) return;

    const rect = containerRef.current.getBoundingClientRect();
    const xPercentage = ((e.clientX - rect.left - placement.width / 2) / rect.width) * 100;
    const yPercentage = ((e.clientY - rect.top - placement.height / 2) / rect.height) * 100;

    const x = Math.max(0, Math.min(100 - (placement.width / rect.width) * 100, xPercentage));
    const y = Math.max(0, Math.min(100 - (placement.height / rect.height) * 100, yPercentage));

    if (onChangePlacement) {
      onChangePlacement({ ...placement, x, y });
    }
  };

  const handleMouseDown = (e) => {
    if (mode !== 'prepare') return;
    e.preventDefault();
    setIsDragging(true);
    setShowGuidelines(true);

    const boxRect = e.currentTarget.getBoundingClientRect();
    setDragOffset({
      x: e.clientX - boxRect.left,
      y: e.clientY - boxRect.top,
    });
  };

  useEffect(() => {
    const handleMouseMove = (e) => {
      if (!isDragging) return;

      const containerRect = containerRef.current.getBoundingClientRect();
      const newX = e.clientX - containerRect.left - dragOffset.x;
      const newY = e.clientY - containerRect.top - dragOffset.y;

      let xPercentage = (newX / containerRect.width) * 100;
      let yPercentage = (newY / containerRect.height) * 100;

      const widthPct = (placement.width / containerRect.width) * 100;
      const heightPct = (placement.height / containerRect.height) * 100;

      xPercentage = Math.max(0, Math.min(100 - widthPct, xPercentage));
      yPercentage = Math.max(0, Math.min(100 - heightPct, yPercentage));

      if (onChangePlacement) {
        onChangePlacement({ ...placement, x: xPercentage, y: yPercentage });
      }
    };

    const handleMouseUp = () => {
      setIsDragging(false);
      setShowGuidelines(false);
    };

    if (isDragging) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
    }

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging, dragOffset, placement, onChangePlacement]);

  const adjustSize = (w, h) => {
    if (onChangePlacement) {
      onChangePlacement({
        ...placement,
        width: Math.max(100, Math.min(250, w)),
        height: Math.max(40, Math.min(100, h)),
      });
    }
  };

  return (
    <div className="flex flex-col items-center w-full">
      {mode === 'prepare' && (
        <div className="mb-4 text-center space-y-1">
          <p className="text-xs font-bold text-brand-600 flex items-center justify-center gap-1.5 animate-pulse">
            <Sparkles className="w-4.5 h-4.5 text-brand-500" />
            Drag the box or click anywhere on the page to target the signature.
          </p>
          <div className="flex items-center justify-center gap-4 text-[10px] text-slate-500 bg-white px-3 py-1 rounded-full border shadow-sm">
            <span>Width: <strong>{placement.width}px</strong></span>
            <span>Height: <strong>{placement.height}px</strong></span>
          </div>
        </div>
      )}

      {mode === 'sign' && (
        <div className="mb-4 text-center">
          <p className="text-xs font-bold text-amber-600 flex items-center justify-center gap-1.5 animate-pulse bg-amber-50 px-4 py-1.5 rounded-full border border-amber-200 shadow-sm">
            <CheckSquare className="w-4 h-4" />
            Click on the yellow "SIGN HERE" area to seal the document.
          </p>
        </div>
      )}

      <div
        ref={containerRef}
        className="w-full max-w-2xl aspect-[1/1.3] bg-white border border-slate-300 rounded-2xl shadow-xl relative overflow-hidden group select-none transition-all duration-300 hover:shadow-2xl"
        style={{ touchAction: 'none' }}
      >
        {pdfUrl ? (
          <iframe
            src={`${pdfUrl}#toolbar=0&navpanes=0&scrollbar=0&view=Fit`}
            className={`w-full h-full border-0 absolute inset-0 ${
              mode !== 'view' ? 'pointer-events-none' : ''
            }`}
            title="Document Viewer"
          />
        ) : (
          <div className="absolute inset-0 bg-slate-100 flex items-center justify-center text-slate-400">
            No document loaded
          </div>
        )}

        {showGuidelines && (
          <>
            <div
              className="absolute left-0 right-0 border-t border-dashed border-brand-500/50 z-20 pointer-events-none"
              style={{ top: `${placement.y + (placement.height / 2 / (containerRef.current?.getBoundingClientRect().height || 1)) * 100}%` }}
            />
            <div
              className="absolute top-0 bottom-0 border-l border-dashed border-brand-500/50 z-20 pointer-events-none"
              style={{ left: `${placement.x + (placement.width / 2 / (containerRef.current?.getBoundingClientRect().width || 1)) * 100}%` }}
            />
          </>
        )}

        {mode !== 'view' && (
          <div
            onClick={handleOverlayClick}
            className={`absolute inset-0 z-10 ${
              mode === 'prepare' ? 'cursor-crosshair bg-slate-500/5 hover:bg-slate-500/8' : ''
            } transition-colors`}
          >
            <div
              className={`signature-box absolute border-2 rounded-xl flex flex-col items-center justify-center p-1 transition-all ${
                mode === 'prepare'
                  ? 'border-brand-500 bg-brand-50/90 text-brand-700 cursor-move hover:shadow-lg hover:shadow-brand-500/20'
                  : signatureImage
                  ? 'border-emerald-500 bg-emerald-50/95 text-emerald-800 shadow-lg'
                  : 'border-amber-500 bg-amber-50/95 text-amber-800 cursor-pointer animate-pulse hover:scale-102 hover:shadow-lg'
              } ${isDragging ? 'shadow-2xl scale-102 border-brand-600 bg-brand-100/95 z-30' : ''}`}
              style={{
                left: `${placement.x}%`,
                top: `${placement.y}%`,
                width: `${placement.width}px`,
                height: `${placement.height}px`,
              }}
              onMouseDown={mode === 'prepare' ? handleMouseDown : undefined}
              onClick={mode === 'sign' && !signatureImage ? onSignClick : undefined}
            >
              {mode === 'prepare' && (
                <>
                  <div className="absolute -top-3 left-2 px-1.5 py-0.5 bg-brand-500 text-[8px] font-bold text-white rounded uppercase tracking-wider flex items-center gap-1 shadow">
                    <Move className="w-2.5 h-2.5" />
                    <span>Target</span>
                  </div>
                  <span className="text-[10px] font-bold">Signer Box</span>
                  <span className="text-[7px] text-slate-500 font-mono mt-0.5">
                    ({Math.round(placement.x)}%, {Math.round(placement.y)}%)
                  </span>

                  <div 
                    className="absolute bottom-1 right-1 w-3 h-3 text-brand-400 cursor-se-resize flex items-center justify-center"
                    onMouseDown={(e) => {
                      e.stopPropagation();
                      e.preventDefault();
                      
                      const startX = e.clientX;
                      const startY = e.clientY;
                      const startWidth = placement.width;
                      const startHeight = placement.height;

                      const handleResizeMove = (moveEvt) => {
                        const newWidth = startWidth + (moveEvt.clientX - startX);
                        const newHeight = startHeight + (moveEvt.clientY - startY);
                        adjustSize(newWidth, newHeight);
                      };

                      const handleResizeUp = () => {
                        window.removeEventListener('mousemove', handleResizeMove);
                        window.removeEventListener('mouseup', handleResizeUp);
                      };

                      window.addEventListener('mousemove', handleResizeMove);
                      window.addEventListener('mouseup', handleResizeUp);
                    }}
                  >
                    <Maximize2 className="w-2 h-2 rotate-90" />
                  </div>
                </>
              )}

              {mode === 'sign' && (
                <>
                  {signatureImage ? (
                    <img
                      src={signatureImage}
                      alt="Signature"
                      className="w-full h-full object-contain pointer-events-none animate-fade-in"
                    />
                  ) : (
                    <>
                      <div className="absolute -top-3 left-2 px-1.5 py-0.5 bg-amber-500 text-[8px] font-bold text-white rounded uppercase tracking-wider flex items-center gap-1 shadow animate-bounce">
                        <CheckSquare className="w-2.5 h-2.5" />
                        <span>Sign Here</span>
                      </div>
                      <span className="text-xs font-bold uppercase tracking-wider">Click to Sign</span>
                      <span className="text-[8px] text-amber-600 font-medium">Interactive Digital Pad</span>
                    </>
                  )}
                </>
              )}
            </div>
          </div>
        )}
      </div>

      {mode === 'prepare' && (
        <div className="w-full max-w-2xl mt-4 bg-white p-4 rounded-xl border border-slate-200 shadow-sm grid grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex justify-between">
              <span>Box Width</span>
              <span className="text-slate-600">{placement.width}px</span>
            </label>
            <input
              type="range"
              min="100"
              max="250"
              value={placement.width}
              onChange={(e) => adjustSize(Number(e.target.value), placement.height)}
              className="w-full h-1 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-brand-500"
            />
          </div>
          
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex justify-between">
              <span>Box Height</span>
              <span className="text-slate-600">{placement.height}px</span>
            </label>
            <input
              type="range"
              min="40"
              max="100"
              value={placement.height}
              onChange={(e) => adjustSize(placement.width, Number(e.target.value))}
              className="w-full h-1 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-brand-500"
            />
          </div>
        </div>
      )}

      <div className="mt-3 flex items-center justify-between w-full max-w-2xl px-2 text-[10px] text-slate-400 font-semibold uppercase tracking-wider">
        <span>Format: standard A4 ratio</span>
        <span>Page {placement.page || 1} of 1</span>
      </div>
    </div>
  );
};
