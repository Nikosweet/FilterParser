module.exports = {
    preset: 'ts-jest',
    testEnvironment: 'jsdom',
    setupFilesAfterEnv: ['<rootDir>/src/setupTests.ts'],
    moduleNameMapper: {
        '\\.module\\.css$': 'identity-obj-proxy',
    },
    testMatch: ['**/*.test.ts', '**/*.test.tsx'],
};
