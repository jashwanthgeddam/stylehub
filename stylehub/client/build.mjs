import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import esbuild from 'esbuild';
import postcss from 'postcss';
import tailwindcss from 'tailwindcss';
import autoprefixer from 'autoprefixer';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const distDir = path.join(__dirname, 'dist');
const assetsDir = path.join(distDir, 'assets');

// Read optional .env file for VITE_* variables
const loadEnv = () => {
  const vars = {
    VITE_API_URL: '/api',
    VITE_RAZORPAY_KEY_ID: '',
  };
  const envPath = path.join(__dirname, '.env');
  if (fs.existsSync(envPath)) {
    const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eq = trimmed.indexOf('=');
      if (eq === -1) continue;
      const key = trimmed.slice(0, eq).trim();
      const val = trimmed.slice(eq + 1).trim();
      if (key.startsWith('VITE_')) vars[key] = val;
    }
  }
  return vars;
};

const runBuild = async () => {
  const start = Date.now();
  fs.rmSync(distDir, { recursive: true, force: true });
  fs.mkdirSync(assetsDir, { recursive: true });

  // 1. Copy public assets if present
  const publicDir = path.join(__dirname, 'public');
  if (fs.existsSync(publicDir)) {
    fs.cpSync(publicDir, distDir, { recursive: true });
  }

  // 2. Compile Tailwind CSS via PostCSS
  const cssInPath = path.join(__dirname, 'src', 'index.css');
  const cssRaw = fs.readFileSync(cssInPath, 'utf8');
  const cssResult = await postcss([
    tailwindcss({ config: path.join(__dirname, 'tailwind.config.js') }),
    autoprefixer(),
  ]).process(cssRaw, {
    from: cssInPath,
    to: path.join(assetsDir, 'style.css'),
  });
  fs.writeFileSync(path.join(assetsDir, 'style.css'), cssResult.css, 'utf8');

  // 3. Bundle React app via esbuild
  const envVars = loadEnv();
  const buildResult = await esbuild.build({
    entryPoints: [path.join(__dirname, 'src', 'main.jsx')],
    bundle: true,
    minify: true,
    format: 'esm',
    target: ['es2020'],
    jsx: 'automatic',
    outfile: path.join(assetsDir, 'app.js'),
    define: {
      'process.env.NODE_ENV': '"production"',
      'import.meta.env.VITE_API_URL': JSON.stringify(envVars.VITE_API_URL),
      'import.meta.env.VITE_RAZORPAY_KEY_ID': JSON.stringify(envVars.VITE_RAZORPAY_KEY_ID),
      'import.meta.env.PROD': 'true',
      'import.meta.env.DEV': 'false',
      'import.meta.env.MODE': '"production"',
    },
    loader: {
      '.js': 'jsx',
      '.jsx': 'jsx',
      '.svg': 'dataurl',
      '.png': 'dataurl',
      '.jpg': 'dataurl',
      '.jpeg': 'dataurl',
      '.webp': 'dataurl',
    },
    logLevel: 'info',
  });

  if (buildResult.errors?.length) {
    throw new Error('Client JS bundle failed.');
  }

  // Remove raw un-compiled CSS emitted by esbuild (we serve compiled style.css)
  const rawEsbuildCss = path.join(assetsDir, 'app.css');
  if (fs.existsSync(rawEsbuildCss)) {
    fs.rmSync(rawEsbuildCss, { force: true });
  }

  // 4. Write dist/index.html referencing compiled assets
  let html = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
  html = html.replace(
    '</head>',
    '    <link rel="stylesheet" href="/assets/style.css" />\n  </head>'
  );
  html = html.replace(
    '<script type="module" src="/src/main.jsx"></script>',
    '<script type="module" src="/assets/app.js"></script>'
  );
  fs.writeFileSync(path.join(distDir, 'index.html'), html, 'utf8');

  const cssSize = Math.round(fs.statSync(path.join(assetsDir, 'style.css')).size / 1024);
  const jsSize = Math.round(fs.statSync(path.join(assetsDir, 'app.js')).size / 1024);
  console.log(
    `STYLEHUB storefront built in ${Date.now() - start}ms -> dist/assets/app.js (${jsSize} KB), dist/assets/style.css (${cssSize} KB)`
  );
};

runBuild().catch((err) => {
  console.error('Build failed:', err);
  process.exit(1);
});
