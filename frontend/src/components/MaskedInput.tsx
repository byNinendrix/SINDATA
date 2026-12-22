import type { InputHTMLAttributes } from 'react';
import { formatCep, formatCnpj, formatCpf, formatTelefone } from '../utils/formatters';

type Mask = 'cpf' | 'cnpj' | 'cep' | 'telefone';
const formatters: Record<Mask, (value: string) => string> = { cpf: formatCpf, cnpj: formatCnpj, cep: formatCep, telefone: formatTelefone };

/** Controlled input: formatting on blur keeps cursor editing, incomplete values and paste intact. */
export function MaskedInput({ mask, value, onValueChange, onBlur, ...props }: Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange'> & {
  mask: Mask; value: string; onValueChange: (value: string) => void;
}) {
  return <input {...props} value={value} inputMode={props.inputMode ?? 'numeric'}
    onChange={(event) => onValueChange(event.target.value)}
    onBlur={(event) => { onValueChange(formatters[mask](event.target.value)); onBlur?.(event); }} />;
}
