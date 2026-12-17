import 'server-only'
import { currentUser } from '@/lib/firebase/auth-server'

/** Application accounts use Firebase Auth only; the session cookie is shared with admin auth. */
export const appAuth = { getUser: currentUser }
