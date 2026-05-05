/**
 * Тесты для правила require-exported-api-constructor
 */

const { RuleTester } = require('eslint');
const rule = require('./require-exported-api-constructor');

const ruleTester = new RuleTester({
    languageOptions: {
        parser: require('@typescript-eslint/parser'),
        parserOptions: {
            ecmaVersion: 2020,
            sourceType: 'module',
        },
    },
});

ruleTester.run('require-exported-api-constructor', rule, {
    valid: [
        {
            name: 'Экспортированный тип с ApiConstructor',
            code: `
                export type PingApi = ApiConstructor<
                    '/api/ping',
                    ApiResponse<{ message: 'pong' }>,
                    ApiPayload<'GET'>
                >;
            `,
        },
        {
            name: 'Экспортированный интерфейс, расширяющий ApiConstructor',
            code: `
                export interface UserApi extends ApiConstructor<
                    '/api/user',
                    ApiResponse<User>,
                    ApiPayload<'GET'>
                > {}
            `,
        },
        {
            name: 'Обычный тип без ApiConstructor',
            code: `
                type SimpleType = {
                    name: string;
                    age: number;
                };
            `,
        },
        {
            name: 'Обычный интерфейс без ApiConstructor',
            code: `
                interface SimpleInterface {
                    name: string;
                    age: number;
                }
            `,
        },
        {
            name: 'Экспортированный тип с вложенным ApiConstructor',
            code: `
                export type ComplexApi = {
                    ping: ApiConstructor<'/api/ping', ApiResponse, ApiPayload<'GET'>>;
                };
            `,
        },
    ],

    invalid: [
        {
            name: 'Неэкспортированный тип с ApiConstructor',
            code: `
                type PingApi = ApiConstructor<
                    '/api/ping',
                    ApiResponse<{ message: 'pong' }>,
                    ApiPayload<'GET'>
                >;
            `,
            errors: [
                {
                    messageId: 'missingExport',
                    data: { typeName: 'PingApi' },
                },
            ],
        },
        {
            name: 'Неэкспортированный интерфейс, расширяющий ApiConstructor',
            code: `
                interface UserApi extends ApiConstructor<
                    '/api/user',
                    ApiResponse<User>,
                    ApiPayload<'GET'>
                > {}
            `,
            errors: [
                {
                    messageId: 'missingExport',
                    data: { typeName: 'UserApi' },
                },
            ],
        },
        {
            name: 'Неэкспортированный тип с ApiConstructor в union',
            code: `
                type MixedApi = ApiConstructor<'/api/test', ApiResponse, ApiPayload<'GET'>> | null;
            `,
            errors: [
                {
                    messageId: 'missingExport',
                    data: { typeName: 'MixedApi' },
                },
            ],
        },
        {
            name: 'Неэкспортированный тип с ApiConstructor в intersection',
            code: `
                type ExtendedApi = ApiConstructor<'/api/test', ApiResponse, ApiPayload<'GET'>> & { extra: string };
            `,
            errors: [
                {
                    messageId: 'missingExport',
                    data: { typeName: 'ExtendedApi' },
                },
            ],
        },
    ],
});

console.log('✅ Все тесты для правила require-exported-api-constructor прошли успешно');
