import { types as t } from '@babel/core';

const DebugVisitor = {
    Program(path, state) {
        if (state.opts.prod === false) return;
        const consoleMethods = findConsoleMethods(path);
        const debuggers = findDebugger(path);
        const ifStatements = findIfStatements(path)

        deleteConsoleNodes(consoleMethods);
        saveDebuggerNodes(debuggers);
        deleteIfStatements(ifStatements);
    }
}

function findConsoleMethods(path) {
    const consoleMethods = []
    path.traverse({
        CallExpression(current) {
            if (!current.node.callee) return;
            if (current.node.callee.type === 'Identifier') return;
            if (current.node.callee.type !== 'MemberExpression') return;
            if (!current.node.callee.object) return;
            if (current.node.callee.object.name !== 'console') return;
            if (!(['log', 'info', 'debug', 'trace'].some(name => name === current.node.callee.property.name))) return;
            consoleMethods.push(current)
        }
    })
    return consoleMethods;
}

function findDebugger(path) {
    const debuggers = []
    path.traverse({
        DebuggerStatement(current) {
            debuggers.push(current)
        },
    });
    return debuggers;
}

function findIfStatements(path) {
    const ifStatements = [];
    path.traverse({
        IfStatement(current) {
            const test = current.node.test;
            if (isDebugCondition(test)) {
                ifStatements.push(current);
            }
        },
    });
    return ifStatements;
}

function isDebugCondition(testNode) {
    if (!testNode) return false;

    if (testNode.type === 'Identifier') {
        const name = testNode.name.toLowerCase();
        return /^(is)?debug(ging)?$|^is?dev(elopment)?$/.test(name);
    }

    if (testNode.type === 'MemberExpression') {
        if (testNode.object.type === 'Identifier' && testNode.object.name === 'window') {
            const propName = testNode.property.name?.toLowerCase() || '';
            return /^(is)?debug(ging)?$|^is?dev(elopment)?$|^(__)?debug(__)?$/.test(propName);
        }
    }

    if (testNode.type === 'BinaryExpression') {
        return isDebugCondition(testNode.left) || isDebugCondition(testNode.right);
    }

    if (testNode.type === 'LogicalExpression') {
        return isDebugCondition(testNode.left) || isDebugCondition(testNode.right);
    }

    if (testNode.type === 'UnaryExpression' && testNode.operator === '!') {
        const arg = testNode.argument;
        if (arg.type === 'Identifier') {
            const name = arg.name.toLowerCase();
            return /^is?prod(uction)?$/.test(name);
        }
    }

    return false;
}

function hasDebugLeadingComment(node) {
    if (!node.leadingComments) return false;
    const lineToFind = node.loc.start.line - 1
    let commentToFind = null

    for (const comment of node.leadingComments) {
        if (comment.loc.start.line === lineToFind) {
            commentToFind = comment;
            break;
        }
    }

    if (commentToFind) {
        return commentToFind.value.includes('@debug');
    }
    return false;
}

function hasAncestorsDebugLeadingComment(path) {
    let current = path;
    while (current) {
        if (hasDebugLeadingComment(current.node)) return true;
        current = current.parentPath
    }
    return false
}

function deleteConsoleNodes(nodes) {
    nodes.forEach(node => {
        if (hasAncestorsDebugLeadingComment(node)) return;
        if (node.parent.type === 'ExpressionStatement') node.parentPath.remove();
        else {
            const undefinedNode = t.identifier('undefined');
            undefinedNode.loc = node.node.loc
            undefinedNode.start = node.node.start
            undefinedNode.end = undefinedNode.start + 9
            node.replaceWith(undefinedNode);
        }
    })
}

function saveDebuggerNodes(nodes) {
    nodes.forEach(node => {
        if (hasAncestorsDebugLeadingComment(node)) {
            const evalCall = t.callExpression(
                t.identifier('eval'),
                [t.stringLiteral('debugger')]
            );
            evalCall.loc = node.node.loc
            node.replaceWith(evalCall);
        }
    })
}

function deleteIfStatements(nodes) {
    nodes.forEach((node) => {
        if (hasAncestorsDebugLeadingComment(node)) return;

        if (node.node.alternate) {
            node.replaceWith(node.node.alternate);
        } else {
            node.remove();
        }
    });
}


export default function() {
    return {
        visitor: DebugVisitor,
    };
}
