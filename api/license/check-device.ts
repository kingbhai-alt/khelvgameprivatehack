export default async function handler(_req: any, res: any) {
  return res.status(403).json({
    valid: false,
    error: 'KEY_INVALID',
    message: 'Please enter the Master Key to unlock BLACK PANTHER.',
  });
}
