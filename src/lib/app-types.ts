export type Registration = {
  id: string
  registrationCode?: string | null
  packageName?: string | null
  createdAt?: string | null
  whatsappConsent?: boolean | null
  whatsappConsentAt?: string | null
  registrationStatus?: 'completed' | 'cancelled' | null
}
