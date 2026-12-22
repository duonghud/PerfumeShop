import React, { useState } from 'react';
import placeholder from '../assets/product-placeholder.svg';
import { getProductImageUrl } from '../api/products/normalizeProduct';

export default function ProductImage({ src, alt, ...imageProps }) {
  const [failedSource, setFailedSource] = useState('');
  const imageUrl = getProductImageUrl({ img: src });

  return (
    <img
      {...imageProps}
      src={!imageUrl || failedSource === imageUrl ? placeholder : imageUrl}
      alt={alt}
      onError={() => setFailedSource(imageUrl)}
    />
  );
}
