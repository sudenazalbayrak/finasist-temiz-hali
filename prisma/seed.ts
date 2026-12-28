import { Pool } from "pg";

if (process.env.NODE_ENV === "production") {
  throw new Error("Seed betiği üretim ortamında çalıştırılamaz.");
}

async function main() {
  if (!process.env.DATABASE_URL) {
    throw new Error("Geliştirme seed betiği için DATABASE_URL gereklidir.");
  }

  const pool = new Pool({ connectionString: process.env.DATABASE_URL });

  try {
    // Seed betiği sahte kullanıcı veya işlem oluşturmaz.
    // Varsayılan kategoriler kullanıcının kaydı sırasında oluşturulur.
  } finally {
    await pool.end();
  }
}

main().catch(() => {
  console.error("Seed işlemi başarısız oldu.");
  process.exitCode = 1;
});
