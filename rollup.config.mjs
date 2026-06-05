import resolve from '@rollup/plugin-node-resolve';
import commonjs from '@rollup/plugin-commonjs';
import typescript from '@rollup/plugin-typescript';
import postcss from 'rollup-plugin-postcss';
import dts from 'rollup-plugin-dts';
import { readFileSync } from 'fs';

const packageJson = JSON.parse(readFileSync('./package.json', 'utf8'));

export default [
  // ── Build 1: CJS + ESM bundles ──────────────────────────────────────────
  {
    input: 'UI/index.ts',
    output: [
      {
        file: packageJson.main,
        format: 'cjs',
        sourcemap: true,
        inlineDynamicImports: true,
        exports: 'named',
      },
      {
        file: packageJson.module,
        format: 'esm',
        sourcemap: true,
        inlineDynamicImports: true,
        exports: 'named',
      },
    ],
    plugins: [
      resolve(),
      commonjs(),
      typescript({ tsconfig: './tsconfig.json' }),
      postcss({
        modules: { globalModulePaths: [/node_modules/] },
        extract: false,
        inject: true,
      }),
    ],
    // Peer deps are external — consumer provides them.
    // react-easy-crop is NOT listed here so it gets bundled into our output.
    external: ['react', 'react-dom', 'react/jsx-runtime', /^react-icons/],
  },

  // ── Build 2: TypeScript declarations ────────────────────────────────────
  {
    input: 'UI/index.ts',
    output: [{ file: 'dist/index.d.ts', format: 'esm' }],
    plugins: [
      postcss({ modules: true }),
      dts({ respectExternal: true }),
    ],
    external: ['react', 'react-dom', /^react-icons/, /^react-cropper/, /^cropperjs/, /\.css$/],
  },
];
