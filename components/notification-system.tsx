"use client"

import { useEffect, useState } from "react"
import { toast } from "@/hooks/use-toast"

interface NotificationSystemProps {
  enabled?: boolean
}

export function NotificationSystem({ enabled = true }: NotificationSystemProps) {
  const [lastCalledPassword, setLastCalledPassword] = useState<string | null>(null)

  useEffect(() => {
    if (!enabled) return

    const checkForNewCalls = async () => {
      try {
        const response = await fetch("/api/senhas.php?action=chamando")
        const data = await response.json()

        if (data.success && data.senhas.length > 0) {
          const latestPassword = data.senhas[0]

          if (latestPassword.numero !== lastCalledPassword) {
            setLastCalledPassword(latestPassword.numero)

            // Show toast notification
            toast({
              title: "Nova Senha Chamada!",
              description: `Senha ${latestPassword.numero} - Guichê ${latestPassword.guiche}`,
              duration: 5000,
            })

            // Play notification sound
            if (typeof Audio !== "undefined") {
              try {
                const audio = new Audio("/notification.mp3")
                audio.volume = 0.5
                audio.play().catch(() => {
                  // Fallback: create a simple beep sound
                  const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)()
                  const oscillator = audioContext.createOscillator()
                  const gainNode = audioContext.createGain()

                  oscillator.connect(gainNode)
                  gainNode.connect(audioContext.destination)

                  oscillator.frequency.value = 800
                  oscillator.type = "sine"

                  gainNode.gain.setValueAtTime(0.3, audioContext.currentTime)
                  gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5)

                  oscillator.start(audioContext.currentTime)
                  oscillator.stop(audioContext.currentTime + 0.5)
                })
              } catch (error) {
                console.log("Audio notification not available")
              }
            }

            // Browser notification (if permission granted)
            if ("Notification" in window && Notification.permission === "granted") {
              new Notification("Nova Senha Chamada", {
                body: `Senha ${latestPassword.numero} - Guichê ${latestPassword.guiche}`,
                icon: "/favicon.ico",
                tag: "password-call",
              })
            }
          }
        }
      } catch (error) {
        console.error("Erro ao verificar novas chamadas:", error)
      }
    }

    // Check every 3 seconds
    const interval = setInterval(checkForNewCalls, 3000)

    // Request notification permission on mount
    if ("Notification" in window && Notification.permission === "default") {
      Notification.requestPermission()
    }

    return () => clearInterval(interval)
  }, [enabled, lastCalledPassword])

  return null // This component doesn't render anything visible
}
