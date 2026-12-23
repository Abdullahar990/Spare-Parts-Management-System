import nextVitals from 'eslint-config-next/core-web-vitals';

const config = [{ ignores: ['legacy-php/**', '.next/**', 'playwright-report/**', 'test-results/**'] }, ...nextVitals];

export default config;
