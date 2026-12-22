import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import ProductImage from './ProductImage';
import placeholder from '../assets/product-placeholder.svg';

test('shows a placeholder when the product has no image', () => {
  render(<ProductImage alt="Perfume" />);

  expect(screen.getByAltText('Perfume')).toHaveAttribute('src', placeholder);
});

test('replaces an image that fails to load with the placeholder', () => {
  render(<ProductImage src="https://invalid.example.test/image.jpg" alt="Perfume" />);
  const image = screen.getByAltText('Perfume');

  fireEvent.error(image);

  expect(image).toHaveAttribute('src', placeholder);
});
