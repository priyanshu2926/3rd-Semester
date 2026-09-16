const { EventEmitter } = require('events');
console.log('--- Task 1: Greet / Exit ---');

class UserSession extends EventEmitter {}
const session = new UserSession();

session.on('greet', (name) => console.log(`Hello, ${name}!`));
session.on('exit', (name) => console.log(`Goodbye, ${name}!`));


session.emit('greet', 'Alice');
session.emit('exit', 'Alice');

console.log('\n--- Task 2: DOM-like Structure ---');

class Button extends EventEmitter {}
const button = new Button();


button.on('click', (event) => console.log(`Event: ${event.type} on <${event.target}>`));
button.on('mouseover', (event) => console.log(`Event: ${event.type} on <${event.target}>`));


button.emit('click', { type: 'click', target: 'button' });
button.emit('mouseover', { type: 'mouseover', target: 'button' });