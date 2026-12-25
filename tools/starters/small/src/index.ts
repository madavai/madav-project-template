import { greeting } from './greeting/index.ts';

console.log(greeting(process.argv[2] ?? ''));
