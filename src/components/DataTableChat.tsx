'use client';

import { Bot, ImageIcon, Loader2, Send, Sparkles, X } from 'lucide-react';
import NextImage from 'next/image';
import { useEffect, useRef, useState } from 'react';

import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { cn } from '@/lib/utils';

type Message = {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  images?: string[]; // Array of base64 strings
};

type DataTableChatProps = {
  isOpen: boolean;
  onCloseAction: () => void;
  activeSheetName: string;
  activeSheetType: string;
  activeSheetData: any[]; // Sheet rows data
  activeSheetColumns: any[]; // Sheet column definitions
  activeSheetId: number | string; // Sheet ID for API calls
  onAction: (action: any) => void; // Callback for AI to perform actions
};

export const DataTableChat = ({
  isOpen,
  onCloseAction,
  activeSheetName,
  activeSheetType,
  activeSheetData,
  activeSheetColumns,
  activeSheetId,
  onAction,
}: DataTableChatProps) => {
  const [messages, setMessages] = useState<Message[]>(() => [
    {
      id: '1',
      role: 'assistant',
      content: `Hi! I'm your DataTable assistant. I can help you with:\n\n• Adding or editing data\n• Creating new sheets\n• Analyzing your data\n• Filtering and sorting\n• Exporting data\n\nWhat would you like to do with your ${activeSheetName}?`,
      timestamp: new Date(),
    },
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  // Fetch chat history when opening or changing sheets
  useEffect(() => {
    if (isOpen && activeSheetId) {
      const fetchHistory = async () => {
        try {
          const response = await fetch(`/api/chat/history?sheetId=${activeSheetId}`);
          const result = await response.json();

          if (result.success && Array.isArray(result.data) && result.data.length > 0) {
            setMessages(result.data.map((msg: any) => ({
              id: String(msg.id),
              role: msg.role,
              content: msg.content,
              timestamp: new Date(msg.createdAt),
            })));
          } else {
            // Keep welcome message if no history
            setMessages([
              {
                id: '1',
                role: 'assistant',
                content: `Hi! I'm your DataTable assistant. I can help you with:\n\n• Adding or editing data\n• Creating new sheets\n• Analyzing your data\n• Filtering and sorting\n• Exporting data\n\nWhat would you like to do with your ${activeSheetName}?`,
                timestamp: new Date(),
              },
            ]);
          }
        } catch (error) {
          console.error('Failed to fetch chat history:', error);
        }
      };

      fetchHistory();
    }
  }, [isOpen, activeSheetId, activeSheetName]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    let timeoutId: ReturnType<typeof setTimeout>;
    if (isOpen && inputRef.current) {
      timeoutId = setTimeout(() => inputRef.current?.focus(), 100); // Slight delay for Sheet animation
    }
    return () => clearTimeout(timeoutId);
  }, [isOpen]);

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) { // 5MB limit
        console.warn('Image size too large. Please select an image under 5MB.');
        return;
      }

      const reader = new FileReader();
      reader.onloadend = (e) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          let width = img.width;
          let height = img.height;

          // Max dimension 800px
          const MAX_SIZE = 800;
          if (width > MAX_SIZE || height > MAX_SIZE) {
            if (width > height) {
              height = Math.round((height * MAX_SIZE) / width);
              width = MAX_SIZE;
            } else {
              width = Math.round((width * MAX_SIZE) / height);
              height = MAX_SIZE;
            }
          }

          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx?.drawImage(img, 0, 0, width, height);

          // Convert to JPEG with 0.7 quality
          const compressedBase64 = canvas.toDataURL('image/jpeg', 0.7);
          setSelectedImage(compressedBase64);
        };
        img.src = e.target?.result as string;
      };
      reader.readAsDataURL(file);
    }
  };

  const clearImage = () => {
    setSelectedImage(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSend = async () => {
    if ((!input.trim() && !selectedImage) || isLoading) {
      return;
    }

    const currentImage = selectedImage;
    const currentInput = input;

    // Clear input immediately for better UX
    setInput('');
    clearImage();

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: currentInput.trim(),
      timestamp: new Date(),
      images: currentImage ? [currentImage] : undefined,
    };

    setMessages(prev => [...prev, userMessage]);
    setIsLoading(true);

    try {
      const response = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [...messages, userMessage].map(m => ({
            role: m.role,
            content: m.content,
            images: m.images,
          })),
          context: {
            sheetId: activeSheetId,
            sheetName: activeSheetName,
            sheetType: activeSheetType,
            columns: activeSheetColumns,
            data: activeSheetData,
          },
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to get response');
      }

      const data = await response.json();

      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: data.data?.message || data.message || 'No response received',
        timestamp: new Date(),
      };

      setMessages(prev => [...prev, assistantMessage]);

      // Execute actions returned by the AI
      const actions = data.data?.actions || data.actions || [];
      const singleAction = data.data?.action || data.action;

      if (actions.length > 0) {
        onAction(actions);
      } else if (singleAction) {
        onAction([singleAction]);
      }
    } catch (error) {
      console.error('Chat error:', error);
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: 'Sorry, I encountered an error. Please try again.',
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleOpenChange = (open: boolean) => {
    if (!open) {
      onCloseAction();
    }
  };

  return (
    <Sheet open={isOpen} onOpenChange={handleOpenChange}>
      <SheetContent
        side="right"
        className="flex w-full flex-col border-l border-border bg-background/95 p-0 text-foreground shadow-2xl backdrop-blur-md transition-all duration-500 sm:max-w-md"
      >
        <SheetHeader className="border-b border-border bg-accent/20 px-6 py-4 backdrop-blur-xl">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-linear-to-br from-indigo-500 to-purple-600 shadow-lg shadow-purple-500/20">
              <Sparkles className="h-5 w-5 text-white" />
            </div>
            <div className="text-left">
              <SheetTitle className="text-base font-bold text-foreground">AI Assistant</SheetTitle>
              <SheetDescription className="text-xs font-medium text-muted-foreground">
                Helping you manage
                {' '}
                <span className="font-medium text-foreground/90">{activeSheetName}</span>
              </SheetDescription>
            </div>
          </div>
        </SheetHeader>

        {/* Messages */}
        <div className="scrollbar-thin scrollbar-thumb-zinc-700 scrollbar-track-transparent flex-1 space-y-6 overflow-y-auto px-6 py-6">
          {messages.map((message) => {
            const isUser = message.role === 'user';
            return (
              <div
                key={message.id}
                className={`flex gap-3 duration-300 animate-in fade-in slide-in-from-bottom-2 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}
              >
                {/* Avatar */}
                <Avatar className={`h-8 w-8 shadow-sm ${isUser ? 'order-1' : ''}`}>
                  {isUser
                    ? (
                        <AvatarFallback className="bg-linear-to-br from-blue-500 to-cyan-500 text-[10px] font-bold text-white uppercase">
                          ME
                        </AvatarFallback>
                      )
                    : (
                        <AvatarFallback className="border border-border bg-card text-foreground">
                          <Bot className="h-4 w-4 text-purple-500" />
                        </AvatarFallback>
                      )}
                </Avatar>

                {/* Message Bubble */}
                <div
                  className={`flex max-w-[85%] flex-col gap-1 ${
                    isUser ? 'items-end' : 'items-start'
                  }`}
                >
                  <div
                    className={cn(
                      'rounded-2xl px-4 py-3 shadow-md backdrop-blur-sm transition-all',
                      isUser
                        ? 'rounded-tr-sm bg-linear-to-br from-blue-600 to-indigo-600 text-white shadow-blue-500/10'
                        : 'rounded-tl-sm border border-border bg-card text-foreground shadow-sm',
                    )}
                  >
                    {message.images && message.images.length > 0 && (
                      <div className="mb-3 overflow-hidden rounded-lg">
                        <NextImage
                          src={message.images[0]!}
                          alt="Attached"
                          width={400}
                          height={200}
                          className="h-auto w-full object-cover"
                          unoptimized
                        />
                      </div>
                    )}
                    <div className="prose prose-sm max-w-none text-sm leading-relaxed whitespace-pre-wrap">
                      {message.content}
                    </div>
                  </div>
                  <span className="px-1 text-[10px] font-medium text-muted-foreground opacity-70">
                    {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              </div>
            );
          })}

          {isLoading && (
            <div className="flex gap-3 duration-300 animate-in fade-in slide-in-from-bottom-2">
              <Avatar className="h-8 w-8 shadow-sm">
                <AvatarFallback className="border border-border bg-card text-foreground">
                  <Bot className="h-4 w-4 text-purple-500" />
                </AvatarFallback>
              </Avatar>
              <div className="rounded-2xl rounded-tl-sm border border-border bg-card px-4 py-3 shadow-md backdrop-blur-sm">
                <div className="flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin text-purple-500" />
                  <span className="animate-pulse text-sm font-medium text-muted-foreground">Thinking...</span>
                </div>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input Area */}
        <div className="relative z-10 p-4 pt-2">
          {/* Glass floating container */}
          <div className="rounded-xl border border-border bg-card/80 p-2 shadow-2xl ring-1 ring-white/5 backdrop-blur-xl transition-all duration-300 hover:shadow-purple-500/5 hover:ring-purple-500/10 dark:bg-zinc-900/80">

            {/* Image Preview */}
            {selectedImage && (
              <div className="group relative mx-2 mb-2 inline-block overflow-hidden rounded-lg border border-border shadow-lg duration-200 animate-in zoom-in-95">
                <NextImage
                  src={selectedImage}
                  alt="Preview"
                  width={64}
                  height={64}
                  className="h-16 w-16 object-cover opacity-80 transition-opacity group-hover:opacity-100"
                  unoptimized
                />
                <button
                  onClick={clearImage}
                  className="absolute top-0.5 right-0.5 rounded-full bg-black/50 p-1 backdrop-blur-sm transition-colors hover:bg-red-500"
                >
                  <X className="h-3 w-3 text-white" />
                </button>
              </div>
            )}

            <div className="flex items-end gap-2">
              {/* File Input */}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                ref={fileInputRef}
                onChange={handleImageSelect}
              />
              <Button
                variant="ghost"
                size="icon"
                onClick={() => fileInputRef.current?.click()}
                className="h-10 w-10 rounded-lg text-muted-foreground transition-all hover:scale-105 hover:bg-muted hover:text-foreground active:scale-95"
                disabled={isLoading}
              >
                <ImageIcon className="h-5 w-5" />
              </Button>

              {/* Text Input */}
              <textarea
                ref={inputRef}
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask me to analyze data or create a sheet..."
                className="max-h-32 min-h-[40px] flex-1 resize-none bg-transparent py-2.5 text-sm text-foreground placeholder-muted-foreground focus:outline-none"
                rows={1}
                disabled={isLoading}
              />

              {/* Send Button */}
              <Button
                onClick={handleSend}
                disabled={(!input.trim() && !selectedImage) || isLoading}
                className={cn(
                  'h-10 w-10 rounded-lg shadow-lg transition-all duration-200',
                  (!input.trim() && !selectedImage) || isLoading
                    ? 'bg-muted text-muted-foreground'
                    : 'bg-linear-to-br from-indigo-500 to-purple-600 text-white hover:scale-105 hover:shadow-purple-500/25 active:scale-95',
                )}
                size="icon"
              >
                {isLoading
                  ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    )
                  : (
                      <Send className="ml-0.5 h-4 w-4" />
                    )}
              </Button>
            </div>
          </div>
          <p className="mt-3 text-center text-[10px] font-medium text-muted-foreground/70">
            AI can make mistakes. Please check important info.
          </p>
        </div>
      </SheetContent>
    </Sheet>
  );
};
