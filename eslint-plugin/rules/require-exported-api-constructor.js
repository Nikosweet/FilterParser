/**
 * ESLint правило: require-exported-api-constructor
 *
 * Проверяет, что все типы, использующие ApiConstructor, экспортируются.
 *
 * @type {import('eslint').Rule.RuleModule}
 */

module.exports = {
    meta: {
        type: 'problem',
        docs: {
            description: 'Требует экспорта всех типов, использующих ApiConstructor',
            category: 'Best Practices',
            recommended: true,
        },
        messages: {
            missingExport:
                'Тип "{{typeName}}", использующий ApiConstructor, должен быть экспортирован',
        },
        schema: [],
    },

    create(context) {
        return {
            /**
             * Проверяет объявления типов (type alias)
             */
            TSTypeAliasDeclaration(node) {
                // Проверяем, использует ли тип ApiConstructor
                if (!usesApiConstructor(node.typeAnnotation)) {
                    return;
                }

                // Проверяем, экспортирован ли тип
                const parent = node.parent;
                const isExported = parent && parent.type === 'ExportNamedDeclaration';

                if (!isExported) {
                    context.report({
                        node,
                        messageId: 'missingExport',
                        data: {
                            typeName: node.id.name,
                        },
                    });
                }
            },

            /**
             * Проверяет объявления интерфейсов
             */
            TSInterfaceDeclaration(node) {
                // Проверяем, расширяет ли интерфейс ApiConstructor
                if (!extendsApiConstructor(node)) {
                    return;
                }

                // Проверяем, экспортирован ли интерфейс
                const parent = node.parent;
                const isExported = parent && parent.type === 'ExportNamedDeclaration';

                if (!isExported) {
                    context.report({
                        node,
                        messageId: 'missingExport',
                        data: {
                            typeName: node.id.name,
                        },
                    });
                }
            },
        };
    },
};

/**
 * Проверяет, использует ли тип ApiConstructor
 * @param {import('estree').Node} typeNode - Узел типа
 * @returns {boolean}
 */
function usesApiConstructor(typeNode) {
    if (!typeNode) {
        return false;
    }

    // Проверяем прямое использование ApiConstructor
    if (
        typeNode.type === 'TSTypeReference' &&
        typeNode.typeName &&
        typeNode.typeName.type === 'Identifier' &&
        typeNode.typeName.name === 'ApiConstructor'
    ) {
        return true;
    }

    // Рекурсивно проверяем вложенные типы
    if (typeNode.type === 'TSUnionType' || typeNode.type === 'TSIntersectionType') {
        return typeNode.types.some(usesApiConstructor);
    }

    // Проверяем типы в условных типах
    if (typeNode.type === 'TSConditionalType') {
        return (
            usesApiConstructor(typeNode.checkType) ||
            usesApiConstructor(typeNode.extendsType) ||
            usesApiConstructor(typeNode.trueType) ||
            usesApiConstructor(typeNode.falseType)
        );
    }

    // Проверяем типы в mapped types
    if (typeNode.type === 'TSMappedType') {
        return usesApiConstructor(typeNode.typeAnnotation);
    }

    // Проверяем типы массивов
    if (typeNode.type === 'TSArrayType') {
        return usesApiConstructor(typeNode.elementType);
    }

    // Проверяем типы кортежей
    if (typeNode.type === 'TSTupleType') {
        return typeNode.elementTypes.some(usesApiConstructor);
    }

    return false;
}

/**
 * Проверяет, расширяет ли интерфейс ApiConstructor
 * @param {import('estree').Node} node - Узел интерфейса
 * @returns {boolean}
 */
function extendsApiConstructor(node) {
    if (!node.extends || node.extends.length === 0) {
        return false;
    }

    return node.extends.some((extend) => {
        if (
            extend.expression &&
            extend.expression.type === 'Identifier' &&
            extend.expression.name === 'ApiConstructor'
        ) {
            return true;
        }
        return false;
    });
}
