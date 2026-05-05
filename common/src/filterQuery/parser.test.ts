import { parseFilterQuery } from './parser';
import type { FilterNode, ComparisonNode } from './types';

describe('parseFilterQuery', () => {
    it('пустая строка возвращает null AST', () => {
        const result = parseFilterQuery('');
        expect(result).toEqual({ success: true, ast: null });
    });

    it('строка из пробелов возвращает null AST', () => {
        const result = parseFilterQuery('   ');
        expect(result).toEqual({ success: true, ast: null });
    });

    it('парсит простое сравнение со строкой', () => {
        const result = parseFilterQuery('event.type="click"');
        expect(result.success).toBe(true);
        if (!result.success) return;

        const node = result.ast as ComparisonNode;
        expect(node.type).toBe('comparison');
        expect(node.field).toEqual(['event', 'type']);
        expect(node.operator).toBe('=');
        expect(node.value).toBe('click');
    });

    it('парсит сравнение с числом', () => {
        const result = parseFilterQuery('timestamp>100');
        expect(result.success).toBe(true);
        if (!result.success) return;

        const node = result.ast as ComparisonNode;
        expect(node.field).toEqual(['timestamp']);
        expect(node.operator).toBe('>');
        expect(node.value).toBe(100);
    });

    it('парсит AND выражение', () => {
        const result = parseFilterQuery('event.type="click" AND nodeName="Button"');
        expect(result.success).toBe(true);
        if (!result.success) return;

        const node = result.ast as FilterNode;
        expect(node.type).toBe('and');
    });

    it('AND имеет больший приоритет чем OR', () => {
        const result = parseFilterQuery('a=1 OR b=2 AND c=3');
        expect(result.success).toBe(true);
        if (!result.success) return;

        // Должно быть: a=1 OR (b=2 AND c=3)
        expect(result.ast!.type).toBe('or');
        const orNode = result.ast as { type: 'or'; left: FilterNode; right: FilterNode };
        expect(orNode.right.type).toBe('and');
    });

    it('парсит скобки для группировки', () => {
        const result = parseFilterQuery('(a=1 OR b=2) AND c=3');
        expect(result.success).toBe(true);
        if (!result.success) return;

        expect(result.ast!.type).toBe('and');
        const andNode = result.ast as { type: 'and'; left: FilterNode; right: FilterNode };
        expect(andNode.left.type).toBe('or');
    });

    it('возвращает ошибку при некорректном синтаксисе', () => {
        const result = parseFilterQuery('event.type=');
        expect(result.success).toBe(false);
        if (result.success) return;
        expect(result.error).toBeTruthy();
    });

    it('возвращает ошибку при отсутствии оператора', () => {
        const result = parseFilterQuery('event.type "click"');
        expect(result.success).toBe(false);
    });

    it('возвращает ошибку при незакрытой скобке', () => {
        const result = parseFilterQuery('(a=1');
        expect(result.success).toBe(false);
    });

    it('возвращает ошибку при лишних токенах', () => {
        const result = parseFilterQuery('a=1 b=2');
        expect(result.success).toBe(false);
    });

    it('парсит все операторы сравнения', () => {
        const operators = ['=', '!=', '>', '<', '>=', '<='];
        for (const op of operators) {
            const result = parseFilterQuery(`a${op}1`);
            expect(result.success).toBe(true);
            if (!result.success) continue;
            expect((result.ast as ComparisonNode).operator).toBe(op);
        }
    });
});
