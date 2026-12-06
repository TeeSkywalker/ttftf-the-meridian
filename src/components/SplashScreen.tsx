import { useEffect, useState } from 'react';
import { OnyxLogo } from './OnyxLogo';

interface SplashScreenProps {
  onComplete: () => void;
}

export function SplashScreen({ onComplete }: SplashScreenProps) {
  const [isFadingOut, setIsFadingOut] = useState(false);

  useEffect(() => {
    const fadeTimer = window.setTimeout(() => {
      setIsFadingOut(true);
    }, 1250);

    const doneTimer = window.setTimeout(() => {
      onComplete();
    }, 1550);

    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(doneTimer);
    };
  }, [onComplete]);

  return (
    <div
      role="status"
      aria-label="Onyx News loading"
      className={`fixed inset-0 z-[70] flex flex-col items-center justify-center px-6 bg-[#0B0F17] text-[#F8FAFC] transition-opacity duration-300 ease-out ${
        isFadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[radial-gradient(circle_at_50%_40%,rgba(37,99,235,0.16),transparent_60%)] pointer-events-none"
      />

      <div className="relative flex flex-col items-center text-center max-w-xs space-y-4">
        <OnyxLogo size="lg" />

        <div className="space-y-1.5">
          <h1 className="font-serif text-3xl sm:text-4xl font-bold tracking-tight text-white">
            Onyx News
          </h1>
          <p className="text-sm text-slate-300 font-medium">
            The world&apos;s news, in one place
          </p>
        </div>
      </div>
    </div>
  );
}
