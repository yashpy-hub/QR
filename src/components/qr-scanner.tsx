"use client";

import { useState, useRef, useCallback, type ChangeEvent, useEffect } from 'react';
import Image from 'next/image';
import jsQR from 'jsqr';
import { UploadCloud, RefreshCw, Loader2, ClipboardCopy, Check, AlertTriangle, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { repairQrCodeAction } from '@/app/actions';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

type Status = 'idle' | 'decoding' | 'decoded' | 'failed' | 'repairing' | 'repaired';

export function QrScanner() {
  const [uploadedImage, setUploadedImage] = useState<string | null>(null);
  const [decodedData, setDecodedData] = useState<string | null>(null);
  const [repairedImage, setRepairedImage] = useState<string | null>(null);
  const [status, setStatus] = useState<Status>('idle');
  const [copied, setCopied] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  const [decodeRequest, setDecodeRequest] = useState<string | null>(null);


  const resetState = () => {
    setUploadedImage(null);
    setDecodedData(null);
    setRepairedImage(null);
    setStatus('idle');
    setDecodeRequest(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const decodeQrCode = useCallback((imageDataUri: string) => {
    setStatus('decoding');
    const image = new window.Image();
    image.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = image.width;
      canvas.height = image.height;
      const context = canvas.getContext('2d', { willReadFrequently: true });
      if (!context) {
        toast({ variant: 'destructive', title: 'Error', description: 'Could not get canvas context.' });
        setStatus('failed');
        return;
      }
      context.drawImage(image, 0, 0);
      const imageData = context.getImageData(0, 0, canvas.width, canvas.height);
      const code = jsQR(imageData.data, imageData.width, imageData.height);

      if (code) {
        setDecodedData(code.data);
        setStatus(repairedImage ? 'repaired' : 'decoded');
      } else {
        setDecodedData(null);
        setStatus('failed');
      }
    };
    image.onerror = () => {
      toast({ variant: 'destructive', title: 'Error', description: 'Failed to load image for decoding.' });
      setStatus('failed');
    };
    image.src = imageDataUri;
  }, [toast, repairedImage]);

  useEffect(() => {
    if (decodeRequest) {
      decodeQrCode(decodeRequest);
      setDecodeRequest(null);
    }
  }, [decodeRequest, decodeQrCode]);

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    resetState();

    const reader = new FileReader();
    reader.onload = (e) => {
      const dataUri = e.target?.result as string;
      setUploadedImage(dataUri);
      setDecodeRequest(dataUri);
    };
    reader.readAsDataURL(file);
  };

  const handleRepair = async () => {
    if (!uploadedImage) return;
    setStatus('repairing');
    setDecodedData(null);
    
    const result = await repairQrCodeAction({ damagedQrCodeDataUri: uploadedImage });

    if (result.success && result.data?.regeneratedQrCodeDataUri) {
      const regeneratedUri = result.data.regeneratedQrCodeDataUri;
      setRepairedImage(regeneratedUri);
      setDecodeRequest(regeneratedUri);
    } else {
      toast({ variant: 'destructive', title: 'AI Repair Failed', description: result.error });
      setStatus('failed');
    }
  };

  const copyToClipboard = () => {
    if (!decodedData) return;
    navigator.clipboard.writeText(decodedData);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  
  const isUrl = (text: string | null) => text?.startsWith('http://') || text?.startsWith('https://');

  return (
    <Card className="w-full transition-all duration-300">
      <CardContent className="p-6">
        {status === 'idle' && (
          <div
            className="flex flex-col items-center justify-center w-full h-64 border-2 border-dashed rounded-lg cursor-pointer hover:bg-muted/50 transition-colors"
            onClick={() => fileInputRef.current?.click()}
          >
            <UploadCloud className="w-12 h-12 text-muted-foreground" />
            <p className="mt-4 text-lg font-medium">Click to upload or drag and drop</p>
            <p className="text-sm text-muted-foreground">PNG, JPG, GIF up to 10MB</p>
            <Input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleFileChange} />
          </div>
        )}

        {status !== 'idle' && (
           <div className="space-y-6">
             <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
               <div className="space-y-2">
                 <h3 className="font-headline text-lg font-semibold">Original Image</h3>
                 {uploadedImage && <Image src={uploadedImage} alt="Uploaded QR Code" width={300} height={300} className="rounded-md border object-contain w-full" />}
               </div>

                <div className="space-y-4">
                  {(status === 'decoding' || status === 'repairing') && (
                    <div className="flex flex-col items-center justify-center h-full min-h-[200px] bg-muted/50 rounded-lg">
                      <Loader2 className="w-10 h-10 animate-spin text-primary" />
                      <p className="mt-4 font-medium text-muted-foreground">
                        {status === 'repairing' ? 'AI is repairing your QR code...' : 'Decoding QR code...'}
                      </p>
                    </div>
                  )}

                  {(status === 'decoded' || (status === 'failed' && !repairedImage)) && (
                    <div className="space-y-2">
                      <h3 className="font-headline text-lg font-semibold">Scan Result</h3>
                      {status === 'decoded' && decodedData ? (
                        <DecodedDataDisplay data={decodedData} isUrl={isUrl(decodedData)} onCopy={copyToClipboard} copied={copied} />
                      ) : (
                        <div className="p-4 bg-destructive/10 rounded-lg text-center">
                          <AlertTriangle className="w-8 h-8 mx-auto text-destructive" />
                          <p className="mt-2 font-semibold">Scan Failed</p>
                          <p className="text-sm text-muted-foreground mb-4">The QR code could not be read. It might be damaged.</p>
                          <Button onClick={handleRepair} className="bg-accent hover:bg-accent/90 text-accent-foreground">
                            <RefreshCw className="mr-2 h-4 w-4" />
                            Attempt AI Repair
                          </Button>
                        </div>
                      )}
                    </div>
                  )}

                  {(status === 'repaired' || (status === 'failed' && repairedImage)) && repairedImage && (
                    <div className="space-y-4">
                      <div className='space-y-2'>
                        <h3 className="font-headline text-lg font-semibold">Repaired Image</h3>
                        <Image src={repairedImage} alt="Repaired QR Code" width={300} height={300} className="rounded-md border object-contain w-full" />
                      </div>
                      <div className='space-y-2'>
                        <h3 className="font-headline text-lg font-semibold">New Scan Result</h3>
                        {decodedData ? (
                          <DecodedDataDisplay data={decodedData} isUrl={isUrl(decodedData)} onCopy={copyToClipboard} copied={copied} />
                        ) : (
                           <div className="p-4 bg-destructive/10 rounded-lg flex items-center gap-4">
                            <AlertTriangle className="w-6 h-6 text-destructive flex-shrink-0" />
                            <div>
                               <p className="font-semibold">Repair Attempted, Scan Failed</p>
                               <p className="text-sm text-muted-foreground">The AI couldn't fix the QR code enough to be readable.</p>
                            </div>
                           </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
             </div>
             <div className="flex justify-end">
               <Button variant="outline" onClick={resetState}>
                 <X className="mr-2 h-4 w-4" />
                 Scan Another
               </Button>
             </div>
           </div>
        )}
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
