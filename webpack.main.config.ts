import path from 'path';
import type { Configuration } from 'webpack';

const config: Configuration = {
  entry: {
    main: './src/main/main.ts',
    preload: './src/main/preload.ts',
    'crypto-worker': './src/crypto/crypto-worker.ts',
  },
  target: 'electron-main',
  output: {
    path: path.resolve(__dirname, 'dist/main'),
    filename: '[name].js',
  },
  resolve: {
    extensions: ['.ts', '.js'],
  },
  module: {
    rules: [
      {
        test: /\.ts$/,
        use: 'ts-loader',
        exclude: /node_modules/,
      },
    ],
  },
  externals: {
    argon2: 'commonjs argon2',
  },
  node: {
    __dirname: false,
    __filename: false,
  },
};

export default config;
