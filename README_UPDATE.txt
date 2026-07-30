MSP Deal Watch Developer Toolkit v2.2

Replace these two files in your existing project:

1. tools\validate-project.js
2. package.json

Then run:

npm install
npm run validate

Expected successful output:

Validation passed.
Apps Script modules: 10
Top-level functions: ...
Top-level variables: ...
No duplicate top-level declarations found.

The validator now ignores const, let and var declarations inside functions.
It checks only genuine top-level project declarations.
