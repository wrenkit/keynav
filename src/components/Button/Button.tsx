import styles from './Button.module.css';
import { DEFAULT_BUTTON_SIZE, DEFAULT_BUTTON_VARIANT } from './constants';
import type { ButtonProps } from './types';

export function Button({
  children,
  className,
  size = DEFAULT_BUTTON_SIZE,
  variant = DEFAULT_BUTTON_VARIANT,
  ...buttonProps
}: ButtonProps) {
  const classes = [styles.button, `button-${variant}`, `button-${size}`, className]
    .filter(Boolean)
    .join(' ');

  return (
    <button className={classes} type="button" {...buttonProps}>
      {children}
    </button>
  );
}
