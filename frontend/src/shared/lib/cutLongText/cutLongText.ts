/**
 * Обрезает длинный текст и добавляет многоточие
 * @param text - Исходный текст
 * @param maxLength - Максимальная длина текста
 * @returns Обрезанный текст с многоточием или исходный текст
 */
// @memoized
export function cutLongText(text: string, maxLength: number): string {
    if (text.length <= maxLength) {
        return text;
    }

    return text.slice(0, maxLength) + '...';
}
