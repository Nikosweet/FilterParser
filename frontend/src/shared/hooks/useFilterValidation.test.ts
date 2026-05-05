import { renderHook } from '@testing-library/react';
import { useFilterValidation } from './useFilterValidation';

describe('useFilterValidation', () => {
    it('пустая строка — валидный фильтр', () => {
        const { result } = renderHook(() => useFilterValidation(''));

        expect(result.current.isValid).toBe(true);
        expect(result.current.errorMessage).toBeNull();
    });

    it('строка из пробелов — валидный фильтр', () => {
        const { result } = renderHook(() => useFilterValidation('   '));

        expect(result.current.isValid).toBe(true);
        expect(result.current.errorMessage).toBeNull();
    });

    it('корректный запрос — валидный фильтр', () => {
        const { result } = renderHook(() => useFilterValidation('event.type="click"'));

        expect(result.current.isValid).toBe(true);
        expect(result.current.errorMessage).toBeNull();
    });

    it('запрос с AND — валидный фильтр', () => {
        const { result } = renderHook(() =>
            useFilterValidation('event.type="click" AND event.tag="button"')
        );

        expect(result.current.isValid).toBe(true);
        expect(result.current.errorMessage).toBeNull();
    });

    it('некорректный запрос — невалидный фильтр с сообщением об ошибке', () => {
        const { result } = renderHook(() => useFilterValidation('event.type='));

        expect(result.current.isValid).toBe(false);
        expect(result.current.errorMessage).not.toBeNull();
    });

    it('незакрытая скобка — невалидный фильтр', () => {
        const { result } = renderHook(() => useFilterValidation('(event.type="click"'));

        expect(result.current.isValid).toBe(false);
        expect(result.current.errorMessage).not.toBeNull();
    });
});
