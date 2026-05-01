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
    valid: [
        {
            name: 'fetchJSON импортирован из общего пакета',
            code: `
                import { fetchJSON } from '@introductory-assignment/common';

                export async function getData() {
                    return fetchJSON('/api/test');
                }
            `,
        },
        {
            name: 'fetchResponse импортирован из общего пакета',
            code: `
                import { fetchResponse } from '@introductory-assignment/common';

                export async function getData() {
                    const response = await fetchResponse('/api/test');
                    return response.json();
                }
            `,
        },
        {
            name: 'оба метода импортированы из общего пакета',
            code: `
                import { fetchJSON, fetchResponse } from '@introductory-assignment/common';

                export async function getData() {
                    await fetchResponse('/api/raw');
                    return fetchJSON('/api/json');
                }
            `,
        },
    ],
    invalid: [
        {
            name: 'прямой вызов fetch запрещен',
            code: `
                export async function getData() {
                    const response = await fetch('/api/test');
                    return response.json();
                }
            `,
            errors: [{ messageId: 'noDirectFetch' }],
        },
        {
            name: 'fetchJSON используется без импорта',
            code: `
                export async function getData() {
                    return fetchJSON('/api/test');
                }
            `,
            errors: [{ messageId: 'missingImport' }],
        },
        {
            name: 'fetchResponse используется без импорта',
            code: `
                export async function getData() {
                    return fetchResponse('/api/test');
                }
            `,
            errors: [{ messageId: 'missingImport' }],
        },
        {
            name: 'fetchJSON импортирован не из общего пакета',
            code: `
                import { fetchJSON } from './utils';

                export async function getData() {
                    return fetchJSON('/api/test');
                }
            `,
            errors: [{ messageId: 'missingImport' }, { messageId: 'missingImport' }],
        },
        {
            name: 'запрещено создавать fetchJSON вручную',
            code: `
                function fetchJSON(...args) {
                    return fetch(...args).then((r) => r.json());
                }

                export async function getData() {
                    return fetchJSON('/api/test');
                }
            `,
            errors: [
                { messageId: 'noCustomWrapper', data: { name: 'fetchJSON' } },
                { messageId: 'noDirectFetch' },
                { messageId: 'missingImport' },
            ],
        },
        {
            name: 'запрещено создавать fetchResponse через переменную',
            code: `
                const fetchResponse = (...args) => fetch(...args);

                export async function getData() {
                    return fetchResponse('/api/test');
                }
            `,
            errors: [
                { messageId: 'noCustomWrapper', data: { name: 'fetchResponse' } },
                { messageId: 'noDirectFetch' },
                { messageId: 'missingImport' },
            ],
        },
    ],
});

console.log('✅ Все тесты для правила no-direct-fetch прошли успешно');
