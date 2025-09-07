import { QrScanner } from '@/components/qr-scanner';

export default function Home() {
  return (
    <main className="flex min-h-screen w-full flex-col items-center justify-center p-4 sm:p-8">
      <div className="w-full max-w-2xl">
        <header className="text-center mb-8">
          <h1 className="font-headline text-4xl sm:text-5xl font-bold text-primary">
            CodeWise Scanner
          </h1>
          <p className="text-muted-foreground mt-2 text-lg">
            Scan, decode, and repair any QR code with the power of AI.
          </p>
        </header>
        <QrScanner />
      </div>
    </main>
  );
}
