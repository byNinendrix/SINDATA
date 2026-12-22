import { z } from 'zod';

export const modeloLayoutSchema = z.enum(['professor', 'funcionario', 'direcao']);
export const ladoLayoutSchema = z.enum(['frente', 'verso']);
const retanguloSchema = z.object({
  x: z.number().finite().min(0).max(100),
  y: z.number().finite().min(0).max(100),
  largura: z.number().finite().min(1).max(100),
  altura: z.number().finite().min(1).max(100),
  visivel: z.boolean(),
  alinhamento: z.enum(['esquerda', 'centro', 'direita']).optional()
}).strict().refine((r) => r.x + r.largura <= 100.000001 && r.y + r.altura <= 100.000001);

export const layoutCarteirinhaSchema = z.object({
  foto: retanguloSchema, nome: retanguloSchema, sangue: retanguloSchema, cpf: retanguloSchema,
  cidade: retanguloSchema, qr: retanguloSchema, emissao: retanguloSchema, validade: retanguloSchema
}).strict();
export const salvarLayoutSchema = z.object({
  layout: layoutCarteirinhaSchema,
  revisao: z.number().int().min(0).max(2147483646)
}).strict();
