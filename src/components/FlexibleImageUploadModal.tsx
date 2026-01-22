'use client';

import type { ColumnDefinition } from '@/app/[locale]/datatable/types';
import { CheckCircle2, FileImage, Loader2, Upload, X } from 'lucide-react';
import Image from 'next/image';
import { useRef, useState } from 'react';

type ExtractedData = {
  columns: ColumnDefinition[];
  rows: Record<string, any>[];
  dataType?: string;
  confidence?: number;
  sheetName?: string;
};

type FlexibleImageUploadModalProps = {
  onClose: () => void;
  onConfirm: (data: ExtractedData, mode: 'create' | 'merge') => void;
  activeSheetName?: string;
};

export function FlexibleImageUploadModal({ onClose, onConfirm, activeSheetName }: FlexibleImageUploadModalProps) {
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [extractedData, setExtractedData] = useState<ExtractedData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sheetName, setSheetName] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedImage(file);
      const url = URL.createObjectURL(file);
      setPreviewUrl(url);
      setError(null);
      setExtractedData(null);
    }
  };

  // Helper to compress image before upload
  const compressImage = async (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const img = new window.Image();
      img.src = URL.createObjectURL(file);
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;

        // Max dimension 2048px (standard for GPT-4o Vision optimization)
        const MAX_DIMENSION = 2048;
        if (width > MAX_DIMENSION || height > MAX_DIMENSION) {
          if (width > height) {
            height *= MAX_DIMENSION / width;
            width = MAX_DIMENSION;
          } else {
            width *= MAX_DIMENSION / height;
            height = MAX_DIMENSION;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Failed to get canvas context'));
          return;
        }

        // Draw white background (prevent transparency issues)
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);

        // Compress to JPEG at 0.7 quality (good balance)
        const dataUrl = canvas.toDataURL('image/jpeg', 0.7);
        resolve(dataUrl);
      };
      img.onerror = () => reject(new Error('Image load failed'));
    });
  };

  const handleProcessImage = async () => {
    if (!selectedImage) {
      return;
    }

    setIsProcessing(true);
    setError(null);

    try {
      // Compress image client-side to avoid payload limits
      const base64Image = await compressImage(selectedImage);

      // Use absolute path to avoid locale prefix issues
      const apiUrl = `${window.location.origin}/api/inventory/parse-image`;
      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image: base64Image }),
      });

      // Check if response is OK
      if (!response.ok) {
        let errorText = await response.text();
        console.error('API Error Response:', errorText);

        // Identify common errors
        if (response.status === 413) {
          errorText = 'Image is still too large. Please try a smaller image.';
        } else if (response.status === 504) {
          errorText = 'Processing timed out. The table might be too complex.';
        }

        setError(`Error (${response.status}): ${errorText.substring(0, 100)}`);
        return;
      }

      // Get response text first
      const responseText = await response.text();

      // Try to parse JSON
      let data;
      try {
        data = JSON.parse(responseText);
      } catch {
        console.error('JSON Parse Error. Response was:', responseText);
        setError('Server returned invalid response. Check console for details.');
        return;
      }

      // Handle the response
      if (data.success && data.data) {
        const extractedResult = {
          columns: data.data.columns || [],
          rows: (data.data.rows || []).map((row: any, index: number) => ({
            ...row,
            _id: `temp-${Date.now()}-${index}`,
          })),
          dataType: data.data.dataType,
          confidence: data.data.confidence,
        };
        setExtractedData(extractedResult);

        // Generate default sheet name (avoid colons for Excel compatibility)
        const now = new Date();
        const day = String(now.getDate()).padStart(2, '0');
        const month = now.toLocaleString('en-GB', { month: 'short' });
        const hour = String(now.getHours()).padStart(2, '0');
        const minute = String(now.getMinutes()).padStart(2, '0');
        const timestamp = `${day} ${month} ${hour}h${minute}`;
        const defaultName = `${extractedResult.dataType || 'Custom'} - ${timestamp}`;
        setSheetName(defaultName);
      } else {
        setError(data.error || 'Failed to process image. Please ensure the image contains business-related data.');
      }
    } catch (err) {
      setError('Error processing image. Please try again.');
      console.error('Image processing error:', err);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleConfirm = (mode: 'create' | 'merge') => {
    if (extractedData) {
      if (mode === 'create' && !sheetName.trim()) {
        return;
      }

      onConfirm({ ...extractedData, sheetName: mode === 'create' ? sheetName.trim() : undefined }, mode);
      onClose();
    }
  };

  const handleRemoveRow = (index: number) => {
    if (extractedData) {
      setExtractedData({
        ...extractedData,
        rows: extractedData.rows.filter((_, i) => i !== index),
      });
    }
  };

  const handleEditCell = (rowIndex: number, columnId: string, value: any) => {
    if (extractedData) {
      setExtractedData({
        ...extractedData,
        rows: extractedData.rows.map((row, i) =>
          i === rowIndex ? { ...row, [columnId]: value } : row,
        ),
      });
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm">
      <div className="relative max-h-[90vh] w-full max-w-6xl overflow-y-auto rounded-2xl border border-border bg-card p-6 shadow-2xl">
        {/* Header */}
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-semibold tracking-tight text-foreground">Import Data from Image</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              AI automatically detects columns and extracts data from your photos.
            </p>

            <div className="mt-3 flex flex-wrap gap-2">
              {['Spreadsheets', 'Handwritten Tables', 'Invoices', 'Receipts'].map(item => (
                <span key={item} className="inline-flex items-center rounded-md bg-secondary px-2 py-1 text-xs font-medium text-secondary-foreground ring-1 ring-border ring-inset">
                  {item}
                </span>
              ))}
            </div>

            <div className="mt-4 flex items-center gap-2 rounded-md bg-blue-500/10 px-3 py-2 text-xs text-blue-400 ring-1 ring-blue-500/20 ring-inset">
              <span className="text-base">📄</span>
              <span className="font-medium">Creates a new custom sheet with extracted data</span>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-2 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Upload Area */}
        {!previewUrl
          ? (
              <div
                role="button"
                tabIndex={0}
                onClick={() => fileInputRef.current?.click()}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    fileInputRef.current?.click();
                  }
                }}
                className="cursor-pointer rounded-xl border-2 border-dashed border-border bg-muted/50 p-12 text-center transition-all hover:border-red-500/50 hover:bg-muted"
              >
                <Upload className="mx-auto h-16 w-16 text-muted-foreground" />
                <p className="mt-4 text-lg font-medium text-foreground">Click to upload image</p>
                <p className="mt-2 text-sm text-muted-foreground">
                  PNG, JPG up to 5MB
                </p>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleImageSelect}
                  className="hidden"
                />
              </div>
            )
          : (
              <div className="space-y-6">
                {/* Image Preview */}
                <div className="relative rounded-xl border border-border bg-card p-4">
                  <div className="mb-2 flex items-center justify-between">
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <FileImage className="h-4 w-4" />
                      <span>{selectedImage?.name}</span>
                    </div>
                    <button
                      onClick={() => {
                        setPreviewUrl(null);
                        setSelectedImage(null);
                        setExtractedData(null);
                      }}
                      className="text-sm text-red-500 hover:text-red-600 dark:text-red-400 dark:hover:text-red-300"
                    >
                      Change Image
                    </button>
                  </div>
                  <div className="relative h-64 w-full">
                    <Image
                      src={previewUrl}
                      alt="Preview"
                      fill
                      className="rounded-lg object-contain"
                    />
                  </div>
                </div>

                {/* Process Button */}
                {!extractedData && !isProcessing && (
                  <button
                    onClick={handleProcessImage}
                    disabled={isProcessing}
                    className="w-full rounded-lg bg-linear-to-r from-red-600 to-red-700 px-6 py-3 font-medium text-white shadow-lg shadow-red-500/30 transition-all hover:from-red-500 hover:to-red-600 disabled:opacity-50"
                  >
                    Process Image with AI
                  </button>
                )}

                {/* Processing State */}
                {isProcessing && (
                  <div className="rounded-xl border border-border bg-card p-8 text-center">
                    <Loader2 className="mx-auto h-12 w-12 animate-spin text-red-500" />
                    <p className="mt-4 text-lg font-medium text-foreground">AI is analyzing your image...</p>
                    <p className="mt-2 text-sm text-muted-foreground">
                      Detecting columns and extracting data with gpt-4o-mini
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      This usually takes 2-4 seconds
                    </p>
                  </div>
                )}

                {/* Error State */}
                {error && (
                  <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-center">
                    <p className="text-sm text-red-500 dark:text-red-400">{error}</p>
                  </div>
                )}

                {/* Extracted Data */}
                {extractedData && extractedData.rows.length > 0 && (
                  <div className="rounded-xl border border-border bg-card p-6">
                    <div className="mb-4 flex items-center gap-2">
                      <CheckCircle2 className="h-5 w-5 text-green-500" />
                      <h3 className="text-lg font-semibold text-foreground">
                        Found
                        {' '}
                        {extractedData.rows.length}
                        {' '}
                        rows with
                        {' '}
                        {extractedData.columns.length}
                        {' '}
                        columns
                      </h3>
                      {extractedData.dataType && (
                        <span className="ml-auto rounded-full bg-blue-500/10 px-3 py-1 text-xs text-blue-400">
                          {extractedData.dataType}
                        </span>
                      )}
                    </div>

                    <div className="max-h-96 overflow-auto">
                      <table className="w-full">
                        <thead className="sticky top-0 bg-secondary">
                          <tr>
                            {extractedData.columns.map(col => (
                              <th
                                key={col.id}
                                className="border-b border-border px-3 py-2 text-left text-sm font-medium text-muted-foreground"
                              >
                                {col.name}
                                <span className="ml-1 text-xs text-muted-foreground/70">
                                  (
                                  {col.type}
                                  )
                                </span>
                              </th>
                            ))}
                            <th className="border-b border-border px-3 py-2 text-right text-sm font-medium text-muted-foreground">
                              Actions
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {extractedData.rows.map((row, rowIndex) => (
                            <tr key={row._id || `row-${rowIndex}`} className="border-b border-border/50">
                              {extractedData.columns.map(col => (
                                <td key={`cell-${rowIndex}-${col.id}`} className="px-3 py-2">
                                  <input
                                    type={col.type === 'number' ? 'number' : 'text'}
                                    value={row[col.id] || ''}
                                    onChange={e =>
                                      handleEditCell(
                                        rowIndex,
                                        col.id,
                                        col.type === 'number' ? Number(e.target.value) : e.target.value,
                                      )}
                                    className="w-full rounded border border-input bg-background px-2 py-1 text-sm text-foreground focus:ring-1 focus:ring-ring focus:outline-none"
                                  />
                                </td>
                              ))}
                              <td className="px-3 py-2 text-right">
                                <button
                                  onClick={() => handleRemoveRow(rowIndex)}
                                  className="rounded p-1 text-red-500 hover:bg-red-500/10 dark:text-red-400"
                                >
                                  <X className="h-4 w-4" />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {/* Sheet Name Input */}
                    <div className="mt-6">
                      <label htmlFor="sheetNameInput" className="mb-2 block text-sm font-medium text-muted-foreground">
                        Sheet Name
                      </label>
                      <input
                        id="sheetNameInput"
                        type="text"
                        value={sheetName}
                        onChange={e => setSheetName(e.target.value)}
                        placeholder="Enter sheet name..."
                        className="w-full rounded-lg border border-input bg-background px-4 py-2.5 text-foreground placeholder-muted-foreground focus:border-red-500 focus:ring-1 focus:ring-red-500 focus:outline-none"
                      />
                    </div>

                    <div className="mt-4 flex gap-3">
                      <button
                        onClick={onClose}
                        className="flex-1 rounded-lg border border-border bg-secondary px-6 py-3 font-medium text-secondary-foreground transition-all hover:bg-secondary/80"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={() => handleConfirm('create')}
                        disabled={extractedData.rows.length === 0 || !sheetName.trim()}
                        className="flex-1 rounded-lg bg-linear-to-r from-red-600 to-red-700 px-6 py-3 font-medium text-white shadow-lg shadow-red-500/30 transition-all hover:from-red-500 hover:to-red-600 disabled:opacity-50"
                      >
                        Create New Sheet
                      </button>

                      {activeSheetName && (
                        <button
                          onClick={() => handleConfirm('merge')}
                          disabled={extractedData.rows.length === 0}
                          className="flex-1 rounded-lg bg-linear-to-r from-blue-600 to-blue-700 px-6 py-3 font-medium text-white shadow-lg shadow-blue-500/30 transition-all hover:from-blue-500 hover:to-blue-600 disabled:opacity-50"
                        >
                          Merge into
                          {' '}
                          {activeSheetName}
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}
      </div>
    </div>
  );
}
