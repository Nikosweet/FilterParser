const path = require('path');


module.exports = (api) => {
    api.cache.using(() => process.env.NODE_ENV);
    const isProduction = process.env.NODE_ENV === 'production';

    return {
        presets: [
        '@babel/preset-env',
        '@babel/preset-typescript',
        ['@babel/preset-react', {runtime:  'automatic' }],
    ],
    plugins: [
        [path.resolve(__dirname, './babel-plugins/babel-plugin-remove-debug.js'), { prod: isProduction }],
        [path.resolve(__dirname, './babel-plugins/babel-plugin-memoize.js'), { prod: isProduction }],
    ],
    }
};
