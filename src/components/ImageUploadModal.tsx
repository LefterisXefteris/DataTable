'use client';

import { CheckCircle2, FileImage, Loader2, Upload, X } from 'lucide-react';
import Image from 'next/image';
import { useRef, useState } from 'react';

type ParsedItem = {
  id: string;
  itemName: string;
  quantity: number;
  unit: string;
  confidence: number;
};

type ImageUploadModalProps = {
  onClose: () => void;
  onConfirm: (items: ParsedItem[]) => void;
};

export function ImageUploadModal({ onClose, onConfirm }: ImageUploadModalProps) {
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [parsedItems, setParsedItems] = useState<ParsedItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedImage(file);
      const url = URL.createObjectURL(file);
      setPreviewUrl(url);
      setError(null);
      setParsedItems([]);
    }
  };

  const handleProcessImage = async () => {
    if (!selectedImage) {
      return;
    }

    setIsProcessing(true);
    setError(null);

    try {
      // Convert image to base64
      const reader = new FileReader();
      reader.readAsDataURL(selectedImage);

      reader.onload = async () => {
        const base64Image = reader.result as string;

        try {
          // Use absolute path to avoid locale prefix issues
          const apiUrl = `${window.location.origin}/api/inventory/parse-image`;
          const response = await fetch(apiUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ image: base64Image }),
          });

          // Check if response is OK
          if (!response.ok) {
            const text = await response.text();
            console.error('API Error Response:', text);
            setError(`Server error (${response.status}): ${text.substring(0, 100)}`);
            setIsProcessing(false);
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
            setIsProcessing(false);
            return;
          }

          // Handle new response format
          if (data.success && data.data?.items) {
            setParsedItems(data.data.items.map((item: any) => ({ ...item, id: crypto.randomUUID() })));
          } else if (data.success && data.items) {
            // Legacy format fallback
            setParsedItems(data.items.map((item: any) => ({ ...item, id: crypto.randomUUID() })));
          } else {
            setError(data.error || 'Failed to process image. Please ensure the image contains business-related inventory data.');
          }
        } catch (fetchError) {
          console.error('Fetch error:', fetchError);
          setError('Network error. Please check your connection.');
          setIsProcessing(false);
        }
      };

      reader.onerror = () => {
        setError('Failed to read image file');
        setIsProcessing(false);
      };
    } catch (err) {
      setError('Error processing image. Please try again.');
      console.error('Image processing error:', err);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleConfirm = () => {
    onConfirm(parsedItems);
    onClose();
  };

  const handleRemoveItem = (index: number) => {
    setParsedItems(items => items.filter((_, i) => i !== index));
  };

  const handleEditItem = (index: number, field: keyof ParsedItem, value: string | number) => {
    setParsedItems(items =>
      items.map((item, i) =>
        i === index ? { ...item, [field]: value } : item,
      ),
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm">
      <div className="relative max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-border bg-card p-6 shadow-2xl">
        {/* Header */}
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-foreground">Upload Stock Count Photo</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Upload business inventory data - AI will extract items automatically
            </p>
            <p className="mt-1 text-xs text-muted-foreground/80">
              Accepts: inventory lists, handwritten counts, spreadsheet screenshots
            </p>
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
                  PNG, JPG up to 10MB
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
                        setParsedItems([]);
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
                {parsedItems.length === 0 && !isProcessing && (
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
                      Extracting inventory items with gpt-4o-mini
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

                {/* Parsed Items */}
                {parsedItems.length > 0 && (
                  <div className="rounded-xl border border-border bg-card p-6">
                    <div className="mb-4 flex items-center gap-2">
                      <CheckCircle2 className="h-5 w-5 text-green-500" />
                      <h3 className="text-lg font-semibold text-foreground">
                        Found
                        {' '}
                        {parsedItems.length}
                        {' '}
                        items
                      </h3>
                      <span className="text-sm text-muted-foreground">
                        (Review and edit before adding)
                      </span>
                    </div>

                    <div className="max-h-64 space-y-2 overflow-y-auto">
                      {parsedItems.map((item, index) => (
                        <div
                          key={item.id}
                          className="flex items-center gap-3 rounded-lg border border-border bg-card/50 p-3"
                        >
                          <div className="grid flex-1 grid-cols-3 gap-3">
                            <input
                              type="text"
                              value={item.itemName}
                              onChange={e => handleEditItem(index, 'itemName', e.target.value)}
                              className="rounded border border-input bg-background px-3 py-2 text-sm text-foreground focus:ring-1 focus:ring-ring focus:outline-none"
                              placeholder="Item name"
                            />
                            <input
                              type="number"
                              value={item.quantity}
                              onChange={e => handleEditItem(index, 'quantity', Number(e.target.value))}
                              className="rounded border border-input bg-background px-3 py-2 text-sm text-foreground focus:ring-1 focus:ring-ring focus:outline-none"
                              placeholder="Quantity"
                            />
                            <input
                              type="text"
                              value={item.unit}
                              onChange={e => handleEditItem(index, 'unit', e.target.value)}
                              className="rounded border border-input bg-background px-3 py-2 text-sm text-foreground focus:ring-1 focus:ring-ring focus:outline-none"
                              placeholder="Unit"
                            />
                          </div>
                          <button
                            onClick={() => handleRemoveItem(index)}
                            className="rounded p-2 text-red-500 hover:bg-red-500/10 dark:text-red-400"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>
                      ))}
                    </div>

                    <div className="mt-6 flex gap-3">
                      <button
                        onClick={onClose}
                        className="flex-1 rounded-lg border border-border bg-secondary px-6 py-3 font-medium text-secondary-foreground transition-all hover:bg-secondary/80"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={handleConfirm}
                        disabled={parsedItems.length === 0}
                        className="flex-1 rounded-lg bg-linear-to-r from-red-600 to-red-700 px-6 py-3 font-medium text-white shadow-lg shadow-red-500/30 transition-all hover:from-red-500 hover:to-red-600 disabled:opacity-50"
                      >
                        Add
                        {' '}
                        {parsedItems.length}
                        {' '}
                        Items to Inventory
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
      </div>
    </div>
  );
}
