"use client";

import { useState, useRef, useCallback, type ChangeEvent, useEffect } from 'react';
import Image from 'next/image';
import { UploadCloud, RefreshCw, Loader2, ClipboardCopy, Check, AlertTriangle, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { repairQrCodeAction } from '@/app/actions';
import { useToast } from '@/hooks/use-toast';
import jsQR from 'jsqr';

type Status = 'idle' | 'processing' | 'success' | 'failed';

export function QrScanner() {
  const [uploadedImage, setUploadedImage] = useState<string | null>(null);
  const [decodedData, setDecodedData] = useState<string | null>(null);
  const [status, setStatus] = useState<Status>('idle');
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const resetState = () => {
    setUploadedImage(null);
    setDecodedData(null);
    setStatus('idle');
    setError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };
  
  const processWithAI = useCallback(async (imageDataUri: string) => {
    const result = await repairQrCodeAction({ damagedQrCodeDataUri: imageDataUri });

    if (result.success && result.data?.decodedData) {
      setDecodedData(result.data.decodedData);
      setStatus('success');
    } else {
      setError(result.error || 'Failed to decode QR code via AI.');
      setStatus('failed');
      toast({ variant: 'destructive', title: 'AI Scan Failed', description: result.error });
    }
  }, [toast]);

  const processQrCode = useCallback(async (imageDataUri: string) => {
    setStatus('processing');
    setError(null);
    setDecodedData(null);

    const image = new window.Image();
    image.src = imageDataUri;
    image.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = image.width;
        canvas.height = image.height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
            processWithAI(imageDataUri);
            return;
        }
        ctx.drawImage(image, 0, 0);
        const imageData = ctx.getImageData(0, 0, image.width, image.height);
        const code = jsQR(imageData.data, imageData.width, imageData.height);

        if (code && code.data) {
            setDecodedData(code.data);
            setStatus('success');
        } else {
            // If client-side scan fails, try AI repair
            processWithAI(imageDataUri);
        }
    };
    image.onerror = () => {
        // Fallback to AI if image can't be loaded on canvas
        processWithAI(imageDataUri);
    }
  }, [processWithAI]);

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    resetState();

    const reader = new FileReader();
    reader.onload = (e) => {
      const dataUri = e.target?.result as string;
      setUploadedImage(dataUri);
      processQrCode(dataUri);
    };
    reader.readAsDataURL(file);
  };
  
  const handleRetry = () => {
    if (uploadedImage) {
      processQrCode(uploadedImage);
    }
  };

  const copyToClipboard = () => {
    if (!decodedData) return;
    navigator.clipboard.writeText(decodedData);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  
  const isUrl = (text: string | null) => text?.startsWith('http://') || text?.startsWith('https://');

  const renderContent = () => {
    switch(status) {
      case 'idle':
        return (
          <div
            className="flex flex-col items-center justify-center w-full h-64 border-2 border-dashed rounded-lg cursor-pointer hover:bg-muted/50 transition-colors"
            onClick={() => fileInputRef.current?.click()}
          >
            <UploadCloud className="w-12 h-12 text-muted-foreground" />
            <p className="mt-4 text-lg font-medium">Click to upload or drag and drop</p>
            <p className="text-sm text-muted-foreground">PNG, JPG, GIF up to 10MB</p>
            <Input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleFileChange} />
          </div>
        )
      
      case 'processing':
        return (
          <div className="flex flex-col items-center justify-center h-64">
            {uploadedImage && <Image src={uploadedImage} alt="Uploaded QR Code" width={200} height={200} className="rounded-md border object-contain mb-4" />}
            <Loader2 className="w-10 h-10 animate-spin text-primary" />
            <p className="mt-4 font-medium text-muted-foreground">
              Scanning...
            </p>
          </div>
        )

      case 'success':
        return (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
              <div className="space-y-2">
                <h3 className="font-headline text-lg font-semibold">Original Image</h3>
                {uploadedImage && <Image src={uploadedImage} alt="Uploaded QR Code" width={300} height={300} className="rounded-md border object-contain w-full" />}
              </div>
              <div className="space-y-2">
                <h3 className="font-headline text-lg font-semibold">Scan Result</h3>
                {decodedData && <DecodedDataDisplay data={decodedData} isUrl={isUrl(decodedData)} onCopy={copyToClipboard} copied={copied} />}
              </div>
            </div>
             <div className="flex justify-end">
               <Button variant="outline" onClick={resetState}>
                 <X className="mr-2 h-4 w-4" />
                 Scan Another
               </Button>
             </div>
          </div>
        )

      case 'failed':
        return (
           <div className="space-y-6">
             <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
               <div className="space-y-2">
                 <h3 className="font-headline text-lg font-semibold">Original Image</h3>
                 {uploadedImage && <Image src={uploadedImage} alt="Uploaded QR Code" width={300} height={300} className="rounded-md border object-contain w-full" />}
               </div>
                <div className="p-4 bg-destructive/10 rounded-lg text-center h-full flex flex-col justify-center">
                  <AlertTriangle className="w-8 h-8 mx-auto text-destructive" />
                  <p className="mt-2 font-semibold">Scan Failed</p>
                  <p className="text-sm text-muted-foreground mb-4">{error || 'The QR code could not be read. It might be damaged.'}</p>
                  <Button onClick={handleRetry} className="bg-accent hover:bg-accent/90 text-accent-foreground">
                    <RefreshCw className="mr-2 h-4 w-4" />
                    Retry Scan
                  </Button>
                </div>
              </div>
             <div className="flex justify-end">
               <Button variant="outline" onClick={resetState}>
                 <X className="mr-2 h-4 w-4" />
                 Scan Another
               </Button>
             </div>
           </div>
        )
    }
  }

  return (
    <Card className="w-full transition-all duration-300">
      <CardContent className="p-6">
        {renderContent()}
      </CardContent>
    </Card>
  );
}


function DecodedDataDisplay({ data, isUrl, onCopy, copied }: { data: string; isUrl: boolean; onCopy: () => void; copied: boolean }) {
  return (
    <div className="p-4 bg-green-500/10 border border-green-500/20 rounded-lg space-y-3">
      <div className="flex justify-between items-center">
        <p className="font-semibold text-green-700">Scan Successful</p>
        <Button size="sm" variant="ghost" onClick={onCopy} className="h-8 w-8 p-0">
          {copied ? <Check className="h-4 w-4 text-green-700" /> : <ClipboardCopy className="h-4 w-4" />}
        </Button>
      </div>
      <div className="bg-background p-3 rounded-md font-mono text-sm break-all max-h-48 overflow-y-auto">
        {isUrl ? (
          <a href={data} target="_blank" rel="noopener noreferrer" className="text-primary underline hover:opacity-80">
            {data}
          </a>
        ) : (
          <p>{data}</p>
        )}
      </div>
    </div>
  );
}
