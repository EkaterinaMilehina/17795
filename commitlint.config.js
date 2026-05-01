module.exports = {
    extends: ['@commitlint/config-conventional'],
    plugins: [
        {
            rules: {
                'subject-starts-lowercase-ru': (parsed) => {
                    const subject = parsed.subject ? parsed.subject.trim() : '';

                    if (!subject) {
                        return [true];
                    }

                    const firstLetterMatch = subject.match(/\p{L}/u);
                    if (!firstLetterMatch) {
                        return [true];
                    }

                    const firstLetter = firstLetterMatch[0];
                    const isLowercase = firstLetter === firstLetter.toLocaleLowerCase('ru-RU');

                    return [
                        isLowercase,
                        'subject must start with a lowercase letter',
                    ];
                },
            },
        },
    ],
    rules: {
        'type-enum': [
            2,
            'always',
            ['feat', 'fix', 'docs', 'style', 'refactor', 'perf', 'test', 'build', 'ci', 'chore', 'revert'],
        ],
        'type-case': [2, 'always', 'lower-case'],
        'type-empty': [2, 'never'],
        'scope-case': [2, 'always', 'lower-case'],
        'subject-empty': [2, 'never'],
        'header-max-length': [2, 'always', 100],
        'subject-starts-lowercase-ru': [2, 'always'],
        'subject-full-stop': [2, 'never', '.'],
        'subject-case': [0],
        'body-leading-blank': [2, 'always'],
        'footer-leading-blank': [2, 'always'],
    },
};
