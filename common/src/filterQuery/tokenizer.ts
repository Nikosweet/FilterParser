export type TokenType =
    | 'IDENTIFIER'
    | 'DOT'
    | 'STRING'
    | 'NUMBER'
    | 'OPERATOR'
    | 'AND'
    | 'OR'
    | 'LPAREN'
    | 'RPAREN'
    | 'EOF';

export interface Token {
    type: TokenType;
    value: string;
    position: number;
}

export function tokenize(input: string): Token[] {
    const tokens: Token[] = [];
    let pos = 0;

    while (pos < input.length) {
        // Пропуск пробелов
        if (/\s/.test(input[pos]!)) {
            pos++;
            continue;
        }

        // Скобки
        if (input[pos] === '(') {
            tokens.push({ type: 'LPAREN', value: '(', position: pos });
            pos++;
            continue;
        }
        if (input[pos] === ')') {
            tokens.push({ type: 'RPAREN', value: ')', position: pos });
            pos++;
            continue;
        }

        // Точка
        if (input[pos] === '.') {
            tokens.push({ type: 'DOT', value: '.', position: pos });
            pos++;
            continue;
        }

        // Операторы
        if (input[pos] === '!' && input[pos + 1] === '=') {
            tokens.push({ type: 'OPERATOR', value: '!=', position: pos });
            pos += 2;
            continue;
        }
        if (input[pos] === '=') {
            tokens.push({ type: 'OPERATOR', value: '=', position: pos });
            pos++;
            continue;
        }
        if (input[pos] === '>') {
            if (input[pos + 1] === '=') {
                tokens.push({ type: 'OPERATOR', value: '>=', position: pos });
                pos += 2;
            } else {
                tokens.push({ type: 'OPERATOR', value: '>', position: pos });
                pos++;
            }

            continue;
        }
        if (input[pos] === '<') {
            if (input[pos + 1] === '=') {
                tokens.push({ type: 'OPERATOR', value: '<=', position: pos });
                pos += 2;
            } else {
                tokens.push({ type: 'OPERATOR', value: '<', position: pos });
                pos++;
            }
            continue;
        }

        // Строковый литерал
        if (input[pos] === '"') {
            const start = pos;
            pos++; // пропуск открывающей кавычки
            let str = '';
            while (pos < input.length && input[pos] !== '"') {
                str += input[pos];
                pos++;
            }
            if (pos >= input.length) {
                throw new Error(`Незакрытая строка на позиции ${start}`);
            }
            pos++; // пропуск закрывающей кавычки
            tokens.push({ type: 'STRING', value: str, position: start });
            continue;
        }

        // Число
        if (/[0-9]/.test(input[pos]!)) {
            const start = pos;
            let num = '';
            while (pos < input.length && /[0-9]/.test(input[pos]!)) {
                num += input[pos];
                pos++;
            }
            if (
                pos < input.length &&
                input[pos] === '.' &&
                pos + 1 < input.length &&
                /[0-9]/.test(input[pos + 1]!)
            ) {
                num += '.';
                pos++;
                while (pos < input.length && /[0-9]/.test(input[pos]!)) {
                    num += input[pos];
                    pos++;
                }
            }
            tokens.push({ type: 'NUMBER', value: num, position: start });
            continue;
        }

        // Идентификатор или ключевое слово
        if (/[a-zA-Z_]/.test(input[pos]!)) {
            const start = pos;
            let id = '';
            while (pos < input.length && /[a-zA-Z0-9_]/.test(input[pos]!)) {
                id += input[pos];
                pos++;
            }
            if (id === 'AND' || id === 'and') {
                tokens.push({ type: 'AND', value: id, position: start });
            } else if (id === 'OR' || id === 'or') {
                tokens.push({ type: 'OR', value: id, position: start });
            } else {
                tokens.push({ type: 'IDENTIFIER', value: id, position: start });
            }
            continue;
        }

        throw new Error(`Неожиданный символ '${input[pos]}' на позиции ${pos}`);
    }

    tokens.push({ type: 'EOF', value: '', position: pos });
    return tokens;
}
