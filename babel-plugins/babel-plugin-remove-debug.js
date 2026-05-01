module.exports = function removeDebugPlugin({ types: t }) {
    const DEBUG_TAG = '@debug';
    const removableConsoleMethods = new Set(['log', 'debug', 'info', 'trace']);
    const debugConditionNames = new Set(['isDebug', 'isDev']);

    function hasDebugTag(comments) {
        if (!comments || comments.length === 0) {
            return false;
        }

        return comments.some((comment) => {
            return new RegExp(`^\\s*${DEBUG_TAG}\\s*$`).test(comment.value);
        });
    }

    function isDebugProtected(path) {
        let currentPath = path;

        while (currentPath) {
            const { node } = currentPath;
            if (
                hasDebugTag(node.leadingComments) ||
                hasDebugTag(node.trailingComments) ||
                hasDebugTag(node.innerComments)
            ) {
                return true;
            }
            currentPath = currentPath.parentPath;
        }

        return false;
    }

    function isRemovableConsoleCall(node) {
        if (!t.isMemberExpression(node.callee) || node.callee.computed) {
            return false;
        }

        const object = node.callee.object;
        const property = node.callee.property;

        return (
            t.isIdentifier(object, { name: 'console' }) &&
            t.isIdentifier(property) &&
            removableConsoleMethods.has(property.name)
        );
    }

    function isDebugCondition(node) {
        if (t.isIdentifier(node) && debugConditionNames.has(node.name)) {
            return true;
        }

        if (!t.isMemberExpression(node) || node.computed) {
            return false;
        }

        return (
            t.isIdentifier(node.object, { name: 'window' }) &&
            t.isIdentifier(node.property, { name: '__DEBUG__' })
        );
    }

    function removeCallExpressionSafely(path) {
        if (path.parentPath && path.parentPath.isExpressionStatement()) {
            path.parentPath.remove();
            return;
        }

        path.replaceWith(t.unaryExpression('void', t.numericLiteral(0)));
    }

    return {
        name: 'babel-plugin-remove-debug',
        visitor: {
            CallExpression(path) {
                if (isDebugProtected(path)) {
                    return;
                }

                if (!isRemovableConsoleCall(path.node)) {
                    return;
                }

                removeCallExpressionSafely(path);
            },

            DebuggerStatement(path) {
                if (isDebugProtected(path)) {
                    return;
                }

                path.remove();
            },

            IfStatement(path) {
                if (isDebugProtected(path) || !isDebugCondition(path.node.test)) {
                    return;
                }

                if (path.node.alternate) {
                    path.replaceWith(path.node.alternate);
                    return;
                }

                path.remove();
            },
        },
    };
};
