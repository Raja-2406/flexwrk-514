import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from './app.js';

describe('FlexWrk API smoke tests', () => {
  const app = createApp();

  it('GET /api/health returns service status', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.service).toBe('flexwrk-api');
  });

  it('POST /api/proposals/:id/accept requires Authorization header', async () => {
    const res = await request(app).post('/api/proposals/00000000-0000-0000-0000-000000000000/accept');
    expect(res.status).toBe(401);
  });

  it('POST /api/payments/simulated-fund requires Authorization header', async () => {
    const res = await request(app)
      .post('/api/payments/simulated-fund')
      .send({
        contractId: '00000000-0000-0000-0000-000000000000',
        milestoneId: '00000000-0000-0000-0000-000000000000',
      });
    expect(res.status).toBe(401);
  });
});
