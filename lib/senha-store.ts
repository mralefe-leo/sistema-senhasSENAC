import { createClient } from "@/lib/supabase/client"

type SenhaStatus = "aguardando" | "chamada" | "atendida"
type SenhaTipo = "normal" | "preferencial"

export interface Senha {
  id: string
  numero: number
  tipo: SenhaTipo
  status: SenhaStatus
  guiche?: number
  chamada_em?: string
  finalizada_em?: string
  created_at: string
}

class SenhaStore {
  private listeners: Set<() => void> = new Set()

  subscribe(listener: () => void) {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  private notify() {
    this.listeners.forEach((listener) => listener())
  }

  async getSenhas(): Promise<Senha[]> {
    const supabase = createClient()
    const { data, error } = await supabase.from("senhas").select("*").order("created_at", { ascending: true })

    if (error) {
      console.error("[v0] Erro ao buscar senhas:", error)
      return []
    }

    return data || []
  }

  async getSenhaById(id: string): Promise<Senha | null> {
    const supabase = createClient()
    const { data, error } = await supabase.from("senhas").select("*").eq("id", id).single()

    if (error) {
      console.error("[v0] Erro ao buscar senha:", error)
      return null
    }

    return data
  }

  async gerarSenha(tipo: SenhaTipo): Promise<Senha | null> {
    const supabase = createClient()

    // Buscar o último número do tipo
    const { data: ultimaSenha } = await supabase
      .from("senhas")
      .select("numero")
      .eq("tipo", tipo)
      .order("numero", { ascending: false })
      .limit(1)
      .single()

    const proximoNumero = ultimaSenha ? ultimaSenha.numero + 1 : tipo === "preferencial" ? 1 : 1

    const { data, error } = await supabase
      .from("senhas")
      .insert({
        numero: proximoNumero,
        tipo,
        status: "aguardando",
      })
      .select()
      .single()

    if (error) {
      console.error("[v0] Erro ao gerar senha:", error)
      return null
    }

    this.notify()
    return data
  }

  async chamarSenha(id: string, guiche: number): Promise<Senha | null> {
    const supabase = createClient()

    const { data, error } = await supabase
      .from("senhas")
      .update({
        status: "chamada",
        chamada_em: new Date().toISOString(),
        guiche,
      })
      .eq("id", id)
      .select()
      .single()

    if (error) {
      console.error("[v0] Erro ao chamar senha:", error)
      return null
    }

    this.notify()
    return data
  }

  async finalizarSenha(id: string): Promise<Senha | null> {
    const supabase = createClient()

    const { data, error } = await supabase
      .from("senhas")
      .update({
        status: "atendida",
        finalizada_em: new Date().toISOString(),
      })
      .eq("id", id)
      .select()
      .single()

    if (error) {
      console.error("[v0] Erro ao finalizar senha:", error)
      return null
    }

    this.notify()
    return data
  }

  async getEstatisticas() {
    const supabase = createClient()
    const hoje = new Date()
    const inicioHoje = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate()).toISOString()

    // Buscar todas as senhas de hoje
    const { data: senhasHoje } = await supabase.from("senhas").select("*").gte("created_at", inicioHoje)

    if (!senhasHoje) {
      return {
        senhas_geradas_hoje: 0,
        senhas_atendidas_hoje: 0,
        tempo_medio_espera: 0,
        guiches_ativos: 0,
        fila_atual: 0,
        normal_aguardando: 0,
        preferencial_aguardando: 0,
        senhas_preferenciais_hoje: 0,
      }
    }

    const senhasAguardando = senhasHoje.filter((s) => s.status === "aguardando")
    const senhasChamadas = senhasHoje.filter((s) => s.status === "chamada")
    const senhasAtendidas = senhasHoje.filter((s) => s.status === "atendida")
    const senhasPreferenciais = senhasHoje.filter((s) => s.tipo === "preferencial")

    const normalAguardando = senhasAguardando.filter((s) => s.tipo === "normal").length
    const preferencialAguardando = senhasAguardando.filter((s) => s.tipo === "preferencial").length

    // Calcular tempo médio de espera
    let tempoMedioEspera = 0
    if (senhasAtendidas.length > 0) {
      const tempos = senhasAtendidas
        .filter((s) => s.chamada_em && s.created_at)
        .map((s) => {
          const criacao = new Date(s.created_at).getTime()
          const chamada = new Date(s.chamada_em!).getTime()
          return (chamada - criacao) / 1000 / 60 // minutos
        })

      if (tempos.length > 0) {
        tempoMedioEspera = Math.round(tempos.reduce((a, b) => a + b, 0) / tempos.length)
      }
    }

    return {
      senhas_geradas_hoje: senhasHoje.length,
      senhas_atendidas_hoje: senhasAtendidas.length,
      tempo_medio_espera: tempoMedioEspera || 8,
      guiches_ativos: senhasChamadas.length,
      fila_atual: senhasAguardando.length,
      normal_aguardando: normalAguardando,
      preferencial_aguardando: preferencialAguardando,
      senhas_preferenciais_hoje: senhasPreferenciais.length,
    }
  }
}

export const senhaStore = new SenhaStore()
