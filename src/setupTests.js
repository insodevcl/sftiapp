// jest-dom adds custom jest matchers for asserting on DOM nodes.
// allows you to do things like:
// expect(element).toHaveTextContent(/react/i)
// learn more: https://github.com/testing-library/jest-dom
import '@testing-library/jest-dom';

if (typeof globalThis.structuredClone !== 'function') {
    // jsdom no implementa structuredClone, que es lo que fake-indexeddb usa
    // para clonar los valores antes de guardarlos. Los Blob son inmutables,
    // por lo que se pueden pasar por referencia.
    globalThis.structuredClone = (value) => {
        if (value === null || typeof value !== 'object') return value;
        if (typeof Blob !== 'undefined' && value instanceof Blob) return value;
        if (Array.isArray(value)) return value.map((item) => globalThis.structuredClone(item));
        if (value instanceof Date) return new Date(value.getTime());
        const clone = {};
        for (const key of Object.keys(value)) {
            clone[key] = globalThis.structuredClone(value[key]);
        }
        return clone;
    };
}

// IndexedDB no está implementado en jsdom: se usa fake-indexeddb para poder
// probar la capa de persistencia.
import 'fake-indexeddb/auto';
