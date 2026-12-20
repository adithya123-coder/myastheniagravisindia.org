'use client'

import { getApp, getApps, initializeApp } from 'firebase/app'
import { getAuth } from 'firebase/auth'

const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY
const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID

if (!apiKey || !projectId) {
  throw new Error('Firebase public API key or project ID is not configured.')
}

const authDomain =
  process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || `${projectId}.firebaseapp.com`

const firebaseApp =
  getApps().length > 0
    ? getApp()
    : initializeApp({
        apiKey,
        authDomain,
        projectId,
      })

export const clientAuth = getAuth(firebaseApp)