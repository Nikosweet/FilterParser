import { HTMLAttributes, ChangeEvent, useCallback } from 'react';
import styles from './Textarea.module.css';

interface TextareaProps extends Omit<HTMLAttributes<HTMLTextAreaElement>, 'onChange'> {
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
    rows?: number;
}

export function Textarea({
    value,
    onChange,
    placeholder,
    rows,
    className,
    ...props
}: TextareaProps): JSX.Element {
    const handleChange = useCallback(
        (event: ChangeEvent<HTMLTextAreaElement>): void => {
            onChange(event.target.value);
        },
        [onChange]
    );

    const textareaClassName = [styles.textarea, className].filter(Boolean).join(' ');

    return (
        <textarea
            className={textareaClassName}
            value={value}
            onChange={handleChange}
            placeholder={placeholder ?? 'Введите текст...'}
            rows={rows ?? 4}
            {...props}
        />
    );
}
