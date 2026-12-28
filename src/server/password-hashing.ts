import { hash, verify } from '@node-rs/argon2';

const argonOptions = {
  memoryCost: 65_536,
  timeCost: 3,
  parallelism: 1,
};

let activePasswordOperations = 0;
const passwordOperationQueue: Array<() => void> = [];

async function withPasswordOperationLimit<T>(operation: () => Promise<T>): Promise<T> {
  if (activePasswordOperations >= 4) {
    await new Promise<void>((resolve) => passwordOperationQueue.push(resolve));
  } else {
    activePasswordOperations += 1;
  }

  try {
    return await operation();
  } finally {
    const next = passwordOperationQueue.shift();
    if (next) next();
    else activePasswordOperations -= 1;
  }
}

export function hashPassword(password: string): Promise<string> {
  return withPasswordOperationLimit(() => hash(password, argonOptions));
}

export function verifyPassword(passwordHash: string, password: string): Promise<boolean> {
  return withPasswordOperationLimit(() => verify(passwordHash, password));
}
