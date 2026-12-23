export type SituacaoCpfProcessos = 'igual' | 'divergente' | 'sem_cadastro' | 'nao_informado' | 'formato_nao_comparavel';

export function mensagemSemDocumentosProcessos(situacao: SituacaoCpfProcessos | undefined, pagina: number): string {
  if (pagina > 1) return 'Nenhum documento encontrado nesta página.';
  if (situacao === 'sem_cadastro') return 'Não foram encontrados cadastro de processos nem documentos vinculados ao identificador desta pessoa.';
  return 'Nenhum documento de processo encontrado para esta pessoa.';
}

export function AvisoCpfProcessos({ situacao, temDocumentos }: { situacao?: SituacaoCpfProcessos; temDocumentos?: boolean }) {
  if (!situacao || situacao === 'igual' || (situacao === 'sem_cadastro' && !temDocumentos)) return null;
  const mensagens: Record<Exclude<SituacaoCpfProcessos, 'igual'>, string> = {
    divergente: 'O CPF do cadastro de processos diverge do CPF desta pessoa. Os documentos são exibidos pelo identificador da pessoa, conforme o SGS.',
    sem_cadastro: 'Não foi encontrado cadastro de processos com o identificador desta pessoa. Os documentos encontrados estão vinculados a esse identificador.',
    nao_informado: 'O CPF não está informado no cadastro de processos associado ao identificador desta pessoa.',
    formato_nao_comparavel: 'O CPF no cadastro de processos está em um formato que não permite a comparação.'
  };
  const mensagem = mensagens[situacao];
  return <p role="status" className="rounded-lg border border-amber-400 bg-amber-50 px-4 py-3 text-sm text-amber-900">{mensagem}</p>;
}
