const { RuleTester } = require('eslint');
const rule = require('./no-direct-fetch');

/** Тут вы можете писать тесты */

const ruleTester = new RuleTester({
    languageOptions: {
        parser: require('@typescript-eslint/parser'),
        parserOptions: {
            ecmaVersion: 2020,
            sourceType: 'module',
            ecmaFeatures: {
                jsx: true,
            },
        },
    },
});

ruleTester.run('no-direct-fetch', rule, {
    valid: [],
    invalid: [],
});

console.log('✅ Все тесты для правила no-direct-fetch прошли успешно');
