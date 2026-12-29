import { apiHandler, postgresqlRepo } from 'src/helpers/api';

// Called hourly by Vercel Schedules (see vercel.json) so Aiven's free plan
// sees regular activity and doesn't power the database off.
export default apiHandler({
  get: keepAlive
});

async function keepAlive(req, res) {
  // Vercel sends CRON_SECRET as a bearer token. A missing secret must
  // reject too, otherwise "Bearer undefined" would be accepted.
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.authorization !== `Bearer ${secret}`) {
    return res.status(401).json({ message: 'Unauthorized' });
  }

  await postgresqlRepo.ping();

  return res.status(200).json({ message: 'Ok' });
}
