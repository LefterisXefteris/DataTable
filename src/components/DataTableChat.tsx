'use client';

import { Bot, ChevronDown, ImageIcon, Loader2, Maximize2, Minimize2, Send, Sparkles, X } from 'lucide-react';
import NextImage from 'next/image';
import { useEffect, useRef, useState } from 'react';

import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';

import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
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
  activeSheetData: any[];
  activeSheetColumns: any[];
  activeSheetId: number | string;
  onAction: (action: any) => void;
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
  const [isExpanded, setIsExpanded] = useState(false); // For maximizing the chat
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  // Fetch chat history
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
          }
        } catch (error) {
          console.error('Failed to fetch chat history:', error);
        }
      };
      fetchHistory();
    }
  }, [isOpen, activeSheetId]);

  useEffect(() => {
    scrollToBottom();
  }, [messages, isOpen, isExpanded]);

  useEffect(() => {
    let timeoutId: NodeJS.Timeout;
    if (isOpen) {
      timeoutId = setTimeout(() => inputRef.current?.focus(), 300);
    }
    return () => clearTimeout(timeoutId);
  }, [isOpen]);

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        return;
      }
      const reader = new FileReader();
      reader.onloadend = (e) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          let { width, height } = img;
          const MAX_SIZE = 800;
          if (width > MAX_SIZE || height > MAX_SIZE) {
            const ratio = Math.min(MAX_SIZE / width, MAX_SIZE / height);
            width *= ratio;
            height *= ratio;
          }
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx?.drawImage(img, 0, 0, width, height);
          setSelectedImage(canvas.toDataURL('image/jpeg', 0.7));
        };
        img.src = e.target?.result as string;
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSend = async () => {
    if ((!input.trim() && !selectedImage) || isLoading) {
      return;
    }

    const currentImage = selectedImage;
    const currentInput = input;
    setInput('');
    setSelectedImage(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }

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

      const actions = data.data?.actions || data.actions || [];
      const singleAction = data.data?.action || data.action;
      if (actions.length > 0) {
        onAction(actions);
      } else if (singleAction) {
        onAction([singleAction]);
      }
    } catch (error) {
      console.error(error);
      setMessages(prev => [...prev, {
        id: Date.now().toString(),
        role: 'assistant',
        content: 'Sorry, I encountered an error. Please try again.',
        timestamp: new Date(),
      }]);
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

  const handleRemoveImage = () => {
    setSelectedImage(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const cleanMessageContent = (content: string) => {
    // Regex to match markdown code blocks containing JSON
    // Matches ```json ... ``` or just ``` ... ``` if inside looks like JSON
    // This simple version targets the specific ```json format described
    return content.replace(/```json[\s\S]*?```/g, '').trim();
  };

  if (!isOpen) {
    return null;
  }

  return (
    <Card className={cn(
      'fixed transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] z-50 flex flex-col shadow-2xl border-white/10 dark:border-white/5 bg-black/40 dark:bg-black/60 backdrop-blur-2xl overflow-hidden',
      isExpanded
        ? 'inset-4 rounded-2xl'
        : 'bottom-6 right-6 w-[400px] h-[600px] rounded-[32px]',
    )}
    >
      {/* Dynamic Background Gradients */}
      <div className="pointer-events-none absolute top-0 right-0 h-[300px] w-[300px] animate-pulse rounded-full bg-purple-500/20 mix-blend-screen blur-[100px]" />
      <div className="pointer-events-none absolute bottom-0 left-0 h-[200px] w-[200px] rounded-full bg-blue-500/10 mix-blend-screen blur-[80px]" />

      {/* Header */}
      <CardHeader className="relative z-10 flex flex-row items-center justify-between space-y-0 border-b border-white/5 bg-white/5 px-6 py-5 backdrop-blur-3xl">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-linear-to-br from-indigo-500 via-purple-500 to-pink-500 shadow-lg ring-1 shadow-purple-500/20 ring-white/20">
            <Sparkles className="h-5 w-5 text-white" />
          </div>
          <div>
            <CardTitle className="text-base font-bold tracking-tight text-white">AI Assistant</CardTitle>
            <CardDescription className="m-0 text-xs font-medium text-white/50">
              Active on
              {' '}
              <span className="text-white/80">{activeSheetName}</span>
            </CardDescription>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setIsExpanded(!isExpanded)}
            className="h-8 w-8 rounded-full text-white/60 transition-colors hover:bg-white/10 hover:text-white"
          >
            {isExpanded ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={onCloseAction}
            className="h-8 w-8 rounded-full text-white/60 transition-colors hover:bg-red-500/20 hover:text-red-400"
          >
            <ChevronDown className="h-5 w-5" />
          </Button>
        </div>
      </CardHeader>

      {/* Messages */}
      <CardContent className="scrollbar-thin flex-1 space-y-6 overflow-y-auto p-6 scrollbar-thumb-white/10 scrollbar-track-transparent">
        {messages.map((message) => {
          const isUser = message.role === 'user';
          return (
            <div
              key={message.id}
              className={cn(
                'flex gap-4 animate-in fade-in slide-in-from-bottom-4 duration-300',
                isUser ? 'flex-row-reverse' : 'flex-row',
              )}
            >
              <Avatar className={cn('h-8 w-8 shadow-lg ring-2 ring-white/10', isUser ? 'ring-blue-500/30' : 'ring-purple-500/30')}>
                {isUser
                  ? (
                      <AvatarFallback className="bg-linear-to-br from-blue-500 to-cyan-500 text-[10px] font-bold text-white">ME</AvatarFallback>
                    )
                  : (
                      <AvatarFallback className="border border-white/10 bg-zinc-900 text-white">
                        <Bot className="h-4 w-4 text-purple-400" />
                      </AvatarFallback>
                    )}
              </Avatar>

              <div className={cn('flex flex-col gap-1 max-w-[85%]', isUser ? 'items-end' : 'items-start')}>
                <div className={cn(
                  'px-5 py-3.5 shadow-xl backdrop-blur-md text-sm leading-relaxed whitespace-pre-wrap transition-all',
                  isUser
                    ? 'rounded-2xl rounded-tr-sm bg-linear-to-br from-blue-600 via-blue-600 to-indigo-600 text-white shadow-blue-500/10 border border-blue-400/20'
                    : 'rounded-2xl rounded-tl-sm bg-white/10 dark:bg-zinc-800/50 text-white/90 border border-white/10 shadow-black/20',
                )}
                >
                  {message.images && message.images.length > 0 && (
                    <div className="mb-3 overflow-hidden rounded-lg ring-1 ring-white/20">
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
                  {cleanMessageContent(message.content)}
                </div>
                <span className="px-1 text-[10px] font-medium text-white/30">
                  {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
            </div>
          );
        })}

        {isLoading && (
          <div className="flex gap-4 animate-in fade-in slide-in-from-bottom-2">
            <Avatar className="h-8 w-8 shadow-lg ring-2 ring-white/10">
              <AvatarFallback className="border border-white/10 bg-zinc-900">
                <Bot className="h-4 w-4 text-purple-400" />
              </AvatarFallback>
            </Avatar>
            <div className="rounded-2xl rounded-tl-sm border border-white/5 bg-white/5 px-5 py-3.5 backdrop-blur-md">
              <div className="flex items-center gap-2.5">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-purple-400" />
                <span className="animate-pulse text-xs font-medium text-white/50">Thinking...</span>
              </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </CardContent>

      {/* Input Area */}
      <CardFooter className="block bg-linear-to-t from-black/20 to-transparent p-4">
        <div className="group relative rounded-[24px] border border-white/10 bg-white/10 shadow-lg backdrop-blur-xl transition-all duration-300 focus-within:border-purple-500/30 focus-within:ring-2 focus-within:ring-purple-500/30 hover:bg-white/15 dark:bg-black/40 dark:hover:bg-black/50">

          {selectedImage && (
            <div className="absolute -top-16 left-0 p-2 animate-in fade-in slide-in-from-bottom-2">
              <div className="relative overflow-hidden rounded-xl border border-white/20 shadow-xl">
                <NextImage src={selectedImage} alt="Preview" width={56} height={56} className="h-14 w-14 object-cover" unoptimized />
                <button
                  onClick={handleRemoveImage}
                  className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 transition-opacity hover:opacity-100"
                >
                  <X className="h-4 w-4 text-white" />
                </button>
              </div>
            </div>
          )}

          <div className="flex items-end gap-2 p-2">
            <input type="file" ref={fileInputRef} accept="image/*" className="hidden" onChange={handleImageSelect} />
            <Button
              variant="ghost"
              size="icon"
              onClick={() => fileInputRef.current?.click()}
              className="h-10 w-10 rounded-full text-white/50 transition-colors hover:bg-white/10 hover:text-white"
            >
              <ImageIcon className="h-5 w-5" />
            </Button>

            <textarea
              ref={inputRef}
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask AI..."
              className="max-h-32 min-h-[44px] flex-1 resize-none bg-transparent py-3 text-sm text-white placeholder-white/30 [-ms-overflow-style:none] [scrollbar-width:none] focus:outline-none [&::-webkit-scrollbar]:hidden"
              rows={1}
            />

            <Button
              onClick={handleSend}
              disabled={(!input.trim() && !selectedImage) || isLoading}
              size="icon"
              className={cn(
                'h-10 w-10 rounded-full shadow-lg transition-all duration-300',
                (!input.trim() && !selectedImage) || isLoading
                  ? 'bg-white/5 text-white/20 cursor-not-allowed'
                  : 'bg-linear-to-tr from-indigo-500 to-purple-500 text-white hover:shadow-purple-500/40 hover:scale-105 active:scale-95',
              )}
            >
              {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="ml-0.5 h-4 w-4" />}
            </Button>
          </div>
        </div>
        <p className="mt-3 text-center text-[10px] font-medium text-white/20">
          Powered by Google Gemini
        </p>
      </CardFooter>
    </Card>
  );
};
