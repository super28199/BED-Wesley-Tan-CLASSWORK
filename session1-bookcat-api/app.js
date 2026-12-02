
const express = require('express');
const sql = require('mssql');

const app = express();
const port = 3000;

app.use(express.json());

// Database connection
const dbConfig = {
    user: 'wesley tan',
    password: 'ashgreninja',
    server: 'localhost',
    port: 1433,
    database: 'NPBookstore',
    options: {
        encrypt: false,
        trustServerCertificate: true
    }
};

// Home route
app.get('/', (req, res) => {
    res.send('Welcome to the Book Category API');
});

// Get all categories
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

// Test database connection
app.get('/db-test', async (req, res) => {
    let connection;
    try {
        connection = await sql.connect(dbConfig);

        const result = await connection.request().query(
            'SELECT COUNT(*) AS Total FROM Author'
        );

        res.json({
            connected: true,
            authors: result.recordset[0].Total
        });
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ error: err.message });
    }
    finally {
        if (connection) await connection.close();
    }
});

// Get all publishers
app.get('/publishers', async (req, res) => {
    let connection;
    try {
        connection = await sql.connect(dbConfig);

        const result = await connection.request().query(
            'SELECT * FROM Publisher'
        );

        res.json(result.recordset);
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ error: err.message });
    }
    finally {
        if (connection) await connection.close();
    }
});

// Get publisher by ID
app.get('/publishers/:id', async (req, res) => {
    let connection;
    try {
        connection = await sql.connect(dbConfig);

        const result = await connection.request()
            .input('id', sql.SmallInt, req.params.id)
            .query(
                'SELECT * FROM Publisher WHERE PublisherID = @id'
            );

        if (result.recordset.length === 0) {
            return res.status(404).json({
                message: 'Publisher not found'
            });
        }

        res.json(result.recordset);
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ error: err.message });
    }
    finally {
        if (connection) await connection.close();
    }
});

// Add a new publisher
app.post('/publishers', async (req, res) => {
    let connection;
    try {
        const id = req.body.PublisherID;
        const name = req.body.Name;

        if (!Number.isInteger(id) || id < 1 || !name || !name.trim()) {
            return res.status(400).json({
                message: 'Valid PublisherID and Name are required'
            });
        }

        connection = await sql.connect(dbConfig);

        await connection.request()
            .input('id', sql.SmallInt, id)
            .input('name', sql.VarChar(50), name.trim())
            .query(
                'INSERT INTO Publisher (PublisherID, Name) VALUES (@id, @name)'
            );

        res.status(201).json({
            message: 'Publisher added successfully',
            PublisherID: id,
            Name: name.trim()
        });
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ error: err.message });
    }
    finally {
        if (connection) await connection.close();
    }
});

// Update publisher by ID
app.put('/publishers/:id', async (req, res) => {
    let connection;
    try {
        const name = req.body.Name;

        if (!name || !name.trim()) {
            return res.status(400).json({
                message: 'Publisher name is required'
            });
        }

        connection = await sql.connect(dbConfig);

        const result = await connection.request()
            .input('id', sql.SmallInt, req.params.id)
            .input('name', sql.VarChar(50), name.trim())
            .query(
                'UPDATE Publisher SET Name = @name WHERE PublisherID = @id'
            );

        if (result.rowsAffected[0] === 0) {
            return res.status(404).json({
                message: 'Publisher not found'
            });
        }

        res.json({
            message: 'Publisher updated successfully',
            PublisherID: req.params.id,
            Name: name.trim()
        });
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ error: err.message });
    }
    finally {
        if (connection) await connection.close();
    }
});

// Delete publisher by ID
app.delete('/publishers/:id', async (req, res) => {
    let connection;
    try {
        connection = await sql.connect(dbConfig);

        const result = await connection.request()
            .input('id', sql.SmallInt, req.params.id)
            .query(
                'DELETE FROM Publisher WHERE PublisherID = @id'
            );

        if (result.rowsAffected[0] === 0) {
            return res.status(404).json({
                message: 'Publisher not found'
            });
        }

        res.json({
            message: 'Publisher deleted successfully',
            PublisherID: req.params.id
        });
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ error: err.message });
    }
    finally {
        if (connection) await connection.close();
    }
});

// =====================================
// LAB 6 - BOOK ROUTES
// =====================================

// Get all books
app.get('/books', async (req, res) => {
    let connection;
    try {
        connection = await sql.connect(dbConfig);

        const result = await connection.request().query(
            'SELECT ISBN, Title, YearPublish, PublisherID, BookCat FROM Book'
        );

        res.status(200).json(result.recordset);
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Database error' });
    }
    finally {
        if (connection) await connection.close();
    }
});

// Get one book by ISBN
app.get('/books/:isbn', async (req, res) => {
    let connection;
    try {
        connection = await sql.connect(dbConfig);

        const result = await connection.request()
            .input('isbn', sql.Char(10), req.params.isbn)
            .query(
                'SELECT ISBN, Title, YearPublish, PublisherID, BookCat ' +
                'FROM Book WHERE ISBN = @isbn'
            );

        if (result.recordset.length === 0) {
            return res.status(404).json({ error: 'Not found' });
        }

        res.status(200).json(result.recordset[0]);
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Database error' });
    }
    finally {
        if (connection) await connection.close();
    }
});

// Add a book and its author using transaction
app.post('/books', async (req, res) => {
    const { isbn, title, yearPublish, publisherId, bookCat, authorId } = req.body;

    let connection;
    let transaction;

    try {
        connection = await sql.connect(dbConfig);

        transaction = new sql.Transaction(connection);
        await transaction.begin();

        const bookRequest = transaction.request();

        bookRequest.input('isbn', sql.Char(10), isbn);
        bookRequest.input('title', sql.VarChar(200), title);
        bookRequest.input('yearPublish', sql.Char(4), yearPublish);
        bookRequest.input('publisherId', sql.SmallInt, publisherId);
        bookRequest.input('bookCat', sql.Char(2), bookCat);

        const bookResult = await bookRequest.query(
            'INSERT INTO Book (ISBN, Title, YearPublish, PublisherID, BookCat) ' +
            'OUTPUT INSERTED.* VALUES (@isbn, @title, @yearPublish, @publisherId, @bookCat)'
        );

        const authorRequest = transaction.request();

        authorRequest.input('isbn', sql.Char(10), isbn);
        authorRequest.input('authorId', sql.SmallInt, authorId);

        await authorRequest.query(
            'INSERT INTO BookAuthor (ISBN, AuthorID) VALUES (@isbn, @authorId)'
        );

        await transaction.commit();

        res.status(201).json(bookResult.recordset[0]);
    }
    catch (err) {
        console.error(err);

        if (transaction) {
            try {
                await transaction.rollback();
            }
            catch (rollbackErr) {
                console.error(rollbackErr);
            }
        }

        res.status(500).json({ error: 'Database error' });
    }
    finally {
        if (connection) await connection.close();
    }
});

// =====================================
// LAB 7 - BOOK COPY ROUTES
// =====================================

// GET one copy of a book
app.get('/books/:isbn/copies/:copyNo', async (req, res) => {
    let connection;
    try {
        connection = await sql.connect(dbConfig);

        const result = await connection.request()
            .input('isbn', sql.Char(10), req.params.isbn)
            .input('copyNo', sql.TinyInt, req.params.copyNo)
            .query(
                'SELECT ISBN, CopyNo, RentalRate, Status FROM BookCopy ' +
                'WHERE ISBN = @isbn AND CopyNo = @copyNo'
            );

        if (result.recordset.length === 0) {
            return res.status(404).json({ error: 'Not found' });
        }

        res.status(200).json(result.recordset[0]);
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Database error' });
    }
    finally {
        if (connection) await connection.close();
    }
});

// PUT: update one copy's rental rate
app.put('/books/:isbn/copies/:copyNo', async (req, res) => {
    let connection;
    try {
        connection = await sql.connect(dbConfig);

        const result = await connection.request()
            .input('isbn', sql.Char(10), req.params.isbn)
            .input('copyNo', sql.TinyInt, req.params.copyNo)
            .input('rentalRate', sql.SmallMoney, req.body.rentalRate)
            .query(
                'UPDATE BookCopy SET RentalRate = @rentalRate ' +
                'OUTPUT INSERTED.* ' +
                'WHERE ISBN = @isbn AND CopyNo = @copyNo'
            );

        if (result.rowsAffected[0] === 0) {
            return res.status(404).json({ error: 'Not found' });
        }

        res.status(200).json(result.recordset[0]);
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Database error' });
    }
    finally {
        if (connection) await connection.close();
    }
});

// DELETE one copy of a book
app.delete('/books/:isbn/copies/:copyNo', async (req, res) => {
    let connection;
    try {
        connection = await sql.connect(dbConfig);

        const result = await connection.request()
            .input('isbn', sql.Char(10), req.params.isbn)
            .input('copyNo', sql.TinyInt, req.params.copyNo)
            .query(
                'DELETE FROM BookCopy WHERE ISBN = @isbn AND CopyNo = @copyNo'
            );

        if (result.rowsAffected[0] === 0) {
            return res.status(404).json({ error: 'Not found' });
        }

        res.status(204).send();
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Database error' });
    }
    finally {
        if (connection) await connection.close();
    }
});

// Start server
app.listen(port, () => {
    console.log(`Server running at http://localhost:${port}`);
});
