import { types as t } from '@babel/core';

const CommentVisitor = {

    FunctionDeclaration(path, state) {
        if (state.opts.prod === false) return;
        transformFunction(path, path.node, path.node.id.name);
    },
    VariableDeclarator(path, state) {
        if (state.opts.prod === false) return;
        const init = path.node.init;

        if (
            !init ||
            (init.type !== 'ArrowFunctionExpression' && init.type !== 'FunctionExpression')
        ) {
            return;
        }

        const functionName = path.node.id.name;
        const varDeclPath = path.parentPath;
        transformFunction(varDeclPath, init, functionName, { isVariable: true });
    },
};

function transformFunction(path, functionNode, functionName, options = {}) {
    const { isVariable = false } = options;

    const nodeToCheck = isVariable ? path.node : functionNode;

    if (!nodeToCheck || !nodeToCheck.loc) return;

    const startLine = nodeToCheck.loc.start.line;
    const comment = nodeToCheck.leadingComments
        ?.find((c) => c.loc.end.line === startLine - 1)
        ?.value?.trim();

    if (!comment || !comment.includes('@memoized')) return;

    const cacheId = path.scope.generateUidIdentifier(`_cache_${functionName}`);
    const originalId = path.scope.generateUidIdentifier(`_original_${functionName}`);

    const originalClone = t.cloneNode(functionNode);

    if (originalClone.type === 'FunctionDeclaration') {
        originalClone.type = 'FunctionExpression';
        originalClone.id = null;
    }

    delete originalClone.leadingComments;

    const declarations = [
        t.variableDeclaration('const', [
            t.variableDeclarator(cacheId, t.newExpression(t.identifier('Map'), [])),
        ]),
        t.variableDeclaration('const', [t.variableDeclarator(originalId, originalClone)]),
    ];

    if (isVariable) {
        path.insertBefore(declarations);
    } else {
        path.insertBefore(declarations);
    }

    const params = functionNode.params;
    const paramNames = params.map((param) => t.identifier(param.name));

    let keyExpression;
    if (params.length === 0) {
        keyExpression = t.stringLiteral('_no_args');
    } else if (params.length === 1) {
        keyExpression = paramNames[0];
    } else {
        keyExpression = t.callExpression(
            t.memberExpression(t.identifier('JSON'), t.identifier('stringify')),
            [t.arrayExpression(paramNames)]
        );
    }

    const hasKey = t.callExpression(t.memberExpression(cacheId, t.identifier('has')), [
        t.identifier('key'),
    ]);

    const getCache = t.callExpression(t.memberExpression(cacheId, t.identifier('get')), [
        t.identifier('key'),
    ]);

    const originalCall = t.callExpression(originalId, paramNames);

    const setCache = t.callExpression(t.memberExpression(cacheId, t.identifier('set')), [
        t.identifier('key'),
        t.identifier('result'),
    ]);

    const newBody = t.blockStatement([
        t.variableDeclaration('const', [t.variableDeclarator(t.identifier('key'), keyExpression)]),
        t.ifStatement(hasKey, t.blockStatement([t.returnStatement(getCache)])),
        t.variableDeclaration('const', [
            t.variableDeclarator(t.identifier('result'), originalCall),
        ]),
        t.expressionStatement(setCache),
        t.returnStatement(t.identifier('result')),
    ]);

    if (functionNode.type === 'ArrowFunctionExpression') {
        functionNode.body = newBody;
        functionNode.expression = false;
    } else {
        functionNode.body = newBody;
    }
}

export default function () {
    return {
        name: 'babel-plugin-memoize',
        visitor: CommentVisitor,
    };
}
