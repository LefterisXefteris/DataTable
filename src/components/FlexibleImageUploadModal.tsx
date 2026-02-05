'use client';

import type { ColumnDefinition } from '@/app/[locale]/datatable/types';
import { CheckCircle2, FileText, Loader2, Plus, Trash2, Upload } from 'lucide-react';
import Image from 'next/image';
import { useRef, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';

type ExtractedData = {
  id?: string;
  columns: ColumnDefinition[];
  rows: Record<string, any>[];
  dataType?: string;
  confidence?: number;
  sheetName?: string;
};

type FlexibleImageUploadModalProps = {
  onCloseAction: () => void;
  onConfirmAction: (data: ExtractedData, mode: 'create' | 'merge') => void;
  activeSheetName?: string;
};

export function FlexibleImageUploadModal({ onCloseAction, onConfirmAction, activeSheetName }: FlexibleImageUploadModalProps) {
  const [selectedImages, setSelectedImages] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [extractedResults, setExtractedResults] = useState<ExtractedData[] | null>(null);
  const [activeResultIndex, setActiveResultIndex] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const MAX_IMAGES = 12;

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) {
      return;
    }

    if (selectedImages.length + files.length > MAX_IMAGES) {
      setError(`You can only upload up to ${MAX_IMAGES} images.`);
      return;
    }

    const newPreviews = files.map(file => URL.createObjectURL(file));
    setSelectedImages(prev => [...prev, ...files]);
    setPreviews(prev => [...prev, ...newPreviews]);
    setError(null);
    setExtractedResults(null);
    setActiveResultIndex(0);

    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const removeImage = (index: number) => {
    setSelectedImages(prev => prev.filter((_, i) => i !== index));
    setPreviews((prev) => {
      URL.revokeObjectURL(prev[index]!);
      return prev.filter((_, i) => i !== index);
    });
    setExtractedResults(null);
    setActiveResultIndex(0);
  };

  const compressImage = async (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const img = new window.Image();
      img.src = URL.createObjectURL(file);
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;
        const MAX_DIMENSION = 1600;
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
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.7));
      };
      img.onerror = () => reject(new Error('Image load failed'));
    });
  };

  const handleProcessImage = async () => {
    if (selectedImages.length === 0) {
      return;
    }

    setIsProcessing(true);
    setError(null);

    try {
      const compressedImages = await Promise.all(selectedImages.map(compressImage));
      const apiUrl = `${window.location.origin}/api/inventory/parse-image`;

      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ images: compressedImages }),
      });

      if (!response.ok) {
        let errorText = await response.text();
        if (response.status === 413) {
          errorText = 'Images are too large.';
        } else if (response.status === 504) {
          errorText = 'Processing timed out.';
        }
        setError(`Error (${response.status}): ${errorText.substring(0, 100)}`);
        return;
      }

      const responseText = await response.text();
      let data;
      try {
        data = JSON.parse(responseText);
      } catch {
        setError('Server returned invalid response.');
        return;
      }

      if (data.success && data.data) {
        // Ensure data.data is an array
        const resultsArray = Array.isArray(data.data) ? data.data : [data.data];

        const processedResults: ExtractedData[] = resultsArray.map((res: any, idx: number) => {
          // Generate default name
          const now = new Date();
          const day = String(now.getDate()).padStart(2, '0');
          const month = now.toLocaleString('en-GB', { month: 'short' });
          const hour = String(now.getHours()).padStart(2, '0');
          const minute = String(now.getMinutes()).padStart(2, '0');
          const timestamp = `${day} ${month} ${hour}h${minute}`;
          const defaultName = res.sheetName || `${res.dataType || 'Sheet'} ${idx + 1} - ${timestamp}`;

          return {
            id: `sheet-${Date.now()}-${idx}`,
            columns: res.columns || [],
            rows: (res.rows || []).map((row: any, rIdx: number) => ({
              ...row,
              _id: `temp-${Date.now()}-${idx}-${rIdx}`,
            })),
            dataType: res.dataType,
            confidence: res.confidence,
            sheetName: defaultName,
          };
        });

        setExtractedResults(processedResults);
        setActiveResultIndex(0);
      } else {
        setError(data.error || 'Failed to process images.');
      }
    } catch (err) {
      setError('Error processing images. Please try again.');
      console.error(err);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleConfirm = (mode: 'create' | 'merge') => {
    if (extractedResults && extractedResults.length > 0) {
      // Validate names
      const hasEmptyNames = extractedResults.some(r => !r.sheetName?.trim());
      if (mode === 'create' && hasEmptyNames) {
        setError('Please provide a name for all sheets.');
        return;
      }

      // Casting to any to ensure compatibility with parent component which expects array
      onConfirmAction(extractedResults as any, mode);
      onCloseAction();
    }
  };

  const handleRemoveRow = (resultIndex: number, rowIndex: number) => {
    if (extractedResults) {
      const newResults = [...extractedResults];
      if (newResults[resultIndex]) {
        newResults[resultIndex]!.rows = newResults[resultIndex]!.rows.filter((_, i) => i !== rowIndex);
        setExtractedResults(newResults);
      }
    }
  };

  const handleEditCell = (resultIndex: number, rowIndex: number, columnId: string, value: any) => {
    if (extractedResults) {
      const newResults = [...extractedResults];
      if (newResults[resultIndex]) {
        newResults[resultIndex]!.rows = newResults[resultIndex]!.rows.map((row, i) =>
          i === rowIndex ? { ...row, [columnId]: value } : row,
        );
        setExtractedResults(newResults);
      }
    }
  };

  const handleSheetNameChange = (index: number, name: string) => {
    if (extractedResults) {
      const newResults = [...extractedResults];
      if (newResults[index]) {
        newResults[index]!.sheetName = name;
        setExtractedResults(newResults);
      }
    }
  };

  const activeResult = extractedResults ? extractedResults[activeResultIndex] : null;

  return (
    <Dialog open onOpenChange={open => !open && onCloseAction()}>
      <DialogContent className="flex max-h-[90vh] max-w-6xl flex-col overflow-hidden p-6 outline-none">
        <DialogHeader className="mb-2 shrink-0">
          <DialogTitle className="text-xl">Import Data from Images</DialogTitle>
          <DialogDescription>
            Extract tabular data from up to
            {' '}
            {MAX_IMAGES}
            {' '}
            images.
          </DialogDescription>
        </DialogHeader>

        <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto pr-1">
          {/* Header Controls */}
          <div className="flex shrink-0 items-center justify-between">
            <div className="flex flex-wrap gap-2">
              {['Spreadsheets', 'Handwritten Tables', 'Invoices', 'Receipts'].map(item => (
                <Badge key={item} variant="secondary" className="font-normal">
                  {item}
                </Badge>
              ))}
            </div>
          </div>

          {!extractedResults && !isProcessing && previews.length === 0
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
                  className="cursor-pointer rounded-xl border-2 border-dashed border-border bg-muted/50 p-12 text-center transition-all hover:border-primary/50 hover:bg-muted"
                >
                  <Upload className="mx-auto h-16 w-16 text-muted-foreground" />
                  <p className="mt-4 text-lg font-medium">Click to upload images</p>
                  <p className="mt-2 text-sm text-muted-foreground">
                    PNG, JPG up to 5MB each. Max
                    {' '}
                    {MAX_IMAGES}
                    {' '}
                    images.
                  </p>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleImageSelect}
                    className="hidden"
                  />
                </div>
              )
            : (
                <div className="space-y-6">
                  {/* Image Previews */}
                  {!extractedResults && (
                    <div className="grid shrink-0 grid-cols-2 gap-4 md:grid-cols-4 lg:grid-cols-6">
                      {previews.map((url, index) => (
                        <Card key={url} className="group relative aspect-square overflow-hidden">
                          <CardContent className="h-full p-0">
                            <Image src={url} alt={`Preview ${index + 1}`} fill className="object-cover" />
                            <Button
                              size="icon"
                              variant="destructive"
                              className="absolute top-1 right-1 h-6 w-6 opacity-0 transition-opacity group-hover:opacity-100"
                              onClick={() => removeImage(index)}
                            >
                              <Trash2 className="h-3 w-3" />
                            </Button>
                          </CardContent>
                        </Card>
                      ))}
                      {previews.length < MAX_IMAGES && (
                        <button
                          onClick={() => fileInputRef.current?.click()}
                          className="flex aspect-square flex-col items-center justify-center rounded-lg border-2 border-dashed border-border bg-background text-muted-foreground transition-colors hover:border-primary hover:text-primary"
                        >
                          <Plus className="h-8 w-8" />
                          <span className="mt-2 text-xs font-medium">Add Image</span>
                          <input
                            ref={fileInputRef}
                            type="file"
                            accept="image/*"
                            multiple
                            onChange={handleImageSelect}
                            className="hidden"
                          />
                        </button>
                      )}
                    </div>
                  )}

                  {/* Process Button */}
                  {!extractedResults && !isProcessing && (
                    <Button
                      onClick={handleProcessImage}
                      disabled={isProcessing}
                      className="w-full shrink-0 bg-linear-to-r from-red-600 to-red-700 text-white shadow-md hover:from-red-500 hover:to-red-600"
                      size="lg"
                    >
                      Process
                      {' '}
                      {selectedImages.length}
                      {' '}
                      Image
                      {selectedImages.length !== 1 ? 's' : ''}
                      {' '}
                      with AI
                    </Button>
                  )}

                  {/* Processing State */}
                  {isProcessing && (
                    <Card className="shrink-0 border-border bg-muted/30">
                      <CardContent className="flex flex-col items-center justify-center p-8 text-center">
                        <Loader2 className="mb-4 h-10 w-10 animate-spin text-primary" />
                        <p className="text-lg font-medium">
                          AI is analyzing
                          {' '}
                          {selectedImages.length}
                          {' '}
                          images...
                        </p>
                        <p className="mt-1 text-sm text-muted-foreground">Splitting unrelated data into separate sheets...</p>
                      </CardContent>
                    </Card>
                  )}

                  {/* Error State */}
                  {error && (
                    <div className="shrink-0 rounded-md bg-destructive/15 p-4 text-center">
                      <p className="text-sm font-medium text-destructive">{error}</p>
                    </div>
                  )}

                  {/* Results Tabs */}
                  {extractedResults && extractedResults.length > 0 && (
                    <div className="flex gap-2 overflow-x-auto pb-2">
                      {extractedResults.map((res, idx) => (
                        <Button
                          key={res.id || `sheet-${idx}`}
                          variant={activeResultIndex === idx ? 'default' : 'outline'}
                          onClick={() => setActiveResultIndex(idx)}
                          className="whitespace-nowrap"
                        >
                          {res.sheetName || `Sheet ${idx + 1}`}
                          <Badge variant="secondary" className="ml-2">{res.rows.length}</Badge>
                        </Button>
                      ))}
                    </div>
                  )}

                  {/* Extracted Data Table */}
                  {activeResult && activeResult.rows.length > 0 && (
                    <Card className="flex min-h-0 flex-col border-border shadow-sm">
                      <CardContent className="flex h-full flex-col overflow-hidden p-4">
                        <div className="mb-4 flex shrink-0 items-center gap-2">
                          <CheckCircle2 className="h-5 w-5 text-green-500" />
                          <h3 className="font-semibold">
                            Sheet
                            {' '}
                            {activeResultIndex + 1}
                            :
                            {activeResult.rows.length}
                            {' '}
                            rows
                          </h3>
                          {activeResult.dataType && (
                            <Badge variant="outline" className="ml-auto border-blue-200 bg-blue-500/10 text-blue-500 dark:border-blue-800">
                              {activeResult.dataType}
                            </Badge>
                          )}
                        </div>

                        <div className="flex-1 overflow-auto rounded-md border">
                          <table className="w-full text-sm">
                            <thead className="sticky top-0 z-10 bg-secondary/80 backdrop-blur-sm">
                              <tr>
                                {activeResult.columns.map(col => (
                                  <th key={col.id} className="border-b px-3 py-2 text-left font-medium whitespace-nowrap text-muted-foreground">
                                    {col.name}
                                    {' '}
                                    <span className="ml-1 text-xs opacity-70">
                                      (
                                      {col.type}
                                      )
                                    </span>
                                  </th>
                                ))}
                                <th className="w-[50px] border-b px-3 py-2"></th>
                              </tr>
                            </thead>
                            <tbody>
                              {activeResult.rows.map((row, rIdx) => (
                                <tr key={row._id || `row-${rIdx}`} className="border-b transition-colors last:border-0 hover:bg-muted/30">
                                  {activeResult.columns.map(col => (
                                    <td key={`cell-${row._id}-${col.id}`} className="min-w-[100px] px-2 py-1">
                                      <Input
                                        type={col.type === 'number' ? 'number' : 'text'}
                                        value={row[col.id] || ''}
                                        onChange={e => handleEditCell(activeResultIndex, rIdx, col.id, col.type === 'number' ? Number(e.target.value) : e.target.value)}
                                        className="h-8 border-transparent bg-transparent px-2 hover:border-input focus:border-input"
                                      />
                                    </td>
                                  ))}
                                  <td className="px-2 py-1 text-right">
                                    <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-destructive" onClick={() => handleRemoveRow(activeResultIndex, rIdx)}>
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </Button>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>

                        <div className="mt-4 shrink-0 border-t pt-4">
                          <label htmlFor={`sheetName-${activeResultIndex}`} className="mb-2 block text-sm font-medium">Sheet Name</label>
                          <div className="relative">
                            <FileText className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                            <Input
                              id={`sheetName-${activeResultIndex}`}
                              value={activeResult.sheetName || ''}
                              onChange={e => handleSheetNameChange(activeResultIndex, e.target.value)}
                              placeholder="Enter sheet name..."
                              className="pl-9"
                            />
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  )}
                </div>
              )}
        </div>

        {extractedResults && (
          <DialogFooter className="mt-4 shrink-0 border-t pt-2">
            <Button variant="outline" onClick={onCloseAction}>
              Cancel
            </Button>

            {activeSheetName && (
              <Button
                onClick={() => handleConfirm('merge')}
                disabled={extractedResults.length === 0}
                className="bg-blue-600 text-white hover:bg-blue-700"
              >
                Merge into
                {' '}
                {activeSheetName}
              </Button>
            )}

            <Button
              onClick={() => handleConfirm('create')}
              disabled={extractedResults.length === 0}
              className="bg-red-600 text-white shadow-lg shadow-red-500/20 hover:bg-red-700"
            >
              Create
              {' '}
              {extractedResults.length}
              {' '}
              Sheet
              {extractedResults.length !== 1 ? 's' : ''}
            </Button>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
}
