import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { ToastProvider, useToast } from './ToastProvider';

function ToastTrigger() {
  const toast = useToast();
  return <button type="button" onClick={() => toast.error('Không lưu được sản phẩm')}>Hiện toast</button>;
}

afterEach(() => {
  jest.useRealTimers();
});

test('shows an error toast and automatically dismisses it', () => {
  jest.useFakeTimers();
  render(
    <ToastProvider>
      <ToastTrigger />
    </ToastProvider>
  );

  fireEvent.click(screen.getByRole('button', { name: 'Hiện toast' }));
  expect(screen.getByRole('alert')).toHaveTextContent('Không lưu được sản phẩm');

  act(() => jest.advanceTimersByTime(3840));
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
});
