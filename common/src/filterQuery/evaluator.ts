import type { FilterNode } from './types';

function resolveFieldPath(obj: Record<string, unknown>, path: string[]): unknown {
    let current: unknown = obj;

    for (const key of path) {
        if (current === null || current === undefined || typeof current !== 'object') {
            return undefined;
        }
        current = (current as Record<string, unknown>)[key];
    }
    return current;
}

function compareValues(
    left: unknown,
    operator: '=' | '!=' | '>=' | '<=' | '>' | '<',
    right: string | number
): boolean {
    if (left === undefined || left === null) {
        return operator === '!=';
    }

    if (operator === '=') {
        return left === right || String(left) === String(right);
    }
    if (operator === '!=') {
        return left !== right && String(left) !== String(right);
    }

    const numLeft = typeof left === 'number' ? left : parseFloat(String(left));
    const numRight = typeof right === 'number' ? right : parseFloat(String(right));

    if (isNaN(numLeft) || isNaN(numRight)) {
        return false;
    }

    switch (operator) {
        case '>':
            return numLeft > numRight;
        case '<':
            return numLeft < numRight;
        case '>=':
            return numLeft >= numRight;
        case '<=':
            return numLeft <= numRight;
        default:
            return false;
    }
}

function evaluateNode(event: Record<string, unknown>, node: FilterNode): boolean {
    switch (node.type) {
        case 'comparison': {
            let value = resolveFieldPath(event, node.field);
            return compareValues(value, node.operator, node.value);
        }
        case 'and':
            return evaluateNode(event, node.left) && evaluateNode(event, node.right);
        case 'or':
            return evaluateNode(event, node.left) || evaluateNode(event, node.right);
    }
}

export function matchesFilter(event: Record<string, unknown>, ast: FilterNode | null): boolean {
    if (ast === null) {
        return true;
    }
    return evaluateNode(event, ast);
}
