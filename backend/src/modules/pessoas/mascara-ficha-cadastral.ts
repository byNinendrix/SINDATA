import type { DependenteFicha, PessoaFicha, VinculoFicha } from './dados-ficha-cadastral';

const protegido = 'Dados protegidos';

function nomeMascarado(valor: string | null): string | null {
  if (!valor?.trim()) return null;
  const partes = valor.trim().split(/\s+/);
  if (partes.length === 1) return `${Array.from(partes[0])[0]}***`;
  return `${partes[0]} ${partes.slice(1).map(() => '***').join(' ')}`;
}

function cpfMascarado(cpf: string | null): string | null {
  if (!cpf?.trim()) return null;
  const digitos = cpf.replace(/[.\-\s]/g, '');
  return /^\d{11}$/.test(digitos) ? `${digitos.slice(0, 3)}.XXX.XXX-${digitos.slice(-2)}` : protegido;
}

function trechoMascarado(valor: string | null, inicio = 2): string | null {
  if (!valor?.trim()) return null;
  const caracteres = Array.from(valor.trim());
  return caracteres.length > inicio + 1 ? `${caracteres.slice(0, inicio).join('')}***` : protegido;
}

function documentoMascarado(valor: string | null): string | null {
  if (!valor?.trim()) return null;
  const caracteres = Array.from(valor.trim());
  const posicoes = caracteres.map((c, i) => /[\p{L}\p{N}]/u.test(c) ? i : -1).filter(i => i >= 0);
  if (posicoes.length < 5) return protegido;
  const revelar = new Set(posicoes.slice(-2));
  return caracteres.map((c, i) => posicoes.includes(i) && !revelar.has(i) ? 'X' : c).join('');
}

function telefoneMascarado(valor: string | null): string | null {
  if (!valor?.trim()) return null;
  const digits = valor.replace(/\D/g, '');
  if (!/^(\d{10}|\d{11})$/.test(digits)) return protegido;
  return `(${digits.slice(0, 2)}) ${'X'.repeat(digits.length - 6)}-XX${digits.slice(-2)}`;
}

function cepMascarado(valor: string | null): string | null {
  if (!valor?.trim()) return null;
  const digits = valor.replace(/\D/g, '');
  return digits.length === 8 ? `${digits.slice(0, 3)}XX-XXX` : protegido;
}

function emailMascarado(valor: string | null): string | null {
  if (!valor?.trim()) return null;
  const partes = valor.trim().split('@');
  if (partes.length !== 2 || !partes[0] || !partes[1]) return protegido;
  return `${Array.from(partes[0])[0]}***@${Array.from(partes[1])[0]}***`;
}

function dataMascarada(valor: Date | string | null): string | null {
  if (!valor) return null;
  if (valor instanceof Date) return Number.isNaN(valor.getTime()) ? protegido : `**/**/${valor.getUTCFullYear()}`;
  const match = /^(?:\d{2}\/\d{2}\/(\d{4})|(\d{4})-\d{2}-\d{2}(?:T.*)?)$/.exec(valor.trim());
  return match ? `**/**/${match[1] || match[2]}` : protegido;
}

/** Aplica uma política conservadora quando a permissão para dados completos não está explícita. */
export function mascararFicha(p: PessoaFicha, vinculos: VinculoFicha[], dependentes: DependenteFicha[]) {
  const pessoa: PessoaFicha = { ...p, cpf: cpfMascarado(p.cpf), nome: nomeMascarado(p.nome), nomeSocial: nomeMascarado(p.nomeSocial),
    pai: nomeMascarado(p.pai), mae: nomeMascarado(p.mae), naturalidade: trechoMascarado(p.naturalidade), nacionalidade: trechoMascarado(p.nacionalidade),
    rg: documentoMascarado(p.rg), dataExpedicaoRg: dataMascarada(p.dataExpedicaoRg), tituloEleitor: documentoMascarado(p.tituloEleitor), sexo: protegido,
    endereco: trechoMascarado(p.endereco), complemento: trechoMascarado(p.complemento), bairro: trechoMascarado(p.bairro), cidade: trechoMascarado(p.cidade), estado: protegido,
    cep: cepMascarado(p.cep), telefone: telefoneMascarado(p.telefone), celular: telefoneMascarado(p.celular), nascimento: dataMascarada(p.nascimento), idade: protegido,
    estadoCivil: protegido, instrucao: protegido, raca: protegido, emissaoCarteira: dataMascarada(p.emissaoCarteira),
    validadeCarteira: dataMascarada(p.validadeCarteira), autorizaEmail: protegido, email: emailMascarado(p.email) };
  return { pessoa, vinculos: vinculos.map(v => ({ ...v, matricula: documentoMascarado(v.matricula), sindicalizacao: dataMascarada(v.sindicalizacao), desfiliacao: dataMascarada(v.desfiliacao) })),
    dependentes: dependentes.map(() => ({ nome: protegido, sexo: protegido, nascimento: protegido, parentesco: protegido })) };
}
