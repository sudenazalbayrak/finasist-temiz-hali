import Link from 'next/link';
import { redirect } from 'next/navigation';
import { requireUser } from '@/server/auth';
import { db } from '@/server/db';
import { deleteUserAction } from '@/server/admin-actions';

export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  const session = await requireUser();

  const currentUser = await db.user.findUnique({
    where: { id: session.user.id },
    select: { role: true },
  });

  if (currentUser?.role !== 'ADMIN') {
    redirect('/');
  }

  const [totalUsers, users] = await Promise.all([
    db.user.count(),
    db.user.findMany({
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        email: true,
        role: true,
        createdAt: true,
      },
    }),
  ]);

  return (
    <main id="icerik" className="reports-page">
      <header className="summary-header">
        <div>
          <p className="summary-header__eyebrow">Yönetim</p>
          <h1>Yönetici Paneli</h1>
        </div>
        <div className="report-actions">
          <Link className="button button--secondary" href="/">
            Ana sayfaya dön
          </Link>
        </div>
      </header>

      <section className="summary-cards" aria-label="Sistem özeti">
        <article className="card summary-card">
          <span>Toplam kullanıcı</span>
          <strong>{totalUsers}</strong>
        </article>
      </section>

      <section className="card" aria-labelledby="users-table-title" style={{ marginTop: '1.5rem', overflowX: 'auto' }}>
        <h2 id="users-table-title" style={{ marginBottom: '1rem' }}>Kayıtlı Kullanıcılar</h2>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid #e2e8f0' }}>
              <th style={{ padding: '0.75rem' }}>E-posta</th>
              <th style={{ padding: '0.75rem' }}>Kayıt Tarihi</th>
              <th style={{ padding: '0.75rem' }}>Rol</th>
              <th style={{ padding: '0.75rem', textAlign: 'right' }}>İşlem</th>
            </tr>
          </thead>
          <tbody>
            {users.map((item) => {
              const isSelf = item.id === session.user.id;
              return (
                <tr key={item.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                  <td style={{ padding: '0.75rem' }}>{item.email}</td>
                  <td style={{ padding: '0.75rem' }}>
                    {new Intl.DateTimeFormat('tr-TR', {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                    }).format(item.createdAt)}
                  </td>
                  <td style={{ padding: '0.75rem' }}>
                    <strong>{item.role}</strong>
                  </td>
                  <td style={{ padding: '0.75rem', textAlign: 'right' }}>
                    {isSelf ? (
                      <span style={{ opacity: 0.7 }}>Siz</span>
                    ) : (
                      <form action={deleteUserAction}>
                        <input type="hidden" name="userId" value={item.id} />
                        <button
                          type="submit"
                          className="button button--secondary"
                          style={{ color: '#dc2626', borderColor: '#fecaca' }}
                        >
                          Sil
                        </button>
                      </form>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>
    </main>
  );
}