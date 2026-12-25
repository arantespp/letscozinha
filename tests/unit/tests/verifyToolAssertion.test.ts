/** @jest-environment node */
import { createHash } from 'node:crypto';
import { SignJWT, createLocalJWKSet, exportJWK, generateKeyPair } from 'jose';
import { verifyToolAssertion } from '../../../src/methods/verifyToolAssertion';

const URL = 'https://www.letscozinha.com.br/api/content-changed';
const rawBody = Buffer.from('{"data":{"path":"/receitas/bolo.md"}}');

const setup = async () => {
  const { publicKey, privateKey } = await generateKeyPair('EdDSA');
  const keys = createLocalJWKSet({
    keys: [{ ...(await exportJWK(publicKey)), kid: 'k1', alg: 'EdDSA' }],
  });
  const sign = (claims = {}, expiration: string | number = '60s') =>
    new SignJWT({
      iss: 'https://engine.naturali.ai',
      aud: URL,
      project_id: 'proj_1',
      body_sha256: createHash('sha256').update(rawBody).digest('base64url'),
      ...claims,
    })
      .setProtectedHeader({ alg: 'EdDSA', kid: 'k1' })
      .setExpirationTime(expiration)
      .sign(privateKey);
  const verify = (assertion: string, args = {}) =>
    verifyToolAssertion({
      assertion,
      rawBody,
      url: URL,
      projectId: 'proj_1',
      keys,
      ...args,
    });

  return { sign, verify };
};

test('aceita a chamada assinada pelo nosso projeto', async () => {
  const { sign, verify } = await setup();
  expect(await verify(await sign())).toBe(true);
});

test('recusa o que não veio dele, com este corpo e para este endereço', async () => {
  const { sign, verify } = await setup();
  const other = await setup();

  expect(await verify('')).toBe(false);
  expect(await verify(await other.sign())).toBe(false);
  expect(await verify(await sign({ project_id: 'proj_2' }))).toBe(false);
  expect(await verify(await sign({ iss: 'https://x.com' }))).toBe(false);
  expect(await verify(await sign({ aud: 'https://x.com' }))).toBe(false);
  expect(await verify(await sign({}, 1))).toBe(false);
  expect(await verify(await sign(), { rawBody: Buffer.from('{}') })).toBe(
    false
  );
  expect(
    await verify(await sign({ project_id: undefined }), {
      projectId: undefined,
    })
  ).toBe(false);
});
