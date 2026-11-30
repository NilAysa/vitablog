import { hash, verify } from "@node-rs/argon2";

// Algorithm identifier for Argon2id
const ARGON2ID = 2;

export async function hashPassword(
  password: string
): Promise<string> {
  return hash(password, {
    algorithm: ARGON2ID,
    memoryCost: 19456,
    timeCost: 2,
    parallelism: 1,
    outputLen: 32,
  });
}

export async function verifyPassword(
  passwordHash: string,
  password: string
): Promise<boolean> {
  try {
    return await verify(passwordHash, password);
  } catch {
    return false;
  }
}