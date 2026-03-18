// Sistema de autenticação para o painel administrativo

const AUTH_KEY = "senac_auth_token"
const AUTH_EXPIRY = "senac_auth_expiry"

export interface AuthResult {
  success: boolean
  message?: string
}

export async function login(password: string): Promise<AuthResult> {
  try {
    const response = await fetch("/api/auth/login", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ password }),
    })

    const data = await response.json()

    if (data.success && data.token) {
      const expiry = Date.now() + 8 * 60 * 60 * 1000 // 8 horas

      if (typeof window !== "undefined") {
        localStorage.setItem(AUTH_KEY, data.token)
        localStorage.setItem(AUTH_EXPIRY, expiry.toString())
      }

      return { success: true }
    }

    return { success: false, message: data.message || "Senha incorreta" }
  } catch (error) {
    console.error("[v0] Erro ao fazer login:", error)
    return { success: false, message: "Erro de conexão" }
  }
}

export function logout(): void {
  if (typeof window !== "undefined") {
    localStorage.removeItem(AUTH_KEY)
    localStorage.removeItem(AUTH_EXPIRY)
  }
}

export function isAuthenticated(): boolean {
  if (typeof window === "undefined") return false

  const token = localStorage.getItem(AUTH_KEY)
  const expiry = localStorage.getItem(AUTH_EXPIRY)

  if (!token || !expiry) return false

  const expiryTime = Number.parseInt(expiry, 10)
  if (Date.now() > expiryTime) {
    logout()
    return false
  }

  return true
}

export function getAuthToken(): string | null {
  if (typeof window === "undefined") return null
  return localStorage.getItem(AUTH_KEY)
}

export function getToken(): string | null {
  return getAuthToken()
}

export function getRemainingTime(): number {
  if (typeof window === "undefined") return 0

  const expiry = localStorage.getItem(AUTH_EXPIRY)
  if (!expiry) return 0

  const expiryTime = Number.parseInt(expiry, 10)
  const remaining = expiryTime - Date.now()

  return remaining > 0 ? remaining : 0
}
