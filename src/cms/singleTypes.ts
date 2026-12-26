import * as naturali from './naturali';

export const getLetsCozinha = async () => ({
  letsCozinha: await naturali.getHome(),
});

export const getLetsCozinhaLets = async () => ({
  letsCozinhaLets: await naturali.getLets(),
});

export const getLetsCozinhaPoliticas = async () => ({
  letsCozinhaPoliticas: await naturali.getPoliticas(),
});
