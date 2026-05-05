import { matchesFilter } from './evaluator';
import { parseFilterQuery } from './parser';
import type { FilterNode } from './types';

function getAst(query: string): FilterNode | null {
    const result = parseFilterQuery(query);
    if (!result.success) throw new Error(result.error);
    return result.ast;
}

const clickEvent = {
    id: '1',
    timestamp: 1000,
    nodeName: 'Button',
    event: { type: 'click', additionalInfo: { sum: 500 } },
    parent: { nodeName: 'Sidebar', parent: { nodeName: 'MainPage', parent: null } },
};

const mountEvent = {
    id: '2',
    timestamp: 2000,
    nodeName: 'Modal',
    event: { type: 'mount' },
    parent: null,
};

describe('matchesFilter', () => {
    it('null AST совпадает со всеми событиями', () => {
        expect(matchesFilter(clickEvent, null)).toBe(true);
        expect(matchesFilter(mountEvent, null)).toBe(true);
    });

    it('сравнение строк — совпадение', () => {
        const ast = getAst('event.type="click"');
        expect(matchesFilter(clickEvent, ast)).toBe(true);
    });

    it('сравнение строк — несовпадение', () => {
        const ast = getAst('event.type="click"');
        expect(matchesFilter(mountEvent, ast)).toBe(false);
    });

    it('сравнение с полем верхнего уровня', () => {
        const ast = getAst('nodeName="Button"');
        expect(matchesFilter(clickEvent, ast)).toBe(true);
        expect(matchesFilter(mountEvent, ast)).toBe(false);
    });

    it('оператор неравенства', () => {
        const ast = getAst('event.type!="click"');
        expect(matchesFilter(clickEvent, ast)).toBe(false);
        expect(matchesFilter(mountEvent, ast)).toBe(true);
    });

    it('числовое сравнение — больше', () => {
        const ast = getAst('timestamp>1500');
        expect(matchesFilter(clickEvent, ast)).toBe(false);
        expect(matchesFilter(mountEvent, ast)).toBe(true);
    });

    it('числовое сравнение — меньше или равно', () => {
        const ast = getAst('timestamp<=1000');
        expect(matchesFilter(clickEvent, ast)).toBe(true);
        expect(matchesFilter(mountEvent, ast)).toBe(false);
    });

    it('вложенное поле — parent.nodeName', () => {
        const ast = getAst('parent.nodeName="Sidebar"');
        expect(matchesFilter(clickEvent, ast)).toBe(true);
        expect(matchesFilter(mountEvent, ast)).toBe(false);
    });

    it('null parent — неравенство возвращает true', () => {
        const ast = getAst('parent.nodeName!="something"');
        expect(matchesFilter(mountEvent, ast)).toBe(true);
    });

    it('null parent — равенство возвращает false', () => {
        const ast = getAst('parent.nodeName="something"');
        expect(matchesFilter(mountEvent, ast)).toBe(false);
    });

    it('AND — оба условия true', () => {
        const ast = getAst('event.type="click" AND nodeName="Button"');
        expect(matchesFilter(clickEvent, ast)).toBe(true);
    });

    it('AND — одно условие false', () => {
        const ast = getAst('event.type="click" AND nodeName="Modal"');
        expect(matchesFilter(clickEvent, ast)).toBe(false);
    });

    it('вложенное additionalInfo', () => {
        const ast = getAst('event.additionalInfo.sum=500');
        expect(matchesFilter(clickEvent, ast)).toBe(true);
    });

    it('числовое сравнение вложенного поля', () => {
        const ast = getAst('event.additionalInfo.sum>=500');
        expect(matchesFilter(clickEvent, ast)).toBe(true);
    });
});
