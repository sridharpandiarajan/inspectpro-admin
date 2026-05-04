import { useEffect } from 'react';
import {
  X,
  ChevronLeft,
  ChevronRight,
  Trash2,
  Download,
  ExternalLink,
} from 'lucide-react';
import type { AdminInspectionSummary } from '../api/inspections';

interface LightboxProps {
  inspection: AdminInspectionSummary | null;
  onClose: () => void;
  onPrev?: () => void;
  onNext?: () => void;
  onDelete?: (i: AdminInspectionSummary) => void;
  hasPrev?: boolean;
  hasNext?: boolean;
}

export default function Lightbox({
  inspection,
  onClose,
  onPrev,
  onNext,
  onDelete,
  hasPrev,
  hasNext,
}: LightboxProps) {
  // Keyboard nav: ←/→ navigate, Esc closes
  useEffect(() => {
    if (!inspection) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowLeft' && hasPrev && onPrev) onPrev();
      else if (e.key === 'ArrowRight' && hasNext && onNext) onNext();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [inspection, onClose, onPrev, onNext, hasPrev, hasNext]);

  if (!inspection) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/90 flex flex-col">
      {/* Top bar */}
      <div className="flex items-center justify-between px-6 py-4 text-white">
        <div className="min-w-0 mr-4">
          <p className="text-sm font-semibold truncate">
            {inspection.level} • {inspection.object}
          </p>
          <p className="text-xs text-gray-400 truncate">
            {inspection.ownerName || inspection.ownerEmail || 'Unknown'} •{' '}
            {inspection.projectName || (
              <span className="italic">Orphaned project</span>
            )}
          </p>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {inspection.imageUrl && (
            <>
              
                href={inspection.imageUrl}
                target="_blank"
                rel="noreferrer"
                className="p-2 text-gray-300 hover:text-white hover:bg-white/10 rounded-lg"
                title="Open original"
              
                <ExternalLink className="w-4 h-4" />
              <a>
              
                href={inspection.imageUrl} 
                download
                target="_blank"
                rel="noreferrer"
                className="p-2 text-gray-300 hover:text-white hover:bg-white/10 rounded-lg"
                title="Download"
    
                <Download className="w-4 h-4" />
              </a>
            </>
          )}
          {onDelete && (
            <button
              onClick={() => onDelete(inspection)}
              className="p-2 text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-lg"
              title="Delete inspection"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
          <button
            onClick={onClose}
            className="p-2 text-gray-300 hover:text-white hover:bg-white/10 rounded-lg ml-2"
            title="Close (Esc)"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Image area */}
      <div
        className="flex-1 flex items-center justify-center px-6 pb-6 select-none"
        onClick={onClose}
      >
        {/* Prev button */}
        {hasPrev && onPrev && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onPrev();
            }}
            className="absolute left-4 top-1/2 -translate-y-1/2 p-3 bg-white/10 hover:bg-white/20 text-white rounded-full"
            title="Previous (←)"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>
        )}

        {/* Image */}
        {inspection.imageUrl ? (
          <img
            src={inspection.imageUrl}
            alt=""
            className="max-h-full max-w-full object-contain"
            referrerPolicy="no-referrer"
            onClick={(e) => e.stopPropagation()}
          />
        ) : (
          <div className="text-gray-400">No image</div>
        )}

        {/* Next button */}
        {hasNext && onNext && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onNext();
            }}
            className="absolute right-4 top-1/2 -translate-y-1/2 p-3 bg-white/10 hover:bg-white/20 text-white rounded-full"
            title="Next (→)"
          >
            <ChevronRight className="w-6 h-6" />
          </button>
        )}
      </div>

      {/* Bottom info bar */}
      {inspection.description && (
        <div className="px-6 py-4 bg-black/50 border-t border-white/10 text-sm text-gray-200">
          {inspection.description}
        </div>
      )}
    </div>
  );
}