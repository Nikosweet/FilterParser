const js = require('@eslint/js');
const globals = require('globals');
const prettierPlugin = require('eslint-plugin-prettier');
const prettierConfig = require('eslint-config-prettier');
const tseslint = require('typescript-eslint');
const customPlugin = require('../eslint-plugin');

module.exports = [
    {
        ignores: ['dist', 'node_modules', 'eslint.config.cjs', 'jest.config.cjs'],
    },
    js.configs.recommended,
    ...tseslint.configs.recommended.map((config) => ({
        ...config,
        files: ['**/*.ts'],
    })),
    prettierConfig,
    {
        files: ['**/*.ts'],
        languageOptions: {
            globals: {
                ...globals.node,
            },
        },
        plugins: {
            prettier: prettierPlugin,
            'custom-backend': customPlugin.backend,
        },
        rules: {
            'prettier/prettier': 'error',
            '@typescript-eslint/no-unused-vars': [
                'error',
                { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
            ],
        },
    },
    {
        files: ['**/*.test.ts'],
        languageOptions: {
            globals: {
                ...globals.jest,
            },
        },
    },
];
