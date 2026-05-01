const path = require('path');

module.exports = (api) => {
    const isProduction = api.env('production');
    api.cache(true);

    return {
        presets: [
            [
                '@babel/preset-env',
                {
                    targets: 'defaults',
                },
            ],
            '@babel/preset-typescript',
        ],
        plugins: isProduction
            ? [
                  path.resolve(__dirname, 'babel-plugins/babel-plugin-memoize.js'),
                  path.resolve(__dirname, 'babel-plugins/babel-plugin-remove-debug.js'),
              ]
            : [],
    };
};
