const { RuleTester } = require('eslint');
const rule = require('./no-direct-fetch');

const JSFetch = (query) => {
    return `export async function getData() {
                const response = await ${query}('/api/test');
                return response.json();
            }`;
};

const reactFetch = (query) => {
    return `import { useEffect } from 'react';

            export function Component() {
                useEffect(() => {
                    ${query}('/api/data').then((r) => r.json());
                }, []);
            }`;
};

const missingImportJS = (func) => {
    return `export async function getData() {
                const response = await ${func}('/api/test');
                return response;
            }`;
};

const missingImportReact = (func) => {
    return `import { useEffect } from 'react';
            export function Component() {
                useEffect(() => {
                    ${func}('/api/data');
                }, []);
            }`;
};

const correctJS = (func) => {
    return `import { ${func} } from '@introductory-assignment/common';
            export async function getData() {
                return await ${func}('/api/test');
            }`;
};

const correctReact = (func) => {
    return `import { useEffect } from 'react';
            import { ${func} } from '@introductory-assignment/common';
            export function Component() {
                useEffect(() => {
                    ${func}('/api/data').then((r) => r.json());
                }, []);
            }`;
};

const wrapperImplementation = (funcName, style = 'function') => {
    if (style === 'arrow') {
        return `export const ${funcName} = (pathname, payload) => {
            return fetch(pathname, payload).then(r => r.json());
        };`;
    }
    if (style === 'method') {
        return `export const api = {
            ${funcName}(pathname, payload) {
                return fetch(pathname, payload);
            }
        };`;
    }
    return `export function ${funcName}(pathname, payload) {
        return fetch(pathname, payload).then(r => r.json());
    }`;
};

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
        { code: correctJS('fetchJSON') },
        { code: correctJS('fetchResponse') },
        { code: correctReact('fetchJSON') },
        { code: correctReact('fetchResponse') },
        { code: wrapperImplementation('fetchJSON', 'function') },
        { code: wrapperImplementation('fetchResponse', 'function') },
        { code: wrapperImplementation('fetchJSON', 'arrow') },
        { code: wrapperImplementation('fetchResponse', 'arrow') },
        { code: wrapperImplementation('fetchJSON', 'method') },
        { code: wrapperImplementation('fetchResponse', 'method') },

        {
            code: `
                import { fetchJSON } from '@introductory-assignment/common';
                export function getData() {
                    return fetchJSON('/api/test');
                }
            `,
        },
    ],

    invalid: [
        {
            code: JSFetch('fetch'),
            errors: [{ messageId: 'noDirectFetch' }],
            output: JSFetch('fetchJSON'),
        },
        {
            code: JSFetch('window.fetch'),
            errors: [{ messageId: 'noDirectFetch' }],
            output: JSFetch('fetchJSON'),
        },
        {
            code: reactFetch('fetch'),
            errors: [{ messageId: 'noDirectFetch' }],
            output: reactFetch('fetchJSON'),
        },
        {
            code: reactFetch('window.fetch'),
            errors: [{ messageId: 'noDirectFetch' }],
            output: reactFetch('fetchJSON'),
        },

        {
            code: missingImportJS('fetchJSON'),
            errors: [{ messageId: 'missingImport' }],
        },
        {
            code: missingImportJS('fetchResponse'),
            errors: [{ messageId: 'missingImport' }],
        },
        {
            code: missingImportReact('fetchJSON'),
            errors: [{ messageId: 'missingImport' }],
        },
        {
            code: missingImportReact('fetchResponse'),
            errors: [{ messageId: 'missingImport' }],
        },
        {
            code: `
                import { fetchJSON } from 'other-package';
                fetchJSON('/api/test');
            `,
            errors: [{ messageId: 'missingImport' }],
        },
        {
            code: `
                export async function getData() {
                    const response = await fetch('/api/test');
                    return response.json();
                }
            `,
            errors: [{ messageId: 'noDirectFetch' }],
            output: `
                export async function getData() {
                    const response = await fetchJSON('/api/test');
                    return response.json();
                }
            `,
        },
        {
            code: `
                import { fetchJSON } from '@introductory-assignment/common';
                function test() {
                    const fetchJSON = () => {};
                    fetchJSON('/api');
                }
            `,
            errors: [{ messageId: 'missingImport' }],
        },
        {
            code: `
                function fetchJSON(url) {
                    return fetch(url).then(r => r.json());
                }
                export async function getData() {
                    return fetchJSON('/api/test');
                }
            `,
            errors: [{ messageId: 'missingImport' }],
        },
        {
            code: `
                const fetchResponse = (url) => fetch(url);
                export function Component() {
                    useEffect(() => {
                        fetchResponse('/api/data');
                    }, []);
                }
            `,
            errors: [{ messageId: 'missingImport' }],
        },
    ],
});

console.log('✅ Все тесты для правила no-direct-fetch прошли успешно');
