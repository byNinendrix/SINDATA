import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { formatCep, formatCnpj, formatCpf, formatTelefone, normalizeCpfSearch } from '../src/utils/formatters';

test('formatos brasileiros completos e já formatados', () => {
  assert.equal(formatCpf('12345678901'), '123.456.789-01');
  assert.equal(formatCpf('123.456.789-01'), '123.456.789-01');
  assert.equal(formatCnpj('12345678000190'), '12.345.678/0001-90');
  assert.equal(formatCnpj('12ABC34501DE90'), '12.ABC.345/01DE-90');
  assert.equal(formatCep('12345678'), '12345-678');
  assert.equal(formatTelefone('1133334444'), '(11) 3333-4444');
  assert.equal(formatTelefone('11988887777'), '(11) 98888-7777');
});

test('dados incompletos, mascarados, internacionais e textos não são alterados', () => {
  assert.equal(formatCpf('12345'), '12345');
  assert.equal(formatCpf('***.456.789-**'), '***.456.789-**');
  assert.equal(formatCpf('Ana 123'), 'Ana 123');
  assert.equal(formatTelefone('+55 11 98888-7777'), '+55 11 98888-7777');
  assert.equal(formatTelefone('123456789012'), '123456789012');
  assert.equal(formatCnpj('12345'), '12345');
  assert.equal(formatCep('123'), '123');
});

test('normalização para busca mista mantém nome e CPF parcial', () => {
  assert.equal(normalizeCpfSearch('123.456.789-01'), '12345678901');
  assert.equal(normalizeCpfSearch('Maria Silva'), 'Maria Silva');
  assert.equal(normalizeCpfSearch('123.45'), '123.45');
});
