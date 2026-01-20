/**
 * Camera Upload Modal Component
 *
 * Allows users to:
 * 1. Take a photo with their camera OR upload an image
 * 2. AI extracts business data from the image
 * 3. Creates a new sheet with the extracted data
 *
 * Cost-protected: Only accepts business-relevant images
 */

'use client';

import { Camera, Loader2, Upload, X } from 'lucide-react';
import Image from 'next/image';
import { useRef, useState } from 'react';
import { Button } from './ui/button';

type CameraUploadModalProps = {
  onClose: () => void;
  onSuccess: (result: {
    sheetName: string;
    dataType: string;
    columns: any[];
    rows: any[];
  }) => void;
};

export function CameraUploadModal({ onClose, onSuccess }: CameraUploadModalProps) {
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  /**
   * Handles file selection (either from camera or file picker)
   */
  const handleFileSelect = async (file: File) => {
    setError(null);
    setIsProcessing(true);

    try {
      // Step 1: Show preview
      const reader = new FileReader();
      reader.onload = (e) => {
        setPreview(e.target?.result as string);
      };
      reader.readAsDataURL(file);

      // Step 2: Upload to server and process with AI
      const formData = new FormData();
      formData.append('image', file);

      const response = await fetch('/api/ai/extract-from-image', {
        method: 'POST',
        body: formData,
      });

      const result = await response.json();

      // Step 3: Check if successful
      if (!response.ok) {
        throw new Error(result.error || 'Failed to process image');
      }

      if (!result.isBusinessData) {
        throw new Error(
          result.rejectionReason || 'This image doesn\'t contain business data. Please upload a photo of inventory, menu, contacts, or other business information.',
        );
      }

      // Step 4: Success! Pass data back to parent
      onSuccess({
        sheetName: result.suggestedName || `${result.dataType} Sheet`,
        dataType: result.dataType,
        columns: result.columns,
        rows: result.rows,
      });

      onClose();
    } catch (err) {
      console.error('Error processing image:', err);
      setError(err instanceof Error ? err.message : 'Failed to process image');
      setPreview(null);
    } finally {
      setIsProcessing(false);
    }
  };

  /**
   * Handles camera button click
   */
  const handleCameraClick = () => {
    cameraInputRef.current?.click();
  };

  /**
   * Handles upload button click
   */
  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm">
      <div className="relative w-full max-w-lg rounded-lg border border-border bg-card p-6 shadow-xl">
        {/* Close button */}
        <button
          onClick={onClose}
          disabled={isProcessing}
          className="absolute top-4 right-4 text-muted-foreground hover:text-foreground disabled:opacity-50"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Header */}
        <div className="mb-6">
          <h2 className="text-2xl font-semibold text-foreground">
            Create Sheet from Image
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Take a photo or upload an image of business data (inventory, menu, contacts, etc.)
          </p>
        </div>

        {/* Preview or upload options */}
        {preview
          ? (
            /* Image preview */
              <div className="mb-4">
                <Image
                  src={preview}
                  alt="Preview"
                  width={500}
                  height={300}
                  className="w-full rounded-lg border border-border object-contain"
                />
              </div>
            )
          : (
            /* Upload options */
              <div className="mb-6 grid grid-cols-2 gap-4">
                {/* Camera button */}
                <button
                  onClick={handleCameraClick}
                  disabled={isProcessing}
                  className="flex flex-col items-center justify-center gap-3 rounded-lg border-2 border-dashed border-border bg-muted/50 p-8 transition-colors hover:border-blue-500 hover:bg-muted disabled:opacity-50"
                >
                  <Camera className="h-12 w-12 text-blue-500" />
                  <span className="text-sm font-medium text-foreground">Take Photo</span>
                </button>

                {/* Upload button */}
                <button
                  onClick={handleUploadClick}
                  disabled={isProcessing}
                  className="flex flex-col items-center justify-center gap-3 rounded-lg border-2 border-dashed border-border bg-muted/50 p-8 transition-colors hover:border-green-500 hover:bg-muted disabled:opacity-50"
                >
                  <Upload className="h-12 w-12 text-green-500" />
                  <span className="text-sm font-medium text-foreground">Upload Image</span>
                </button>
              </div>
            )}

        {/* Hidden file inputs */}
        <input
          ref={cameraInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) {
              handleFileSelect(file);
            }
          }}
        />
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) {
              handleFileSelect(file);
            }
          }}
        />

        {/* Processing indicator */}
        {isProcessing && (
          <div className="mb-4 rounded-lg border border-blue-500/50 bg-blue-500/10 p-4">
            <div className="flex items-center gap-3">
              <Loader2 className="h-5 w-5 animate-spin text-blue-500" />
              <div>
                <p className="text-sm font-medium text-blue-500">
                  Processing image with AI...
                </p>
                <p className="text-xs text-muted-foreground">
                  Extracting business data. This may take a few seconds.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Error message */}
        {error && (
          <div className="mb-4 rounded-lg border border-red-500/50 bg-red-500/10 p-4">
            <p className="text-sm font-medium text-red-500 dark:text-red-400">Error</p>
            <p className="mt-1 text-sm text-muted-foreground">{error}</p>
          </div>
        )}

        {/* Info */}
        <div className="rounded-lg border border-border bg-muted/50 p-4">
          <p className="text-xs font-medium text-foreground">
            ✨ What images work best:
          </p>
          <ul className="mt-2 space-y-1 text-xs text-muted-foreground">
            <li>• Inventory lists or stock sheets</li>
            <li>• Menu items or price lists</li>
            <li>• Contact or employee rosters</li>
            <li>• Product catalogs</li>
            <li>• Any table or list of business data</li>
          </ul>
          <p className="mt-3 text-xs text-muted-foreground/80">
            💡 Tip: Make sure the text is clear and readable. Max 5MB, JPEG/PNG/WebP only.
          </p>
        </div>

        {/* Cancel button */}
        <div className="mt-6 flex justify-end">
          <Button
            variant="outline"
            onClick={onClose}
            disabled={isProcessing}
          >
            Cancel
          </Button>
        </div>
      </div>
    </div>
  );
}
