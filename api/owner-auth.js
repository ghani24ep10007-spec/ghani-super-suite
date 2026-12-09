export default function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method Not Allowed' });
  }
  const { passcode } = req.body || {};
  const expected = process.env.OWNER_PASSCODE || 'GHANI-OWNER-2026';
  if (!passcode || passcode !== expected) {
    return res.status(401).json({ ok: false, error: 'Unauthorized Owner Passcode' });
  }
  res.setHeader(
    'Set-Cookie',
    'ghani_owner_session=verified; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=86400'
  );
  return res.status(200).json({ ok: true, role: 'owner_super_admin' });
}