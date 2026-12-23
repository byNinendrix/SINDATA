import type { CampoFicha, DadosFichaCadastral } from './pdf-ficha-cadastral';

type Texto = string | null;
type Data = Date | string | null;
export type PessoaFicha = {
  cpf: Texto; nome: Texto; nomeSocial: Texto; pai: Texto; mae: Texto;
  naturalidade: Texto; nacionalidade: Texto; rg: Texto; dataExpedicaoRg: Data;
  tituloEleitor: Texto; sexo: Texto; endereco: Texto; complemento: Texto; bairro: Texto;
  cidade: Texto; estado: Texto; cep: Texto; telefone: Texto; celular: Texto;
  nascimento: Texto; idade: Texto; estadoCivil: Texto; instrucao: Texto; raca: Texto;
  emissaoCarteira: Data; validadeCarteira: Data; autorizaEmail: number | string | null; email: Texto;
};
export type VinculoFicha = { situacao: Texto; matricula: Texto; empresa: Texto; predio: Texto; associado: number | null; sindicalizacao: Data; desfiliacao: Data };
export type DependenteFicha = { nome: Texto; sexo: Texto; nascimento: Texto; parentesco: Texto };

function valor(texto: string | number | null | undefined): string {
  return texto === null || texto === undefined || String(texto).trim() === '' ? 'Não informado' : String(texto).trim();
}
function data(entrada: Data): string {
  if (!entrada) return 'Não informado';
  if (typeof entrada === 'string' && /^\*\*\/\*\*\/\d{4}$/.test(entrada)) return entrada;
  const date = entrada instanceof Date ? entrada : new Date(entrada);
  return Number.isNaN(date.getTime()) ? valor(String(entrada)) : date.toLocaleDateString('pt-BR', { timeZone: 'UTC' });
}
function campo(titulo: string, conteudo: string | number | null | undefined): CampoFicha { return { titulo, valor: valor(conteudo) }; }
function cpf(valorCpf: Texto): Texto {
  return valorCpf && /^\d{11}$/.test(valorCpf) ? valorCpf.replace(/^(\d{3})(\d{3})(\d{3})(\d{2})$/, '$1.$2.$3-$4') : valorCpf;
}

/** Monta o relatório a partir de valores previamente autorizados e mascarados. */
export function dadosFichaCadastral(p: PessoaFicha, vinculos: VinculoFicha[], dependentes: DependenteFicha[], entidade: string | null, logo: Buffer | null, foto: Buffer | null): DadosFichaCadastral {
  return {
    entidade: valor(entidade), logo, foto,
    secoes: [{ titulo: 'Dados cadastrais', campos: [
      campo('CPF', cpf(p.cpf)), campo('Nome', p.nomeSocial || p.nome),
      campo('Estado civil', p.estadoCivil), campo('Título de eleitor', p.tituloEleitor),
      campo('Naturalidade', p.naturalidade), campo('Nacionalidade', p.nacionalidade),
      campo('RG', p.rg), campo('Expedição do RG', data(p.dataExpedicaoRg)),
      campo('Sexo', p.sexo), campo('Nascimento', p.nascimento), campo('Idade', p.idade),
      campo('Pai', p.pai), campo('Mãe', p.mae),
      campo('Endereço', p.endereco), campo('Complemento', p.complemento), campo('Bairro', p.bairro),
      campo('Cidade', p.cidade), campo('Estado', p.estado), campo('CEP', p.cep),
      campo('Telefone', p.telefone), campo('Celular', p.celular), campo('Grau de instrução', p.instrucao),
      campo('Emissão da carteira', data(p.emissaoCarteira)), campo('Validade da carteira', data(p.validadeCarteira)),
      campo('Raça', p.raca), campo('Autoriza e-mail', p.autorizaEmail === null ? null : p.autorizaEmail === 0 ? 'Não' : p.autorizaEmail === 1 ? 'Sim' : p.autorizaEmail), campo('E-mail', p.email)
    ] }],
    vinculos: vinculos.map(v => [campo('Situação', v.situacao), campo('Matrícula', v.matricula),
      campo('Ente público', v.empresa), campo('Prédio', v.predio),
      campo('Filiado', v.associado === -1 ? 'Sim' : v.associado === 0 ? 'Não' : null),
      campo('Sindicalização', data(v.sindicalizacao)), campo('Desfiliação', data(v.desfiliacao))]),
    dependentes: dependentes.map(d => [campo('Nome', d.nome), campo('Sexo', d.sexo), campo('Parentesco', d.parentesco), campo('Nascimento', d.nascimento)])
  };
}
