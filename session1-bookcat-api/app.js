
const express = require('express');

const app = express();
const port = 3000;

app.use(express.json());

// Home route
app.get('/', (req, res) => {
    res.send('Welcome to the Book Category API');
});

// Categories route
app.get('/categories', (req, res) => {
    res.json([
        { id: 1, name: 'Fiction' },
        { id: 2, name: 'Non-Fiction' },
        { id: 3, name: 'Biography' }
    ]);
});

// About route
app.get('/about', (req, res) => {
    res.send('This is the NPBookstore Book Category API.');
});

// Start server
app.listen(port, () => {
    console.log(`Server running at http://localhost:${port}`);
});
