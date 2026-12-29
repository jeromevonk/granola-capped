import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const { ping } = vi.hoisted(() => ({ ping: vi.fn() }));
vi.mock('src/helpers/api/postgresql-repo', () => ({ postgresqlRepo: { ping } }));

import handler from 'src/pages/api/cron/keep-alive';

const SECRET = 'test-cron-secret-123';

// Goes through apiHandler, so the JWT exemption is covered as well
async function call(authorization) {
  const url = '/api/cron/keep-alive';
  const req = { method: 'GET', url, originalUrl: url, headers: authorization ? { authorization } : {} };
  const res = {
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; },
  };
  await handler(req, res);
  return res;
}

describe('GET /api/cron/keep-alive', () => {
  beforeEach(() => {
    ping.mockReset().mockResolvedValue({ id: 1 });
    vi.stubEnv('JWT_SECRET', 'test-jwt-secret');
    vi.stubEnv('CRON_SECRET', SECRET);
  });
  afterEach(() => vi.unstubAllEnvs());

  it('queries the database when the secret matches', async () => {
    const res = await call(`Bearer ${SECRET}`);
    expect(res.statusCode).toBe(200);
    expect(ping).toHaveBeenCalledTimes(1);
  });

  it.each([undefined, 'Bearer wrong'])('rejects authorization %s without querying', async (auth) => {
    const res = await call(auth);
    expect(res.statusCode).toBe(401);
    expect(ping).not.toHaveBeenCalled();
  });

  it('rejects "Bearer undefined" when CRON_SECRET is not configured', async () => {
    vi.stubEnv('CRON_SECRET', undefined);
    const res = await call('Bearer undefined');
    expect(res.statusCode).toBe(401);
    expect(ping).not.toHaveBeenCalled();
  });

  it('reports a database failure as 500 so the cron shows up as failed', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    ping.mockRejectedValue(new Error('connection refused'));
    const res = await call(`Bearer ${SECRET}`);
    expect(res.statusCode).toBe(500);
    log.mockRestore();
  });
});
