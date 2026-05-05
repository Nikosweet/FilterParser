/**
 * ESLint правило: no-direct-fetch
 *
 * Запрещает использование нативного fetch API и требует использовать
 * fetchJSON или fetchResponse из @introductory-assignment/common
 *
 * @type {import('eslint').Rule.RuleModule}
 */

module.exports = {
    meta: {
        type: 'problem',
        docs: {
            description:
                'Запрещает использование нативного fetch, требует использовать fetchJSON или fetchResponse',
            category: 'Best Practices',
            recommended: true,
        },
        messages: {
            noDirectFetch:
                'Использование нативного fetch запрещено. Используйте fetchJSON или fetchResponse из @introductory-assignment/common',
            missingImport:
                'Необходимо импортировать fetchJSON или fetchResponse из @introductory-assignment/common',
        },
        schema: [],
        fixable: 'code',
    },

    create(context) {
        /** Здесь вы пишите решение для правила eslint */
        return {
            CallExpression(node) {

                /**
                 * Проверяет, является ли вызванная функция fetch.
                 */
                if ((node.callee.type === 'Identifier' && node.callee.name === 'fetch')
                    || (node.callee.type === 'MemberExpression' && node.callee.property.name === 'fetch')) {
                    if (isInsideFetchWrapper(node)) {
                        return;
                    };

                    context.report({
                        node,
                        messageId: 'noDirectFetch',
                        fix(fixer) {
                            return fixer.replaceText(node.callee, 'fetchJSON')
                        }
                    });
                    return;
                }

                /**
                 * Проверяет, была ли импортирована функция.
                 */
                if (node.callee.type === 'Identifier'
                    && (node.callee.name === 'fetchJSON'
                        || node.callee.name === 'fetchResponse')) {

                    const scope = context.sourceCode.getScope(node)
                    const functionName = node.callee.name

                    const variable = findVariable(functionName, scope)

                    if (!variable) {
                        context.report({
                            node,
                            messageId: 'missingImport',
                        });
                        return;
                    }

                    const hasValidImport = variable.defs.some(def =>
                        def.type === 'ImportBinding' &&
                        def.parent.source.value === '@introductory-assignment/common'
                    );

                    if (!hasValidImport) {
                        context.report({ node, messageId: 'missingImport', data: { name: functionName } });
                    }
                }
            },
        };
    },
};

/**
 *Узнает, является ли fetch внутри fetchJSON или fetchResponse
 */
function isInsideFetchWrapper(node) {
    let current = node;
    while (current) {
        if (
            current.type === 'FunctionDeclaration' ||
            current.type === 'ArrowFunctionExpression' ||
            current.type === 'FunctionExpression'
        ) {
            const functionName = getFunctionName(current);

            if (functionName === 'fetchJSON' || functionName === 'fetchResponse') {
                return true;
            }
        }
        current = current.parent;
    }
    return false;

    /**
     * Узнает имя, если это функция.
     */
    function getFunctionName(node) {
        if (node.type === 'FunctionDeclaration' && node.id) {
            return node.id.name;
        }

        if (node.parent?.type === 'VariableDeclarator' && node.parent.id?.type === 'Identifier') {
            return node.parent.id.name;
        }

        if (node.type === 'FunctionExpression' && node.id) {
            return node.id.name;
        }

        if (node.parent?.type === 'Property' && node.parent.key?.type === 'Identifier') {
            return node.parent.key.name;
        }

        return null;
    }
}


/**
 * Ищет переменную в своем и родительских scope
 */
function findVariable(name, startScope) {
    let currentScope = startScope;
    while (currentScope) {
        const variable = currentScope.variables.find(v => v.name === name);
        if (variable) return variable;
        currentScope = currentScope.upper;
    }
    return null;
}
