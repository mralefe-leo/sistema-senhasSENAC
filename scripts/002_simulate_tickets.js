import { createClient } from "@supabase/supabase-js"

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseKey) {
  console.error("❌ Variáveis de ambiente do Supabase não configuradas")
  process.exit(1)
}

const supabase = createClient(supabaseUrl, supabaseKey)

// Função para gerar timestamp aleatório nas últimas 8 horas
function randomTimestamp() {
  const now = new Date()
  const hoursAgo = Math.floor(Math.random() * 8)
  const minutesAgo = Math.floor(Math.random() * 60)
  const timestamp = new Date(now.getTime() - hoursAgo * 60 * 60 * 1000 - minutesAgo * 60 * 1000)
  return timestamp.toISOString()
}

// Função para gerar status aleatório com pesos realistas
function randomStatus() {
  const rand = Math.random()
  if (rand < 0.15) return "aguardando" // 15% aguardando
  if (rand < 0.25) return "chamada" // 10% chamada
  if (rand < 0.35) return "atendendo" // 10% atendendo
  return "atendida" // 65% atendida
}

// Função para gerar guichê aleatório (1-10)
function randomGuiche() {
  return Math.floor(Math.random() * 10) + 1
}

async function generateTestTickets() {
  console.log("🎫 Iniciando simulação de geração de senhas...\n")

  const totalTickets = 200
  const preferentialPercentage = 0.25 // 25% preferenciais
  const preferentialCount = Math.floor(totalTickets * preferentialPercentage)
  const normalCount = totalTickets - preferentialCount

  const tickets = []
  let normalCounter = 1
  let preferentialCounter = 1

  // Gerar senhas normais
  for (let i = 0; i < normalCount; i++) {
    const numero = normalCounter
    const status = randomStatus()
    const createdAt = randomTimestamp()

    const ticket = {
      numero,
      tipo: "normal",
      status,
      created_at: createdAt,
    }

    // Adicionar guichê e timestamps se não estiver aguardando
    if (status !== "aguardando") {
      ticket.guiche = randomGuiche()
      ticket.chamada_em = new Date(new Date(createdAt).getTime() + Math.random() * 300000).toISOString() // até 5 min depois

      if (status === "atendida") {
        ticket.finalizada_em = new Date(new Date(ticket.chamada_em).getTime() + Math.random() * 600000).toISOString() // até 10 min depois
      }
    }

    tickets.push(ticket)
    normalCounter++
  }

  // Gerar senhas preferenciais
  for (let i = 0; i < preferentialCount; i++) {
    const numero = preferentialCounter
    const status = randomStatus()
    const createdAt = randomTimestamp()

    const ticket = {
      numero,
      tipo: "preferencial",
      status,
      created_at: createdAt,
    }

    // Adicionar guichê e timestamps se não estiver aguardando
    if (status !== "aguardando") {
      ticket.guiche = randomGuiche()
      ticket.chamada_em = new Date(new Date(createdAt).getTime() + Math.random() * 300000).toISOString()

      if (status === "atendida") {
        ticket.finalizada_em = new Date(new Date(ticket.chamada_em).getTime() + Math.random() * 600000).toISOString()
      }
    }

    tickets.push(ticket)
    preferentialCounter++
  }

  // Ordenar por data de criação
  tickets.sort((a, b) => new Date(a.created_at) - new Date(b.created_at))

  console.log(`📊 Senhas geradas:`)
  console.log(`   - Normais: ${normalCount}`)
  console.log(`   - Preferenciais: ${preferentialCount}`)
  console.log(`   - Total: ${totalTickets}\n`)

  // Inserir em lotes de 50 para evitar timeout
  const batchSize = 50
  let inserted = 0
  let errors = 0

  for (let i = 0; i < tickets.length; i += batchSize) {
    const batch = tickets.slice(i, i + batchSize)

    console.log(
      `📤 Inserindo lote ${Math.floor(i / batchSize) + 1}/${Math.ceil(tickets.length / batchSize)} (${batch.length} senhas)...`,
    )

    const { data, error } = await supabase.from("senhas").insert(batch).select()

    if (error) {
      console.error(`❌ Erro ao inserir lote: ${error.message}`)
      errors += batch.length
    } else {
      inserted += data.length
      console.log(`✅ Lote inserido com sucesso (${data.length} senhas)`)
    }
  }

  console.log(`\n📈 Resultado da simulação:`)
  console.log(`   ✅ Inseridas: ${inserted}`)
  if (errors > 0) {
    console.log(`   ❌ Erros: ${errors}`)
  }

  // Buscar estatísticas finais
  console.log(`\n📊 Verificando estatísticas finais...`)

  const { data: stats, error: statsError } = await supabase.from("senhas").select("status, tipo")

  if (statsError) {
    console.error(`❌ Erro ao buscar estatísticas: ${statsError.message}`)
  } else {
    const statusCount = stats.reduce((acc, s) => {
      acc[s.status] = (acc[s.status] || 0) + 1
      return acc
    }, {})

    const tipoCount = stats.reduce((acc, s) => {
      acc[s.tipo] = (acc[s.tipo] || 0) + 1
      return acc
    }, {})

    console.log(`\n📊 Estatísticas do banco de dados:`)
    console.log(`   Total de senhas: ${stats.length}`)
    console.log(`\n   Por tipo:`)
    console.log(`   - Normais: ${tipoCount.normal || 0}`)
    console.log(`   - Preferenciais: ${tipoCount.preferencial || 0}`)
    console.log(`\n   Por status:`)
    console.log(`   - Aguardando: ${statusCount.aguardando || 0}`)
    console.log(`   - Chamada: ${statusCount.chamada || 0}`)
    console.log(`   - Atendendo: ${statusCount.atendendo || 0}`)
    console.log(`   - Atendida: ${statusCount.atendida || 0}`)
  }

  console.log(`\n✅ Simulação concluída!`)
  console.log(`\n💡 Dica: Acesse o painel admin para visualizar as senhas geradas`)
  console.log(`   Ou use o endpoint /api/resetar-senhas para limpar o banco`)
}

// Executar simulação
generateTestTickets().catch(console.error)
