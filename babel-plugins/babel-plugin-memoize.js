module.exports = function memoizePlugin({ types: t }) {
    const MEMOIZED_TAG = '@memoized';

    function hasTagInComments(comments) {
        if (!comments || comments.length === 0) {
            return false;
        }

        return comments.some((comment) => {
            return new RegExp(`^\\s*${MEMOIZED_TAG}\\s*$`).test(comment.value);
        });
    }

    function hasMemoizedComment(path) {
        const node = path.node;
        const ownComments = node.leadingComments;

        if (hasTagInComments(ownComments)) {
            return true;
        }

        const parentNode = path.parentPath ? path.parentPath.node : null;
        if (!parentNode || !parentNode.leadingComments || !node.loc) {
            return false;
        }

        if (!hasTagInComments(parentNode.leadingComments)) {
            return false;
        }

        const nearestComment = parentNode.leadingComments[parentNode.leadingComments.length - 1];
        if (!nearestComment.loc || !nearestComment.loc.end || !node.loc.start) {
            return false;
        }

        return nearestComment.loc.end.line === node.loc.start.line - 1;
    }

    function buildCacheKey() {
        return t.conditionalExpression(
            t.binaryExpression(
                '===',
                t.memberExpression(t.identifier('args'), t.identifier('length')),
                t.numericLiteral(0),
            ),
            t.stringLiteral('__memoized_no_args__'),
            t.conditionalExpression(
                t.binaryExpression(
                    '===',
                    t.memberExpression(t.identifier('args'), t.identifier('length')),
                    t.numericLiteral(1),
                ),
                t.memberExpression(t.identifier('args'), t.numericLiteral(0), true),
                t.callExpression(
                    t.memberExpression(t.identifier('JSON'), t.identifier('stringify')),
                    [t.identifier('args')],
                ),
            ),
        );
    }

    function buildMemoizedBody(cacheId, originalId) {
        return t.blockStatement([
            t.variableDeclaration('const', [t.variableDeclarator(t.identifier('key'), buildCacheKey())]),
            t.ifStatement(
                t.callExpression(
                    t.memberExpression(cacheId, t.identifier('has')),
                    [t.identifier('key')],
                ),
                t.blockStatement([
                    t.returnStatement(
                        t.callExpression(
                            t.memberExpression(cacheId, t.identifier('get')),
                            [t.identifier('key')],
                        ),
                    ),
                ]),
            ),
            t.variableDeclaration('const', [
                t.variableDeclarator(
                    t.identifier('result'),
                    t.callExpression(
                        t.memberExpression(originalId, t.identifier('apply')),
                        [t.thisExpression(), t.identifier('args')],
                    ),
                ),
            ]),
            t.expressionStatement(
                t.callExpression(
                    t.memberExpression(cacheId, t.identifier('set')),
                    [t.identifier('key'), t.identifier('result')],
                ),
            ),
            t.returnStatement(t.identifier('result')),
        ]);
    }

    function createServiceIds(functionName) {
        return {
            cacheId: t.identifier(`_cache_${functionName}`),
            originalId: t.identifier(`_original_${functionName}`),
        };
    }

    return {
        name: 'babel-plugin-memoize',
        visitor: {
            FunctionDeclaration(path) {
                if (path.node.__memoizedTransformed) {
                    return;
                }

                if (!hasMemoizedComment(path) || !path.node.id || !path.node.id.name) {
                    return;
                }

                const functionName = path.node.id.name;
                const { cacheId, originalId } = createServiceIds(functionName);
                const originalFunctionExpression = t.functionExpression(
                    path.node.id,
                    path.node.params,
                    path.node.body,
                    path.node.generator,
                    path.node.async,
                );

                const cacheDeclaration = t.variableDeclaration('const', [
                    t.variableDeclarator(cacheId, t.newExpression(t.identifier('Map'), [])),
                ]);

                const originalDeclaration = t.variableDeclaration('const', [
                    t.variableDeclarator(originalId, originalFunctionExpression),
                ]);

                const memoizedFunction = t.functionDeclaration(
                    t.identifier(functionName),
                    [t.restElement(t.identifier('args'))],
                    buildMemoizedBody(cacheId, originalId),
                );
                memoizedFunction.__memoizedTransformed = true;

                path.replaceWithMultiple([cacheDeclaration, originalDeclaration, memoizedFunction]);
            },

            VariableDeclaration(path) {
                if (path.node.__memoizedTransformed) {
                    return;
                }

                if (!hasMemoizedComment(path)) {
                    return;
                }

                const preparedNodes = [];

                for (const declarator of path.node.declarations) {
                    if (
                        !t.isIdentifier(declarator.id) ||
                        !declarator.init ||
                        (!t.isArrowFunctionExpression(declarator.init) &&
                            !t.isFunctionExpression(declarator.init))
                    ) {
                        const untouchedDeclaration = t.variableDeclaration(path.node.kind, [declarator]);
                        untouchedDeclaration.__memoizedTransformed = true;
                        untouchedDeclaration.leadingComments = null;
                        preparedNodes.push(untouchedDeclaration);
                        continue;
                    }

                    const functionName = declarator.id.name;
                    const { cacheId, originalId } = createServiceIds(functionName);
                    const cacheDeclaration = t.variableDeclaration('const', [
                        t.variableDeclarator(cacheId, t.newExpression(t.identifier('Map'), [])),
                    ]);
                    cacheDeclaration.__memoizedTransformed = true;
                    cacheDeclaration.leadingComments = null;

                    const originalDeclaration = t.variableDeclaration('const', [
                        t.variableDeclarator(originalId, declarator.init),
                    ]);
                    originalDeclaration.__memoizedTransformed = true;
                    originalDeclaration.leadingComments = null;

                    const memoizedWrapper = t.functionExpression(
                        null,
                        [t.restElement(t.identifier('args'))],
                        buildMemoizedBody(cacheId, originalId),
                    );

                    const memoizedDeclaration = t.variableDeclaration(path.node.kind, [
                        t.variableDeclarator(t.identifier(functionName), memoizedWrapper),
                    ]);
                    memoizedDeclaration.__memoizedTransformed = true;
                    memoizedDeclaration.leadingComments = null;

                    preparedNodes.push(cacheDeclaration, originalDeclaration, memoizedDeclaration);
                }

                path.replaceWithMultiple(preparedNodes);
            },
        },
    };
};
