import nextVitals from 'eslint-config-next/core-web-vitals';

const config = [{ ignores: ['legacy-php/**', '.next/**'] }, ...nextVitals];

export default config;
