import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import App from './App';

test('renderiza la aplicación', async () => {
    render(<App />);
    await waitFor(() => {
        expect(screen.getByText(/Ingresar/i)).toBeInTheDocument();
    });
});
