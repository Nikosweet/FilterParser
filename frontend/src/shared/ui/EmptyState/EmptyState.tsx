import React from 'react';
import styles from './EmptyState.module.css';

/**
 * Компонент заглушки для пустого состояния списка
 */

interface EmptyStateProps {
    title?: string;
    description?: string;
}

export const EmptyState = ({ title = 'Нет данных', description }: EmptyStateProps) => {
    return (
        <div className={styles.emptyState}>
            <div className={styles.content}>
                <h3 className={styles.title}>{title}</h3>
                {description && <p className={styles.description}>{description}</p>}
            </div>
        </div>
    );
};
