import js from '@eslint/js';
import globals from 'globals';
import react from 'eslint-plugin-react';
import hooks from 'eslint-plugin-react-hooks';

export default [
  {ignores:['dist/**','node_modules/**']},
  {
    files:['src/**/*.{js,jsx}'],
    languageOptions:{ecmaVersion:'latest',sourceType:'module',globals:globals.browser,parserOptions:{ecmaFeatures:{jsx:true}}},
    plugins:{react,'react-hooks':hooks},
    rules:{
      ...js.configs.recommended.rules,
      'react/jsx-uses-vars':'error',
      'react/jsx-uses-react':'error',
      'react-hooks/rules-of-hooks':'error',
      'react-hooks/exhaustive-deps':'error'
    }
  }
];
