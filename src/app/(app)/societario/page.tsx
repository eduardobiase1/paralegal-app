'use client'

import { useEffect, useState, useCallback, useMemo, useRef, Suspense } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useOrg } from '@/lib/org-context'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import toast from 'react-hot-toast'
import BotaoRelatorio from '@/components/ui/BotaoRelatorio'
import type { Relatorio } from '@/lib/relatorio'
import { registrarAcao } from '@/lib/atividade'

// ─── Labels ──────────────────────────────────────────────────────────────────

const TIPO_LABELS: Record<string, string> = {
  abertura: 'Abertura',
  alteracao_contratual: 'Alteração Contratual',
  encerramento: 'Encerramento',
  transferencia_entrada: 'Transferência (Entrada)',
  transferencia_saida: 'Transferência (Saída)',
}

const TIPO_COLORS: Record<string, string> = {
  abertura: 'bg-emerald-100 text-emerald-700',
  alteracao_contratual: 'bg-blue-100 text-blue-700',
  encerramento: 'bg-red-100 text-red-700',
  transferencia_entrada: 'bg-purple-100 text-purple-700',
  transferencia_saida: 'bg-orange-100 text-orange-700',
}

// ─── Modelos de etapas do processo ───────────────────────────────────────────

const MODELOS_PROCESSOS: Record<string, { etapa: string; status: string }[]> = {
  abertura: [
    { etapa: 'Solicitar a O.S.', status: 'Pendente' },
    { etapa: 'Fatura (Renata e Fernanda: após as assinaturas, salvar a fatura na pasta "Financeiro Elos" no scanner do cliente. Criar a pasta se não existir.)', status: 'Pendente' },
    { etapa: 'Análise de Atividade e Tributária (Renata e Fiscal)', status: 'Pendente' },
    { etapa: 'Solicitar Documentos do Imóvel', status: 'Pendente' },
    { etapa: 'Busca de Nome na JUCESP e INPI', status: 'Pendente' },
    { etapa: 'Consultar o CEP nos Correios', status: 'Pendente' },
    { etapa: 'Verificar Numeração Oficial (Se necessário)', status: 'Pendente' },
    { etapa: 'Solicitar a Viabilidade (Redesim)', status: 'Pendente' },
    { etapa: 'Minuta do Contrato Social', status: 'Pendente' },
    { etapa: 'FCPJ (Receita Federal)', status: 'Pendente' },
    { etapa: 'VRE Digital (Jucesp)', status: 'Pendente' },
    { etapa: 'Salvar Processo em PDF (Formulários e Taxas)', status: 'Pendente' },
    { etapa: 'Solicitar a Codificação', status: 'Pendente' },
    { etapa: 'Definir o Endereço para Correspondência', status: 'Pendente' },
    { etapa: 'Comunicado (Abertura concluída na Jucesp, Receita Federal e Estado)', status: 'Pendente' },
    { etapa: 'FCPJ - Inclusão de contador', status: 'Pendente' },
    { etapa: 'Solicitar o CPD e Cadastrar a Empresa na Prosoft', status: 'Pendente' },
    { etapa: 'Criar a Pasta no Scanner', status: 'Pendente' },
    { etapa: 'Criar a Pasta do Arquivo (Se Necessário)', status: 'Pendente' },
    { etapa: 'Enviar os Documentos Registrados para o Cliente por E-mail', status: 'Pendente' },
    { etapa: 'Informar ao Cliente Sobre a Compra do Certificado Digital PJ A-1 (Atividade de comércio)', status: 'Pendente' },
    { etapa: 'Abertura na Prefeitura (Alvará de Funcionamento)', status: 'Pendente' },
    { etapa: 'Emitir o Certificado de Licenciamento Integrado - CLI (Se Necessário)', status: 'Pendente' },
    { etapa: 'Licença Sanitária (Salvar formulários e Taxas na Pasta do Cliente)', status: 'Pendente' },
    { etapa: 'Comunicado (Abertura Concluída na Prefeitura)', status: 'Pendente' },
    { etapa: 'Incluir a Inscrição Municipal na Prosoft', status: 'Pendente' },
    { etapa: 'Informar a opção pelo Simples Nacional na Prefeitura (Se Necessário)', status: 'Pendente' },
    { etapa: 'Senha da Prefeitura (Incluir na Relação de Senhas)', status: 'Pendente' },
    { etapa: 'Enviar a Senha da Prefeitura para a Aliny (Fiscal) e Cliente', status: 'Pendente' },
    { etapa: 'Emitir a Taxa de Licença de Funcionamento (Encaminhar para o Cliente Efetuar o Pagamento)', status: 'Pendente' },
    { etapa: 'Abertura em Barueri - Avisar o cliente de que haverá fiscalização no local e que a taxa de licença será emitida somente após a fiscalização. Salvar e-mail na pasta do cliente.', status: 'Pendente' },
    { etapa: 'Solicitar ao DP o envio da SEFIP sem Movimento', status: 'Pendente' },
    { etapa: 'Consultar o CRF/FGTS', status: 'Pendente' },
    { etapa: 'Definir o Valor da Mensalidade', status: 'Pendente' },
    { etapa: 'Contrato de Prestação de Serviços e Termo LGPD', status: 'Pendente' },
    { etapa: 'Procuração Padrão ELOS', status: 'Pendente' },
    { etapa: 'Cadastrar a Procuração Eletrônica E-CAC', status: 'Pendente' },
    { etapa: 'Registrar a Empresa no Conselho Regional (Se Necessário)', status: 'Pendente' },
    { etapa: 'Consultar Dados do Responsável Técnico no Conselho Regional (Se Necessário)', status: 'Pendente' },
    { etapa: 'Declaração de Enquadramento do Sindicato (Enviar ao Cliente)', status: 'Pendente' },
    { etapa: 'Incluir a Empresa em Todas Relações', status: 'Pendente' },
    { etapa: 'Se a empresa for PJ ou do Grupo Libercon incluir na Relação da "Libercon"', status: 'Pendente' },
    { etapa: 'Enviar ao Cliente o Informativo Inicial', status: 'Pendente' },
    { etapa: 'Cadastrar a Empresa na VERI (Controle de Certidões)', status: 'Pendente' },
    { etapa: 'Cadastrar a Empresa na Multiplataforma (WhatsApp)', status: 'Pendente' },
    { etapa: 'Enviar e-mail de apresentação do responsável pelo monitoramento da satisfação do cliente.', status: 'Pendente' },
  ],
  alteracao_contratual: [
    { etapa: 'O.S.', status: 'Pendente' },
    { etapa: 'Verificar Regularidade com a ELOS', status: 'Pendente' },
    { etapa: 'Fatura (Renata e Fernanda: após as assinaturas, salvar a fatura na pasta "Financeiro Elos" no scanner do cliente. Criar a pasta se não existir.)', status: 'Pendente' },
    { etapa: 'Análise de Atividade e Tributária (Renata e Fiscal)', status: 'Pendente' },
    { etapa: 'Verificar se o Profissional é Habilitado (Se Tiver Conselho Regional)', status: 'Pendente' },
    { etapa: 'Solicitar Documentos do Imóvel', status: 'Pendente' },
    { etapa: 'Verificar Numeração Oficial', status: 'Pendente' },
    { etapa: 'Certidão de Uso do Solo (Viabilidade)', status: 'Pendente' },
    { etapa: 'Busca de Endereço no Correio', status: 'Pendente' },
    { etapa: 'Busca de Nome JUCESP', status: 'Pendente' },
    { etapa: 'Busca de Nome INPI', status: 'Pendente' },
    { etapa: 'Definir Endereço de Correspondência', status: 'Pendente' },
    { etapa: 'Minuta do Contrato', status: 'Pendente' },
    { etapa: 'FCPJ Receita Federal', status: 'Pendente' },
    { etapa: 'VRE Jucesp', status: 'Pendente' },
    { etapa: 'Salvar processo + Taxas em PDF (Junta)', status: 'Pendente' },
    { etapa: 'Solicitar codificação (alteração de razão social)', status: 'Pendente' },
    { etapa: 'Comunicado (Junta, Receita e Estado)', status: 'Pendente' },
    { etapa: 'Enviar Documentos Registrados para o Cliente por E-mail', status: 'Pendente' },
    { etapa: 'Termo de Abertura / Alteração', status: 'Pendente' },
    { etapa: 'Cadastrar no Conselho Regional (incluir na Relação de Renovação)', status: 'Pendente' },
    { etapa: 'Cadastrar ou Alterar na Prosoft (CPD nº )', status: 'Pendente' },
    { etapa: 'Opção do Simples Nacional (Se mudar o regime Passar Comunicado)', status: 'Pendente' },
    { etapa: 'Opção do Simples Nacional (Informar a Prefeitura)', status: 'Pendente' },
    { etapa: 'Prefeitura (Alvará de Funcionamento)', status: 'Pendente' },
    { etapa: 'Vigilância Sanitária (Salvar Anexo V + Taxa no Scanner)', status: 'Pendente' },
    { etapa: 'Prefeitura (Certificado de Licenciamento Integrado)', status: 'Pendente' },
    { etapa: 'Comunicado (Concluiu a Abertura/Alteração Prefeitura)', status: 'Pendente' },
    { etapa: 'Senha da Prefeitura (Incluir na Relação)', status: 'Pendente' },
    { etapa: 'Enviar todas as senhas (Aliny, Paulo e Cliente)', status: 'Pendente' },
    { etapa: 'Emitir a taxa de TFE e encaminhar para o cliente efetuar o pagamento', status: 'Pendente' },
    { etapa: 'Prefeitura (Incluir na Prosoft)', status: 'Pendente' },
    { etapa: 'Prefeitura (Cancelar de Outro Município)', status: 'Pendente' },
    { etapa: 'Comunicado (Concluiu Cancelamento Prefeitura)', status: 'Pendente' },
    { etapa: 'Incluir nas Relações: E-mail, Certidões e Alvará', status: 'Pendente' },
    { etapa: 'Procuração Eletrônica (Informar para a Liliana)', status: 'Pendente' },
    { etapa: 'Procuração Padrão', status: 'Pendente' },
    { etapa: 'Pasta do Scanner', status: 'Pendente' },
    { etapa: 'Pasta Arquivo', status: 'Pendente' },
    { etapa: 'Consultar CRF/FGTS', status: 'Pendente' },
    { etapa: 'Libercon (Incluir na Relação)', status: 'Pendente' },
    { etapa: 'Salvar Processo em PDF', status: 'Pendente' },
    { etapa: 'Acrescentar ou alterar a empresa no sistema VERI de certidões', status: 'Pendente' },
    { etapa: 'EM CASO DE ALTERAÇÃO OU EXCLUSÃO DE SÓCIOS', status: 'Pendente' },
    { etapa: 'Questionar o cliente: Transferência entre família? | Qual o grau de parentesco? | Será compra e venda de quotas? Caso sim, tem o contrato de compra e venda ou comprovante de pagamento? | Será doação?', status: 'Pendente' },
    { etapa: 'Enviar o e-mail para análise do contábil (Sempre copiar o Paulo ou, na ausência dele, o Claudomiro)', status: 'Pendente' },
    { etapa: 'Não esquecer de fazer o termo de responsabilidade (Sempre informar o procedimento no Termo)', status: 'Pendente' },
    { etapa: 'Verificar o procedimento de acordo com a orientação do contábil: Declaração de ITCMD ou venda de quotas (com ganho ou sem)', status: 'Pendente' },
    { etapa: 'Salvar na pasta do cliente: E-mail com a resposta do contábil e documentos comprobatórios (Como a declaração ou ITCMD)', status: 'Pendente' },
    { etapa: 'Informar ao cliente sobre a compra do certificado digital A-1 PJ (Se necessário)', status: 'Pendente' },
  ],
  encerramento: [
    { etapa: 'Contrato Social original (última versão registrada)', status: 'Pendente' },
    { etapa: 'RG / CNH e CPF — todos os sócios', status: 'Pendente' },
    { etapa: 'Comprovante de Residência — todos os sócios', status: 'Pendente' },
    { etapa: 'Distrato Social — assinado por todos os sócios', status: 'Pendente' },
    { etapa: 'CND Federal — Receita Federal', status: 'Pendente' },
    { etapa: 'CND Estadual', status: 'Pendente' },
    { etapa: 'CND Municipal', status: 'Pendente' },
    { etapa: 'CRF — FGTS', status: 'Pendente' },
    { etapa: 'CNDT — Certidão Negativa Trabalhista', status: 'Pendente' },
    { etapa: 'Baixa Simples Nacional — solicitada (se optante)', status: 'Pendente' },
    { etapa: 'Baixa ICMS / Inscrição Estadual — concluída', status: 'Pendente' },
    { etapa: 'Baixa ISS / Inscrição Municipal — concluída', status: 'Pendente' },
    { etapa: 'Baixa INSS — concluída', status: 'Pendente' },
    { etapa: 'Baixa FGTS — concluída', status: 'Pendente' },
    { etapa: 'Taxa de Baixa — JUCESP paga', status: 'Pendente' },
    { etapa: 'Protocolo de Baixa — JUCESP registrado', status: 'Pendente' },
    { etapa: 'Baixa do CNPJ — Receita Federal concluída', status: 'Pendente' },
    { etapa: 'Comprovantes de encerramento entregues ao cliente', status: 'Pendente' },
  ],
  transferencia_entrada: [
    { etapa: 'Contato inicial — levantar regime tributário, porte e necessidades do cliente', status: 'Pendente' },
    { etapa: 'Enviar proposta de honorários ao cliente', status: 'Pendente' },
    { etapa: 'Assinar contrato de prestação de serviços contábeis', status: 'Pendente' },
    { etapa: 'Enviar checklist de documentos ao cliente', status: 'Pendente' },
    { etapa: 'Receber e conferir todos os documentos solicitados', status: 'Pendente' },
    { etapa: 'Emitir carta de apresentação ao escritório contábil anterior', status: 'Pendente' },
    { etapa: 'Receber carta de transferência / anuência do escritório anterior', status: 'Pendente' },
    { etapa: 'Cadastrar empresa no sistema contábil interno', status: 'Pendente' },
    { etapa: 'Solicitar e receber procuração para acesso ao e-CAC (Receita Federal)', status: 'Pendente' },
    { etapa: 'Credenciar no e-CAC — habilitar acesso à empresa na Receita Federal', status: 'Pendente' },
    { etapa: 'Verificar pendências fiscais na Receita Federal (SIEF / SIDA)', status: 'Pendente' },
    { etapa: 'Verificar pendências no Simples Nacional (PGDAS / parcelamentos)', status: 'Pendente' },
    { etapa: 'Verificar pendências no eSocial — eventos em aberto', status: 'Pendente' },
    { etapa: 'Levantar obrigações acessórias em aberto (DCTF, ECD, ECF, SPED)', status: 'Pendente' },
    { etapa: 'Importar histórico contábil e fiscal no sistema interno', status: 'Pendente' },
    { etapa: 'Conferir último balanço e balancete do período anterior', status: 'Pendente' },
    { etapa: 'Atualizar responsável contábil na Receita Federal (DBE)', status: 'Pendente' },
    { etapa: 'Emitir Declaração de Responsabilidade Técnica — CRC', status: 'Pendente' },
    { etapa: 'Arquivar documentação recebida do cliente e do escritório anterior', status: 'Pendente' },
    { etapa: 'Comunicar conclusão da transferência ao cliente — boas-vindas', status: 'Pendente' },
  ],
  transferencia_saida: [
    { etapa: 'Receber solicitação formal de transferência do cliente', status: 'Pendente' },
    { etapa: 'Verificar honorários em aberto — cobrar pendências financeiras', status: 'Pendente' },
    { etapa: 'Confirmar quitação de todos os honorários antes da liberação', status: 'Pendente' },
    { etapa: 'Verificar obrigações acessórias em aberto a entregar antes da saída', status: 'Pendente' },
    { etapa: 'Verificar pendências no eSocial e FGTS', status: 'Pendente' },
    { etapa: 'Exportar backup contábil completo do sistema', status: 'Pendente' },
    { etapa: 'Organizar XMLs das NF-e / NFS-e emitidas (últimos 5 anos)', status: 'Pendente' },
    { etapa: 'Organizar SPEDs (Fiscal e Contábil) entregues', status: 'Pendente' },
    { etapa: 'Organizar declarações entregues (ECF, ECD, DCTF, PGDAS/DASN)', status: 'Pendente' },
    { etapa: 'Organizar livros contábeis: Diário, Razão e Balancete', status: 'Pendente' },
    { etapa: 'Preparar pasta/arquivo digital completo para entrega', status: 'Pendente' },
    { etapa: 'Entregar toda a documentação ao cliente ou ao novo escritório', status: 'Pendente' },
    { etapa: 'Revogar procuração no e-CAC — retirar acesso à empresa', status: 'Pendente' },
    { etapa: 'Emitir Declaração de Encerramento de Responsabilidade Técnica — CRC', status: 'Pendente' },
    { etapa: 'Emitir carta de anuência / transferência assinada', status: 'Pendente' },
    { etapa: 'Arquivar cópia interna de toda a documentação entregue', status: 'Pendente' },
    { etapa: 'Comunicar encerramento formal dos serviços ao cliente', status: 'Pendente' },
  ],
}

// ─── Documentos a solicitar ao cliente por tipo ───────────────────────────────

const DOCS_MODELOS: Record<string, { doc: string; recebido: boolean }[]> = {
  abertura: [
    { doc: 'RG / CNH (frente e verso) — todos os sócios', recebido: false },
    { doc: 'CPF — todos os sócios', recebido: false },
    { doc: 'Comprovante de Residência — sócios (máx. 90 dias)', recebido: false },
    { doc: 'Certidão de Estado Civil — todos os sócios', recebido: false },
    { doc: 'IPTU do Imóvel (sede da empresa)', recebido: false },
    { doc: 'Contrato de Locação ou Escritura do Imóvel', recebido: false },
    { doc: 'Conta de Energia ou Água do Imóvel', recebido: false },
    { doc: 'AVCB — Auto de Vistoria do Corpo de Bombeiros', recebido: false },
    { doc: 'Planta do Imóvel aprovada pela Prefeitura', recebido: false },
    { doc: 'Nome empresarial definido e aprovado pelo cliente', recebido: false },
    { doc: 'Atividade (CNAE) definida e aprovada pelo cliente', recebido: false },
    { doc: 'Capital social e % de participação de cada sócio definidos', recebido: false },
    { doc: 'Contrato Social — assinado por todos os sócios', recebido: false },
  ],
  alteracao_contratual: [
    { doc: 'Contrato Social original (última versão registrada)', recebido: false },
    { doc: 'RG / CNH — sócios envolvidos na alteração', recebido: false },
    { doc: 'CPF — sócios envolvidos na alteração', recebido: false },
    { doc: 'Comprovante de Residência — sócios (máx. 90 dias)', recebido: false },
    { doc: 'Certidão de Estado Civil — sócios (se alteração de QSA)', recebido: false },
    { doc: 'IPTU ou Contrato de Locação — novo endereço (se mudança de sede)', recebido: false },
    { doc: 'Conta de Energia do novo imóvel (se mudança de sede)', recebido: false },
    { doc: 'AVCB — Auto de Vistoria do Corpo de Bombeiros (se mudança de sede)', recebido: false },
    { doc: 'Planta do Imóvel aprovada pela Prefeitura (se mudança de sede)', recebido: false },
    { doc: 'Instrumento de Cessão de Quotas — assinado pelas partes (se transferência de quotas)', recebido: false },
    { doc: 'Comprovante de pagamento das quotas (se cessão onerosa)', recebido: false },
    { doc: 'Declaração de ITCMD ou comprovante de isenção (se cessão de quotas)', recebido: false },
  ],
  encerramento: [
    { doc: 'Contrato Social original (última versão registrada)', recebido: false },
    { doc: 'RG / CNH e CPF — todos os sócios', recebido: false },
    { doc: 'Comprovante de Residência — todos os sócios', recebido: false },
    { doc: 'Distrato Social — assinado por todos os sócios', recebido: false },
    { doc: 'CND Federal — Receita Federal', recebido: false },
    { doc: 'CND Estadual', recebido: false },
    { doc: 'CND Municipal', recebido: false },
    { doc: 'CRF — FGTS (Certidão de Regularidade)', recebido: false },
    { doc: 'CNDT — Certidão Negativa Trabalhista', recebido: false },
    { doc: 'Balanço Patrimonial de Encerramento', recebido: false },
  ],
  transferencia_entrada: [
    // Documentos Societários
    { doc: 'Contrato Social / Estatuto Social (última versão registrada)', recebido: false },
    { doc: 'Última alteração contratual arquivada na Junta Comercial', recebido: false },
    { doc: 'Cartão CNPJ atualizado', recebido: false },
    { doc: 'Inscrição Estadual (se houver)', recebido: false },
    { doc: 'Inscrição Municipal / Alvará de funcionamento', recebido: false },
    // Documentos dos Sócios
    { doc: 'RG / CNH (frente e verso) — todos os sócios', recebido: false },
    { doc: 'CPF — todos os sócios', recebido: false },
    { doc: 'Comprovante de Residência — todos os sócios (máx. 90 dias)', recebido: false },
    // Obrigações Fiscais
    { doc: 'Última declaração entregue (IRPJ / DEFIS / DASN conforme regime)', recebido: false },
    { doc: 'Enquadramento tributário atual (Simples / Presumido / Real)', recebido: false },
    { doc: 'CND Federal — Certidão de Regularidade Receita Federal', recebido: false },
    { doc: 'Certidão Negativa Municipal', recebido: false },
    { doc: 'Certidão Negativa Estadual (se contribuinte ICMS)', recebido: false },
    // Folha de Pagamento / eSocial
    { doc: 'Relação de funcionários ativos (nome, CPF, cargo, salário, admissão)', recebido: false },
    { doc: 'Último FGTS recolhido (GFIP / SEFIP ou eSocial)', recebido: false },
    { doc: 'Última folha de pagamento processada', recebido: false },
    { doc: 'Histórico de pró-labore dos sócios', recebido: false },
    // Financeiro
    { doc: 'Últimos 3 extratos bancários de todas as contas da empresa', recebido: false },
    { doc: 'Relação de contas a pagar e a receber em aberto', recebido: false },
    { doc: 'Contratos de financiamento ou leasing ativos (se houver)', recebido: false },
    // Arquivos do escritório anterior
    { doc: 'Backup contábil completo (XML ou formato exportável)', recebido: false },
    { doc: 'Livros Contábeis: Diário, Razão e Balancete (últimos 5 anos)', recebido: false },
    { doc: 'Arquivos XML das NF-e / NFS-e emitidas (últimos 5 anos)', recebido: false },
    { doc: 'SPED Fiscal e SPED Contábil entregues', recebido: false },
    { doc: 'Declarações entregues: ECF, ECD, DCTF, PGDAS', recebido: false },
    { doc: 'Carta de apresentação / dispensa do escritório anterior', recebido: false },
    // Informações Gerais
    { doc: 'Procuração para representação no e-CAC (Receita Federal)', recebido: false },
    { doc: 'Pendências ou parcelamentos em aberto (REFIS, PERT, etc.)', recebido: false },
    { doc: 'Data do último balanço fechado', recebido: false },
  ],
  transferencia_saida: [
    { doc: 'Contrato Social e todas as alterações registradas', recebido: false },
    { doc: 'Cartão CNPJ atualizado', recebido: false },
    { doc: 'Inscrição Estadual e Inscrição Municipal', recebido: false },
    { doc: 'Livros Contábeis: Diário, Razão e Balancete (últimos 5 anos)', recebido: false },
    { doc: 'Balanços e Demonstrações Financeiras', recebido: false },
    { doc: 'Declarações entregues: ECF, ECD, DCTF, PGDAS, DASN, DEFIS', recebido: false },
    { doc: 'SPED Fiscal e SPED Contábil', recebido: false },
    { doc: 'Arquivos XML das NF-e / NFS-e emitidas (últimos 5 anos)', recebido: false },
    { doc: 'GFIPs / eSocial entregues', recebido: false },
    { doc: 'Certidões negativas obtidas durante o contrato', recebido: false },
    { doc: 'Contratos de financiamento/leasing arquivados (se houver)', recebido: false },
    { doc: 'Carta de anuência assinada pelo escritório', recebido: false },
    { doc: 'Comprovante de quitação de honorários', recebido: false },
  ],
}

const STATUS_CYCLE: Record<string, string> = {
  Pendente: 'Andamento', Andamento: 'Concluido', Concluido: 'Pendente',
}

function proximaEtapa(checklist: any[]): string {
  const next = checklist?.find(i => i.status !== 'Concluido')
  if (!next) return 'Concluído ✓'
  const t = next.etapa as string
  return t.length > 38 ? t.substring(0, 38) + '…' : t
}

function getInitials(nome: string): string {
  return nome.split(' ').slice(0, 2).map(w => w[0]).join('').toUpperCase()
}

// ─── Componente principal ─────────────────────────────────────────────────────

function SocietarioPageInner() {
  const { orgId, orgName, role } = useOrg()
  const isViewer = role === 'viewer'
  const [supabase] = useState(createClient())
  const searchParams = useSearchParams()

  // ── Dados ────────────────────────────────────────────────────────────────
  const [processos, setProcessos] = useState<any[]>([])
  const [empresas, setEmpresas] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  // ── Navegação ────────────────────────────────────────────────────────────
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [filtroStatus, setFiltroStatus] = useState<'todos' | 'Andamento' | 'Finalizado' | 'Arquivado'>('Andamento')
  const [busca, setBusca] = useState('')
  const [activeDetailTab, setActiveDetailTab] = useState<'etapas' | 'documentos' | 'anotacoes'>('etapas')

  // ── Modal novo processo ──────────────────────────────────────────────────
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [formData, setFormData] = useState({ empresa_id: searchParams.get('empresa') || '', cliente_nome: '', tipo: 'abertura', titulo: '' })

  // ── Edição inline etapas ─────────────────────────────────────────────────
  const [editingItem, setEditingItem] = useState<{ procId: string; index: number } | null>(null)
  const [editText, setEditText] = useState('')
  const [addingTo, setAddingTo] = useState<string | null>(null)
  const [newItemText, setNewItemText] = useState('')

  // ── Título / O.S. ────────────────────────────────────────────────────────
  const [editingTituloId, setEditingTituloId] = useState<string | null>(null)
  // Edição da empresa / cliente do processo
  const [editEmpresaId, setEditEmpresaId] = useState<string | null>(null)
  const [empresaEdit, setEmpresaEdit] = useState({ empresa_id: '', cliente_nome: '' })
  const [tituloText, setTituloText] = useState('')

  // ── Drag & drop etapas ───────────────────────────────────────────────────
  const dragIndex = useRef<number | null>(null)
  const dragOverIndex = useRef<number | null>(null)

  // ── Documentos checklist (edição admin) ─────────────────────────────────
  const [editingDocIndex, setEditingDocIndex] = useState<number | null>(null)
  const [editDocText, setEditDocText] = useState('')
  const [addingDoc, setAddingDoc] = useState(false)
  const [newDocText, setNewDocText] = useState('')

  // ── Anotações ────────────────────────────────────────────────────────────
  const [notas, setNotas] = useState<Record<string, any[]>>({})
  const [notaInput, setNotaInput] = useState('')
  const [savingNota, setSavingNota] = useState(false)
  const [editingNotaId, setEditingNotaId] = useState<string | null>(null)
  const [editNotaText, setEditNotaText] = useState('')
  const [notaCopiada, setNotaCopiada] = useState<string | null>(null)

  // Copia o texto da anotação (para colar no Trello, e-mail...)
  async function copiarNota(chave: string, texto: string) {
    try {
      await navigator.clipboard.writeText(texto)
    } catch {
      // navegador sem permissão para a área de transferência: usa o método antigo
      const t = document.createElement('textarea')
      t.value = texto; t.style.position = 'fixed'; t.style.opacity = '0'
      document.body.appendChild(t); t.select(); document.execCommand('copy'); t.remove()
    }
    setNotaCopiada(chave)
    toast.success('Anotação copiada.')
    setTimeout(() => setNotaCopiada(c => (c === chave ? null : c)), 1800)
  }

  // ── Computed ─────────────────────────────────────────────────────────────
  const empresaParamId = searchParams.get('empresa')
  const selectedProcesso = processos.find(p => p.id === selectedId) ?? null
  const processosFiltrados = useMemo(() => {
    const term = busca.toLowerCase()
    return processos.filter(p => {
      const matchStatus  = filtroStatus === 'todos' ? true : p.status === filtroStatus
      const matchEmpresa = !empresaParamId || p.empresa_id === empresaParamId
      const matchBusca   = !term ||
        (p.empresas?.razao_social || '').toLowerCase().includes(term) ||
        (p.cliente_nome || '').toLowerCase().includes(term) ||
        (p.titulo || '').toLowerCase().includes(term) ||
        (TIPO_LABELS[p.tipo] || '').toLowerCase().includes(term)
      return matchStatus && matchEmpresa && matchBusca
    })
  }, [processos, filtroStatus, empresaParamId, busca])

  const relatorio = (): Relatorio => {
    const data = (d?: string | null) => d ? new Date(d).toLocaleDateString('pt-BR') : '—'
    const situacao = (st: string) => st === 'Finalizado' ? 'Finalizado' : st === 'Arquivado' ? 'Arquivado' : 'Em andamento'
    return {
      titulo: 'Processos societários', organizacao: orgName, arquivo: 'processos_societarios',
      filtros: [
        filtroStatus === 'todos' ? 'Todas as situações' : 'Situação: ' + situacao(filtroStatus),
        ...(empresaParamId ? ['Empresa: ' + (processosFiltrados[0]?.empresas?.razao_social || '')] : []),
        ...(busca ? ['Busca: ' + busca] : []),
      ],
      colunas: [{ titulo: 'Empresa / cliente' }, { titulo: 'Tipo' }, { titulo: 'Título' }, { titulo: 'Situação' }, { titulo: 'Aberto em' }, { titulo: 'Última atualização' }],
      linhas: processosFiltrados.map((p: any) => [
        p.empresas?.razao_social || p.cliente_nome || '—', TIPO_LABELS[p.tipo] ?? p.tipo ?? '—', p.titulo || '—',
        situacao(p.status), data(p.created_at), data(p.updated_at || p.created_at),
      ]),
    }
  }

  // ─── Fetch ─────────────────────────────────────────────────────────────────

  const fetchData = useCallback(async () => {
    setLoading(true)
    const { data: proc } = await supabase
      .from('processos_societarios')
      .select('*, empresas(razao_social)')
      .eq('org_id', orgId)
      .order('created_at', { ascending: false })
    const { data: emp } = await supabase.from('empresas').select('id, razao_social').eq('org_id', orgId).order('razao_social')
    setProcessos(proc || [])
    setEmpresas(emp || [])
    setLoading(false)
  }, [supabase, orgId])

  useEffect(() => { if (orgId) fetchData() }, [orgId, fetchData])

  // Auto-seleciona processo via ?processo=ID (vindo do Dashboard)
  useEffect(() => {
    const procId = searchParams.get('processo')
    if (procId && processos.length > 0 && !selectedId) {
      setSelectedId(procId)
      setActiveDetailTab('anotacoes')
    }
  }, [processos, searchParams])

  // Quando seleciona processo, carrega notas e inicializa docs se necessário
  useEffect(() => {
    if (!selectedId) return
    const p = processos.find(x => x.id === selectedId)
    if (!p) return
    if (!notas[selectedId]) loadNotas(selectedId)
    if (!p.docs_solicitados || p.docs_solicitados.length === 0) initDocs(p, false)
  }, [selectedId])

  // ─── Handlers ──────────────────────────────────────────────────────────────

  // Registro automático de produtividade, com a empresa/cliente do processo
  function logProc(procId: string, acao: string, descricao: string) {
    const p = processos.find(x => x.id === procId)
    const rotulo = (p?.titulo || p?.tipo || '').replace(/_/g, ' ')
    registrarAcao(acao, rotulo ? `${descricao} · ${rotulo}` : descricao, { empresaId: p?.empresa_id, empresaNome: p?.empresas?.razao_social || p?.cliente_nome || '' })
  }

  async function handleIniciar(e: React.FormEvent) {
    e.preventDefault()
    if (!formData.empresa_id && !formData.cliente_nome.trim())
      return toast.error('Selecione uma empresa ou informe o nome do cliente.')
    const checklist = MODELOS_PROCESSOS[formData.tipo] ?? []
    const payload: any = { org_id: orgId, tipo: formData.tipo, checklist, status: 'Andamento', titulo: formData.titulo.trim() || null }
    if (formData.empresa_id) payload.empresa_id = formData.empresa_id
    else payload.cliente_nome = formData.cliente_nome.trim()
    const { data, error } = await supabase.from('processos_societarios').insert([payload]).select().single()
    if (!error && data) {
      toast.success('Processo iniciado!')
      registrarAcao('Processo aberto', `Processo de ${formData.tipo.replace(/_/g, ' ')} aberto`, { empresaId: formData.empresa_id || null, empresaNome: formData.empresa_id ? undefined : formData.cliente_nome.trim() })
      setIsModalOpen(false)
      setFormData({ empresa_id: '', cliente_nome: '', tipo: 'abertura', titulo: '' })
      await fetchData()
      setSelectedId(data.id)
      setActiveDetailTab('etapas')
    } else {
      toast.error(`Erro: ${error?.message}`)
    }
  }

  async function initDocs(processo: any, force = false) {
    const docs = DOCS_MODELOS[processo.tipo] ?? []
    if (!force && processo.docs_solicitados && processo.docs_solicitados.length > 0) return
    try {
      { const { error } = await supabase.from('processos_societarios').update({ docs_solicitados: docs }).eq('id', processo.id); if (error) { toast.error('Não foi possível salvar: ' + error.message); return } }
      setProcessos(prev => prev.map(p => p.id === processo.id ? { ...p, docs_solicitados: docs } : p))
      if (force) toast.success(`Modelo restaurado com ${docs.length} documentos.`)
    } catch { /* coluna pode não existir ainda */ }
  }

  async function toggleDoc(procId: string, docs: any[], index: number) {
    const updated = [...docs]
    updated[index] = { ...updated[index], recebido: !updated[index].recebido }
    try {
      { const { error } = await supabase.from('processos_societarios').update({ docs_solicitados: updated }).eq('id', procId); if (error) { toast.error('Não foi possível salvar: ' + error.message); return } }
      setProcessos(prev => prev.map(p => p.id === procId ? { ...p, docs_solicitados: updated } : p))
    } catch { toast.error('Erro ao salvar. Execute a migração SQL.') }
  }

  async function saveEditDoc(procId: string, docs: any[], index: number) {
    if (!editDocText.trim()) { setEditingDocIndex(null); return }
    const updated = [...docs]
    updated[index] = { ...updated[index], doc: editDocText.trim() }
    { const { error } = await supabase.from('processos_societarios').update({ docs_solicitados: updated }).eq('id', procId); if (error) { toast.error('Não foi possível salvar: ' + error.message); return } }
    setProcessos(prev => prev.map(p => p.id === procId ? { ...p, docs_solicitados: updated } : p))
    setEditingDocIndex(null)
  }

  async function deleteDoc(procId: string, docs: any[], index: number) {
    const updated = docs.filter((_, i) => i !== index)
    { const { error } = await supabase.from('processos_societarios').update({ docs_solicitados: updated }).eq('id', procId); if (error) { toast.error('Não foi possível salvar: ' + error.message); return } }
    setProcessos(prev => prev.map(p => p.id === procId ? { ...p, docs_solicitados: updated } : p))
  }

  async function addDoc(procId: string, docs: any[]) {
    if (!newDocText.trim()) { setAddingDoc(false); return }
    const updated = [...docs, { doc: newDocText.trim(), recebido: false }]
    { const { error } = await supabase.from('processos_societarios').update({ docs_solicitados: updated }).eq('id', procId); if (error) { toast.error('Não foi possível salvar: ' + error.message); return } }
    setProcessos(prev => prev.map(p => p.id === procId ? { ...p, docs_solicitados: updated } : p))
    setNewDocText(''); setAddingDoc(false)
  }

  async function saveEmpresa(procId: string) {
    const empresa_id = empresaEdit.empresa_id || null
    const cliente_nome = empresa_id ? null : empresaEdit.cliente_nome.trim()
    if (!empresa_id && !cliente_nome) { toast.error('Escolha uma empresa ou informe o nome do cliente.'); return }
    const { error } = await supabase.from('processos_societarios').update({ empresa_id, cliente_nome }).eq('id', procId)
    if (error) { toast.error('Não foi possível salvar: ' + error.message); return }
    const emp = empresa_id ? empresas.find((e: any) => e.id === empresa_id) : null
    setProcessos(prev => prev.map(p => p.id === procId
      ? { ...p, empresa_id, cliente_nome, empresas: emp ? { ...(p.empresas || {}), razao_social: emp.razao_social } : null }
      : p))
    setEditEmpresaId(null)
    toast.success('Empresa do processo atualizada.')
  }

  async function saveTitulo(procId: string) {
    { const { error } = await supabase.from('processos_societarios').update({ titulo: tituloText.trim() || null }).eq('id', procId); if (error) { toast.error('Não foi possível salvar: ' + error.message); return } }
    setProcessos(prev => prev.map(p => p.id === procId ? { ...p, titulo: tituloText.trim() || null } : p))
    setEditingTituloId(null)
  }

  async function loadNotas(procId: string) {
    const { data } = await supabase.from('processo_notas').select('*').eq('processo_id', procId).order('created_at', { ascending: false })
    setNotas(prev => ({ ...prev, [procId]: data || [] }))
  }

  async function addNota(procId: string) {
    const texto = notaInput.trim()
    if (!texto) return
    setSavingNota(true)
    const { data, error } = await supabase.from('processo_notas').insert([{ processo_id: procId, org_id: orgId, texto }]).select().single()
    if (!error && data) {
      setNotas(prev => ({ ...prev, [procId]: [data, ...(prev[procId] || [])] }))
      setNotaInput('')
      logProc(procId, 'Anotação', 'Anotação no processo')
    } else { toast.error('Erro ao salvar anotação.') }
    setSavingNota(false)
  }

  async function deleteNota(notaId: string, procId: string) {
    { const { error } = await supabase.from('processo_notas').delete().eq('id', notaId); if (error) { toast.error('Não foi possível salvar: ' + error.message); return } }
    setNotas(prev => ({ ...prev, [procId]: (prev[procId] || []).filter(n => n.id !== notaId) }))
  }

  async function updateNota(notaId: string, procId: string) {
    if (!editNotaText.trim()) { setEditingNotaId(null); return }
    { const { error } = await supabase.from('processo_notas').update({ texto: editNotaText.trim() }).eq('id', notaId); if (error) { toast.error('Não foi possível salvar: ' + error.message); return } }
    setNotas(prev => ({ ...prev, [procId]: (prev[procId] || []).map(n => n.id === notaId ? { ...n, texto: editNotaText.trim() } : n) }))
    setEditingNotaId(null)
  }

  async function updateEtapa(procId: string, checklist: any[], index: number) {
    const updated = [...checklist]
    updated[index] = { ...updated[index], status: STATUS_CYCLE[updated[index].status] ?? 'Pendente' }
    const concluidos = updated.filter(i => i.status === 'Concluido').length
    const novoStatus = concluidos === updated.length ? 'Finalizado' : 'Andamento'
    { const { error } = await supabase.from('processos_societarios').update({ checklist: updated, status: novoStatus }).eq('id', procId); if (error) { toast.error('Não foi possível salvar: ' + error.message); return } }
    setProcessos(prev => prev.map(p => p.id === procId ? { ...p, checklist: updated, status: novoStatus } : p))
    if (updated[index].status === 'Concluido') logProc(procId, 'Etapa concluída', `Etapa concluída: ${updated[index].etapa}`)
    if (novoStatus === 'Finalizado') logProc(procId, 'Processo finalizado', 'Processo finalizado')
  }

  async function saveEditItem(procId: string, checklist: any[]) {
    if (!editingItem || !editText.trim()) { setEditingItem(null); return }
    const updated = [...checklist]
    updated[editingItem.index] = { ...updated[editingItem.index], etapa: editText.trim() }
    { const { error } = await supabase.from('processos_societarios').update({ checklist: updated }).eq('id', procId); if (error) { toast.error('Não foi possível salvar: ' + error.message); return } }
    setProcessos(prev => prev.map(p => p.id === procId ? { ...p, checklist: updated } : p))
    setEditingItem(null)
  }

  async function deleteItem(procId: string, checklist: any[], index: number) {
    const updated = checklist.filter((_, i) => i !== index)
    { const { error } = await supabase.from('processos_societarios').update({ checklist: updated }).eq('id', procId); if (error) { toast.error('Não foi possível salvar: ' + error.message); return } }
    setProcessos(prev => prev.map(p => p.id === procId ? { ...p, checklist: updated } : p))
  }

  async function reorderChecklist(procId: string, checklist: any[], from: number, to: number) {
    if (from === to) return
    const updated = [...checklist]
    const [moved] = updated.splice(from, 1)
    updated.splice(to, 0, moved)
    { const { error } = await supabase.from('processos_societarios').update({ checklist: updated }).eq('id', procId); if (error) { toast.error('Não foi possível salvar: ' + error.message); return } }
    setProcessos(prev => prev.map(p => p.id === procId ? { ...p, checklist: updated } : p))
  }

  async function addItem(procId: string, checklist: any[]) {
    if (!newItemText.trim()) { setAddingTo(null); return }
    const updated = [...checklist, { etapa: newItemText.trim(), status: 'Pendente' }]
    { const { error } = await supabase.from('processos_societarios').update({ checklist: updated }).eq('id', procId); if (error) { toast.error('Não foi possível salvar: ' + error.message); return } }
    setProcessos(prev => prev.map(p => p.id === procId ? { ...p, checklist: updated } : p))
    setNewItemText(''); setAddingTo(null)
  }

  async function deleteProcesso(id: string) {
    if (!confirm('Excluir este processo permanentemente?')) return
    { const { error } = await supabase.from('processos_societarios').delete().eq('id', id); if (error) { toast.error('Não foi possível salvar: ' + error.message); return } }
    setProcessos(prev => prev.filter(p => p.id !== id))
    setSelectedId(null)
    toast.success('Processo excluído.')
  }

  async function finalizarProcesso(id: string) {
    if (!confirm('Finalizar este processo mesmo com etapas pendentes?')) return
    { const { error } = await supabase.from('processos_societarios').update({ status: 'Finalizado' }).eq('id', id); if (error) { toast.error('Não foi possível salvar: ' + error.message); return } }
    setProcessos(prev => prev.map(p => p.id === id ? { ...p, status: 'Finalizado' } : p))
    logProc(id, 'Processo finalizado', 'Processo finalizado manualmente')
    toast.success('Processo finalizado.')
  }

  async function arquivarProcesso(id: string) {
    if (!confirm('Arquivar este processo?')) return
    { const { error } = await supabase.from('processos_societarios').update({ status: 'Arquivado' }).eq('id', id); if (error) { toast.error('Não foi possível salvar: ' + error.message); return } }
    setProcessos(prev => prev.map(p => p.id === id ? { ...p, status: 'Arquivado' } : p))
    setSelectedId(null)
    toast.success('Processo arquivado.')
  }

  async function reabrirProcesso(id: string) {
    { const { error } = await supabase.from('processos_societarios').update({ status: 'Andamento' }).eq('id', id); if (error) { toast.error('Não foi possível salvar: ' + error.message); return } }
    setProcessos(prev => prev.map(p => p.id === id ? { ...p, status: 'Andamento' } : p))
    toast.success('Processo reaberto.')
  }

  // ─── Render ───────────────────────────────────────────────────────────────

  // ── DETALHE DO PROCESSO ──────────────────────────────────────────────────
  if (selectedId && selectedProcesso) {
    const p = selectedProcesso
    const checklist: any[] = p.checklist ?? []
    const docs: any[] = p.docs_solicitados ?? []
    const concluido = checklist.filter(i => i.status === 'Concluido').length
    const total = checklist.length || 1
    const porc = Math.round((concluido / total) * 100)
    const docsRecebidos = docs.filter(d => d.recebido).length
    const nomeExibido = p.empresas?.razao_social || p.cliente_nome || '—'

    return (
      <div className="p-4 md:p-6 xl:p-8 text-slate-900">

        {/* Topo: voltar + título */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <button
            onClick={() => { setSelectedId(null); setActiveDetailTab('etapas') }}
            className="flex items-center gap-2 text-sm font-bold text-slate-500 hover:text-black transition-colors group"
          >
            <svg className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" />
            </svg>
            Voltar aos Processos
          </button>
          {!isViewer && (
            <div className="flex items-center gap-3">
              {p.status === 'Andamento' && (
                <>
                  <button onClick={() => finalizarProcesso(p.id)}
                    className="text-xs text-emerald-600 hover:text-emerald-700 font-bold transition-colors border border-emerald-200 hover:border-emerald-400 px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100">
                    Finalizar
                  </button>
                  <button onClick={() => arquivarProcesso(p.id)}
                    className="text-xs text-slate-500 hover:text-slate-700 font-bold transition-colors border border-slate-200 hover:border-slate-400 px-3 py-1.5 rounded-lg bg-slate-50 hover:bg-slate-100">
                    Arquivar
                  </button>
                </>
              )}
              {p.status === 'Arquivado' && (
                <button onClick={() => reabrirProcesso(p.id)}
                  className="text-xs text-blue-600 hover:text-blue-700 font-bold transition-colors border border-blue-200 hover:border-blue-400 px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100">
                  ↑ Desarquivar
                </button>
              )}
              <button onClick={() => deleteProcesso(p.id)}
                className="text-xs text-red-400 hover:text-red-600 font-bold transition-colors">
                Excluir
              </button>
            </div>
          )}
        </div>

        {/* Card de cabeçalho do processo */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 mb-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <span className={`text-xs font-bold px-2.5 py-1 rounded-full uppercase tracking-wide ${TIPO_COLORS[p.tipo] ?? 'bg-slate-100 text-slate-600'}`}>
                  {TIPO_LABELS[p.tipo] ?? p.tipo}
                </span>
                <span className={`text-xs font-bold px-2.5 py-1 rounded-full uppercase tracking-wide ${
                  p.status === 'Finalizado' ? 'bg-emerald-100 text-emerald-700' :
                  p.status === 'Arquivado'  ? 'bg-slate-100 text-slate-500' :
                  'bg-blue-100 text-blue-700'
                }`}>
                  {p.status === 'Finalizado' ? 'Finalizado' : p.status === 'Arquivado' ? 'Arquivado' : 'Em Andamento'}
                </span>
              </div>
              {editEmpresaId === p.id ? (
                <div className="mt-1 flex flex-wrap items-center gap-2">
                  <select autoFocus value={empresaEdit.empresa_id} aria-label="Empresa do processo"
                    onChange={e => setEmpresaEdit({ empresa_id: e.target.value, cliente_nome: e.target.value ? '' : empresaEdit.cliente_nome })}
                    className="h-10 max-w-full min-w-[16rem] border-2 border-yellow-400 rounded-lg px-2 text-sm font-semibold bg-yellow-50 outline-none">
                    <option value="">— Sem empresa cadastrada (digitar nome) —</option>
                    {empresas.map((e: any) => <option key={e.id} value={e.id}>{e.razao_social}</option>)}
                  </select>
                  {!empresaEdit.empresa_id && (
                    <input value={empresaEdit.cliente_nome} onChange={e => setEmpresaEdit({ ...empresaEdit, cliente_nome: e.target.value })}
                      onKeyDown={e => { if (e.key === 'Enter') saveEmpresa(p.id); if (e.key === 'Escape') setEditEmpresaId(null) }}
                      placeholder="Nome do cliente" aria-label="Nome do cliente"
                      className="h-10 w-72 border-2 border-yellow-400 rounded-lg px-3 text-sm font-semibold bg-yellow-50 outline-none" />
                  )}
                  <button onClick={() => saveEmpresa(p.id)} className="h-10 bg-black text-yellow-400 text-xs font-bold px-4 rounded-lg">Salvar</button>
                  <button onClick={() => setEditEmpresaId(null)} className="h-10 text-slate-500 text-xs font-semibold px-2">Cancelar</button>
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-xl font-bold text-slate-900">{nomeExibido}</h2>
                  {!isViewer && (
                    <button onClick={() => { setEmpresaEdit({ empresa_id: p.empresa_id || '', cliente_nome: p.cliente_nome || '' }); setEditEmpresaId(p.id) }}
                      title="Trocar a empresa ou corrigir o nome do cliente"
                      className="text-xs font-semibold text-slate-500 hover:text-slate-900 border border-slate-200 hover:border-slate-400 rounded-lg px-2.5 py-1">
                      ✎ Editar
                    </button>
                  )}
                </div>
              )}

              {/* O.S. / Título editável */}
              <div className="mt-2">
                {isViewer ? (
                  p.titulo ? <span className="text-xs font-bold bg-yellow-50 text-yellow-700 border border-yellow-200 rounded-lg px-3 py-1">{p.titulo}</span> : null
                ) : editingTituloId === p.id ? (
                  <div className="flex items-center gap-2 mt-1">
                    <input autoFocus value={tituloText} onChange={e => setTituloText(e.target.value)}
                      onBlur={() => saveTitulo(p.id)} onKeyDown={e => { if (e.key === 'Enter') saveTitulo(p.id); if (e.key === 'Escape') setEditingTituloId(null) }}
                      placeholder="Ex: O.S. 001/2026 — Abertura Padaria Central"
                      className="w-72 text-xs border-2 border-yellow-400 rounded-lg px-3 py-1.5 outline-none bg-yellow-50 font-medium" />
                    <button onClick={() => saveTitulo(p.id)} className="bg-yellow-400 text-black text-xs font-bold px-3 py-1.5 rounded-lg">OK</button>
                    <button onClick={() => setEditingTituloId(null)} className="text-slate-400 text-xs">✕</button>
                  </div>
                ) : (
                  <button onClick={() => { setTituloText(p.titulo || ''); setEditingTituloId(p.id) }}
                    className={`text-xs font-bold rounded-lg px-3 py-1 transition-all mt-1 ${p.titulo ? 'bg-yellow-50 text-yellow-700 border border-yellow-200 hover:bg-yellow-100' : 'text-slate-400 hover:text-yellow-500 border border-dashed border-slate-200 hover:border-yellow-300'}`}>
                    {p.titulo ? `✎ ${p.titulo}` : '+ Definir O.S. / Título'}
                  </button>
                )}
              </div>
            </div>

            {/* Progresso circular compacto */}
            <div className="flex items-center gap-4 flex-shrink-0">
              <div className="text-right">
                <div className="text-2xl font-bold text-slate-900">{porc}%</div>
                <div className="text-xs text-slate-400 font-bold uppercase">{concluido}/{total} etapas</div>
              </div>
              <div className="relative w-14 h-14">
                <svg viewBox="0 0 36 36" className="w-14 h-14 -rotate-90">
                  <circle cx="18" cy="18" r="15.9" fill="none" stroke="#f1f5f9" strokeWidth="3.5" />
                  <circle cx="18" cy="18" r="15.9" fill="none"
                    stroke={porc === 100 ? '#10b981' : '#f59e0b'}
                    strokeWidth="3.5"
                    strokeDasharray={`${porc} ${100 - porc}`}
                    strokeLinecap="round" />
                </svg>
              </div>
            </div>
          </div>

          {/* Barra de progresso */}
          <div className="mt-4 h-1.5 bg-slate-100 rounded-full overflow-hidden">
            <div className={`h-full rounded-full transition-all ${porc === 100 ? 'bg-emerald-400' : 'bg-yellow-400'}`} style={{ width: `${porc}%` }} />
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-1.5 mb-4">
          {([
            { id: 'etapas',    label: 'Etapas',     count: checklist.length },
            { id: 'documentos',label: 'Documentos',  count: docs.length },
            { id: 'anotacoes', label: 'Anotações',   count: (notas[p.id] || []).length },
          ] as const).map(t => {
            const isActive = activeDetailTab === t.id
            return (
              <button key={t.id} onClick={() => setActiveDetailTab(t.id)}
                className={[
                  'flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap select-none outline-none',
                  'transition-all duration-200 ease-in-out',
                  isActive
                    ? 'bg-slate-900 text-white border border-slate-900'
                    : 'text-slate-700 bg-white border border-slate-300 hover:bg-slate-50',
                ].join(' ')}>
                {t.label}
                <span
                  className="text-xs font-bold px-1.5 py-0.5 rounded-full leading-none"
                  style={{ opacity: 0.75 }}>
                  {t.count}
                </span>
              </button>
            )
          })}
        </div>

        {/* ── Tab: Etapas ───────────────────────────────────────────────────── */}
        {activeDetailTab === 'etapas' && (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
            {role === 'admin' && MODELOS_PROCESSOS[p.tipo] && (
              <div className="flex justify-end mb-3">
                <button
                  onClick={() => {
                    if (!confirm(`Restaurar as ${MODELOS_PROCESSOS[p.tipo].length} etapas do modelo padrão? As etapas atuais serão substituídas.`)) return
                    const novas = MODELOS_PROCESSOS[p.tipo]
                    supabase.from('processos_societarios').update({ checklist: novas, status: 'Andamento' }).eq('id', p.id).then(() => {
                      setProcessos(prev => prev.map(x => x.id === p.id ? { ...x, checklist: novas, status: 'Andamento' } : x))
                      toast.success(`Modelo restaurado com ${novas.length} etapas.`)
                    })
                  }}
                  className="text-xs font-bold text-slate-400 hover:text-yellow-600 border border-dashed border-slate-200 hover:border-yellow-400 px-2.5 py-1 rounded-lg transition-all"
                >
                  ↺ Restaurar modelo
                </button>
              </div>
            )}
            <div className="flex flex-col">
              {checklist.map((item: any, i: number) => (
                <div key={i}
                  draggable={!isViewer}
                  onDragStart={() => { dragIndex.current = i }}
                  onDragOver={e => { e.preventDefault(); dragOverIndex.current = i }}
                  onDrop={() => { if (dragIndex.current !== null && dragOverIndex.current !== null) reorderChecklist(p.id, checklist, dragIndex.current, dragOverIndex.current); dragIndex.current = null; dragOverIndex.current = null }}
                  onDragEnd={() => { dragIndex.current = null; dragOverIndex.current = null }}
                  className={`group flex items-center gap-3 py-2.5 px-2 rounded-xl transition-colors hover:bg-slate-50 ${!isViewer ? 'cursor-grab active:cursor-grabbing' : ''} ${i < checklist.length - 1 ? 'border-b border-slate-100' : ''}`}>
                  {!isViewer && <span className="text-slate-300 flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity select-none cursor-grab" title="Arrastar">⠿</span>}
                  <span className="text-xs font-bold text-slate-400 w-6 text-right flex-shrink-0 select-none">{i + 1}.</span>
                  <button
                    onClick={() => !isViewer && updateEtapa(p.id, checklist, i)}
                    disabled={isViewer}
                    className={`w-5 h-5 rounded-full border-2 flex-shrink-0 transition-all ${!isViewer ? 'hover:scale-110 cursor-pointer' : 'cursor-default'} ${
                      item.status === 'Concluido' ? 'bg-emerald-500 border-emerald-500' : item.status === 'Andamento' ? 'bg-yellow-400 border-yellow-400' : 'bg-white border-slate-300'
                    }`}>
                    {item.status === 'Concluido' && <svg className="w-3 h-3 text-white mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>}
                    {item.status === 'Andamento' && <span className="block w-1.5 h-1.5 bg-white rounded-full mx-auto" />}
                  </button>
                  {editingItem?.procId === p.id && editingItem?.index === i ? (
                    <div className="flex flex-1 gap-2">
                      <input autoFocus value={editText} onChange={e => setEditText(e.target.value)}
                        onKeyDown={e => { if (e.key === 'Enter') saveEditItem(p.id, checklist); if (e.key === 'Escape') setEditingItem(null) }}
                        className="flex-1 border-2 border-yellow-400 rounded-lg px-2 py-1 text-sm outline-none" />
                      <button onClick={() => saveEditItem(p.id, checklist)} className="bg-yellow-400 text-black text-xs font-bold px-3 py-1 rounded-lg">OK</button>
                      <button onClick={() => setEditingItem(null)} className="bg-slate-100 text-slate-500 text-xs px-2 py-1 rounded-lg">✕</button>
                    </div>
                  ) : (
                    <span onClick={() => !isViewer && updateEtapa(p.id, checklist, i)}
                      className={`flex-1 text-sm transition-colors ${!isViewer ? 'cursor-pointer' : ''} ${
                        item.status === 'Concluido' ? 'line-through text-slate-400' : item.status === 'Andamento' ? 'text-yellow-700 font-medium' : 'text-slate-700'
                      }`}>{item.etapa}</span>
                  )}
                  <span className={`hidden group-hover:inline-flex text-xs font-bold px-2 py-0.5 rounded-full flex-shrink-0 ${
                    item.status === 'Concluido' ? 'bg-emerald-100 text-emerald-700' : item.status === 'Andamento' ? 'bg-yellow-100 text-yellow-700' : 'bg-slate-100 text-slate-400'
                  }`}>{item.status}</span>
                  {!isViewer && editingItem === null && (
                    <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0">
                      <button onClick={() => { setEditingItem({ procId: p.id, index: i }); setEditText(item.etapa) }} className="w-6 h-6 bg-yellow-100 hover:bg-yellow-400 text-yellow-600 hover:text-black rounded-full text-xs font-bold flex items-center justify-center transition-all">✎</button>
                      <button onClick={() => deleteItem(p.id, checklist, i)} className="w-6 h-6 bg-red-50 hover:bg-red-400 text-red-400 hover:text-white rounded-full text-xs font-bold flex items-center justify-center transition-all">✕</button>
                    </div>
                  )}
                </div>
              ))}
              {!isViewer && (addingTo === p.id ? (
                <div className="flex items-center gap-2 mt-3 px-2">
                  <span className="w-5" /><span className="w-5" />
                  <input autoFocus value={newItemText} onChange={e => setNewItemText(e.target.value)}
                    onKeyDown={e => { if (e.key === 'Enter') addItem(p.id, checklist); if (e.key === 'Escape') { setAddingTo(null); setNewItemText('') } }}
                    placeholder="Nome da nova etapa..." className="flex-1 border-2 border-yellow-400 rounded-lg px-3 py-2 text-sm outline-none" />
                  <button onClick={() => addItem(p.id, checklist)} className="bg-yellow-400 text-black text-xs font-bold px-3 py-2 rounded-lg">Adicionar</button>
                  <button onClick={() => { setAddingTo(null); setNewItemText('') }} className="bg-slate-100 text-slate-500 text-xs px-2 py-2 rounded-lg">✕</button>
                </div>
              ) : (
                <button onClick={() => setAddingTo(p.id)} className="mt-3 mx-2 py-2 border-2 border-dashed border-slate-200 rounded-xl text-slate-400 hover:border-yellow-400 hover:text-yellow-500 transition-all text-sm font-bold">+ Adicionar Etapa</button>
              ))}
            </div>
          </div>
        )}

        {/* ── Tab: Documentos do Cliente ────────────────────────────────────── */}
        {activeDetailTab === 'documentos' && (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <p className="text-xs font-bold uppercase text-slate-400 tracking-wide">Documentos Solicitados ao Cliente</p>
                <p className="text-xs text-slate-400 mt-0.5">{docsRecebidos} de {docs.length} recebidos</p>
              </div>
              <div className="flex items-center gap-3">
                {role === 'admin' && DOCS_MODELOS[p.tipo] && (
                  <button
                    onClick={() => {
                      if (!confirm(`Restaurar os ${DOCS_MODELOS[p.tipo].length} documentos do modelo padrão? Os documentos atuais serão substituídos.`)) return
                      initDocs(p, true)
                    }}
                    className="text-xs font-bold text-slate-400 hover:text-yellow-600 border border-dashed border-slate-200 hover:border-yellow-400 px-2.5 py-1 rounded-lg transition-all whitespace-nowrap"
                    title="Substituir lista pelo modelo padrão deste tipo de processo"
                  >
                    ↺ Restaurar modelo
                  </button>
                )}
                <div className="flex items-center gap-2">
                  <div className="h-2 w-24 bg-slate-100 rounded-full overflow-hidden">
                    <div className={`h-full rounded-full transition-all ${docsRecebidos === docs.length ? 'bg-emerald-400' : 'bg-yellow-400'}`} style={{ width: `${docs.length ? Math.round((docsRecebidos / docs.length) * 100) : 0}%` }} />
                  </div>
                  <span className="text-xs font-bold text-slate-500">{docs.length ? Math.round((docsRecebidos / docs.length) * 100) : 0}%</span>
                </div>
              </div>
            </div>
            <div className="flex flex-col">
              {docs.map((d: any, i: number) => (
                <div key={i} className={`group flex items-center gap-3 py-3 px-2 rounded-xl transition-colors hover:bg-slate-50 ${i < docs.length - 1 ? 'border-b border-slate-100' : ''}`}>
                  <button
                    onClick={() => !isViewer && toggleDoc(p.id, docs, i)}
                    disabled={isViewer}
                    className={`w-5 h-5 rounded border-2 flex-shrink-0 flex items-center justify-center transition-all ${!isViewer ? 'hover:scale-110 cursor-pointer' : 'cursor-default'} ${
                      d.recebido ? 'bg-emerald-500 border-emerald-500' : 'bg-white border-slate-300'
                    }`}>
                    {d.recebido && <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>}
                  </button>
                  {role === 'admin' && editingDocIndex === i ? (
                    <div className="flex flex-1 gap-2">
                      <input autoFocus value={editDocText} onChange={e => setEditDocText(e.target.value)}
                        onKeyDown={e => { if (e.key === 'Enter') saveEditDoc(p.id, docs, i); if (e.key === 'Escape') setEditingDocIndex(null) }}
                        className="flex-1 border-2 border-yellow-400 rounded-lg px-2 py-1 text-sm outline-none bg-yellow-50" />
                      <button onClick={() => saveEditDoc(p.id, docs, i)} className="bg-yellow-400 text-black text-xs font-bold px-3 py-1 rounded-lg">OK</button>
                      <button onClick={() => setEditingDocIndex(null)} className="bg-slate-100 text-slate-500 text-xs px-2 py-1 rounded-lg">✕</button>
                    </div>
                  ) : (
                    <span className={`flex-1 text-sm transition-colors ${d.recebido ? 'line-through text-slate-400' : 'text-slate-700'}`}>{d.doc}</span>
                  )}
                  {!(role === 'admin' && editingDocIndex === i) && (
                    <span className={`text-xs font-bold px-2 py-0.5 rounded-full flex-shrink-0 ${d.recebido ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-50 text-amber-600'}`}>
                      {d.recebido ? 'Recebido' : 'Pendente'}
                    </span>
                  )}
                  {role === 'admin' && editingDocIndex !== i && (
                    <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0">
                      <button onClick={() => { setEditingDocIndex(i); setEditDocText(d.doc) }} className="w-6 h-6 bg-yellow-100 hover:bg-yellow-400 text-yellow-600 hover:text-black rounded-full text-xs font-bold flex items-center justify-center transition-all" title="Editar">✎</button>
                      <button onClick={() => deleteDoc(p.id, docs, i)} className="w-6 h-6 bg-red-50 hover:bg-red-400 text-red-400 hover:text-white rounded-full text-xs font-bold flex items-center justify-center transition-all" title="Excluir">✕</button>
                    </div>
                  )}
                </div>
              ))}
              {docs.length === 0 && (
                <p className="text-sm text-slate-400 italic text-center py-8">Nenhum documento configurado para este tipo de processo.</p>
              )}
            </div>
            {role === 'admin' && (
              <div className="mt-3 pt-3 border-t border-slate-100">
                {addingDoc ? (
                  <div className="flex items-center gap-2">
                    <input autoFocus value={newDocText} onChange={e => setNewDocText(e.target.value)}
                      onKeyDown={e => { if (e.key === 'Enter') addDoc(p.id, docs); if (e.key === 'Escape') { setAddingDoc(false); setNewDocText('') } }}
                      placeholder="Nome do documento..."
                      className="flex-1 border-2 border-yellow-400 rounded-xl px-3 py-2 text-sm outline-none bg-yellow-50" />
                    <button onClick={() => addDoc(p.id, docs)} className="bg-black text-yellow-400 text-xs font-bold px-4 py-2 rounded-xl hover:bg-slate-800 transition-all">Adicionar</button>
                    <button onClick={() => { setAddingDoc(false); setNewDocText('') }} className="bg-slate-100 text-slate-500 text-xs px-3 py-2 rounded-xl">Cancelar</button>
                  </div>
                ) : (
                  <button onClick={() => setAddingDoc(true)} className="flex items-center gap-2 text-xs font-bold text-slate-400 hover:text-yellow-600 transition-colors px-2 py-1 rounded-lg hover:bg-yellow-50">
                    <span className="w-5 h-5 bg-slate-100 hover:bg-yellow-100 rounded-full flex items-center justify-center text-base leading-none">+</span>
                    Adicionar documento
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* ── Tab: Anotações ────────────────────────────────────────────────── */}
        {activeDetailTab === 'anotacoes' && (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
            {!isViewer && (
              <div className="flex flex-col sm:flex-row gap-2 mb-5">
                <textarea rows={2} value={notaInput} onChange={e => setNotaInput(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) addNota(p.id) }}
                  placeholder="Registre o que aconteceu, o que foi feito, próximos passos... (Ctrl+Enter para salvar)"
                  className="flex-1 border-2 border-slate-200 focus:border-yellow-400 rounded-xl px-3 py-2 text-sm outline-none resize-none" />
                <button onClick={() => addNota(p.id)} disabled={savingNota || !notaInput.trim()}
                  className="bg-black text-yellow-400 px-5 py-2 rounded-xl text-xs font-bold uppercase tracking-wide disabled:opacity-40 hover:bg-slate-800 transition-all sm:self-start whitespace-nowrap">
                  Registrar
                </button>
              </div>
            )}
            <div className="space-y-2">
              {!notas[p.id] ? (
                <p className="text-xs text-slate-400 italic">Carregando...</p>
              ) : notas[p.id].length === 0 ? (
                <p className="text-xs text-slate-400 italic text-center py-8">Nenhuma anotação ainda.</p>
              ) : (<>
              {notas[p.id].length > 1 && (
                <div className="flex justify-end">
                  <button onClick={() => copiarNota('todas-' + p.id, [...notas[p.id]].reverse().map((n: any) => n.texto).join('\n\n'))}
                    className="text-xs font-semibold text-slate-600 hover:text-slate-900 border border-slate-200 bg-white rounded-lg px-3 py-1.5">
                    {notaCopiada === 'todas-' + p.id ? 'Copiadas' : 'Copiar todas as anotações'}
                  </button>
                </div>
              )}
              {notas[p.id].map((nota: any) => (
                <div key={nota.id} className="group flex gap-3 bg-slate-50 rounded-xl px-4 py-3 border border-slate-100">
                  <div className="flex-1 min-w-0">
                    {editingNotaId === nota.id ? (
                      <div className="flex flex-col gap-2">
                        <textarea autoFocus rows={3} value={editNotaText} onChange={e => setEditNotaText(e.target.value)}
                          onKeyDown={e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) updateNota(nota.id, p.id); if (e.key === 'Escape') setEditingNotaId(null) }}
                          className="w-full border-2 border-yellow-400 rounded-xl px-3 py-2 text-sm outline-none resize-none bg-yellow-50" />
                        <div className="flex gap-2">
                          <button onClick={() => updateNota(nota.id, p.id)} className="bg-black text-yellow-400 text-xs font-bold px-4 py-1.5 rounded-lg hover:bg-slate-800 transition-all">Salvar</button>
                          <button onClick={() => setEditingNotaId(null)} className="bg-slate-100 text-slate-500 text-xs px-3 py-1.5 rounded-lg">Cancelar</button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <p className="text-sm text-slate-700 whitespace-pre-wrap break-words">{nota.texto}</p>
                        <p className="text-xs text-slate-400 font-mono mt-1">
                          {new Date(nota.created_at).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                        </p>
                      </>
                    )}
                  </div>
                  {editingNotaId !== nota.id && (
                    <button onClick={() => copiarNota(nota.id, nota.texto)} title="Copiar o texto desta anotação"
                      className={`flex-shrink-0 self-start text-xs font-semibold rounded-lg px-3 py-1.5 border transition-colors ${notaCopiada === nota.id ? 'bg-emerald-50 border-emerald-200 text-emerald-700' : 'bg-white border-slate-200 text-slate-700 hover:border-slate-400'}`}>
                      {notaCopiada === nota.id ? 'Copiado' : 'Copiar'}
                    </button>
                  )}
                  {!isViewer && editingNotaId !== nota.id && (
                    <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-all flex-shrink-0 self-start">
                      <button onClick={() => { setEditingNotaId(nota.id); setEditNotaText(nota.texto) }} className="w-6 h-6 bg-yellow-100 hover:bg-yellow-400 text-yellow-600 hover:text-black rounded-full text-xs font-bold flex items-center justify-center transition-all" title="Editar">✎</button>
                      <button onClick={() => deleteNota(nota.id, p.id)} className="w-6 h-6 bg-red-50 hover:bg-red-400 text-red-400 hover:text-white rounded-full text-xs font-bold flex items-center justify-center transition-all" title="Excluir">✕</button>
                    </div>
                  )}
                </div>
              ))}
              </>)}
            </div>
          </div>
        )}
      </div>
    )
  }

  // ── LISTA DE PROCESSOS ───────────────────────────────────────────────────

  const stats = {
    total: processos.filter(p => p.status !== 'Arquivado').length,
    andamento: processos.filter(p => p.status === 'Andamento').length,
    finalizado: processos.filter(p => p.status === 'Finalizado').length,
    arquivado: processos.filter(p => p.status === 'Arquivado').length,
  }

  const empresaNomeSoc = empresaParamId
    ? (empresas.find((e: any) => e.id === empresaParamId)?.razao_social || '')
    : ''

  return (
    <div className="p-4 md:p-6 xl:p-8 text-slate-900">

      {/* Banner empresa filtrada */}
      {empresaParamId && (
        <div className="flex items-center gap-3 bg-blue-50 border border-blue-200 rounded-2xl px-5 py-3 mb-4">
          <Link href={`/empresas/${empresaParamId}`} className="flex items-center gap-1.5 text-blue-600 hover:text-blue-800 text-sm font-semibold transition-colors">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7"/></svg>
            Voltar para empresa
          </Link>
          <span className="text-blue-300">|</span>
          <span className="text-sm text-blue-800 font-bold break-words">{empresaNomeSoc}</span>
        </div>
      )}

      {/* Cabeçalho */}
      <header className="flex flex-wrap justify-between items-center gap-3 mb-6">
        <div>
          <h1 className="text-2xl font-bold italic tracking-tighter uppercase">
            PARALEGAL PRO <span className="text-yellow-500">| SOCIETÁRIO</span>
          </h1>
          <p className="text-xs font-bold text-slate-400 uppercase tracking-wide">{empresaNomeSoc || orgName}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
        <BotaoRelatorio gerar={relatorio} />
        {isViewer ? (
          <span className="flex items-center gap-2 bg-amber-50 border border-amber-200 text-amber-700 px-5 py-2.5 rounded-2xl text-xs font-bold uppercase tracking-wide">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
            </svg>
            Modo Visualização
          </span>
        ) : (
          <button onClick={() => setIsModalOpen(true)} className="bg-black text-yellow-400 px-8 py-3 rounded-2xl font-bold text-xs shadow-xl hover:scale-105 transition-all">
            + NOVO PROCESSO
          </button>
        )}
        </div>
      </header>

      {/* Barra de pesquisa */}
      <div className="relative mb-4">
        <svg className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-4.35-4.35M17 11A6 6 0 111 11a6 6 0 0116 0z" />
        </svg>
        <input
          type="text"
          placeholder="Pesquisar por empresa, cliente, O.S. ou tipo..."
          value={busca}
          onChange={e => setBusca(e.target.value)}
          className="w-full pl-10 pr-4 py-3 bg-white border border-slate-200 rounded-2xl text-sm font-medium text-slate-700 placeholder-slate-400 outline-none focus:border-yellow-400 shadow-sm transition-colors"
        />
        {busca && (
          <button onClick={() => setBusca('')} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 font-bold text-lg leading-none">
            ✕
          </button>
        )}
      </div>

      {/* KPIs — barra compacta */}
      <div className="flex items-center gap-px mb-6 bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
        {[
          { label: 'Total', value: stats.total, accent: 'text-slate-900', dot: 'bg-slate-900' },
          { label: 'Em Andamento', value: stats.andamento, accent: 'text-yellow-600', dot: 'bg-yellow-400' },
          { label: 'Finalizados', value: stats.finalizado, accent: 'text-emerald-600', dot: 'bg-emerald-500' },
        ].map((k, idx) => (
          <div key={k.label} className={`flex-1 flex items-center gap-3 px-5 py-4 ${idx < 2 ? 'border-r border-slate-100' : ''}`}>
            <span className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${k.dot}`} />
            <div>
              <div className={`text-2xl font-bold leading-none ${k.accent}`}>{k.value}</div>
              <div className="text-xs font-bold uppercase tracking-wide text-slate-400 mt-0.5">{k.label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Filtros */}
      <div className="flex flex-wrap gap-1.5 mb-5">
        {([
          { val: 'Andamento', label: 'Em Andamento' },
          { val: 'Finalizado', label: 'Finalizados' },
          { val: 'Arquivado',  label: 'Arquivados' },
          { val: 'todos',      label: 'Todos' },
        ] as const).map(({ val, label }) => {
          const isActive = filtroStatus === val
          const count = val === 'todos' ? processos.length : processos.filter(p => p.status === val).length
          return (
            <button key={val} onClick={() => setFiltroStatus(val)}
              className={[
                'flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap select-none outline-none',
                'transition-all duration-200 ease-in-out',
                isActive
                  ? 'bg-slate-900 text-white border border-slate-900'
                  : 'text-slate-700 bg-white border border-slate-300 hover:bg-slate-50',
              ].join(' ')}>
              {label}
              <span
                className="text-xs font-bold px-1.5 py-0.5 rounded-full leading-none"
                style={{ opacity: 0.75 }}>
                {count}
              </span>
            </button>
          )
        })}
      </div>

      {loading && <p className="text-slate-400 text-sm italic text-center py-12">Carregando processos...</p>}

      {/* Tabela */}
      {!loading && processosFiltrados.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          {/* Cabeçalho */}
          <div className="hidden md:grid grid-cols-[2.5fr_2fr_2.5fr_1.2fr_auto] gap-0 border-b border-slate-100">
            {['Empresa', 'O.S. / Título', 'Próxima Etapa', 'Progresso', ''].map((h, i) => (
              <div key={i} className={`px-5 py-3 bg-slate-50 ${i < 4 ? 'border-r border-slate-100' : ''}`}>
                <span className="text-xs font-bold uppercase tracking-wide text-slate-400">{h}</span>
              </div>
            ))}
          </div>

          {/* Linhas */}
          <div>
            {processosFiltrados.map((p, rowIdx) => {
              const checklist: any[] = p.checklist ?? []
              const concluido = checklist.filter(i => i.status === 'Concluido').length
              const total = checklist.length || 1
              const porc = Math.round((concluido / total) * 100)
              const nomeExibido = p.empresas?.razao_social || p.cliente_nome || '—'
              const proxEtapa = proximaEtapa(checklist)
              const docs: any[] = p.docs_solicitados ?? []
              const docsRec = docs.filter(d => d.recebido).length

              return (
                <div key={p.id}
                  className={`hidden md:grid grid-cols-[2.5fr_2fr_2.5fr_1.2fr_auto] gap-0 cursor-pointer group transition-colors hover:bg-yellow-50/40 ${rowIdx < processosFiltrados.length - 1 ? 'border-b border-slate-100' : ''}`}
                  onClick={() => { setSelectedId(p.id); setActiveDetailTab('etapas') }}>

                  {/* Empresa */}
                  <div className="px-5 py-4 border-r border-slate-100 flex flex-col justify-center gap-1 min-w-0">
                    <span className="font-bold text-slate-900 text-sm leading-tight break-words">{nomeExibido}</span>
                    <span className={`text-xs font-bold px-2 py-0.5 rounded-full w-fit uppercase tracking-wide ${TIPO_COLORS[p.tipo] ?? 'bg-slate-100 text-slate-500'}`}>
                      {TIPO_LABELS[p.tipo] ?? p.tipo}
                    </span>
                  </div>

                  {/* O.S. / Título */}
                  <div className="px-5 py-4 border-r border-slate-100 flex items-center min-w-0">
                    {p.titulo
                      ? <span className="text-xs font-semibold text-slate-700 break-words">{p.titulo}</span>
                      : <span className="text-xs text-slate-300 italic">Sem título</span>}
                  </div>

                  {/* Próxima Etapa */}
                  <div className="px-5 py-4 border-r border-slate-100 flex items-center min-w-0">
                    <span className="text-xs text-slate-500 break-words">{proxEtapa}</span>
                  </div>

                  {/* Progresso */}
                  <div className="px-5 py-4 border-r border-slate-100 flex flex-col justify-center gap-1.5 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                        <div className={`h-full rounded-full transition-all ${porc === 100 ? 'bg-emerald-400' : 'bg-yellow-400'}`} style={{ width: `${porc}%` }} />
                      </div>
                      <span className="text-xs font-bold text-slate-400 flex-shrink-0 w-7 text-right">{porc}%</span>
                    </div>
                    {docs.length > 0 && (
                      <span className={`text-xs font-semibold ${docsRec === docs.length ? 'text-emerald-600' : 'text-amber-600'}`}>
                        {docsRec}/{docs.length} docs
                      </span>
                    )}
                  </div>

                  {/* Ação */}
                  <div className="px-4 py-4 flex items-center" onClick={e => e.stopPropagation()}>
                    <button onClick={() => { setSelectedId(p.id); setActiveDetailTab('etapas') }}
                      className="w-8 h-8 rounded-xl bg-slate-100 group-hover:bg-slate-900 text-slate-400 group-hover:text-yellow-400 flex items-center justify-center transition-all">
                      <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" />
                      </svg>
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {!loading && processosFiltrados.length === 0 && (
        <div className="text-center py-20 text-slate-400 italic">
          {filtroStatus === 'Andamento' ? 'Nenhum processo em andamento.' : 'Nenhum processo encontrado.'}
        </div>
      )}

      {/* ── Modal novo processo ──────────────────────────────────────────── */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-md flex items-center justify-center z-50 p-4">
          <div className="bg-white p-6 md:p-10 rounded-[40px] w-full max-w-md border-t-8 border-yellow-400 shadow-2xl relative max-h-[90vh] overflow-y-auto">
            <button onClick={() => { setIsModalOpen(false); setFormData({ empresa_id: '', cliente_nome: '', tipo: 'abertura', titulo: '' }) }} className="absolute top-6 right-6 font-bold text-slate-300 hover:text-red-500">FECHAR ✕</button>
            <h2 className="text-2xl font-bold mb-8 tracking-tighter text-slate-900">Iniciar Novo Processo</h2>
            <form onSubmit={handleIniciar} className="space-y-5">
              <div>
                <label className="text-xs font-bold text-slate-400 uppercase ml-1">Título / Nº O.S.</label>
                <input type="text" placeholder="Ex: O.S. 001/2026 — Abertura Padaria Central"
                  className="w-full bg-slate-50 border-2 border-slate-100 p-4 rounded-2xl mt-1 text-sm font-bold outline-none focus:border-yellow-400"
                  value={formData.titulo} onChange={e => setFormData({ ...formData, titulo: e.target.value })} />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-400 uppercase ml-1">Tipo de Serviço</label>
                <select className="w-full bg-slate-50 border-2 border-slate-100 p-4 rounded-2xl mt-1 text-sm font-bold outline-none focus:border-yellow-400 text-slate-800"
                  value={formData.tipo} onChange={e => setFormData({ ...formData, tipo: e.target.value })}>
                  {Object.keys(MODELOS_PROCESSOS).map(tipo => (
                    <option key={tipo} value={tipo}>{TIPO_LABELS[tipo] ?? tipo}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-bold text-slate-400 uppercase ml-1">Empresa <span className="text-slate-300 font-normal">(opcional)</span></label>
                <select className="w-full bg-slate-50 border-2 border-slate-100 p-4 rounded-2xl mt-1 text-sm font-bold outline-none focus:border-yellow-400 text-slate-800"
                  value={formData.empresa_id} onChange={e => setFormData({ ...formData, empresa_id: e.target.value, cliente_nome: '' })}>
                  <option value="">— Sem empresa cadastrada —</option>
                  {empresas.map(e => <option key={e.id} value={e.id}>{e.razao_social}</option>)}
                </select>
              </div>
              {!formData.empresa_id && (
                <div>
                  <label className="text-xs font-bold text-slate-400 uppercase ml-1">Nome do Cliente <span className="text-red-400">*</span></label>
                  <input type="text" placeholder="Ex: João da Silva"
                    className="w-full bg-slate-50 border-2 border-slate-100 p-4 rounded-2xl mt-1 text-sm font-bold outline-none focus:border-yellow-400"
                    value={formData.cliente_nome} onChange={e => setFormData({ ...formData, cliente_nome: e.target.value })} />
                </div>
              )}
              <button type="submit" className="w-full bg-black text-yellow-400 p-4 rounded-2xl font-bold text-sm uppercase tracking-wide hover:bg-slate-900 transition-all mt-2">
                Iniciar Processo →
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default function SocietarioPage() {
  return <Suspense><SocietarioPageInner /></Suspense>
}
