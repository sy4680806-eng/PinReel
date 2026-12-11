import React, { useState } from 'react';
import { Store } from 'lucide-react';
import { resolveAssetUrl } from '../lib/assets';

interface SafeImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  fallbackLabel?: string;
}

export function SafeImage({
  src,
  alt,
  className = '',
  fallbackLabel,
  ...rest
}: SafeImageProps) {
  const [errored, setErrored] = useState(false);
  const resolved = resolveAssetUrl(src);

  if (!resolved || errored) {
    return (
      <div
        className={`flex items-center justify-center bg-light-surface-container-low dark:bg-dark-surface-container text-light-primary dark:text-dark-primary ${className}`}
        aria-label={alt || fallbackLabel || 'Shop visual'}
      >
        <Store className="w-6 h-6 opacity-75" />
      </div>
    );
  }

  return (
    <img
      src={resolved}
      alt={alt}
      className={className}
      onError={() => setErrored(true)}
      {...rest}
    />
  );
}
