import { useState, useCallback, DragEvent } from 'react';

interface UseDragDropReturn {
  isDragging: boolean;
  dragProps: {
    onDragOver: (e: DragEvent) => void;
    onDragEnter: (e: DragEvent) => void;
    onDragLeave: (e: DragEvent) => void;
    onDrop: (e: DragEvent) => void;
  };
}

/**
 * Reusable drag-and-drop hook for file drop zones.
 * @param onFileDrop Callback when a file is dropped.
 * @param acceptedExtensions Optional array of accepted extensions (e.g., ['.png', '.bmp']).
 */
export function useDragDrop(
  onFileDrop: (filePath: string) => void,
  acceptedExtensions?: string[]
): UseDragDropReturn {
  const [isDragging, setIsDragging] = useState(false);
  const dragCounterRef = { current: 0 };

  const onDragOver = useCallback((e: DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  }, []);

  const onDragEnter = useCallback((e: DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounterRef.current++;
    setIsDragging(true);
  }, []);

  const onDragLeave = useCallback((e: DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounterRef.current--;
    if (dragCounterRef.current <= 0) {
      dragCounterRef.current = 0;
      setIsDragging(false);
    }
  }, []);

  const onDrop = useCallback(
    (e: DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      dragCounterRef.current = 0;
      setIsDragging(false);

      const files = e.dataTransfer?.files;
      if (!files || files.length === 0) return;

      // Electron gives us the `path` property on File objects
      const file = files[0] as File & { path?: string };
      const filePath = file.path;

      if (!filePath) return;

      // Validate extension if filter is specified
      if (acceptedExtensions && acceptedExtensions.length > 0) {
        const ext = filePath.substring(filePath.lastIndexOf('.')).toLowerCase();
        if (!acceptedExtensions.some((a) => a.toLowerCase() === ext)) {
          return;
        }
      }

      onFileDrop(filePath);
    },
    [onFileDrop, acceptedExtensions]
  );

  return {
    isDragging,
    dragProps: { onDragOver, onDragEnter, onDragLeave, onDrop },
  };
}
