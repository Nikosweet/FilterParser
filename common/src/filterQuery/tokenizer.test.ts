import { tokenize } from './tokenizer';

describe('tokenize', () => {
    it('токенизирует простое сравнение', () => {
        const tokens = tokenize('event.type="click"');
        expect(tokens).toEqual([
            { type: 'IDENTIFIER', value: 'event', position: 0 },
            { type: 'DOT', value: '.', position: 5 },
            { type: 'IDENTIFIER', value: 'type', position: 6 },
            { type: 'OPERATOR', value: '=', position: 10 },
            { type: 'STRING', value: 'click', position: 11 },
            { type: 'EOF', value: '', position: 18 },
        ]);
    });

    it('токенизирует числа', () => {
        const tokens = tokenize('timestamp>100');
        expect(tokens).toEqual([
            { type: 'IDENTIFIER', value: 'timestamp', position: 0 },
            { type: 'OPERATOR', value: '>', position: 9 },
            { type: 'NUMBER', value: '100', position: 10 },
            { type: 'EOF', value: '', position: 13 },
        ]);
    });

    it('токенизирует дробные числа', () => {
        const tokens = tokenize('value=3.14');
        expect(tokens).toEqual([
            { type: 'IDENTIFIER', value: 'value', position: 0 },
            { type: 'OPERATOR', value: '=', position: 5 },
            { type: 'NUMBER', value: '3.14', position: 6 },
            { type: 'EOF', value: '', position: 10 },
        ]);
    });

    it('не поглощает точку без цифр после неё', () => {
        const tokens = tokenize('a=1.');
        expect(tokens).toEqual([
            { type: 'IDENTIFIER', value: 'a', position: 0 },
            { type: 'OPERATOR', value: '=', position: 1 },
            { type: 'NUMBER', value: '1', position: 2 },
            { type: 'DOT', value: '.', position: 3 },
            { type: 'EOF', value: '', position: 4 },
        ]);
    });

    it('токенизирует все операторы', () => {
        const ops = ['=', '!=', '>', '<', '>=', '<='];
        for (const op of ops) {
            const tokens = tokenize(`a${op}1`);
            const opToken = tokens.find((t) => t.type === 'OPERATOR');
            expect(opToken?.value).toBe(op);
        }
    });

    it('токенизирует AND и OR', () => {
        const tokens = tokenize('a=1 AND b=2 OR c=3');
        const keywords = tokens.filter((t) => t.type === 'AND' || t.type === 'OR');
        expect(keywords).toEqual([
            { type: 'AND', value: 'AND', position: 4 },
            { type: 'OR', value: 'OR', position: 12 },
        ]);
    });

    it('токенизирует and и or в нижнем регистре', () => {
        const tokens = tokenize('a=1 and b=2 or c=3');
        const keywords = tokens.filter((t) => t.type === 'AND' || t.type === 'OR');
        expect(keywords).toEqual([
            { type: 'AND', value: 'and', position: 4 },
            { type: 'OR', value: 'or', position: 12 },
        ]);
    });

    it('токенизирует скобки', () => {
        const tokens = tokenize('(a=1)');
        expect(tokens[0]).toEqual({ type: 'LPAREN', value: '(', position: 0 });
        expect(tokens[4]).toEqual({ type: 'RPAREN', value: ')', position: 4 });
    });

    it('бросает ошибку на незакрытую строку', () => {
        expect(() => tokenize('a="hello')).toThrow('Незакрытая строка');
    });

    it('бросает ошибку на неожиданный символ', () => {
        expect(() => tokenize('a@b')).toThrow('Неожиданный символ');
    });

    it('пропускает пробелы', () => {
        const tokens = tokenize('  a  =  1  ');
        expect(tokens.filter((t) => t.type !== 'EOF')).toHaveLength(3);
    });
});
