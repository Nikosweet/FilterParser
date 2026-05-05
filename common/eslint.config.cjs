const path = require('path');
const tseslint = require('@typescript-eslint/eslint-plugin');
const tsparser = require('@typescript-eslint/parser');

const { common: customPlugin } = require('../eslint-plugin/index.js');

module.exports = [
    {
        files: ['**/*.ts'],
        languageOptions: {
            parser: tsparser,
            parserOptions: {
                ecmaVersion: 2020,
                sourceType: 'module',
                project: path.resolve(__dirname, 'tsconfig.eslint.json'),
            },
        },
        plugins: {
            '@typescript-eslint': tseslint,
            custom: customPlugin,
        },
        rules: {
            '@typescript-eslint/no-explicit-any': 'error',
            '@typescript-eslint/explicit-function-return-type': 'warn',
            '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
            '@typescript-eslint/consistent-type-definitions': ['error', 'interface'],
            'custom/require-exported-api-constructor': 'error',
        },
    },
    {
        ignores: ['dist/', 'node_modules/', '*.config.js', 'eslint-plugin/'],
    },
];
