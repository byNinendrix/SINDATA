import { UserRound } from 'lucide-react';
import { formatCpf } from '../../utils/formatters';
import type { Pessoa } from './DadosPessoa';
import { campoEhTexto, campos, estiloAlinhamento, type LadoCarteira, type LayoutCarteira } from '../configuracoes/layoutCarteirinha';

export type ImagensCarteirinha = { frente: string; verso: string; foto: string | null };
export type PessoaCarteirinha = Pick<Pessoa, 'cpf' | 'nome' | 'nomeSocial' | 'modeloCarteira' | 'temFoto' | 'cidade' | 'cidadeCarteirinha' | 'dataEmissaoCarteira' | 'dataValidadeCarteira' | 'sangue'>;

function data(texto: string | null): string {
  if (!texto) return 'Não informada';
  const d = new Date(texto);
  return Number.isNaN(d.getTime()) ? texto : d.toLocaleDateString('pt-BR', { timeZone: 'UTC' });
}

export function ModeloCarteirinha({ pessoa, imagens, layouts }: { pessoa: PessoaCarteirinha; imagens: ImagensCarteirinha; layouts?: Partial<Record<LadoCarteira, LayoutCarteira>> }) {
  const nome = pessoa.modeloCarteira === 0 ? pessoa.nomeSocial ?? pessoa.nome : pessoa.nome;
  const cidade = pessoa.cidadeCarteirinha ?? (pessoa.modeloCarteira === 0 ? pessoa.cidade : null);
  const conteudo = {
    foto: imagens.foto ? <img src={imagens.foto} alt="Foto da pessoa" className="h-full w-full object-cover" /> : <UserRound aria-label="Foto indisponível" />,
    nome: nome ?? 'Nome não informado',
    cpf: `CPF: ${formatCpf(pessoa.cpf)}`,
    sangue: pessoa.sangue ?? '',
    cidade: cidade ?? 'Cidade não informada',
    emissao: data(pessoa.dataEmissaoCarteira),
    validade: data(pessoa.dataValidadeCarteira),
    qr: 'QR Code não disponível na prévia'
  };
  function componentes(lado: LadoCarteira) {
    const layout = layouts?.[lado];
    if (!layout) return null;
    return campos.map(({ id, nome: rotulo }) => {
      const campo = layout[id];
      if (!campo.visivel) return null;
      return <div key={id} aria-label={rotulo} className="absolute flex items-center justify-center overflow-hidden text-center font-semibold text-slate-900" style={{ left: `${campo.x}%`, top: `${campo.y}%`, width: `${campo.largura}%`, height: `${campo.altura}%`, fontSize: `clamp(7px, ${Math.max(1.8, Math.min(campo.altura * 0.35, 4.5))}cqw, 18px)`, lineHeight: 1.05, ...(campoEhTexto(id) ? estiloAlinhamento(campo.alinhamento) : {}) }}>{conteudo[id]}</div>;
    });
  }
  return <div className="carteirinha-impressao mt-4 flex flex-wrap gap-4">
    <div className="carteirinha-apresentacao">
    <div className="carteirinha-lado" aria-label="Frente da prévia" style={layouts?.frente ? { containerType: 'inline-size' } : undefined}>
      <img src={imagens.frente} alt="" className="carteirinha-fundo" />
      {layouts?.frente ? componentes('frente') : <>
      <div className={`carteirinha-foto ${pessoa.modeloCarteira === 1 ? 'carteirinha-foto-direcao' : ''}`}>
        {imagens.foto ? <img src={imagens.foto} alt="Foto da pessoa" /> : <UserRound aria-label="Foto indisponível" />}
      </div>
      <div className="carteirinha-nome">{nome ?? 'Nome não informado'}</div>
      <div className="carteirinha-cpf">CPF: {formatCpf(pessoa.cpf)}</div>
      <div className="carteirinha-sangue">{pessoa.sangue ?? ''}</div>
      </>}
    </div>
    <p className="carteirinha-marca">PRÉVIA — SEM VALIDADE</p>
    </div>
    <div className="carteirinha-apresentacao">
    <div className="carteirinha-lado" aria-label="Verso da prévia" style={layouts?.verso ? { containerType: 'inline-size' } : undefined}>
      <img src={imagens.verso} alt="" className="carteirinha-fundo" />
      {layouts?.verso ? componentes('verso') : <>
      <div className="carteirinha-cidade">{cidade ?? 'Cidade não informada'}</div>
      <div className="carteirinha-datas"><span>{data(pessoa.dataEmissaoCarteira)}</span><span>{data(pessoa.dataValidadeCarteira)}</span></div>
      </>}
    </div>
    <p className="carteirinha-marca">PRÉVIA — SEM VALIDADE</p>
    </div>
  </div>;
}
