import { cutLongText } from './cutLongText';

describe('cutLongText', () => {
    it('возвращает исходный текст, если он короче maxLength', () => {
        const text = 'Короткий текст';
        const result = cutLongText(text, 20);
        expect(result).toBe('Короткий текст');
    });

    it('возвращает исходный текст, если его длина равна maxLength', () => {
        const text = 'Текст';
        const result = cutLongText(text, 5);
        expect(result).toBe('Текст');
    });

    it('обрезает текст и добавляет многоточие, если он длиннее maxLength', () => {
        const text = 'Очень длинный текст, который нужно обрезать';
        const result = cutLongText(text, 10);
        expect(result).toBe('Очень длин...');
    });

    it('корректно работает с пустой строкой', () => {
        const text = '';
        const result = cutLongText(text, 10);
        expect(result).toBe('');
    });

    it('корректно работает с maxLength = 0', () => {
        const text = 'Текст';
        const result = cutLongText(text, 0);
        expect(result).toBe('...');
    });

    it('корректно работает с unicode символами', () => {
        const text = '🎉🎊🎈🎁🎀';
        const result = cutLongText(text, 6);
        expect(result).toBe('🎉🎊🎈...');
    });
});
