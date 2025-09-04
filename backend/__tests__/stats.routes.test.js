const express = require('express');
const request = require('supertest');

// Mock fs.promises used inside routes/stats.js
jest.mock('fs', () => ({
  promises: {
    readFile: jest.fn(),
    stat: jest.fn()
  }
}));

const { promises: fs } = require('fs');
const statsRouter = require('../src/routes/stats');

function createTestApp() {
  const app = express();
  app.use('/api/stats', statsRouter);
  app.use((err, req, res, next) => {
    const status = err.status || 500;
    res.status(status).json({ message: err.message || 'Internal Error' });
  });
  return app;
}

const ITEMS = [
  { id: 1, name: 'A', category: 'Test', price: 10 },
  { id: 2, name: 'B', category: 'Test', price: 20 }
];

describe('Stats routes', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    // Reset module cache to clear in-memory cache between tests
    jest.resetModules();
  });

  test('GET /api/stats calcula estadísticas (ruta feliz)', async () => {
    const app = createTestApp();
    fs.stat.mockResolvedValueOnce({ mtimeMs: 111 });
    fs.readFile.mockResolvedValueOnce(JSON.stringify(ITEMS));
    const res = await request(app).get('/api/stats');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ total: 2, averagePrice: 15 });
  });

  test('usa caché si el mtime no cambió', async () => {
    const app = createTestApp();
    fs.stat
      .mockResolvedValueOnce({ mtimeMs: 222 })
      .mockResolvedValueOnce({ mtimeMs: 222 });
    fs.readFile.mockResolvedValueOnce(JSON.stringify(ITEMS));

    const first = await request(app).get('/api/stats');
    expect(first.status).toBe(200);
    expect(fs.readFile).toHaveBeenCalledTimes(1);

    const second = await request(app).get('/api/stats');
    expect(second.status).toBe(200);
    // Debe devolver desde caché y no volver a leer
    expect(fs.readFile).toHaveBeenCalledTimes(1);
  });

  test('invalida caché cuando cambia mtime', async () => {
    const app = createTestApp();
    fs.stat
      .mockResolvedValueOnce({ mtimeMs: 333 })
      .mockResolvedValueOnce({ mtimeMs: 444 });
    fs.readFile
      .mockResolvedValueOnce(JSON.stringify(ITEMS))
      .mockResolvedValueOnce(JSON.stringify([...ITEMS, { id: 3, name: 'C', category: 'Test', price: 30 }]));

    const first = await request(app).get('/api/stats');
    expect(first.status).toBe(200);
    expect(first.body).toEqual({ total: 2, averagePrice: 15 });

    const second = await request(app).get('/api/stats');
    expect(second.status).toBe(200);
    expect(second.body).toEqual({ total: 3, averagePrice: 20 });
    expect(fs.readFile).toHaveBeenCalledTimes(2);
  });

  test('retorna 500 si stat falla', async () => {
    const app = createTestApp();
    fs.stat.mockRejectedValueOnce(new Error('stat error'));
    const res = await request(app).get('/api/stats');
    expect(res.status).toBe(500);
  });

  test('retorna 500 si readFile falla', async () => {
    const app = createTestApp();
    fs.stat.mockResolvedValueOnce({ mtimeMs: 999 });
    fs.readFile.mockRejectedValueOnce(new Error('read error'));
    const res = await request(app).get('/api/stats');
    expect(res.status).toBe(500);
  });
});


