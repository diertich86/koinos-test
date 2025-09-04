const express = require('express');
const request = require('supertest');

// Mock fs.promises used inside routes/items.js
jest.mock('fs', () => ({
  promises: {
    readFile: jest.fn(),
    writeFile: jest.fn()
  }
}));

const { promises: fs } = require('fs');
const itemsRouter = require('../src/routes/items');

function createTestApp() {
  const app = express();
  app.use(express.json());
  app.use('/api/items', itemsRouter);
  // Minimal error handler to surface status codes set in routes
  app.use((err, req, res, next) => {
    const status = err.status || 500;
    res.status(status).json({ message: err.message || 'Internal Error' });
  });
  return app;
}

const FIXTURE_ITEMS = [
  { id: 1, name: 'Apple', category: 'Fruits', price: 10 },
  { id: 2, name: 'Banana', category: 'Fruits', price: 5 },
  { id: 3, name: 'Grape', category: 'Fruits', price: 8 }
];

describe('Items routes', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('GET /api/items (ruta feliz)', () => {
    test('devuelve todos los items', async () => {
      fs.readFile.mockResolvedValueOnce(JSON.stringify(FIXTURE_ITEMS));
      const app = createTestApp();
      const res = await request(app).get('/api/items');
      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(3);
      expect(Array.isArray(res.body)).toBe(true);
    });

    test('filtra por query q y aplica limit', async () => {
      fs.readFile.mockResolvedValueOnce(JSON.stringify(FIXTURE_ITEMS));
      const app = createTestApp();
      const res = await request(app).get('/api/items').query({ q: 'a', limit: 1 });
      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(1);
      expect(res.body[0].name.toLowerCase()).toContain('a');
    });
  });

  describe('GET /api/items/:id (errores)', () => {
    test('retorna 404 cuando no existe el item', async () => {
      fs.readFile.mockResolvedValueOnce(JSON.stringify(FIXTURE_ITEMS));
      const app = createTestApp();
      const res = await request(app).get('/api/items/999');
      expect(res.status).toBe(404);
      expect(res.body.message).toMatch(/not found/i);
    });

    test('retorna 500 cuando la lectura falla', async () => {
      fs.readFile.mockRejectedValueOnce(new Error('read error'));
      const app = createTestApp();
      const res = await request(app).get('/api/items');
      expect(res.status).toBe(500);
    });
  });

  describe('POST /api/items (ruta feliz y errores)', () => {
    const now = 1700000000000;
    beforeAll(() => {
      jest.spyOn(Date, 'now').mockImplementation(() => now);
    });
    afterAll(() => {
      Date.now.mockRestore();
    });

    test('crea un item y escribe en disco', async () => {
      fs.readFile.mockResolvedValueOnce(JSON.stringify(FIXTURE_ITEMS));
      fs.writeFile.mockResolvedValueOnce();
      const app = createTestApp();
      const payload = { name: 'Orange', category: 'Fruits', price: 12 };
      const res = await request(app).post('/api/items').send(payload);
      expect(res.status).toBe(201);
      expect(res.body).toEqual({ id: now, ...payload });
      expect(fs.writeFile).toHaveBeenCalledTimes(1);
      const [, dataWritten] = fs.writeFile.mock.calls[0];
      const parsed = JSON.parse(dataWritten);
      expect(parsed.find(i => i.id === now && i.name === 'Orange')).toBeTruthy();
    });

    test('retorna 500 si la escritura falla', async () => {
      fs.readFile.mockResolvedValueOnce(JSON.stringify(FIXTURE_ITEMS));
      fs.writeFile.mockRejectedValueOnce(new Error('write error'));
      const app = createTestApp();
      const res = await request(app).post('/api/items').send({ name: 'Kiwi', category: 'Fruits', price: 4 });
      expect(res.status).toBe(500);
    });
  });
});


