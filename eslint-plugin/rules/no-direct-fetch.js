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
    },

    create(context) {
        /** Здесь вы пишите решение для правила eslint */
        return {};
    },
};
