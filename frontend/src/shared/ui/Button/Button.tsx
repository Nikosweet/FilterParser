import { ButtonHTMLAttributes } from 'react';
import styles from './Button.module.css';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
    text: string;
    variant?: 'base' | 'ghost';
}

export function Button({ text, variant = 'base', className, ...props }: ButtonProps): JSX.Element {
    const buttonClassName = [styles.button, variant === 'ghost' && styles.ghost, className]
        .filter(Boolean)
        .join(' ');

    return (
        <button className={buttonClassName} {...props}>
            {text}
        </button>
    );
}
