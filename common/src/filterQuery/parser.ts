import type { FilterNode, ComparisonNode, ParseResult } from './types';
import { tokenize, Token } from './tokenizer';

class Parser {
    private tokens: Token[];
    private pos: number;

    constructor(tokens: Token[]) {
        this.tokens = tokens;
        this.pos = 0;
    }

    private current(): Token {
        const token = this.tokens[this.pos];
        if (!token) {
            throw new Error(`Неожиданный конец выражения на позиции ${this.pos}`);
        }
        return token;
    }

    private advance(): Token {
        const token = this.current();
        this.pos++;
        return token;
    }

    private expect(type: Token['type']): Token {
        const token = this.current();
        if (token.type !== type) {
            throw new Error(
                `Ожидался ${type}, получен ${token.type} ('${token.value}') на позиции ${token.position}`
            );
        }
        return this.advance();
    }

    parse(): FilterNode {
        const node = this.parseOrExpr();
        if (this.current().type !== 'EOF') {
            const token = this.current();
            throw new Error(`Неожиданный токен '${token.value}' на позиции ${token.position}`);
        }
        return node;
    }

    private parseAndExpr(): FilterNode {
        let left = this.parsePrimary();

        while (this.current().type === 'AND') {
            this.advance();
            const right = this.parsePrimary();
            left = { type: 'and', left, right };
        }

        return left;
    }

    private parseOrExpr(): FilterNode {
        let left = this.parseAndExpr();
        while (this.current().type === 'OR') {
            this.advance();
            const right = this.parseAndExpr();
            left = { type: 'or', left, right };
        }
        return left;
    }

    private parsePrimary(): FilterNode {
        if (this.current().type === 'LPAREN') {
            this.advance();
            const expr = this.parseOrExpr();
            this.expect('RPAREN');
            return expr;
        }

        return this.parseComparison();
    }

    private parseComparison(): ComparisonNode {
        const field = this.parseFieldPath();

        const opToken = this.current();
        if (opToken.type !== 'OPERATOR') {
            throw new Error(
                `Ожидался оператор, получен ${opToken.type} ('${opToken.value}') на позиции ${opToken.position}`
            );
        }
        this.advance();
        const operator = opToken.value as ComparisonNode['operator'];

        const value = this.parseValue();

        return { type: 'comparison', field, operator, value };
    }

    private parseFieldPath(): string[] {
        const path = [this.expect('IDENTIFIER').value];
        while (this.current().type === 'DOT') {
            this.advance();
            path.push(this.expect('IDENTIFIER').value);
        }

        return path;
    }

    private parseValue(): string | number {
        const token = this.current();

        if (token.type === 'STRING') {
            this.advance();
            return token.value;
        }

        if (token.type === 'NUMBER') {
            this.advance();
            return parseFloat(token.value);
        }

        throw new Error(
            `Ожидалось значение (строка или число), получен ${token.type} ('${token.value}') на позиции ${token.position}`
        );
    }
}

export function parseFilterQuery(input: string): ParseResult {
    const trimmed = input.trim();

    if (trimmed === '') {
        return { success: true, ast: null };
    }

    try {
        const tokens = tokenize(trimmed);
        const parser = new Parser(tokens);
        const ast = parser.parse();
        return { success: true, ast };
    } catch (e) {
        const message = e instanceof Error ? e.message : String(e);
        return { success: false, error: message };
    }
}
