import type { ButtonHTMLAttributes } from 'react';
import type { ButtonSizeOptions, ButtonVariantOptions } from './enums';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariantOptions;
  size?: ButtonSizeOptions;
}
