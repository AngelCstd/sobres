import type { Express } from 'express';
import { crearApp } from './app.js';
import { crearVerificadorDeSupabase } from './autenticacion.js';
import { crearClientePrisma, crearRepositoriosPrisma } from './repositorios/prisma/index.js';

function variable(nombre: string): string {
  const valor = process.env[nombre];
  if (valor === undefined || valor === '') {
    throw new Error(`Falta la variable de entorno ${nombre}. Revisa apps/api/.env.example.`);
  }
  return valor;
}

export function crearAppConfigurada(): Express {
  return crearApp({
    repos: crearRepositoriosPrisma(crearClientePrisma(variable('DATABASE_URL'))),
    verificarToken: crearVerificadorDeSupabase(variable('SUPABASE_URL')),
  });
}
