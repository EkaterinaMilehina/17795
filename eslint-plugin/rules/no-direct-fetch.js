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
            noCustomWrapper:
                'Нельзя объявлять {{name}} вручную. Импортируйте {{name}} из @introductory-assignment/common',
        },
        schema: [],
    },

    create(context) {
        const sourceCode = context.sourceCode;
        const allowedModule = '@introductory-assignment/common';
        const allowedWrappers = new Set(['fetchJSON', 'fetchResponse']);

        function getVariableFromScope(scope, name) {
            let currentScope = scope;

            while (currentScope) {
                const variable = currentScope.variables.find(
                    (scopeVariable) => scopeVariable.name === name,
                );
                if (variable) {
                    return variable;
                }
                currentScope = currentScope.upper;
            }

            return null;
        }

        function isImportedFromAllowedModule(variable) {
            if (!variable || !variable.defs || variable.defs.length === 0) {
                return false;
            }

            return variable.defs.some((definition) => {
                if (definition.type !== 'ImportBinding') {
                    return false;
                }

                const importDeclaration = definition.parent;
                return (
                    importDeclaration &&
                    importDeclaration.type === 'ImportDeclaration' &&
                    importDeclaration.source &&
                    importDeclaration.source.value === allowedModule
                );
            });
        }

        function reportCustomWrapperIfNeeded(idNode) {
            if (!idNode || !allowedWrappers.has(idNode.name)) {
                return;
            }

            context.report({
                node: idNode,
                messageId: 'noCustomWrapper',
                data: { name: idNode.name },
            });
        }

        return {
            ImportDeclaration(node) {
                if (node.source.value === allowedModule) {
                    return;
                }

                for (const specifier of node.specifiers) {
                    if (!allowedWrappers.has(specifier.local.name)) {
                        continue;
                    }

                    context.report({
                        node: specifier,
                        messageId: 'missingImport',
                    });
                }
            },

            FunctionDeclaration(node) {
                reportCustomWrapperIfNeeded(node.id);
            },

            VariableDeclarator(node) {
                if (node.id.type === 'Identifier') {
                    reportCustomWrapperIfNeeded(node.id);
                }
            },

            CallExpression(node) {
                if (node.callee.type !== 'Identifier') {
                    return;
                }

                const calleeName = node.callee.name;
                if (calleeName === 'fetch') {
                    context.report({
                        node: node.callee,
                        messageId: 'noDirectFetch',
                    });
                    return;
                }

                if (!allowedWrappers.has(calleeName)) {
                    return;
                }

                const currentScope = sourceCode.getScope(node);
                const variable = getVariableFromScope(currentScope, calleeName);

                if (!isImportedFromAllowedModule(variable)) {
                    context.report({
                        node: node.callee,
                        messageId: 'missingImport',
                    });
                }
            },
        };
    },
};
