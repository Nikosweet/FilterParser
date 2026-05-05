import { useMemo } from 'react';
import { parseFilterQuery } from '@introductory-assignment/common';

interface FilterValidation {
    isValid: boolean;
    errorMessage: string | null;
}

export function useFilterValidation(filterValue: string): FilterValidation {
    return useMemo(() => {
        if (filterValue.trim() === '') {
            return { isValid: true, errorMessage: null };
        }

        const result = parseFilterQuery(filterValue);

        if (result.success) {
            return { isValid: true, errorMessage: null };
        }

        return { isValid: false, errorMessage: result.error };
    }, [filterValue]);
}
