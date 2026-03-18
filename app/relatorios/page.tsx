"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { ArrowLeft, BarChart3, TrendingUp, Clock, Users, LogOut, Timer } from "lucide-react"
import Link from "next/link"
import Image from "next/image"
import { isAuthenticated, logout, getRemainingTime } from "@/lib/auth"
import { LoginForm } from "@/components/login-form"

interface FilaStats {
  normal_aguardando: number
  preferencial_aguardando: number
  sendo_chamadas: number
  senhas_em_atendimento: number
  senhas_chamadas: number
  atendidas_hoje: number
  tempo_medio_espera: number
  tempo_medio_atendimento: number
}

export default function RelatoriosPage() {
  const [authenticated, setAuthenticated] = useState(false)
  const [sessionTime, setSessionTime] = useState(0)
  const [stats, setStats] = useState<FilaStats | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setAuthenticated(isAuthenticated())

    if (isAuthenticated()) {
      const interval = setInterval(() => {
        const remaining = getRemainingTime()
        setSessionTime(remaining)

        if (remaining <= 0) {
          handleLogout()
        }
      }, 1000)

      return () => clearInterval(interval)
    }
  }, [authenticated])

  useEffect(() => {
    if (!authenticated) return

    carregarStats()
    const interval = setInterval(carregarStats, 10000)
    return () => clearInterval(interval)
  }, [authenticated])

  const carregarStats = async () => {
    try {
      const response = await fetch("/api/estatisticas")
      const data = await response.json()
      if (data.success) {
        setStats({
          normal_aguardando: data.data.normal_aguardando || 0,
          preferencial_aguardando: data.data.preferencial_aguardando || 0,
          sendo_chamadas: data.data.guiches_ativos || 0,
          senhas_em_atendimento: data.data.senhas_em_atendimento || 0,
          senhas_chamadas: data.data.senhas_chamadas || 0,
          atendidas_hoje: data.data.senhas_atendidas_hoje || 0,
          tempo_medio_espera: data.data.tempo_medio_espera || 0,
          tempo_medio_atendimento: data.data.tempo_medio_atendimento || 0,
        })
      }
    } catch (error) {
      console.error("Erro ao carregar estatísticas:", error)
    } finally {
      setLoading(false)
    }
  }

  const handleLogout = () => {
    logout()
    setAuthenticated(false)
  }

  const handleLoginSuccess = () => {
    setAuthenticated(true)
  }

  const formatSessionTime = (ms: number) => {
    const hours = Math.floor(ms / (1000 * 60 * 60))
    const minutes = Math.floor((ms % (1000 * 60 * 60)) / (1000 * 60))
    return `${hours}h ${minutes}m`
  }

  const totalSenhas = stats
    ? stats.normal_aguardando + stats.preferencial_aguardando + stats.sendo_chamadas + stats.atendidas_hoje
    : 0
  const percentualAtendidas = stats && totalSenhas > 0 ? Math.round((stats.atendidas_hoje / totalSenhas) * 100) : 0

  if (!authenticated) {
    return <LoginForm onLoginSuccess={handleLoginSuccess} />
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background to-secondary/20">
      <div className="container mx-auto px-4 py-8">
        <div className="flex justify-center items-center mb-8">
          <Image src="/senac-logo.png" alt="SENAC Logo" width={200} height={80} className="object-contain" priority />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-4">
            <Link href="/">
              <Button variant="outline" size="sm">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Voltar
              </Button>
            </Link>
            <div>
              <h1 className="text-3xl font-bold text-foreground">Relatórios e Estatísticas</h1>
              <p className="text-muted-foreground">Análise do desempenho do sistema de senhas</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="text-sm text-muted-foreground">Sessão: {formatSessionTime(sessionTime)}</div>
            <Button onClick={handleLogout} variant="destructive" size="sm">
              <LogOut className="w-4 h-4 mr-2" />
              Sair
            </Button>
          </div>
        </div>

        {loading ? (
          <div className="text-center py-12">
            <div className="text-muted-foreground">Carregando relatórios...</div>
          </div>
        ) : (
          <div className="space-y-8">
            {/* Overview Cards */}
            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
              <Card className="border-2 border-blue-200 dark:border-blue-800">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Aguardando</CardTitle>
                  <Users className="h-4 w-4 text-blue-600" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-blue-600">
                    {stats ? stats.normal_aguardando + stats.preferencial_aguardando : 0}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {stats?.normal_aguardando || 0} normal + {stats?.preferencial_aguardando || 0} preferencial
                  </p>
                </CardContent>
              </Card>

              <Card className="border-2 border-green-200 dark:border-green-800">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Em Atendimento</CardTitle>
                  <Clock className="h-4 w-4 text-green-600" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-green-600">{stats?.sendo_chamadas || 0}</div>
                  <p className="text-xs text-muted-foreground">Senhas sendo atendidas agora</p>
                </CardContent>
              </Card>

              <Card className="border-2 border-purple-200 dark:border-purple-800">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Atendidas Hoje</CardTitle>
                  <TrendingUp className="h-4 w-4 text-purple-600" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-purple-600">{stats?.atendidas_hoje || 0}</div>
                  <p className="text-xs text-muted-foreground">Total de senhas finalizadas</p>
                </CardContent>
              </Card>

              <Card className="border-2 border-orange-200 dark:border-orange-800">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Taxa de Conclusão</CardTitle>
                  <BarChart3 className="h-4 w-4 text-orange-600" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-orange-600">{percentualAtendidas}%</div>
                  <p className="text-xs text-muted-foreground">Senhas atendidas vs total</p>
                </CardContent>
              </Card>
            </div>

            {/* Detailed Analysis */}
            <div className="grid lg:grid-cols-2 gap-8">
              <Card>
                <CardHeader>
                  <CardTitle>Distribuição por Tipo</CardTitle>
                  <CardDescription>Análise das senhas por categoria de atendimento</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
                        <span className="text-sm">Atendimento Normal</span>
                      </div>
                      <Badge variant="secondary">{stats?.normal_aguardando || 0} aguardando</Badge>
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 bg-orange-500 rounded-full"></div>
                        <span className="text-sm">Atendimento Preferencial</span>
                      </div>
                      <Badge variant="default">{stats?.preferencial_aguardando || 0} aguardando</Badge>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Status do Sistema</CardTitle>
                  <CardDescription>Informações sobre o funcionamento atual</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm">Sistema Online</span>
                      <Badge variant="outline" className="text-green-600 border-green-600">
                        Ativo
                      </Badge>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm">Última Atualização</span>
                      <Badge variant="outline">{new Date().toLocaleTimeString("pt-BR")}</Badge>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm">Guichês Disponíveis</span>
                      <Badge variant="outline">3 ativos</Badge>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Performance Metrics */}
            <Card>
              <CardHeader>
                <CardTitle>Métricas de Performance</CardTitle>
                <CardDescription>Indicadores de eficiência do atendimento</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
                  <div className="text-center p-4 bg-muted/50 rounded-lg">
                    <div className="text-2xl font-bold text-primary mb-2">{totalSenhas}</div>
                    <div className="text-sm text-muted-foreground">Total de Senhas Hoje</div>
                  </div>
                  <div className="text-center p-4 bg-muted/50 rounded-lg">
                    <div className="text-2xl font-bold text-primary mb-2">{stats?.sendo_chamadas || 0}</div>
                    <div className="text-sm text-muted-foreground">Atendimentos Ativos</div>
                  </div>
                  <div className="text-center p-4 bg-blue-50 dark:bg-blue-950/20 rounded-lg border border-blue-200 dark:border-blue-800">
                    <Timer className="w-6 h-6 text-blue-600 mx-auto mb-2" />
                    <div className="text-2xl font-bold text-blue-600 mb-2">{stats?.tempo_medio_espera || 0} min</div>
                    <div className="text-sm text-muted-foreground">Tempo Médio de Espera</div>
                  </div>
                  <div className="text-center p-4 bg-green-50 dark:bg-green-950/20 rounded-lg border border-green-200 dark:border-green-800">
                    <Clock className="w-6 h-6 text-green-600 mx-auto mb-2" />
                    <div className="text-2xl font-bold text-green-600 mb-2">{stats?.tempo_medio_atendimento || 0} min</div>
                    <div className="text-sm text-muted-foreground">Tempo Médio de Atendimento</div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Detalhes do Fluxo */}
            <Card>
              <CardHeader>
                <CardTitle>Fluxo de Atendimento</CardTitle>
                <CardDescription>Distribuição das senhas por fase do atendimento</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid md:grid-cols-4 gap-4">
                  <div className="text-center p-4 bg-yellow-50 dark:bg-yellow-950/20 rounded-lg border border-yellow-200 dark:border-yellow-800">
                    <div className="text-3xl font-bold text-yellow-600 mb-2">
                      {stats ? stats.normal_aguardando + stats.preferencial_aguardando : 0}
                    </div>
                    <div className="text-sm font-medium text-yellow-700 dark:text-yellow-400">Aguardando</div>
                    <div className="text-xs text-muted-foreground">Na fila</div>
                  </div>
                  <div className="text-center p-4 bg-orange-50 dark:bg-orange-950/20 rounded-lg border border-orange-200 dark:border-orange-800">
                    <div className="text-3xl font-bold text-orange-600 mb-2">{stats?.senhas_chamadas || 0}</div>
                    <div className="text-sm font-medium text-orange-700 dark:text-orange-400">Chamadas</div>
                    <div className="text-xs text-muted-foreground">Aguardando cliente</div>
                  </div>
                  <div className="text-center p-4 bg-green-50 dark:bg-green-950/20 rounded-lg border border-green-200 dark:border-green-800">
                    <div className="text-3xl font-bold text-green-600 mb-2">{stats?.senhas_em_atendimento || 0}</div>
                    <div className="text-sm font-medium text-green-700 dark:text-green-400">Em Atendimento</div>
                    <div className="text-xs text-muted-foreground">Sendo atendidas</div>
                  </div>
                  <div className="text-center p-4 bg-blue-50 dark:bg-blue-950/20 rounded-lg border border-blue-200 dark:border-blue-800">
                    <div className="text-3xl font-bold text-blue-600 mb-2">{stats?.atendidas_hoje || 0}</div>
                    <div className="text-sm font-medium text-blue-700 dark:text-blue-400">Finalizadas</div>
                    <div className="text-xs text-muted-foreground">Atendimento concluído</div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  )
}
