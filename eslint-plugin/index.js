/**
 * Кастомный ESLint плагин для проверки типов API
 */

const requireExportedApiConstructor = require('./rules/require-exported-api-constructor');
const noDirectFetch = require('./rules/no-direct-fetch');

module.exports.common = {
    rules: {
        'require-exported-api-constructor': requireExportedApiConstructor,
    },
};

module.exports.frontend = {
    rules: {
        'no-direct-fetch': noDirectFetch,
    },
};

module.exports.backend = {
    rules: {},
};
