import Link from "next/link"
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Users, Monitor, Settings, BarChart3 } from "lucide-react"
import Image from "next/image"
import { SenacTicker } from "@/components/senac-ticker"

export default function HomePage() {
  return (
    <>
      <div className="min-h-screen bg-gradient-to-br from-background to-secondary/20 pb-16">
        <div className="container mx-auto px-4 py-8">
          <div className="flex justify-center items-center mb-10">
            <Image
              src="/senac-logo.png"
              alt="SENAC Logo"
              width={280}
              height={112}
              className="object-contain"
              priority
            />
          </div>

          {/* Header */}
          <div className="text-center mb-12">
            <h1 className="text-4xl font-bold text-foreground mb-4 text-balance">Sistema de Gerenciamento de Senhas</h1>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto text-pretty">
              Solução completa para organização de filas e atendimento ao cliente
            </p>
          </div>

          {/* Main Navigation Cards */}
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <Link href="/gerar-senha">
              <Card className="hover:shadow-lg transition-all duration-300 hover:scale-105 cursor-pointer border-2 hover:border-primary">
                <CardHeader className="text-center pb-4">
                  <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Users className="w-8 h-8 text-primary" />
                  </div>
                  <CardTitle className="text-xl">Gerar Senha</CardTitle>
                  <CardDescription>Retire sua senha e aguarde ser chamado</CardDescription>
                </CardHeader>
              </Card>
            </Link>

            <Link href="/painel-admin">
              <Card className="hover:shadow-lg transition-all duration-300 hover:scale-105 cursor-pointer border-2 hover:border-secondary">
                <CardHeader className="text-center pb-4">
                  <div className="w-16 h-16 bg-secondary/10 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Settings className="w-8 h-8 text-secondary" />
                  </div>
                  <CardTitle className="text-xl">Painel Admin</CardTitle>
                  <CardDescription>Gerencie as senhas e controle o atendimento</CardDescription>
                </CardHeader>
              </Card>
            </Link>

            <Link href="/display">
              <Card className="hover:shadow-lg transition-all duration-300 hover:scale-105 cursor-pointer border-2 hover:border-primary">
                <CardHeader className="text-center pb-4">
                  <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Monitor className="w-8 h-8 text-primary" />
                  </div>
                  <CardTitle className="text-xl">Display Público</CardTitle>
                  <CardDescription>Visualização das senhas sendo chamadas</CardDescription>
                </CardHeader>
              </Card>
            </Link>

            <Link href="/relatorios">
              <Card className="hover:shadow-lg transition-all duration-300 hover:scale-105 cursor-pointer border-2 hover:border-secondary">
                <CardHeader className="text-center pb-4">
                  <div className="w-16 h-16 bg-secondary/10 rounded-full flex items-center justify-center mx-auto mb-4">
                    <BarChart3 className="w-8 h-8 text-secondary" />
                  </div>
                  <CardTitle className="text-xl">Relatórios</CardTitle>
                  <CardDescription>Estatísticas e análise de atendimento</CardDescription>
                </CardHeader>
              </Card>
            </Link>
          </div>

          {/* Features Section */}
          <div className="bg-card rounded-lg p-8 shadow-sm border">
            <h2 className="text-2xl font-semibold text-center mb-8">Recursos do Sistema</h2>
            <div className="grid md:grid-cols-3 gap-6">
              <div className="text-center">
                <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mx-auto mb-4">
                  <Users className="w-6 h-6 text-primary" />
                </div>
                <h3 className="font-semibold mb-2">Senhas Preferenciais</h3>
                <p className="text-sm text-muted-foreground">Suporte completo para atendimento preferencial</p>
              </div>

              <div className="text-center">
                <div className="w-12 h-12 bg-secondary/10 rounded-lg flex items-center justify-center mx-auto mb-4">
                  <Monitor className="w-6 h-6 text-secondary" />
                </div>
                <h3 className="font-semibold mb-2">Display em Tempo Real</h3>
                <p className="text-sm text-muted-foreground">Atualização automática das senhas chamadas</p>
              </div>

              <div className="text-center">
                <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mx-auto mb-4">
                  <BarChart3 className="w-6 h-6 text-primary" />
                </div>
                <h3 className="font-semibold mb-2">Relatórios Detalhados</h3>
                <p className="text-sm text-muted-foreground">Análise completa do fluxo de atendimento</p>
              </div>
            </div>
          </div>
        </div>
      </div>
      <SenacTicker />
    </>
  )
}
