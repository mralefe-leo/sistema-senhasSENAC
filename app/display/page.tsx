"use client"

import { useState, useEffect, useRef } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Clock, Users, ArrowRight } from "lucide-react"
import Image from "next/image"
import { SenacTicker } from "@/components/senac-ticker"

interface Senha {
  id: number
  numero: string
  tipo: "normal" | "preferencial"
  status: string
  guiche?: number
  called_at?: string
  created_at: string
  iniciado_em?: string
}

interface FilaStats {
  normal_aguardando: number
  preferencial_aguardando: number
  sendo_chamadas: number
  atendidas_hoje: number
}

export default function DisplayPage() {
  const [senhasChamando, setSenhasChamando] = useState<Senha[]>([])
  const [stats, setStats] = useState<FilaStats | null>(null)
  const [currentTime, setCurrentTime] = useState(new Date())
  const senhasAnteriores = useRef<Map<number, string | null>>(new Map())
  const audioContextRef = useRef<AudioContext | null>(null)

  const tocarSom = (senha: Senha) => {
    try {
      // Criar beep usando Web Audio API
      if (!audioContextRef.current) {
        audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)()
      }

      const audioContext = audioContextRef.current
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
    } catch (error) {
      console.error("[v0] Erro ao tocar beep:", error)
    }

    // Usar síntese de voz para falar a senha
    try {
      if ("speechSynthesis" in window) {
        setTimeout(() => {
          const utterance = new SpeechSynthesisUtterance(`Senha ${senha.numero}, guichê ${senha.guiche}`)
          utterance.lang = "pt-BR"
          utterance.rate = 0.9
          utterance.pitch = 1
          window.speechSynthesis.speak(utterance)
        }, 600)
      }
    } catch (error) {
      console.error("[v0] Erro ao usar síntese de voz:", error)
    }
  }

  useEffect(() => {
    // Update time every second
    const timeInterval = setInterval(() => {
      setCurrentTime(new Date())
    }, 1000)

    // Load data every 2 seconds
    carregarDados()
    const dataInterval = setInterval(carregarDados, 2000)

    return () => {
      clearInterval(timeInterval)
      clearInterval(dataInterval)
    }
  }, [])

  const carregarDados = async () => {
    try {
      // Load queue stats
      const statsResponse = await fetch("/api/estatisticas")
      const statsData = await statsResponse.json()
      if (statsData.success) {
        setStats({
          normal_aguardando: statsData.data.normal_aguardando || 0,
          preferencial_aguardando: statsData.data.preferencial_aguardando || 0,
          sendo_chamadas: statsData.data.guiches_ativos || 0,
          atendidas_hoje: statsData.data.senhas_atendidas_hoje || 0,
        })
      }

      // Load currently called passwords
      const chamandoResponse = await fetch("/api/senhas")
      const chamandoData = await chamandoResponse.json()
      if (chamandoData.success) {
        const senhasChamadas = chamandoData.data.filter((senha: Senha) => senha.status === "chamada" || senha.status === "em_atendimento")

        senhasChamadas.forEach((senha: Senha) => {
          const registroAnterior = senhasAnteriores.current.get(senha.id)
          const calledAtAtual = senha.called_at || null
          
          // Tocar som se:
          // 1. É uma senha nova (não existe no registro anterior)
          // 2. Ou o timestamp de chamada mudou (foi rechamada)
          if (registroAnterior === undefined || registroAnterior !== calledAtAtual) {
            // Só toca som para senhas com status "chamada" (não para em_atendimento)
            if (senha.status === "chamada") {
              tocarSom(senha)
            }
            senhasAnteriores.current.set(senha.id, calledAtAtual)
          }
        })

        // Limpar senhas antigas que não estão mais sendo chamadas
        const idsAtuais = new Set(senhasChamadas.map((s: Senha) => s.id))
        for (const id of senhasAnteriores.current.keys()) {
          if (!idsAtuais.has(id)) {
            senhasAnteriores.current.delete(id)
          }
        }

        setSenhasChamando(senhasChamadas)
      }
    } catch (error) {
      console.error("[v0] Erro ao carregar dados:", error)
    }
  }

  return (
    <>
      <div className="min-h-screen bg-gradient-to-br from-primary/5 to-secondary/10 pb-16">
        {/* Header */}
        <div className="bg-primary text-primary-foreground py-6 shadow-lg">
          <div className="container mx-auto px-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-6">
                <div className="flex items-center justify-center bg-white rounded-lg px-3 py-2">
                  <Image
                    src="/senac-logo.png"
                    alt="SENAC Logo"
                    width={200}
                    height={80}
                    className="object-contain"
                    priority
                  />
                </div>
                <div>
                  <h1 className="text-4xl font-bold">Sistema de Senhas</h1>
                  <p className="text-xl opacity-90">Acompanhe o chamado das senhas</p>
                </div>
              </div>
              <div className="text-right">
                <div className="text-3xl font-bold">{currentTime.toLocaleTimeString("pt-BR")}</div>
                <div className="text-lg opacity-90">
                  {currentTime.toLocaleDateString("pt-BR", {
                    weekday: "long",
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="container mx-auto px-4 py-8">
          {/* Currently Called Passwords */}
          <div className="mb-8">
            <h2 className="text-3xl font-bold text-center mb-8 text-foreground">Senhas Sendo Chamadas</h2>

            {senhasChamando.length > 0 ? (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                {senhasChamando.map((senha, index) => {
                  const emAtendimento = senha.status === "em_atendimento"
                  return (
                    <Card
                      key={senha.id}
                      className={`border-4 shadow-xl transition-all duration-500 slide-in ${
                        emAtendimento 
                          ? "border-green-500 bg-green-50 dark:bg-green-950/30" 
                          : senha.tipo === "preferencial" 
                            ? "border-primary bg-primary/5" 
                            : "border-secondary bg-secondary/5"
                      }`}
                      style={{ animationDelay: `${index * 0.2}s` }}
                    >
                      <CardHeader className="text-center pb-4">
                        <div className="flex items-center justify-center gap-2 mb-2">
                          {emAtendimento && (
                            <Badge className="text-sm px-3 py-1 bg-green-600 text-white">
                              EM ATENDIMENTO
                            </Badge>
                          )}
                          <Badge
                            variant={senha.tipo === "preferencial" ? "default" : "secondary"}
                            className="text-sm px-3 py-1"
                          >
                            {senha.tipo === "preferencial" ? "PREFERENCIAL" : "NORMAL"}
                          </Badge>
                        </div>
                        <CardTitle className={`text-6xl font-bold pulse-number ${emAtendimento ? "text-green-600" : "text-primary"}`}>
                          {senha.numero}
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="text-center">
                        <div className={`flex items-center justify-center gap-2 text-2xl font-semibold mb-2 ${emAtendimento ? "text-green-700 dark:text-green-400" : ""}`}>
                          <ArrowRight className="w-6 h-6" />
                          <span>GUICHÊ {senha.guiche}</span>
                        </div>
                        <p className="text-muted-foreground">
                          {emAtendimento 
                            ? `Iniciado às ${senha.iniciado_em ? new Date(senha.iniciado_em).toLocaleTimeString("pt-BR") : "N/A"}`
                            : `Chamada às ${senha.called_at ? new Date(senha.called_at).toLocaleTimeString("pt-BR") : "N/A"}`
                          }
                        </p>
                      </CardContent>
                    </Card>
                  )
                })}
              </div>
            ) : (
              <Card className="border-2 border-dashed border-muted-foreground/30 bg-muted/20">
                <CardContent className="text-center py-16">
                  <Users className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-2xl font-semibold text-muted-foreground mb-2">Nenhuma senha sendo chamada</h3>
                  <p className="text-muted-foreground">Aguarde o próximo chamado</p>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Queue Statistics */}
          <div className="grid md:grid-cols-4 gap-6">
            <Card className="bg-secondary/10 border-secondary">
              <CardHeader className="text-center pb-2">
                <CardTitle className="text-lg text-secondary">Normal Aguardando</CardTitle>
              </CardHeader>
              <CardContent className="text-center">
                <div className="text-4xl font-bold text-secondary">{stats?.normal_aguardando || 0}</div>
              </CardContent>
            </Card>

            <Card className="bg-primary/10 border-primary">
              <CardHeader className="text-center pb-2">
                <CardTitle className="text-lg text-primary">Preferencial Aguardando</CardTitle>
              </CardHeader>
              <CardContent className="text-center">
                <div className="text-4xl font-bold text-primary">{stats?.preferencial_aguardando || 0}</div>
              </CardContent>
            </Card>

            <Card className="bg-green-50 dark:bg-green-950/20 border-green-500">
              <CardHeader className="text-center pb-2">
                <CardTitle className="text-lg text-green-700 dark:text-green-300">Em Atendimento</CardTitle>
              </CardHeader>
              <CardContent className="text-center">
                <div className="text-4xl font-bold text-green-600 dark:text-green-400">
                  {stats?.sendo_chamadas || 0}
                </div>
              </CardContent>
            </Card>

            <Card className="bg-purple-50 dark:bg-purple-950/20 border-purple-500">
              <CardHeader className="text-center pb-2">
                <CardTitle className="text-lg text-purple-700 dark:text-purple-300">Atendidas Hoje</CardTitle>
              </CardHeader>
              <CardContent className="text-center">
                <div className="text-4xl font-bold text-purple-600 dark:text-purple-400">
                  {stats?.atendidas_hoje || 0}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Instructions */}
          <Card className="mt-8 bg-muted/50">
            <CardContent className="text-center py-8">
              <Clock className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-xl font-semibold mb-2">Instruções</h3>
              <p className="text-muted-foreground max-w-2xl mx-auto">
                Aguarde sua senha ser chamada no display acima. Quando chamada, dirija-se ao guichê indicado. Senhas
                preferenciais têm prioridade no atendimento.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
      <SenacTicker />
    </>
  )
}
