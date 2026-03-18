import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.SUPABASE_URL
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Erro: Variáveis de ambiente não encontradas')
  process.exit(1)
}

const supabase = createClient(supabaseUrl, supabaseKey)

async function verificarBancoDeDados() {
  console.log('🔍 Verificando configuração do banco de dados...\n')

  try {
    // Verificar se as tabelas existem
    console.log('📋 Verificando tabelas...')
    const { data: senhas, error: senhasError } = await supabase
      .from('senhas')
      .select('id')
      .limit(1)
    
    if (senhasError && senhasError.code !== 'PGRST116') {
      console.log('❌ Tabela "senhas" não encontrada')
      return false
    }
    console.log('✅ Tabela "senhas" existe')

    const { data: config, error: configError } = await supabase
      .from('configuracoes')
      .select('id')
      .limit(1)
    
    if (configError && configError.code !== 'PGRST116') {
      console.log('❌ Tabela "configuracoes" não encontrada')
      return false
    }
    console.log('✅ Tabela "configuracoes" existe')

    // Verificar constraint única tentando inserir duplicata
    console.log('\n🔒 Verificando constraint única (senhas_tipo_numero_unique)...')
    
    // Primeiro, inserir uma senha de teste
    const testNumero = 99999
    const testTipo = 'P'
    
    // Limpar senha de teste se existir
    await supabase
      .from('senhas')
      .delete()
      .eq('numero', testNumero)
      .eq('tipo', testTipo)

    // Inserir primeira senha de teste
    const { error: insertError1 } = await supabase
      .from('senhas')
      .insert({
        tipo: testTipo,
        numero: testNumero,
        status: 'aguardando'
      })

    if (insertError1) {
      console.log('❌ Erro ao inserir senha de teste:', insertError1.message)
      return false
    }

    // Tentar inserir duplicata
    const { error: insertError2 } = await supabase
      .from('senhas')
      .insert({
        tipo: testTipo,
        numero: testNumero,
        status: 'aguardando'
      })

    // Limpar senha de teste
    await supabase
      .from('senhas')
      .delete()
      .eq('numero', testNumero)
      .eq('tipo', testTipo)

    if (insertError2) {
      if (insertError2.code === '23505' || insertError2.message.includes('duplicate') || insertError2.message.includes('unique')) {
        console.log('✅ Constraint única está funcionando corretamente')
        console.log('   (Duplicatas são bloqueadas como esperado)')
      } else {
        console.log('⚠️  Erro inesperado:', insertError2.message)
        return false
      }
    } else {
      console.log('❌ AVISO: Constraint única NÃO está funcionando!')
      console.log('   Senhas duplicadas podem ser criadas.')
      console.log('   Execute o SQL de constraints no Supabase.')
      return false
    }

    console.log('\n✅ VERIFICAÇÃO COMPLETA!')
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━')
    console.log('✅ Todas as tabelas existem')
    console.log('✅ Constraint única está ativa')
    console.log('✅ Sistema pronto para uso profissional!')
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n')
    
    return true

  } catch (error) {
    console.error('❌ Erro durante verificação:', error.message)
    return false
  }
}

verificarBancoDeDados()
