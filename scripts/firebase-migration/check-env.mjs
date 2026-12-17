const required = ['FIREBASE_SERVICE_ACCOUNT', 'NEXT_PUBLIC_FIREBASE_API_KEY', 'NEXT_PUBLIC_SITE_URL']
let failed = false
for (const name of required) {
  const ok = Boolean(process.env[name])
  console.log(`${ok ? 'OK' : 'MISSING'} ${name}`)
  if (!ok) failed = true
}
if (process.env.FIREBASE_SERVICE_ACCOUNT) {
  try {
    const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)
    const projectOk = Boolean(serviceAccount.project_id && serviceAccount.client_email && serviceAccount.private_key)
    const projectMatch = serviceAccount.project_id === 'steady-within'
    console.log(`${projectOk ? 'OK' : 'INVALID'} FIREBASE_SERVICE_ACCOUNT fields`)
    console.log(`${projectMatch ? 'OK' : 'MISMATCH'} Firebase project is steady-within`)
    if (!projectOk || !projectMatch) failed = true
  } catch {
    console.log('INVALID FIREBASE_SERVICE_ACCOUNT JSON')
    failed = true
  }
}
const configuredSiteUrl = process.env.NEXT_PUBLIC_SITE_URL
if (configuredSiteUrl) {
  try {
    const parsed = new URL(configuredSiteUrl)
    const localHttp = parsed.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(parsed.hostname)
    const valid = parsed.protocol === 'https:' || localHttp
    console.log(`${valid ? 'OK' : 'INVALID'} NEXT_PUBLIC_SITE_URL (HTTPS required outside localhost)`)
    if (!valid || parsed.username || parsed.password) failed = true
  } catch {
    console.log('INVALID NEXT_PUBLIC_SITE_URL URL')
    failed = true
  }
}
if (process.env.VERCEL_ENV === 'production' && (process.env.FIREBASE_AUTH_EMULATOR_HOST || process.env.FIRESTORE_EMULATOR_HOST)) {
  console.log('INVALID Firebase emulator host configured in Production')
  failed = true
}
for (const name of Object.keys(process.env)) {
  if (name.startsWith('NEXT_PUBLIC_') && /SERVICE|PRIVATE|SECRET/i.test(name)) {
    console.log(`INVALID secret variable prefix: ${name}`)
    failed = true
  }
}
process.exitCode = failed ? 1 : 0
