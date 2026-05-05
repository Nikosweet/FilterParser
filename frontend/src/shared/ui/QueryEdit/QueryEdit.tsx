import { Textarea } from '../Textarea/Textarea';
import styles from './QueryEdit.module.css';

interface QueryEditProps {
    value: string;
    onChange: (value: string) => void;
    hidden?: boolean;
    showError: boolean;
    errorMessage: string | null;
}

export function QueryEdit({
    value,
    onChange,
    hidden,
    showError,
    errorMessage,
}: QueryEditProps): JSX.Element {
    return (
        <Textarea
            value={value}
            onChange={onChange}
            placeholder="Введите запрос"
            rows={2}
            hidden={hidden}
            className={showError ? styles.textareaError : undefined}
            title={errorMessage ?? undefined}
        />
    );
}
