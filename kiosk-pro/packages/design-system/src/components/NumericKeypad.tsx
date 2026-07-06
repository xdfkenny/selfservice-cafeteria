import { useState, useCallback } from 'react';
import { cn } from '../theme';

export interface NumericKeypadProps {
  onInput: (value: string) => void;
  onConfirm: (value: string) => void;
  onClear?: () => void;
  maxLength?: number;
  title?: string;
  className?: string;
}

export function NumericKeypad({
  onInput,
  onConfirm,
  onClear,
  maxLength = 6,
  title,
  className,
}: NumericKeypadProps) {
  const [value, setValue] = useState('');

  const handleKeyPress = useCallback(
    (key: string) => {
      if (key === 'clear') {
        setValue('');
        onClear?.();
      } else if (key === 'backspace') {
        const newValue = value.slice(0, -1);
        setValue(newValue);
        onInput(newValue);
      } else if (key === 'confirm') {
        if (value.length > 0) {
          onConfirm(value);
        }
      } else if (value.length < maxLength) {
        const newValue = value + key;
        setValue(newValue);
        onInput(newValue);
      }
    },
    [value, maxLength, onInput, onConfirm, onClear],
  );

  const displayValue = value.padEnd(maxLength, '●');

  return (
    <div className={cn('flex flex-col items-center gap-6', className)}>
      {title && <h2 className="text-2xl font-semibold text-secondary-900">{title}</h2>}

      <div className="flex gap-3">
        {displayValue.split('').map((char, i) => (
          <div
            key={i}
            className={cn(
              'flex h-14 w-10 items-center justify-center rounded-lg border-2 text-xl font-bold',
              i < value.length
                ? 'border-primary bg-primary/5 text-primary'
                : 'border-secondary-300 text-secondary-300',
            )}
          >
            {i < value.length ? '•' : '_'}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-3 gap-3">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((key) => (
          <button
            key={key}
            onClick={() => handleKeyPress(key)}
            className={cn(
              'flex h-16 w-16 items-center justify-center rounded-2xl text-2xl font-bold',
              'bg-secondary-100 text-secondary-900 transition-all duration-100',
              'hover:bg-secondary-200 active:scale-90 active:bg-primary active:text-white',
              'select-none tap-highlight-transparent',
            )}
          >
            {key}
          </button>
        ))}
        <button
          onClick={() => handleKeyPress('clear')}
          className="flex h-16 w-16 items-center justify-center rounded-2xl text-sm font-medium bg-secondary-100 text-secondary-600 hover:bg-secondary-200 active:scale-90 select-none"
        >
          Clear
        </button>
        <button
          onClick={() => handleKeyPress('0')}
          className="flex h-16 w-16 items-center justify-center rounded-2xl text-2xl font-bold bg-secondary-100 text-secondary-900 hover:bg-secondary-200 active:scale-90 active:bg-primary active:text-white select-none"
        >
          0
        </button>
        <button
          onClick={() => handleKeyPress('backspace')}
          className="flex h-16 w-16 items-center justify-center rounded-2xl bg-secondary-100 text-secondary-600 hover:bg-secondary-200 active:scale-90 select-none"
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M21 4H8l-7 8 7 8h13a2 2 0 002-2V6a2 2 0 00-2-2z" />
            <path d="M18 9l-6 6M12 9l6 6" />
          </svg>
        </button>
      </div>

      <button
        onClick={() => handleKeyPress('confirm')}
        disabled={value.length === 0}
        className={cn(
          'h-14 w-full max-w-xs rounded-2xl text-lg font-bold text-white transition-all',
          'active:scale-[0.98] select-none',
          value.length > 0
            ? 'bg-primary hover:bg-primary-600'
            : 'bg-secondary-300 cursor-not-allowed',
        )}
      >
        Confirm
      </button>
    </div>
  );
}
