module.exports = {
    extends: ['@commitlint/config-conventional'],
    rules: {
        /** Здесь вы пишите конфигурацию для правила commitlint */
        'type-case': [2, 'always', 'lower-case'],
        'type-enum': [
            2,
            'always',
            [
                'feat',
                'fix',
                'docs',
                'style',
                'refactor',
                'perf',
                'test',
                'build',
                'ci',
                'chore',
                'revert',
            ],
        ],
        'type-empty': [2, 'never'],
        'scope-case': [2, 'always', 'lower-case'],
        'subject-empty': [2, 'never'],
        'subject-full-stop': [2, 'never', '.'],
        'subject-min-length': [2, 'always', 3],
        'subject-max-length': [2, 'always', 100],
        'subject-case': [2, 'never', ['upper-case', 'pascal-case', 'start-case']],
        'subject-first-letter-lowercase': [2, 'always'],
        'body-leading-blank': [2, 'always'],
        'body-max-line-length': [2, 'always', 100],
        'footer-leading-blank': [2, 'always'],
        'footer-max-line-length': [2, 'always', 100],
        'header-full-stop': [2, 'never', ':'],
    },
    plugins: [
        {
            rules: {
                'subject-first-letter-lowercase': (parsed) => {
                    const { subject } = parsed;
                    if (!subject || subject.trim() === '') return [true];
                    const firstChar = subject.trim()[0];
                    const isUpperCase = /^\p{Lu}/u.test(firstChar);
                    if (isUpperCase) {
                        return [false, 'Описание должно начинаться с маленькой буквы'];
                    }
                    return [true];
                },
            },
        },
    ],
};
